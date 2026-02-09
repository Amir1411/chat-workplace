import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";

@Entity("messages")
@Index(["senderId", "clientMessageId"], { unique: true }) // DB-enforced idempotency
@Index(["conversationId", "createdAt"]) // hot path (postgres can use DESC via query)
export class Message {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ type: "uuid" })
  conversationId!: string;

  @Index()
  @Column({ type: "uuid" })
  senderId!: string;

  @Index()
  @Column({ type: "uuid" })
  receiverId!: string;

  @Column({ type: "text" })
  type!: "text";

  @Column({ type: "text" })
  body!: string;

  @Column({ type: "text" })
  status!: "sent" | "delivered" | "read";

  @Column({ type: "text" })
  clientMessageId!: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @Column({ type: "timestamptz", nullable: true })
  deliveredAt?: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  readAt?: Date | null;
}
