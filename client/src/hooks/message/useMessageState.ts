import { useState, useMemo } from "react";
import { authStore } from "../../core/http/authStore";
import { conversationUtils } from "../../utils";
import { useAppData } from "../useAppData";
import type { MessageDTO } from "../../core/db/messagesRepo";

/**
 * Custom hook for managing core message state
 */
export function useMessageState() {
  const session = authStore.get();
  const currentUserId = session?.user.id;
  const { selectedConversation } = useAppData();

  // Core message state
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [messageText, setMessageText] = useState("");
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Derived state
  const canSendMessage = useMemo(
    () => conversationUtils.canSendMessage(currentUserId, selectedConversation),
    [currentUserId, selectedConversation],
  );

  const handleSetMessage = (text: string) => {
    setMessageText(text);
  };

  return {
    // State
    messages,
    messageText,
    hasMoreMessages,
    isLoadingMore,
    canSendMessage,
    currentUserId,
    selectedConversation,

    // Actions
    setMessages,
    setMessageText,
    setHasMoreMessages,
    setIsLoadingMore,
    handleSetMessage,
  };
}
