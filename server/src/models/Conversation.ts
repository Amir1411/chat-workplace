import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";

export type ConversationType = "direct";

@Entity("conversations")
export class Conversation {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ type: "text" })
  type!: ConversationType;

  // Enforce uniqueness for direct chats
  @Index({ unique: true })
  @Column({ type: "text", nullable: true })
  directKey?: string | null;

  @Column({ type: "uuid", nullable: true })
  lastMessageId?: string | null;

  @Column({ type: "text", nullable: true })
  lastMessage?: string | null;

  @Column({ type: "timestamptz", nullable: true })
  lastMessageAt?: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
