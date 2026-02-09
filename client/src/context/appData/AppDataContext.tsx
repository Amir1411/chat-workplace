import { createContext } from "react";
import type { ConversationListRecord } from "../../core/db/indexedDb";

export type ViewMode = "conversations" | "contacts";

export interface AppDataContextType {
  selectedConversation: ConversationListRecord | null;
  handleSelectConversation: (conversation: ConversationListRecord) => void;
  currentView: ViewMode;
  setCurrentView: (view: ViewMode) => void;
}

export const AppDataContext = createContext<AppDataContextType | undefined>(
  undefined,
);
