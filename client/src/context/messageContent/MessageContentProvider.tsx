import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";

import { MessageContentContext } from "./MessageContentContext";
import { authStore } from "../../core/http/authStore";
import {
  getMessagesPage,
  upsertMessages,
  type MessageDTO,
} from "../../core/db/messagesRepo";
import { useAppData } from "../../hooks/useAppData";
import { SyncWorkerClient } from "../../core/worker/workerClient";
import { outboxManager } from "../../core/manager/OutboxManager";
import { enqueueOutbox } from "../../core/db/outboxRepo";
import { getSocket } from "../../core/socket/socketClient";
import {
  PAGINATION,
  SOCKET_EVENTS,
  WORKER_MESSAGE_TYPES,
  CUSTOM_EVENTS,
  LOG_MESSAGES,
} from "../../constants";
import { messageUtils, conversationUtils } from "../../utils";

interface MessageContentProviderProps {
  children: React.ReactNode;
}

type MessageEvent = {
  id: string;
  conversationId: string;
  fromUserId: string;
  body: string;
  createdAt: number;
};

// Use constant for page size
const PAGE_SIZE = PAGINATION.MESSAGES_PAGE_SIZE;

export const MessageContentProvider: React.FC<MessageContentProviderProps> = ({
  children,
}) => {
  const session = authStore.get();
  const currentUserId = session?.user.id;

  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [messageText, setMessageText] = useState("");
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const { selectedConversation } = useAppData();

  const workerRef = useRef<SyncWorkerClient | null>(null);

  // allow offline send (it queues)
  const canSendMessage = useMemo(
    () => conversationUtils.canSendMessage(currentUserId, selectedConversation),
    [currentUserId, selectedConversation],
  );

  useEffect(() => {
    window.__activeConversationId =
      selectedConversation?.conversationId || undefined;
    if (
      window.__activeConversationId === selectedConversation?.conversationId
    ) {
      window.__activeConversationId = undefined;
    }
  }, [selectedConversation?.conversationId]);

  useEffect(() => {
    // Always clean up previous worker first
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }

    if (!selectedConversation) {
      setMessages([]);
      setHasMoreMessages(false);
      return;
    }

    // If this is a new conversation (conversationId is null), don't try to load messages
    if (conversationUtils.isNewConversation(selectedConversation)) {
      setMessages([]);
      setHasMoreMessages(false);
      return;
    }

    let alive = true;

    (async () => {
      const cached = await getMessagesPage(
        selectedConversation.conversationId!, // We know it's not null here due to isNewConversation check above
        PAGE_SIZE,
      );

      if (!alive) {
        return;
      }

      setMessages(cached);
      setHasMoreMessages(cached.length === PAGE_SIZE);
    })().catch((e) => console.error(e));

    const worker = new SyncWorkerClient();
    workerRef.current = worker;

    worker.onMessage(async (msg) => {
      if (!alive || !selectedConversation) {
        return;
      }

      if (
        msg.type === WORKER_MESSAGE_TYPES.MESSAGES_SYNCED &&
        msg.conversationId === selectedConversation.conversationId
      ) {
        await upsertMessages(msg.messages);
        const fresh = await getMessagesPage(
          selectedConversation.conversationId,
          PAGE_SIZE,
        );
        if (!alive) return;

        setMessages(fresh);
        setHasMoreMessages(fresh.length === PAGE_SIZE);
        return;
      }
    });

    queueMicrotask(() => {
      if (!alive) return;

      if (!navigator.onLine) {
        console.info(LOG_MESSAGES.OFFLINE_DATA);
        return;
      }

      // Only sync if we have a real conversation ID
      if (selectedConversation.conversationId) {
        worker.syncMessages(selectedConversation.conversationId);
      }
    });

    return () => {
      alive = false;
      worker.terminate();
      workerRef.current = null;
    };
  }, [selectedConversation]);

  // Socket: incoming messages
  useEffect(() => {
    if (!currentUserId || !selectedConversation) {
      return;
    }

    // Don't set up socket listeners for new conversations (null conversationId)
    if (conversationUtils.isNewConversation(selectedConversation)) {
      return;
    }

    const socket = getSocket();

    const onNewMessage = async (evt: MessageEvent) => {
      if (evt.conversationId !== selectedConversation.conversationId) return;

      const dto = messageUtils.createIncomingMessage({
        id: evt.id,
        conversationId: evt.conversationId,
        fromUserId: evt.fromUserId,
        receiverId: currentUserId,
        body: evt.body,
        createdAt: evt.createdAt,
      });

      await upsertMessages([dto as MessageDTO]);
      const fresh = await getMessagesPage(
        selectedConversation.conversationId,
        PAGE_SIZE,
      );
      setMessages(fresh);
      setHasMoreMessages(fresh.length === PAGE_SIZE);
    };

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, onNewMessage);
    return () => {
      socket.off(SOCKET_EVENTS.MESSAGE_NEW, onNewMessage);
    };
  }, [currentUserId, selectedConversation]);

  useEffect(() => {
    if (!selectedConversation) {
      return;
    }

    const conversationId =
      conversationUtils.getConversationId(selectedConversation);

    // Don't set up message listeners for new conversations (null conversationId)
    if (!conversationId) {
      return;
    }

    let alive = true;

    async function refreshFromDb() {
      if (!selectedConversation?.conversationId) return;

      const fresh = await getMessagesPage(
        selectedConversation.conversationId,
        PAGE_SIZE,
      );

      if (!alive) {
        return;
      }

      setMessages(fresh);
      setHasMoreMessages(fresh.length === PAGE_SIZE);
    }

    function onChanged(e: Event) {
      const evt = e as CustomEvent<{ conversationId: string }>;
      if (evt?.detail?.conversationId !== conversationId) {
        return;
      }

      refreshFromDb();
    }

    function onConversationCreated(e: Event) {
      const evt = e as CustomEvent<{
        realConversationId: string;
        participantId: string;
      }>;
      // If this is for the current conversation (matching participant), refresh with real conversation ID
      if (selectedConversation?.otherUser?.id === evt?.detail?.participantId) {
        // Update to use the real conversation ID for future refreshes
        // The AppDataProvider will update the selectedConversation, triggering a re-render
        refreshFromDb();
      }
    }

    window.addEventListener(
      CUSTOM_EVENTS.MESSAGES_CHANGED,
      onChanged as EventListener,
    );
    window.addEventListener(
      CUSTOM_EVENTS.CONVERSATION_CREATED,
      onConversationCreated as EventListener,
    );

    return () => {
      alive = false;
      window.removeEventListener(
        CUSTOM_EVENTS.MESSAGES_CHANGED,
        onChanged as EventListener,
      );
      window.removeEventListener(
        CUSTOM_EVENTS.CONVERSATION_CREATED,
        onConversationCreated as EventListener,
      );
    };
  }, [selectedConversation]);

  const refresh = useCallback(async () => {
    if (conversationUtils.isNewConversation(selectedConversation)) {
      return;
    }

    const conversationId =
      conversationUtils.getConversationId(selectedConversation);
    if (!conversationId) return;

    const fresh = await getMessagesPage(conversationId, PAGE_SIZE);
    setMessages(fresh);
    setHasMoreMessages(fresh.length === PAGE_SIZE);
  }, [selectedConversation]);

  const loadMoreMessages = useCallback(async () => {
    if (!selectedConversation || isLoadingMore || !hasMoreMessages) {
      return;
    }

    // Don't try to load more messages for new conversations
    if (conversationUtils.isNewConversation(selectedConversation)) {
      return;
    }

    const conversationId =
      conversationUtils.getConversationId(selectedConversation);
    if (!conversationId) return;

    setIsLoadingMore(true);

    try {
      const oldestMessage = messages[0];
      const beforeMs = oldestMessage
        ? new Date(oldestMessage.createdAt).getTime()
        : undefined;

      const olderMessages = await getMessagesPage(
        conversationId,
        PAGE_SIZE,
        beforeMs,
      );

      if (olderMessages.length === 0) {
        setHasMoreMessages(false);
      } else {
        setMessages((prev) => [...olderMessages, ...prev]);
        setHasMoreMessages(olderMessages.length === PAGE_SIZE);
      }
    } catch (error) {
      console.error(LOG_MESSAGES.ERROR_LOADING_MESSAGES, error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [selectedConversation, isLoadingMore, hasMoreMessages, messages]);

  const handleSetMessage = useCallback((text: string) => {
    setMessageText(text);
  }, []);

  const sendMessage = useCallback(async () => {
    if (!selectedConversation || !currentUserId) {
      return;
    }

    const { conversationId, otherUser } = selectedConversation;
    if (
      !conversationUtils.canSendMessage(currentUserId, selectedConversation) ||
      !messageText.trim() ||
      !otherUser?.id
    ) {
      console.log(LOG_MESSAGES.SEND_VALIDATION_FAILED, {
        currentUserId,
        otherUserId: otherUser?.id,
        messageText: messageText.trim(),
      });
      return;
    }

    console.log(LOG_MESSAGES.SENDING_MESSAGE, {
      currentUserId,
      otherUserId: otherUser.id,
      conversationId,
      messageText: messageText.trim(),
    });

    const body = messageText.trim();
    const clientMessageId = uuidv4();
    handleSetMessage("");

    // For new conversations (conversationId is null), we need to create a temporary ID
    // The real conversation will be created by the backend when the message is sent
    const tempConversationId =
      conversationId || messageUtils.createTemporaryConversationId();

    // 1) write optimistic temp message
    const optimisticMessage = messageUtils.createOptimisticMessage({
      clientMessageId,
      conversationId: tempConversationId,
      senderId: currentUserId,
      receiverId: otherUser.id,
      body,
    });

    await upsertMessages([optimisticMessage]);

    // For new conversations, update UI directly since refresh() won't work
    if (!conversationId) {
      const newMessage = messageUtils.createOptimisticMessage({
        clientMessageId,
        conversationId: tempConversationId,
        senderId: currentUserId,
        receiverId: otherUser.id,
        body,
      });
      setMessages((prev) => [...prev, newMessage]);
    } else {
      await refresh();
    }

    // 2) enqueue outbox
    await enqueueOutbox({
      clientMessageId,
      conversationId: tempConversationId,
      toUserId: otherUser.id,
      body,
      createdAtMs: Date.now(),
      attempts: 0,
      nextAttemptAtMs: Date.now(),
      lastError: null,
    });

    // 3) kick global sender
    outboxManager.kick();
  }, [
    currentUserId,
    handleSetMessage,
    messageText,
    refresh,
    selectedConversation,
  ]);

  // Cleanup worker on component unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const value = useMemo(
    () => ({
      messages,
      messageText,
      handleSetMessage,
      canSendMessage,
      sendMessage,
      refresh,
      loadMoreMessages,
      hasMoreMessages,
      isLoadingMore,
    }),
    [
      canSendMessage,
      handleSetMessage,
      hasMoreMessages,
      isLoadingMore,
      loadMoreMessages,
      messageText,
      messages,
      refresh,
      sendMessage,
    ],
  );

  return (
    <MessageContentContext.Provider value={value}>
      {children}
    </MessageContentContext.Provider>
  );
};
