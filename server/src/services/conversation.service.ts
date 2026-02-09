import { AppDataSource } from "../lib/db";
import { Conversation } from "../models/Conversation";
import { ConversationParticipant } from "../models/ConversationParticipant";

export class ConversationService {
  private convRepo = AppDataSource.getRepository(Conversation);
  private cpRepo = AppDataSource.getRepository(ConversationParticipant);

  /**
   * Deterministic key to ensure 1 direct conversation per user pair.
   */
  static directKey(userA: string, userB: string) {
    const [a, b] = [userA, userB].sort();
    return `direct:${a}:${b}`;
  }

  /**
   * Race-safe find-or-create for a direct conversation.
   *
   * Uses DB unique constraint on conversations.directKey.
   * This is safe even if 2 requests happen at the same time.
   */
  async findOrCreateDirectConversation(
    userA: string,
    userB: string,
  ): Promise<Conversation> {
    const key = ConversationService.directKey(userA, userB);

    // 1) Try fast path: find existing
    const existing = await this.convRepo.findOne({
      where: { type: "direct", directKey: key },
    });
    if (existing) {
      await this.ensureParticipants(existing.id, userA, userB);
      return existing;
    }

    // 2) Create new, but handle unique violation race
    try {
      const created = this.convRepo.create({ type: "direct", directKey: key });
      const saved = await this.convRepo.save(created);

      await this.ensureParticipants(saved.id, userA, userB);
      return saved;
    } catch (err: any) {
      // If another request created it first, the unique constraint triggers.
      // Postgres unique violation code is '23505'.
      if (err?.code === "23505") {
        const found = await this.convRepo.findOne({
          where: { type: "direct", directKey: key },
        });
        if (!found) throw err;
        await this.ensureParticipants(found.id, userA, userB);
        return found;
      }
      throw err;
    }
  }

  /**
   * Ensure both participants are present. Uses upsert semantics.
   */
  private async ensureParticipants(
    conversationId: string,
    userA: string,
    userB: string,
  ) {
    // ConversationParticipant has UNIQUE(conversationId, userId)
    // We'll try insert; if conflict, ignore.
    // TypeORM upsert is available in 0.3.x.
    await this.cpRepo.upsert(
      [
        { conversationId, userId: userA },
        { conversationId, userId: userB },
      ],
      ["conversationId", "userId"],
    );
  }
}
