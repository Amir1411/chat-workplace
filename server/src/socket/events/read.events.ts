import type { Server, Socket } from "socket.io";
import { z } from "zod";
import { AppDataSource } from "../../lib/db";
import { ConversationParticipant } from "../../models/ConversationParticipant";
import { Message } from "../../models/Message";
import { onlineStore } from "../../lib/onlineStore";

export function registerReadEvents(io: Server, socket: Socket) {
  const auth = socket.data.auth as { userId: string; email: string };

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

    // mark messages as read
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

    // notify other participant (1:1)
    const otherUserId = await getOtherParticipantUserId(conversationId, userId);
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
}
