// src/core/db/indexedDb.ts
export const DB_NAME = "chat_app_db";
export const DB_VERSION = 1;

export type ContactRecord = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  lastSeenAt?: string | null;
  nameLower: string;
  emailLower: string;
};

export type UserLite = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  lastSeenAt?: string | null;
};

export type ConversationListRecord = {
  conversationId: string | null; // null for new conversations in UI state
  lastMessageId?: string | null;
  lastMessage?: string | null;
  lastMessageAtMs?: number | null;
  otherUser?: UserLite | null;
  updatedAtMs: number;
  unreadCount: number;
  lastReadMessageId?: string | null;
  lastReadAtMs?: number | null;
};

export type MessageStatus =
  | "pending"
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export type MessageRecord = {
  id: string; // server uuid OR temp "tmp:<clientMessageId>"
  conversationId: string;

  senderId: string;
  receiverId: string;

  body: string;
  status: MessageStatus;

  clientMessageId: string;

  createdAtMs: number;
  deliveredAtMs?: number | null;
  readAtMs?: number | null;
};

export type OutboxRecord = {
  clientMessageId: string;

  conversationId: string;
  toUserId: string;
  body: string;

  createdAtMs: number;

  attempts: number;
  nextAttemptAtMs: number;
  lastError?: string | null;
};

type StoreName = "contacts" | "conversation_list" | "messages" | "outbox";

let dbPromise: Promise<IDBDatabase> | null = null;

export function openChatDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = () => {
      const db = req.result;

      // v1: contacts
      if (!db.objectStoreNames.contains("contacts")) {
        const store = db.createObjectStore("contacts", { keyPath: "id" });
        store.createIndex("by_emailLower", "emailLower", { unique: false });
        store.createIndex("by_nameLower", "nameLower", { unique: false });
      }

      // v2: conversation_list
      if (!db.objectStoreNames.contains("conversation_list")) {
        const store = db.createObjectStore("conversation_list", {
          keyPath: "conversationId",
        });
        store.createIndex("by_lastMessageAtMs", "lastMessageAtMs", {
          unique: false,
        });
      }

      // v3: messages
      if (!db.objectStoreNames.contains("messages")) {
        const store = db.createObjectStore("messages", { keyPath: "id" });

        store.createIndex("by_conversationId", "conversationId", {
          unique: false,
        });

        // compound index [conversationId, createdAtMs]
        store.createIndex(
          "by_conv_createdAt",
          ["conversationId", "createdAtMs"],
          { unique: false },
        );

        // dedupe/reconcile helper
        store.createIndex("by_clientMessageId", "clientMessageId", {
          unique: false,
        });
      }

      // v4: outbox
      if (!db.objectStoreNames.contains("outbox")) {
        const store = db.createObjectStore("outbox", {
          keyPath: "clientMessageId",
        });
        store.createIndex("by_createdAt", "createdAtMs", { unique: false });
        store.createIndex("by_conversationId", "conversationId", {
          unique: false,
        });
      }

      // v5: outbox retry index (added even if outbox existed)
      // If store already exists, we can still create missing indexes in upgrades.
      if (db.objectStoreNames.contains("outbox")) {
        const tx = req.transaction!;
        const store = tx.objectStore("outbox");
        if (!store.indexNames.contains("by_nextAttemptAt")) {
          store.createIndex("by_nextAttemptAt", "nextAttemptAtMs", {
            unique: false,
          });
        }
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () =>
      console.warn("IndexedDB open blocked (close other tabs)");
  });

  return dbPromise;
}

export async function withStore<T>(
  storeName: StoreName,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await openChatDb();

  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);

    fn(store).then(resolve).catch(reject);

    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}

export function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
