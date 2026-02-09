import { v4 as uuidv4 } from "uuid";
import { MESSAGE_PREFIXES, MESSAGE_STATUS } from "../constants";
import type { MessageDTO } from "../core/db/messagesRepo";

export const messageUtils = {
  createTemporaryMessageId(clientMessageId: string): string {
    return `${MESSAGE_PREFIXES.TEMPORARY}${clientMessageId}`;
  },

  createTemporaryConversationId(): string {
    return `${MESSAGE_PREFIXES.TEMP_CONVERSATION}${uuidv4()}`;
  },

  createOptimisticMessage(params: {
    clientMessageId: string;
    conversationId: string;
    senderId: string;
    receiverId: string;
    body: string;
  }): MessageDTO {
    return {
      id: this.createTemporaryMessageId(params.clientMessageId),
      conversationId: params.conversationId,
      senderId: params.senderId,
      receiverId: params.receiverId,
      body: params.body,
      status: MESSAGE_STATUS.PENDING,
      clientMessageId: params.clientMessageId,
      createdAt: new Date().toISOString(),
    };
  },

  createIncomingMessage(params: {
    id: string;
    conversationId: string;
    fromUserId: string;
    receiverId: string;
    body: string;
    createdAt: number;
  }): MessageDTO {
    return {
      id: params.id,
      conversationId: params.conversationId,
      senderId: params.fromUserId,
      receiverId: params.receiverId,
      body: params.body,
      status: MESSAGE_STATUS.DELIVERED,
      clientMessageId: params.id,
      createdAt: new Date(params.createdAt).toISOString(),
      deliveredAt: new Date().toISOString(),
    };
  },

  isPendingMessage(message: MessageDTO): boolean {
    return (
      message.status === MESSAGE_STATUS.PENDING ||
      message.id.startsWith(MESSAGE_PREFIXES.TEMPORARY)
    );
  },

  isTemporaryMessage(message: MessageDTO): boolean {
    return message.id.startsWith(MESSAGE_PREFIXES.TEMPORARY);
  },

  isTemporaryConversation(conversationId: string | null): boolean {
    return conversationId
      ? conversationId.startsWith(MESSAGE_PREFIXES.TEMP_CONVERSATION)
      : false;
  },
};
