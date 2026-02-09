import { AppDataSource } from "../lib/db";
import { Message } from "../models/Message";
import { Conversation } from "../models/Conversation";

export class MessageService {
  private msgRepo = AppDataSource.getRepository(Message);
  private convRepo = AppDataSource.getRepository(Conversation);

  async createMessage(params: {
    conversationId: string;
    senderId: string;
    receiverId: string;
    body: string;
    clientMessageId: string;
  }) {
    // 1) Idempotency fast path (also enforced by DB unique constraint)
    const existing = await this.msgRepo.findOne({
      where: {
        senderId: params.senderId,
        clientMessageId: params.clientMessageId,
      },
    });
    if (existing) return existing;

    // 2) Create message
    try {
      const message = this.msgRepo.create({
        conversationId: params.conversationId,
        senderId: params.senderId,
        receiverId: params.receiverId,
        type: "text",
        body: params.body,
        status: "sent",
        clientMessageId: params.clientMessageId,
      });

      const saved = await this.msgRepo.save(message);

      // 3) Update conversation pointers
      await this.convRepo.update(
        { id: params.conversationId },
        {
          lastMessageId: saved.id,
          lastMessageAt: saved.createdAt,
          lastMessage: saved.body,
        },
      );

      return saved;
    } catch (err: any) {
      // If a concurrent insert happens, unique constraint hits (senderId, clientMessageId)
      if (err?.code === "23505") {
        const found = await this.msgRepo.findOne({
          where: {
            senderId: params.senderId,
            clientMessageId: params.clientMessageId,
          },
        });
        if (found) return found;
      }
      throw err;
    }
  }
}
