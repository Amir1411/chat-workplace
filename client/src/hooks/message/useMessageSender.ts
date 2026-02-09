import { useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import { upsertMessages, type MessageDTO } from "../../core/db/messagesRepo";
import { enqueueOutbox } from "../../core/db/outboxRepo";
import { outboxManager } from "../../core/manager/OutboxManager";
import { messageUtils, conversationUtils } from "../../utils";
import { LOG_MESSAGES } from "../../constants";
import type { ConversationListRecord } from "../../core/db/indexedDb";

interface UseMessageSenderParams {
  currentUserId: string | undefined;
  selectedConversation: ConversationListRecord | null;
  messageText: string;
  setMessages: (
    messages: MessageDTO[] | ((prev: MessageDTO[]) => MessageDTO[]),
  ) => void;
  handleSetMessage: (text: string) => void;
  refresh: () => Promise<void>;
}

/**
 * Custom hook for managing message sending
 */
export function useMessageSender({
  currentUserId,
  selectedConversation,
  messageText,
  setMessages,
  handleSetMessage,
  refresh,
}: UseMessageSenderParams) {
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
    selectedConversation,
    messageText,
    handleSetMessage,
    refresh,
    setMessages,
  ]);

  return {
    sendMessage,
  };
}
