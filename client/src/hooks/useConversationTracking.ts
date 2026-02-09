import { useEffect } from "react";
import type { ConversationListRecord } from "../core/db/indexedDb";

interface UseConversationTrackingParams {
  selectedConversation: ConversationListRecord | null;
}

/**
 * Custom hook for tracking the active conversation globally
 */
export function useConversationTracking({
  selectedConversation,
}: UseConversationTrackingParams) {
  useEffect(() => {
    window.__activeConversationId =
      selectedConversation?.conversationId || undefined;
    if (
      window.__activeConversationId === selectedConversation?.conversationId
    ) {
      window.__activeConversationId = undefined;
    }
  }, [selectedConversation?.conversationId]);
}
