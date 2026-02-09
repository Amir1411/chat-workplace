/* eslint-disable @typescript-eslint/no-explicit-any */
/// <reference lib="webworker" />

import type { ConversationListRecord } from "../core/db/indexedDb";

type MsgIn =
  | { type: "SYNC_CONTACTS"; baseUrl: string; token: string; query?: string }
  | { type: "SYNC_CONVERSATION_LIST"; baseUrl: string; token: string }
  | {
      type: "SYNC_MESSAGES";
      baseUrl: string;
      token: string;
      conversationId: string;
      before?: string;
    };

type MsgOut =
  | { type: "CONTACTS_SYNCED"; contacts: any[] }
  | {
      type: "CONVERSATION_LIST_SYNCED";
      conversations: ConversationListRecord[];
    }
  | { type: "MESSAGES_SYNCED"; conversationId: string; messages: any[] }
  | { type: "ERROR"; message: string };

self.onmessage = async (event: MessageEvent<MsgIn>) => {
  try {
    const msg = event.data;

    if (msg.type === "SYNC_CONTACTS") {
      const query = msg.query?.trim()
        ? `?query=${encodeURIComponent(msg.query.trim())}`
        : "";

      const res = await fetch(`${msg.baseUrl}/chat/contacts${query}`, {
        headers: { authorization: `Bearer ${msg.token}` },
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      (self as any).postMessage({
        type: "CONTACTS_SYNCED",
        contacts: data.contacts,
      } satisfies MsgOut);
      return;
    }

    if (msg.type === "SYNC_CONVERSATION_LIST") {
      const res = await fetch(`${msg.baseUrl}/chat/conversations/with-users`, {
        headers: { authorization: `Bearer ${msg.token}` },
      });

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      (self as any).postMessage({
        type: "CONVERSATION_LIST_SYNCED",
        conversations: data.items,
      } satisfies MsgOut);
      return;
    }

    if (msg.type === "SYNC_MESSAGES") {
      const qs = new URLSearchParams();
      qs.set("limit", "50");
      if (msg.before) qs.set("before", msg.before);

      const res = await fetch(
        `${msg.baseUrl}/chat/conversations/${msg.conversationId}/messages?${qs.toString()}`,
        { headers: { authorization: `Bearer ${msg.token}` } },
      );

      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();

      (self as any).postMessage({
        type: "MESSAGES_SYNCED",
        conversationId: msg.conversationId,
        messages: data.messages,
      } satisfies MsgOut);
      return;
    }
  } catch (e: any) {
    (self as any).postMessage({
      type: "ERROR",
      message: e?.message ?? "worker_error",
    } satisfies MsgOut);
  }
};
