import type { Server, Socket } from "socket.io";
import { z } from "zod";
import { onlineStore } from "../../lib/onlineStore";
import { AppDataSource } from "../../lib/db";
import { Message } from "../../models/Message";
import { ConversationService } from "../../services/conversation.service";
import { MessageService } from "../../services/message.service";

const conversationService = new ConversationService();
const messageService = new MessageService();

export function registerMessageEvents(io: Server, socket: Socket) {
  const auth = socket.data.auth as { userId: string; email: string };

  /**
   * Send message (server persists => status=sent)
   * Delivered is only set when receiver ACKs via "message:delivered".
   */
  socket.on("message:send", async (payload, cb) => {
    const schema = z.object({
      toUserId: z.string().uuid(),
      body: z.string().min(1).max(5000),
      clientMessageId: z.string().min(8),
      conversationId: z.string().uuid().optional(),
    });

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      cb?.({ ok: false, error: parsed.error.flatten() });
      return;
    }

    const senderId = auth.userId;
    const { toUserId, body, clientMessageId } = parsed.data;

    try {
      // 1) Race-safe conversation
      const conversation =
        await conversationService.findOrCreateDirectConversation(
          senderId,
          toUserId,
        );

      // 2) Idempotent message creation (status="sent")
      const message = await messageService.createMessage({
        conversationId: conversation.id,
        senderId,
        receiverId: toUserId,
        body,
        clientMessageId,
      });

      // 3) Ack to sender with authoritative IDs
      cb?.({
        ok: true,
        messageId: message.id,
        conversationId: conversation.id,
        createdAt: message.createdAt,
      });

      // 4) Push to receiver if online
      const receiverSockets = onlineStore.getSockets(toUserId);
      for (const sid of receiverSockets) {
        io.to(sid).emit("message:new", {
          id: message.id,
          conversationId: conversation.id,
          fromUserId: senderId,
          body: message.body,
          createdAt: message.createdAt,
        });
      }

      // NOTE: No auto "delivered" here.
      // Delivered only when receiver client emits "message:delivered".
    } catch (err: any) {
      cb?.({ ok: false, error: err?.message ?? "message_send_failed" });
    }
  });

  /**
   * Receiver ACK => mark delivered
   * Client emits: message:delivered { messageId }
   */
  socket.on("message:delivered", async (payload) => {
    const schema = z.object({ messageId: z.string().uuid() });
    const parsed = schema.safeParse(payload);
    if (!parsed.success) return;

    const msgRepo = AppDataSource.getRepository(Message);
    const message = await msgRepo.findOne({
      where: { id: parsed.data.messageId },
    });
    if (!message) return;

    // Only receiver can ACK delivery
    if (message.receiverId !== auth.userId) return;

    // Only transition sent -> delivered once
    if (message.status !== "sent") return;

    const deliveredAt = new Date();
    await msgRepo.update(
      { id: message.id },
      { status: "delivered", deliveredAt },
    );

    // Notify sender (all online sockets)
    const senderSockets = onlineStore.getSockets(message.senderId);
    for (const sid of senderSockets) {
      io.to(sid).emit("message:status", {
        messageId: message.id,
        status: "delivered",
        deliveredAt,
      });
    }
  });
}
