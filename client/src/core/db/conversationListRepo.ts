// src/core/db/conversationListRepo.ts
import {
  withStore,
  reqToPromise,
  type ConversationListRecord,
} from "./indexedDb";

export async function getConversationList(): Promise<ConversationListRecord[]> {
  return withStore("conversation_list", "readonly", async (store) => {
    const req = store.getAll() as IDBRequest<ConversationListRecord[]>;
    const items = (await reqToPromise(req)) ?? [];
    items.sort((a, b) => (b.lastMessageAtMs ?? 0) - (a.lastMessageAtMs ?? 0));

    return items.map((x) => ({
      ...x,
      unreadCount: x.unreadCount ?? 0,
      updatedAtMs: x.updatedAtMs ?? Date.now(),
    }));
  });
}

export async function upsertConversationList(
  conversations: Partial<ConversationListRecord>[],
) {
  await withStore("conversation_list", "readwrite", async (store) => {
    for (const item of conversations) {
      const existing = await reqToPromise(
        store.get(item.conversationId!) as IDBRequest<
          ConversationListRecord | undefined
        >,
      );

      const merged: ConversationListRecord = {
        conversationId: item.conversationId!,
        lastMessageId: item.lastMessageId ?? existing?.lastMessageId ?? null,
        lastMessage: item.lastMessage ?? existing?.lastMessage ?? null,
        lastMessageAtMs:
          item.lastMessageAtMs ?? existing?.lastMessageAtMs ?? null,
        otherUser: item.otherUser ?? existing?.otherUser ?? null,

        unreadCount: item.unreadCount ?? existing?.unreadCount ?? 0,
        lastReadMessageId:
          item.lastReadMessageId ?? existing?.lastReadMessageId ?? null,
        lastReadAtMs: item.lastReadAtMs ?? existing?.lastReadAtMs ?? null,

        updatedAtMs: Date.now(),
      };

      store.put(merged);
    }
    return Promise.resolve();
  });
}

export async function bumpUnread(conversationId: string) {
  await withStore("conversation_list", "readwrite", async (store) => {
    const existing = await reqToPromise(
      store.get(conversationId) as IDBRequest<
        ConversationListRecord | undefined
      >,
    );

    const next: ConversationListRecord = {
      conversationId,
      lastMessageId: existing?.lastMessageId ?? null,
      lastMessageAtMs: existing?.lastMessageAtMs ?? null,
      otherUser: existing?.otherUser ?? null,

      unreadCount: (existing?.unreadCount ?? 0) + 1,
      lastReadMessageId: existing?.lastReadMessageId ?? null,
      lastReadAtMs: existing?.lastReadAtMs ?? null,

      updatedAtMs: Date.now(),
    };

    store.put(next);
    return Promise.resolve();
  });
}

export async function clearUnread(args: {
  conversationId: string;
  lastReadMessageId?: string | null;
  lastReadAtMs?: number | null;
}) {
  await withStore("conversation_list", "readwrite", async (store) => {
    const existing = await reqToPromise(
      store.get(args.conversationId) as IDBRequest<
        ConversationListRecord | undefined
      >,
    );

    const next: ConversationListRecord = {
      conversationId: args.conversationId,
      lastMessageId: existing?.lastMessageId ?? null,
      lastMessageAtMs: existing?.lastMessageAtMs ?? null,
      otherUser: existing?.otherUser ?? null,

      unreadCount: 0,
      lastReadMessageId:
        args.lastReadMessageId ?? existing?.lastReadMessageId ?? null,
      lastReadAtMs: args.lastReadAtMs ?? existing?.lastReadAtMs ?? null,

      updatedAtMs: Date.now(),
    };

    store.put(next);
    return Promise.resolve();
  });
}
