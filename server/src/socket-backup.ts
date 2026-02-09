import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { verifyJwt } from "./lib/jwt";
import { onlineStore } from "./lib/onlineStore";
import { AppDataSource } from "./lib/db";
import { User } from "./models/User";
import { Message } from "./models/Message";
import { Conversation } from "./models/Conversation";
import { ConversationParticipant } from "./models/ConversationParticipant";
import { z } from "zod";
import { ConversationService } from "./services/conversation.service";
import { MessageService } from "./services/message.service";

type AuthedSocket = {
  userId: string;
  email: string;
};

export function initSocket(server: HttpServer) {
  const io = new Server(server, {
    cors: { origin: "*" },
  });

  // Socket auth middleware: expect auth.token
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Missing auth token"));
      const payload = verifyJwt(token);
      (socket.data as any).auth = {
        userId: payload.userId,
        email: payload.email,
      } satisfies AuthedSocket;
      next();
    } catch {
      next(new Error("Invalid auth token"));
    }
  });

  const conversationService = new ConversationService();
  const messageService = new MessageService();

  io.on("connection", async (socket) => {
    const auth = (socket.data as any).auth as AuthedSocket;
    onlineStore.add(auth.userId, socket.id);

    // update lastSeenAt on connect (optional)
    await AppDataSource.getRepository(User).update(
      { id: auth.userId },
      { lastSeenAt: new Date() },
    );

    socket.emit("presence:self", { online: true, userId: auth.userId });

    socket.on("disconnect", async () => {
      onlineStore.remove(auth.userId, socket.id);
      await AppDataSource.getRepository(User).update(
        { id: auth.userId },
        { lastSeenAt: new Date() },
      );
    });

    /**
     * Send message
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

      const { toUserId, body, clientMessageId } = parsed.data;
      const senderId = auth.userId;

      const msgRepo = AppDataSource.getRepository(Message);
      const convRepo = AppDataSource.getRepository(Conversation);
      const cpRepo = AppDataSource.getRepository(ConversationParticipant);

      // idempotency: if client retries
      const existing = await msgRepo.findOne({
        where: { senderId, clientMessageId },
      });
      if (existing) {
        cb?.({
          ok: true,
          messageId: existing.id,
          conversationId: existing.conversationId,
          createdAt: existing.createdAt,
        });
        return;
      }

      // find or create direct conversation for pair
      const conversationId = await findOrCreateDirectConversation(
        senderId,
        toUserId,
      );

      // create message
      const message = msgRepo.create({
        conversationId,
        senderId,
        receiverId: toUserId,
        type: "text",
        body,
        status: "sent",
        clientMessageId,
      });
      await msgRepo.save(message);

      // update conversation lastMessage pointers
      await convRepo.update(
        { id: conversationId },
        { lastMessageId: message.id, lastMessageAt: message.createdAt },
      );

      // ack to sender
      cb?.({
        ok: true,
        messageId: message.id,
        conversationId,
        createdAt: message.createdAt,
      });

      // deliver to receiver if online
      const receiverSockets = onlineStore.getSockets(toUserId);
      for (const sid of receiverSockets) {
        io.to(sid).emit("message:new", {
          id: message.id,
          conversationId,
          fromUserId: senderId,
          body: message.body,
          createdAt: message.createdAt,
        });
      }

      // if delivered to at least one socket, mark delivered immediately
      if (receiverSockets.length > 0) {
        const deliveredAt = new Date();
        await msgRepo.update(
          { id: message.id },
          { status: "delivered", deliveredAt },
        );

        // notify sender status
        io.to(socket.id).emit("message:status", {
          messageId: message.id,
          status: "delivered",
          deliveredAt,
        });
      }

      /**
       * Helper: find or create conversation
       * Uses participants table to ensure only 1 direct conversation per pair.
       */
      async function findOrCreateDirectConversation(
        a: string,
        b: string,
      ): Promise<string> {
        // naive approach:
        // find conversationIds for a, then check if b is also participant in same conversation.
        const aCps = await cpRepo.find({ where: { userId: a } });
        const aConvIds = aCps.map((x) => x.conversationId);
        if (aConvIds.length > 0) {
          const bCp = await cpRepo
            .createQueryBuilder("cp")
            .where("cp.userId = :b", { b })
            .andWhere("cp.conversationId IN (:...ids)", { ids: aConvIds })
            .getOne();

          if (bCp) {
            // ensure conversation is direct (for future group)
            const conv = await convRepo.findOne({
              where: { id: bCp.conversationId },
            });
            if (conv?.type === "direct") return bCp.conversationId;
          }
        }

        // create new
        const conv = convRepo.create({ type: "direct" });
        await convRepo.save(conv);

        const p1 = cpRepo.create({ conversationId: conv.id, userId: a });
        const p2 = cpRepo.create({ conversationId: conv.id, userId: b });
        await cpRepo.save([p1, p2]);

        return conv.id;
      }
    });

    /**
     * Receiver confirms delivered (optional, if you don't auto-deliver above)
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
      if (message.receiverId !== auth.userId) return;

      if (message.status === "sent") {
        const deliveredAt = new Date();
        await msgRepo.update(
          { id: message.id },
          { status: "delivered", deliveredAt },
        );

        // notify sender (if online)
        const senderSockets = onlineStore.getSockets(message.senderId);
        for (const sid of senderSockets) {
          io.to(sid).emit("message:status", {
            messageId: message.id,
            status: "delivered",
            deliveredAt,
          });
        }
      }
    });

    /**
     * Read receipts
     */
    socket.on("message:read", async (payload) => {
      const schema = z.object({
        conversationId: z.string().uuid(),
        lastReadMessageId: z.string().uuid(),
      });
      const parsed = schema.safeParse(payload);
      if (!parsed.success) return;

      const { conversationId, lastReadMessageId } = parsed.data;
      const userId = auth.userId;

      const cpRepo = AppDataSource.getRepository(ConversationParticipant);
      const msgRepo = AppDataSource.getRepository(Message);

      // ensure participant
      const cp = await cpRepo.findOne({ where: { conversationId, userId } });
      if (!cp) return;

      // update participant read cursor
      await cpRepo.update({ id: cp.id }, { lastReadMessageId });

      // mark messages as read for this conversation for receiver
      const readAt = new Date();
      await msgRepo
        .createQueryBuilder()
        .update(Message)
        .set({ status: "read", readAt })
        .where("conversationId = :conversationId", { conversationId })
        .andWhere("receiverId = :me", { me: userId })
        .andWhere(
          "createdAt <= (SELECT createdAt FROM messages WHERE id = :lastId)",
          { lastId: lastReadMessageId },
        )
        .execute();

      // notify other participant(s) (1:1 case)
      const otherUserId = await getOtherParticipantUserId(
        conversationId,
        userId,
      );
      if (!otherUserId) return;

      const otherSockets = onlineStore.getSockets(otherUserId);
      for (const sid of otherSockets) {
        io.to(sid).emit("conversation:read", {
          conversationId,
          lastReadMessageId,
          readAt,
        });
      }

      async function getOtherParticipantUserId(
        convId: string,
        me: string,
      ): Promise<string | null> {
        const others = await cpRepo
          .createQueryBuilder("cp")
          .where("cp.conversationId = :convId", { convId })
          .andWhere("cp.userId != :me", { me })
          .getMany();
        return others[0]?.userId ?? null;
      }
    });
  });

  return io;
}
