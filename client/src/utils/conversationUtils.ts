import type { ConversationListRecord } from "../core/db/indexedDb";

export const conversationUtils = {
  isNewConversation(conversation: ConversationListRecord | null): boolean {
    return !conversation?.conversationId;
  },

  hasValidConversation(conversation: ConversationListRecord | null): boolean {
    return !!(conversation?.conversationId && conversation?.otherUser?.id);
  },

  getConversationId(
    conversation: ConversationListRecord | null,
  ): string | null {
    return conversation?.conversationId || null;
  },

  hasUnreadMessages(conversation: ConversationListRecord): boolean {
    return (conversation.unreadCount || 0) > 0;
  },

  getOtherUserId(conversation: ConversationListRecord | null): string | null {
    return conversation?.otherUser?.id || null;
  },

  canSendMessage(
    currentUserId: string | undefined,
    conversation: ConversationListRecord | null,
  ): boolean {
    return !!(currentUserId && conversation?.otherUser?.id);
  },
};
