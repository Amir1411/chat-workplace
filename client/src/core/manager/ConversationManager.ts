import {
  bumpUnread,
  getConversationList,
  upsertConversationList,
} from "../db/conversationListRepo";
import type { ConversationListRecord } from "../db/indexedDb";
import { authStore } from "../http/authStore";
import { getSocket } from "../socket/socketClient";
import { SyncWorkerClient } from "../worker/workerClient";

type ConversationEvent = {
  id: string;
  conversationId: string;
  fromUserId: string;
  body: string;
  createdAt: number;
};

export class ConversationManager {
  private conversations: ConversationListRecord[] = [];
  private worker: SyncWorkerClient | null = null;
  private isActive = true;
  private updateCallback: (conversations: ConversationListRecord[]) => void =
    () => {};

  constructor(
    updateCallback: (conversations: ConversationListRecord[]) => void,
  ) {
    this.updateCallback = updateCallback;
    this.initialize();
  }

  private async initialize() {
    // Load cached conversations
    await this.loadCachedConversations();

    // Setup worker
    this.setupWorker();

    // Setup socket listener
    this.setupSocketListener();

    // Setup conversation creation listener
    this.setupConversationCreationListener();

    // Initial sync if online - DEFER to next microtask
    queueMicrotask(() => {
      this.performInitialSync();
    });
  }

  private async loadCachedConversations() {
    if (!this.isActive) return;

    try {
      const cached = await getConversationList();
      this.conversations = cached;
      this.updateCallback(this.conversations);
    } catch (e) {
      console.error("Failed to load conversations:", e);
    }
  }

  private setupWorker() {
    if (!this.isActive) return;

    this.worker = new SyncWorkerClient();

    this.worker.onMessage(async (msg) => {
      if (!this.isActive) return;

      if (msg.type === "CONVERSATION_LIST_SYNCED") {
        await upsertConversationList(msg.conversations);
        await this.refreshConversations();
      }
    });
  }

  private setupSocketListener() {
    if (!this.isActive) return;

    const socket = getSocket();
    const currentUserId = authStore.get()?.user.id;

    const handleNewMessage = async (evt: ConversationEvent) => {
      if (
        !this.isActive ||
        !currentUserId ||
        evt.fromUserId === currentUserId
      ) {
        return;
      }

      try {
        const activeConvId = window.__activeConversationId;

        // Update conversation metadata
        await upsertConversationList([
          {
            conversationId: evt.conversationId,
            lastMessageId: evt.id,
            lastMessage: evt.body,
            lastMessageAtMs: new Date(evt.createdAt).getTime(),
          },
        ]);

        // Increment unread if conversation is not active
        if (activeConvId !== evt.conversationId) {
          await bumpUnread(evt.conversationId);
        }

        // Refresh conversations to get proper user info from server
        await this.refreshConversations();

        // Also force a sync to get updated conversation data from server
        if (this.worker) {
          this.worker.syncConversationList();
        }
      } catch (e) {
        console.error("Failed to handle new message:", e);
      }
    };

    socket.on("message:new", handleNewMessage);

    // Store cleanup function
    this.cleanup = () => {
      socket.off("message:new", handleNewMessage);
    };
  }

  private setupConversationCreationListener() {
    if (!this.isActive) return;

    const handleConversationCreated = async () => {
      if (!this.isActive) return;

      try {
        // Refresh the conversations list to include the new conversation
        await this.refresh();
      } catch (e) {
        console.error("Failed to handle conversation creation:", e);
      }
    };

    window.addEventListener("conversation:created", handleConversationCreated);

    // Add to cleanup
    const originalCleanup = this.cleanup;
    this.cleanup = () => {
      window.removeEventListener(
        "conversation:created",
        handleConversationCreated,
      );
      if (originalCleanup) originalCleanup();
    };
  }

  private cleanup: (() => void) | null = null;

  private performInitialSync() {
    if (!this.isActive || !navigator.onLine || !this.worker) {
      return;
    }

    try {
      this.worker.syncConversationList();
    } catch (e) {
      console.error("Initial sync failed:", e);
    }
  }

  private async refreshConversations() {
    if (!this.isActive) return;

    try {
      const fresh = await getConversationList();
      this.conversations = fresh;
      this.updateCallback(this.conversations);
    } catch (e) {
      console.error("Failed to refresh conversations:", e);
    }
  }

  // Public method to manually refresh
  async refresh() {
    if (!this.isActive || !this.worker) return;

    if (navigator.onLine) {
      try {
        this.worker.syncConversationList();
      } catch (e) {
        console.error("Manual refresh failed:", e);
      }
    } else {
      await this.refreshConversations();
    }
  }

  // Clean shutdown
  destroy() {
    this.isActive = false;

    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }

    if (this.cleanup) {
      this.cleanup();
      this.cleanup = null;
    }
  }
}
