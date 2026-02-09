/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSocket } from "../socket/socketClient";
import { authStore } from "../http/authStore";
import {
  getReadyOutboxBatch,
  patchOutbox,
  removeOutbox,
} from "../db/outboxRepo";
import {
  patchMessageById,
  replaceTempWithServerMessage,
} from "../db/messagesRepo";
import { upsertConversationList } from "../db/conversationListRepo";
import type { OutboxRecord } from "../db/indexedDb";

const MAX_ATTEMPTS = 8;

function backoffMs(attempts: number) {
  // exponential backoff (0.5s, 1s, 2s...) capped at 30s, with small jitter
  const base = Math.min(30_000, 500 * Math.pow(2, attempts));
  const jitter = Math.floor(Math.random() * 250);
  return base + jitter;
}

function notifyMessagesChanged(conversationId: string) {
  window.dispatchEvent(
    new CustomEvent("messages:changed", { detail: { conversationId } }),
  );
}

class OutboxManager {
  private running = false;
  private timer: number | null = null;
  private inFlight = new Set<string>();
  private draining = false;

  start() {
    if (this.running) return;
    this.running = true;

    // initial drain
    this.kick();

    // periodic drain while app open
    this.timer = window.setInterval(() => {
      if (!navigator.onLine) return;
      this.kick();
    }, 4000);

    window.addEventListener("online", this.kick);
  }

  stop() {
    this.running = false;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    window.removeEventListener("online", this.kick);
  }

  kick = async () => {
    if (!this.running) return;
    if (!navigator.onLine) return;
    if (this.draining) return;

    this.draining = true;
    try {
      const batch = await getReadyOutboxBatch(10, Date.now());
      for (const item of batch) {
        if (this.inFlight.has(item.clientMessageId)) continue;
        this.inFlight.add(item.clientMessageId);

        this.sendOne(item)
          .catch(() => {})
          .finally(() => this.inFlight.delete(item.clientMessageId));
      }
    } finally {
      this.draining = false;
    }
  };

  private async sendOne(item: OutboxRecord) {
    const session = authStore.get();
    if (!session?.token) return;

    // Update optimistic UI to show "sending"
    await patchMessageById(`tmp:${item.clientMessageId}`, {
      status: "sending",
    } as any);
    notifyMessagesChanged(item.conversationId);

    const socket = getSocket();

    await new Promise<void>((resolve) => {
      // Build message payload, omitting conversationId for new conversations
      const messagePayload: any = {
        toUserId: item.toUserId,
        body: item.body,
        clientMessageId: item.clientMessageId,
      };

      // Only include conversationId if it's a real UUID (not temp)
      if (item.conversationId && !item.conversationId.startsWith("temp-")) {
        messagePayload.conversationId = item.conversationId;
      }

      socket.emit("message:send", messagePayload, async (ack: any) => {
        try {
          if (!ack?.ok) {
            throw new Error(`Backend error: ${JSON.stringify(ack.error)}`);
          }

          await replaceTempWithServerMessage({
            clientMessageId: item.clientMessageId,
            serverId: ack.messageId,
            conversationId: ack.conversationId,
            senderId: session.user.id,
            receiverId: item.toUserId,
            body: item.body,
            createdAtMs: Date.parse(ack.createdAt),
          });

          await removeOutbox(item.clientMessageId);

          // Update conversation list with the new message
          await upsertConversationList([
            {
              conversationId: ack.conversationId,
              lastMessageId: ack.messageId,
              lastMessage: item.body,
              lastMessageAtMs: Date.parse(ack.createdAt),
              otherUser: {
                id: item.toUserId,
                name: "", // Will be filled by existing data
                email: "", // Will be filled by existing data
              },
              unreadCount: 0, // For sender, the message is already read
            },
          ]);

          // If the server returned a different conversation ID, it means a new conversation was created
          if (item.conversationId !== ack.conversationId) {
            window.dispatchEvent(
              new CustomEvent("conversation:created", {
                detail: {
                  tempConversationId: item.conversationId,
                  realConversationId: ack.conversationId,
                  participantId: item.toUserId,
                },
              }),
            );
          }

          notifyMessagesChanged(ack.conversationId);
        } catch (e: any) {
          const attempts = (item.attempts ?? 0) + 1;

          if (attempts >= MAX_ATTEMPTS) {
            await patchMessageById(`tmp:${item.clientMessageId}`, {
              status: "failed",
            } as any);
            await removeOutbox(item.clientMessageId);
            notifyMessagesChanged(item.conversationId);
          } else {
            await patchOutbox(item.clientMessageId, {
              attempts,
              nextAttemptAtMs: Date.now() + backoffMs(attempts),
              lastError: e?.message ?? "send_failed",
            });

            // show queued again
            await patchMessageById(`tmp:${item.clientMessageId}`, {
              status: "pending",
            } as any);
            notifyMessagesChanged(item.conversationId);
          }
        } finally {
          resolve();
        }
      });
    });
  }
}

export const outboxManager = new OutboxManager();
