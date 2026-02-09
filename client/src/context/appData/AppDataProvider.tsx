import { useEffect, useMemo, useState } from "react";
import { AppDataContext, type ViewMode } from "./";
import type { ConversationListRecord } from "../../core/db/indexedDb";
import { useConversation } from "../../hooks/useConversation";

interface AppDataProviderProps {
  children: React.ReactNode;
}

export const AppDataProvider = ({ children }: AppDataProviderProps) => {
  const [selectConversation, setSelectConversation] =
    useState<ConversationListRecord | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>("conversations");
  const [pendingConversationId, setPendingConversationId] = useState<
    string | null
  >(null);

  const { conversations } = useConversation();

  const handleSelectConversation = (conversation: ConversationListRecord) => {
    setSelectConversation((prev) =>
      prev?.conversationId === conversation.conversationId
        ? null
        : conversation,
    );
    setCurrentView("conversations");
  };

  // Listen for contact selection events and conversation creation
  useEffect(() => {
    const handleContactSelected = (event: CustomEvent) => {
      const { conversation } = event.detail;
      handleSelectConversation(conversation);
    };

    const handleExistingConversationSelected = (event: CustomEvent) => {
      const { conversation } = event.detail;
      setSelectConversation(conversation);
      setCurrentView("conversations");
    };

    const handleConversationCreated = (event: CustomEvent) => {
      const { realConversationId } = event.detail;

      setCurrentView("conversations");
      // Set the pending conversation ID so it gets selected when the list updates
      setPendingConversationId(realConversationId);
    };

    window.addEventListener(
      "contactSelected",
      handleContactSelected as EventListener,
    );
    window.addEventListener(
      "existingConversationSelected",
      handleExistingConversationSelected as EventListener,
    );
    window.addEventListener(
      "conversation:created",
      handleConversationCreated as EventListener,
    );

    return () => {
      window.removeEventListener(
        "contactSelected",
        handleContactSelected as EventListener,
      );
      window.removeEventListener(
        "existingConversationSelected",
        handleExistingConversationSelected as EventListener,
      );
      window.removeEventListener(
        "conversation:created",
        handleConversationCreated as EventListener,
      );
    };
  }, [selectConversation, conversations]);

  // Auto-select a newly created conversation when it appears in the list
  useEffect(() => {
    if (pendingConversationId && conversations.length > 0) {
      const newConversation = conversations.find(
        (conv) => conv.conversationId === pendingConversationId,
      );

      if (newConversation) {
        // Use setTimeout to avoid cascading renders warning
        setTimeout(() => {
          setSelectConversation(newConversation);
          setPendingConversationId(null); // Clear the pending state
        }, 0);
      }
    }
  }, [conversations, pendingConversationId]);

  const value = useMemo(
    () => ({
      selectedConversation: selectConversation,
      handleSelectConversation,
      currentView,
      setCurrentView,
    }),
    [selectConversation, currentView],
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
};
