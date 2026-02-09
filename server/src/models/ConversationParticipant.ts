import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";

@Entity("conversation_participants")
@Index(["conversationId", "userId"], { unique: true })
@Index(["userId"]) // list conversations for user
export class ConversationParticipant {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ type: "uuid" })
  conversationId!: string;

  @Column({ type: "uuid" })
  userId!: string;

  @Column({ type: "boolean", default: false })
  isMuted!: boolean;

  @Column({ type: "boolean", default: false })
  isArchived!: boolean;

  @Column({ type: "uuid", nullable: true })
  lastReadMessageId?: string | null;

  @Column({ type: "timestamptz", nullable: true })
  lastReadAt?: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  joinedAt!: Date;
}
