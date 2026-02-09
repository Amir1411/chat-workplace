import { createContext } from "react";
import type { MessageDTO } from "../../core/db/messagesRepo";

interface MessageContentContextInterface {
  messages: MessageDTO[];
  messageText: string;
  handleSetMessage: (text: string) => void;
  canSendMessage: boolean;
  sendMessage: () => Promise<void>;
  refresh: () => Promise<void>;
  loadMoreMessages: () => Promise<void>;
  hasMoreMessages: boolean;
  isLoadingMore: boolean;
}

export const MessageContentContext = createContext<
  MessageContentContextInterface | undefined
>(undefined);
