import { DataSource } from "typeorm";
import { User } from "../models/User";
import { Conversation } from "../models/Conversation";
import { ConversationParticipant } from "../models/ConversationParticipant";
import { Message } from "../models/Message";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL missing");

export const AppDataSource = new DataSource({
  type: "postgres",
  url: DATABASE_URL,
  entities: [User, Conversation, ConversationParticipant, Message],
  synchronize: true,
  migrationsRun: false,
  migrations: ["dist/migrations/*.js"],
  logging: false,
});

export async function initDb() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log("DB initialized");
  }
}
