/* eslint-disable @typescript-eslint/no-explicit-any */
import { env } from "../../config/env";
import { authStore } from "../http/authStore";
import SyncWorker from "../../workers/sync.worker.ts?worker";
import type { ConversationListRecord } from "../db/indexedDb";

type ContactsSynced = { type: "CONTACTS_SYNCED"; contacts: any[] };
type ConversationListSynced = {
  type: "CONVERSATION_LIST_SYNCED";
  conversations: ConversationListRecord[];
};
type MessagesSynced = {
  type: "MESSAGES_SYNCED";
  conversationId: string;
  messages: any[];
};

type WorkerError = { type: "ERROR"; message: string };

export class SyncWorkerClient {
  private worker = new SyncWorker();
  private isTerminated = false;

  constructor() {
    // Add error handling for worker
    this.worker.addEventListener("error", (error) => {
      console.error("Worker error:", error);
    });

    // Add message error handling
    this.worker.addEventListener("messageerror", (error) => {
      console.error("Worker message error:", error);
    });
  }

  onMessage(
    cb: (
      msg:
        | ContactsSynced
        | ConversationListSynced
        | MessagesSynced
        | WorkerError,
    ) => void,
  ) {
    this.worker.onmessage = (e) => cb(e.data);
  }

  private requireToken() {
    const session = authStore.get();
    if (!session?.token) throw new Error("Not authenticated");
    return session.token;
  }

  syncContacts(query?: string) {
    if (this.isTerminated) {
      console.warn("Cannot sync contacts: worker is terminated");
      return;
    }
    const token = this.requireToken();
    this.worker.postMessage({
      type: "SYNC_CONTACTS",
      baseUrl: env.API_BASE_URL,
      token,
      query,
    });
  }

  syncConversationList() {
    if (this.isTerminated) {
      console.warn("Cannot sync conversation list: worker is terminated");
      return;
    }
    const token = this.requireToken();
    this.worker.postMessage({
      type: "SYNC_CONVERSATION_LIST",
      baseUrl: env.API_BASE_URL,
      token,
    });
  }

  syncMessages(conversationId: string, before?: string) {
    if (this.isTerminated) {
      console.warn("Cannot sync messages: worker is terminated");
      return;
    }
    const token = this.requireToken();
    this.worker.postMessage({
      type: "SYNC_MESSAGES",
      baseUrl: env.API_BASE_URL,
      token,
      conversationId,
      before,
    });
  }

  terminate() {
    if (this.worker && !this.isTerminated) {
      this.worker.terminate();
      this.isTerminated = true;
      // Clear reference to prevent accidental usage
      this.worker = null as any;
    }
  }
}
