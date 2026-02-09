import { withStore, reqToPromise } from "./indexedDb";
import type { OutboxRecord } from "./indexedDb";

export async function enqueueOutbox(item: OutboxRecord): Promise<void> {
  await withStore("outbox", "readwrite", async (store) => {
    store.put(item);
    return Promise.resolve();
  });
}

/**
 * Returns items whose nextAttemptAtMs <= now (ready to retry).
 * Uses by_nextAttemptAt index for efficiency.
 */
export async function getReadyOutboxBatch(
  limit = 10,
  nowMs = Date.now(),
): Promise<OutboxRecord[]> {
  return withStore("outbox", "readonly", async (store) => {
    const index = store.index("by_nextAttemptAt");
    const range = IDBKeyRange.upperBound(nowMs);

    const results: OutboxRecord[] = [];
    const req = index.openCursor(range, "next"); // earliest eligible first

    await new Promise<void>((resolve, reject) => {
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor || results.length >= limit) return resolve();
        results.push(cursor.value as OutboxRecord);
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
    });

    return results;
  });
}

export async function patchOutbox(
  clientMessageId: string,
  patch: Partial<OutboxRecord>,
): Promise<void> {
  await withStore("outbox", "readwrite", async (store) => {
    const existing = await reqToPromise(
      store.get(clientMessageId) as IDBRequest<OutboxRecord | undefined>,
    );
    if (!existing) return;

    store.put({ ...existing, ...patch });
    return Promise.resolve();
  });
}

export async function removeOutbox(clientMessageId: string): Promise<void> {
  await withStore("outbox", "readwrite", async (store) => {
    store.delete(clientMessageId);
    return Promise.resolve();
  });
}
