import {
  type MessageRecord,
  type MessageStatus,
  withStore,
  reqToPromise,
} from "./indexedDb";

export type MessageDTO = {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  type?: "text";
  body: string;
  status: MessageStatus;
  clientMessageId: string;
  createdAt: string; // ISO
  deliveredAt?: string | null;
  readAt?: string | null;
};

function toRecord(m: MessageDTO): MessageRecord {
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    receiverId: m.receiverId,
    body: m.body,
    status: m.status,
    clientMessageId: m.clientMessageId,
    createdAtMs: Date.parse(m.createdAt),
    deliveredAtMs: m.deliveredAt ? Date.parse(m.deliveredAt) : null,
    readAtMs: m.readAt ? Date.parse(m.readAt) : null,
  };
}

function fromRecord(r: MessageRecord): MessageDTO {
  return {
    id: r.id,
    conversationId: r.conversationId,
    senderId: r.senderId,
    receiverId: r.receiverId,
    body: r.body,
    status: r.status,
    clientMessageId: r.clientMessageId,
    createdAt: new Date(r.createdAtMs).toISOString(),
    deliveredAt: r.deliveredAtMs
      ? new Date(r.deliveredAtMs).toISOString()
      : null,
    readAt: r.readAtMs ? new Date(r.readAtMs).toISOString() : null,
  };
}

export async function upsertMessages(list: MessageDTO[]): Promise<void> {
  if (!list.length) return;

  await withStore("messages", "readwrite", async (store) => {
    for (const m of list) store.put(toRecord(m));
    return Promise.resolve();
  });
}

export async function getMessageById(
  messageId: string,
): Promise<MessageDTO | null> {
  if (!messageId) return null;

  return withStore("messages", "readonly", async (store) => {
    const req = store.get(messageId) as IDBRequest<MessageRecord | undefined>;
    const record = await reqToPromise(req);

    if (!record) return null;

    return {
      id: record.id,
      conversationId: record.conversationId,
      senderId: record.senderId,
      receiverId: record.receiverId,
      body: record.body,
      status: record.status,
      clientMessageId: record.clientMessageId,
      createdAt: new Date(record.createdAtMs).toISOString(),
      deliveredAt: record.deliveredAtMs
        ? new Date(record.deliveredAtMs).toISOString()
        : null,
      readAt: record.readAtMs ? new Date(record.readAtMs).toISOString() : null,
    };
  });
}

export async function getMessagesPage(
  conversationId: string,
  limit = 50,
  beforeMs?: number,
): Promise<MessageDTO[]> {
  // Guard against null/undefined conversationId
  if (
    !conversationId ||
    conversationId === "null" ||
    conversationId === "undefined"
  ) {
    console.warn(
      "getMessagesPage called with invalid conversationId:",
      conversationId,
    );
    return [];
  }

  return withStore("messages", "readonly", async (store) => {
    const index = store.index("by_conv_createdAt");

    const upper = beforeMs != null ? beforeMs - 1 : Number.POSITIVE_INFINITY;

    const range = IDBKeyRange.bound(
      [conversationId, Number.NEGATIVE_INFINITY],
      [conversationId, upper],
    );

    const results: MessageRecord[] = [];
    const req = index.openCursor(range, "prev"); // newest -> older

    await new Promise<void>((resolve, reject) => {
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor || results.length >= limit) return resolve();
        results.push(cursor.value as MessageRecord);
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
    });

    results.reverse();
    return results.map(fromRecord);
  });
}

export async function patchMessageById(
  id: string,
  patch: Partial<MessageRecord>,
): Promise<void> {
  await withStore("messages", "readwrite", async (store) => {
    const existing = await reqToPromise(
      store.get(id) as IDBRequest<MessageRecord | undefined>,
    );
    if (!existing) return;
    store.put({ ...existing, ...patch });
    return Promise.resolve();
  });
}

export async function findMessageByClientMessageId(
  clientMessageId: string,
): Promise<MessageRecord | null> {
  return withStore("messages", "readonly", async (store) => {
    const index = store.index("by_clientMessageId");
    const existing = await reqToPromise(
      index.get(clientMessageId) as IDBRequest<MessageRecord | undefined>,
    );
    return existing ?? null;
  });
}

/**
 * Replace temp message (id = "tmp:<clientMessageId>") with server message id.
 * Uses by_clientMessageId index so it also handles the case where temp id isn't present.
 */
export async function replaceTempWithServerMessage(args: {
  clientMessageId: string;
  serverId: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  body: string;
  createdAtMs: number;
}): Promise<void> {
  await withStore("messages", "readwrite", async (store) => {
    const index = store.index("by_clientMessageId");
    const existing = await reqToPromise(
      index.get(args.clientMessageId) as IDBRequest<MessageRecord | undefined>,
    );

    // remove temp if it exists
    if (existing?.id) {
      store.delete(existing.id);
    }

    // insert authoritative server record
    store.put({
      id: args.serverId,
      conversationId: args.conversationId,
      senderId: args.senderId,
      receiverId: args.receiverId,
      body: args.body,
      status: "sent",
      clientMessageId: args.clientMessageId,
      createdAtMs: args.createdAtMs,
      deliveredAtMs: null,
      readAtMs: null,
    } satisfies MessageRecord);

    return Promise.resolve();
  });
}
