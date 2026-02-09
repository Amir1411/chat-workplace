import { Router } from "express";
import { z } from "zod";
import { AppDataSource } from "../lib/db";
import { Conversation } from "../models/Conversation";
import { ConversationParticipant } from "../models/ConversationParticipant";
import { Message } from "../models/Message";
import { AuthedRequest } from "../middleware/auth.middleware";
import { User } from "../models/User";
import { ILike, Not } from "typeorm";

export const chatRouter = Router();

/**
 * Get my conversations (simple)
 */
chatRouter.get("/conversations", async (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const cpRepo = AppDataSource.getRepository(ConversationParticipant);
  const convRepo = AppDataSource.getRepository(Conversation);

  const cps = await cpRepo.find({ where: { userId } });
  const convIds = cps.map((c) => c.conversationId);
  if (convIds.length === 0) return res.json({ conversations: [] });

  const conversations = await convRepo.findByIds(convIds as any); // TS workaround for interview MVP
  // Sort by lastMessageAt desc
  conversations.sort(
    (a, b) =>
      (b.lastMessageAt?.getTime() ?? 0) - (a.lastMessageAt?.getTime() ?? 0),
  );

  res.json({ conversations });
});

/**
 * Get messages (cursor pagination)
 */
chatRouter.get(
  "/conversations/:id/messages",
  async (req: AuthedRequest, res) => {
    const userId = req.user!.userId;
    const conversationId = req.params.id;

    const querySchema = z.object({
      limit: z.coerce.number().int().min(1).max(100).default(50),
      before: z.string().optional(), // messageId cursor
    });

    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success)
      return res.status(400).json({ error: parsed.error.flatten() });
    const { limit, before } = parsed.data;

    // participant check
    const cpRepo = AppDataSource.getRepository(ConversationParticipant);
    const isParticipant = await cpRepo.findOne({
      where: { conversationId, userId },
    });
    if (!isParticipant)
      return res.status(403).json({ error: "Not a participant" });

    const msgRepo = AppDataSource.getRepository(Message);

    // naive cursor: if before is provided, fetch createdAt of that message
    let beforeCreatedAt: Date | null = null;
    if (before) {
      const m = await msgRepo.findOne({
        where: { id: before, conversationId },
      });
      beforeCreatedAt = m?.createdAt ?? null;
    }

    const qb = msgRepo
      .createQueryBuilder("m")
      .where("m.conversationId = :conversationId", { conversationId })
      .orderBy("m.createdAt", "DESC")
      .take(limit);

    if (beforeCreatedAt) {
      qb.andWhere("m.createdAt < :beforeCreatedAt", { beforeCreatedAt });
    }

    const messages = await qb.getMany();
    // return oldest->newest for UI
    messages.reverse();

    res.json({ messages });
  },
);

/**
 * Get contacts (all users except me)
 * Optional search by name or email
 *
 * GET /chat/contacts
 * GET /chat/contacts?query=ali
 */
chatRouter.get("/contacts", async (req: AuthedRequest, res) => {
  const userId = req.user!.userId;
  const query = (req.query.query as string | undefined)?.trim();

  const userRepo = AppDataSource.getRepository(User);

  let users;

  if (query) {
    users = await userRepo.find({
      where: [
        {
          id: Not(userId),
          name: ILike(`%${query}%`),
        },
        {
          id: Not(userId),
          email: ILike(`%${query}%`),
        },
      ],
      select: ["id", "name", "email", "avatarUrl", "lastSeenAt"],
      order: { name: "ASC" },
      take: 50, // safety limit
    });
  } else {
    users = await userRepo.find({
      where: { id: Not(userId) },
      select: ["id", "name", "email", "avatarUrl", "lastSeenAt"],
      order: { name: "ASC" },
      take: 50,
    });
  }

  res.json({ contacts: users });
});

/**
 * Conversations list enriched with other user info (for UI)
 * GET /chat/conversations/with-users
 */
chatRouter.get("/conversations/with-users", async (req: AuthedRequest, res) => {
  const me = req.user!.userId;

  const cpRepo = AppDataSource.getRepository(ConversationParticipant);
  const convRepo = AppDataSource.getRepository(Conversation);
  const userRepo = AppDataSource.getRepository(User);

  // 1) Find my participant rows
  const myCps = await cpRepo.find({ where: { userId: me } });
  const convIds = myCps.map((x) => x.conversationId);

  if (convIds.length === 0) return res.json({ items: [] });

  // 2) Load conversations (for ordering)
  const conversations = await convRepo.findByIds(convIds as any);
  conversations.sort(
    (a, b) =>
      (b.lastMessageAt?.getTime() ?? 0) - (a.lastMessageAt?.getTime() ?? 0),
  );

  // 3) For each conversation, find the "other user"
  // Efficient approach: load all participants for these convIds then map.
  const allParts = await cpRepo
    .createQueryBuilder("cp")
    .where("cp.conversationId IN (:...ids)", { ids: convIds })
    .getMany();

  const convToOtherUserId = new Map<string, string>();
  for (const convId of convIds) {
    const parts = allParts.filter((p) => p.conversationId === convId);
    const other = parts.find((p) => p.userId !== me);
    if (other) convToOtherUserId.set(convId, other.userId);
  }

  const otherUserIds = Array.from(
    new Set(Array.from(convToOtherUserId.values())),
  );
  const otherUsers = otherUserIds.length
    ? await userRepo.find({
        where: otherUserIds.map((id) => ({ id })),
        select: ["id", "name", "email", "avatarUrl", "lastSeenAt"],
      })
    : [];

  const userMap = new Map(otherUsers.map((u) => [u.id, u]));

  const items = conversations.map((c) => {
    const otherUserId = convToOtherUserId.get(c.id) ?? null;
    const otherUser = otherUserId ? (userMap.get(otherUserId) ?? null) : null;

    return {
      conversationId: c.id,
      lastMessageAt: c.lastMessageAt ?? null,
      lastMessageId: c.lastMessageId ?? null,
      lastMessage: c.lastMessage ?? null,
      otherUser,
    };
  });

  res.json({ items });
});
