import { useEffect, useRef } from "react";
import { SyncWorkerClient } from "../../core/worker/workerClient";
import { getMessagesPage, upsertMessages } from "../../core/db/messagesRepo";
import { conversationUtils } from "../../utils";
import {
  PAGINATION,
  WORKER_MESSAGE_TYPES,
  LOG_MESSAGES,
} from "../../constants";
import type { ConversationListRecord } from "../../core/db/indexedDb";
import type { MessageDTO } from "../../core/db/messagesRepo";

interface UseMessageSyncParams {
  selectedConversation: ConversationListRecord | null;
  setMessages: (
    messages: MessageDTO[] | ((prev: MessageDTO[]) => MessageDTO[]),
  ) => void;
  setHasMoreMessages: (hasMore: boolean) => void;
}

/**
 * Custom hook for managing message synchronization with workers
 */
export function useMessageSync({
  selectedConversation,
  setMessages,
  setHasMoreMessages,
}: UseMessageSyncParams) {
  const workerRef = useRef<SyncWorkerClient | null>(null);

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
        PAGINATION.MESSAGES_PAGE_SIZE,
      );

      if (!alive) {
        return;
      }

      setMessages(cached);
      setHasMoreMessages(cached.length === PAGINATION.MESSAGES_PAGE_SIZE);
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
          selectedConversation.conversationId!,
          PAGINATION.MESSAGES_PAGE_SIZE,
        );
        if (!alive) return;

        setMessages(fresh);
        setHasMoreMessages(fresh.length === PAGINATION.MESSAGES_PAGE_SIZE);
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
  }, [selectedConversation, setMessages, setHasMoreMessages]);

  // Cleanup worker on component unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  return {
    workerRef,
  };
}
