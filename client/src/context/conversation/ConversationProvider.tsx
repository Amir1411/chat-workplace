import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConversationContext } from "./";
import type { ConversationListRecord } from "../../core/db/indexedDb";
import { ConversationManager } from "../../core/manager/ConversationManager";

interface ConversationProviderProps {
  children: React.ReactNode;
}

export const ConversationProvider: React.FC<ConversationProviderProps> = ({
  children,
}) => {
  const [conversations, setConversations] = useState<ConversationListRecord[]>(
    [],
  );
  const managerRef = useRef<ConversationManager | null>(null);

  // Simple initialization - no complex useEffect
  const initializeManager = useCallback(() => {
    if (managerRef.current) {
      managerRef.current.destroy();
    }

    managerRef.current = new ConversationManager(setConversations);
  }, []);

  // Initialize once
  useEffect(() => {
    initializeManager();

    // Simple cleanup
    return () => {
      if (managerRef.current) {
        managerRef.current.destroy();
        managerRef.current = null;
      }
    };
  }, [initializeManager]);

  // Expose refresh function
  const refreshConversations = useCallback(async () => {
    if (managerRef.current) {
      await managerRef.current.refresh();
    }
  }, []);

  const value = useMemo(
    () => ({
      conversations,
      refresh: refreshConversations,
    }),
    [conversations, refreshConversations],
  );

  return (
    <ConversationContext.Provider value={value}>
      {children}
    </ConversationContext.Provider>
  );
};
