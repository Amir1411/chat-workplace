import { useEffect } from "react";
import { getSocket } from "../../core/socket/socketClient";
import {
  getMessagesPage,
  upsertMessages,
  type MessageDTO,
} from "../../core/db/messagesRepo";
import { messageUtils, conversationUtils } from "../../utils";
import { SOCKET_EVENTS, PAGINATION } from "../../constants";
import type { ConversationListRecord } from "../../core/db/indexedDb";

interface UseSocketMessagesParams {
  currentUserId: string | undefined;
  selectedConversation: ConversationListRecord | null;
  setMessages: (
    messages: MessageDTO[] | ((prev: MessageDTO[]) => MessageDTO[]),
  ) => void;
  setHasMoreMessages: (hasMore: boolean) => void;
}

type MessageEvent = {
  id: string;
  conversationId: string;
  fromUserId: string;
  body: string;
  createdAt: number;
};

/**
 * Custom hook for managing real-time socket message handling
 */
export function useSocketMessages({
  currentUserId,
  selectedConversation,
  setMessages,
  setHasMoreMessages,
}: UseSocketMessagesParams) {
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
        selectedConversation.conversationId!,
        PAGINATION.MESSAGES_PAGE_SIZE,
      );
      setMessages(fresh);
      setHasMoreMessages(fresh.length === PAGINATION.MESSAGES_PAGE_SIZE);
    };

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, onNewMessage);
    return () => {
      socket.off(SOCKET_EVENTS.MESSAGE_NEW, onNewMessage);
    };
  }, [currentUserId, selectedConversation, setMessages, setHasMoreMessages]);
}
