import { createContext } from "react";
import type { ConversationListRecord } from "../../core/db/indexedDb";

interface ConversationContextInterface {
  conversations: ConversationListRecord[];
  refresh: () => Promise<void>;
}

export const ConversationContext = createContext<
  ConversationContextInterface | undefined
>(undefined);
