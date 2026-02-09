import { useEffect } from "react";
import { getMessagesPage, type MessageDTO } from "../../core/db/messagesRepo";
import { conversationUtils } from "../../utils";
import { CUSTOM_EVENTS, PAGINATION } from "../../constants";
import type { ConversationListRecord } from "../../core/db/indexedDb";

interface UseMessageEventsParams {
  selectedConversation: ConversationListRecord | null;
  setMessages: (
    messages: MessageDTO[] | ((prev: MessageDTO[]) => MessageDTO[]),
  ) => void;
  setHasMoreMessages: (hasMore: boolean) => void;
}

/**
 * Custom hook for managing message-related custom events
 */
export function useMessageEvents({
  selectedConversation,
  setMessages,
  setHasMoreMessages,
}: UseMessageEventsParams) {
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
        PAGINATION.MESSAGES_PAGE_SIZE,
      );

      if (!alive) {
        return;
      }

      setMessages(fresh);
      setHasMoreMessages(fresh.length === PAGINATION.MESSAGES_PAGE_SIZE);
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
  }, [selectedConversation, setMessages, setHasMoreMessages]);
}
