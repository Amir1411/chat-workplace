import { useMemo } from "react";

import { MessageContentContext } from "./MessageContentContext";
import { useMessageState } from "../../hooks/message/useMessageState";
import { useMessageSync } from "../../hooks/message/useMessageSync";
import { useSocketMessages } from "../../hooks/message/useSocketMessages";
import { useMessageLoader } from "../../hooks/message/useMessageLoader";
import { useMessageSender } from "../../hooks/message/useMessageSender";
import { useMessageEvents } from "../../hooks/message/useMessageEvents";
import { useConversationTracking } from "../../hooks/useConversationTracking";

interface MessageContentProviderProps {
  children: React.ReactNode;
}

export const MessageContentProvider: React.FC<MessageContentProviderProps> = ({
  children,
}) => {
  // Core state management
  const {
    messages,
    messageText,
    hasMoreMessages,
    isLoadingMore,
    canSendMessage,
    currentUserId,
    selectedConversation,
    setMessages,
    setHasMoreMessages,
    setIsLoadingMore,
    handleSetMessage,
  } = useMessageState();

  // Message loading and pagination
  const { refresh, loadMoreMessages } = useMessageLoader({
    selectedConversation,
    messages,
    isLoadingMore,
    hasMoreMessages,
    setMessages,
    setIsLoadingMore,
    setHasMoreMessages,
  });

  // Message sending
  const { sendMessage } = useMessageSender({
    currentUserId,
    selectedConversation,
    messageText,
    setMessages,
    handleSetMessage,
    refresh,
  });

  // Worker sync
  useMessageSync({
    selectedConversation,
    setMessages,
    setHasMoreMessages,
  });

  // Socket messages
  useSocketMessages({
    currentUserId,
    selectedConversation,
    setMessages,
    setHasMoreMessages,
  });

  // Custom events
  useMessageEvents({
    selectedConversation,
    setMessages,
    setHasMoreMessages,
  });

  // Conversation tracking
  useConversationTracking({
    selectedConversation,
  });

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
