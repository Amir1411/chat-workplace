import { useCallback } from "react";
import { getMessagesPage, type MessageDTO } from "../../core/db/messagesRepo";
import { conversationUtils } from "../../utils";
import { PAGINATION, LOG_MESSAGES } from "../../constants";
import type { ConversationListRecord } from "../../core/db/indexedDb";

interface UseMessageLoaderParams {
  selectedConversation: ConversationListRecord | null;
  messages: MessageDTO[];
  isLoadingMore: boolean;
  hasMoreMessages: boolean;
  setMessages: (
    messages: MessageDTO[] | ((prev: MessageDTO[]) => MessageDTO[]),
  ) => void;
  setIsLoadingMore: (loading: boolean) => void;
  setHasMoreMessages: (hasMore: boolean) => void;
}

/**
 * Custom hook for managing message loading and pagination
 */
export function useMessageLoader({
  selectedConversation,
  messages,
  isLoadingMore,
  hasMoreMessages,
  setMessages,
  setIsLoadingMore,
  setHasMoreMessages,
}: UseMessageLoaderParams) {
  const refresh = useCallback(async () => {
    if (conversationUtils.isNewConversation(selectedConversation)) {
      return;
    }

    const conversationId =
      conversationUtils.getConversationId(selectedConversation);
    if (!conversationId) return;

    const fresh = await getMessagesPage(
      conversationId,
      PAGINATION.MESSAGES_PAGE_SIZE,
    );
    setMessages(fresh);
    setHasMoreMessages(fresh.length === PAGINATION.MESSAGES_PAGE_SIZE);
  }, [selectedConversation, setMessages, setHasMoreMessages]);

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
        PAGINATION.MESSAGES_PAGE_SIZE,
        beforeMs,
      );

      if (olderMessages.length === 0) {
        setHasMoreMessages(false);
      } else {
        setMessages((prev) => [...olderMessages, ...prev]);
        setHasMoreMessages(
          olderMessages.length === PAGINATION.MESSAGES_PAGE_SIZE,
        );
      }
    } catch (error) {
      console.error(LOG_MESSAGES.ERROR_LOADING_MESSAGES, error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    selectedConversation,
    isLoadingMore,
    hasMoreMessages,
    messages,
    setIsLoadingMore,
    setMessages,
    setHasMoreMessages,
  ]);

  return {
    refresh,
    loadMoreMessages,
  };
}
