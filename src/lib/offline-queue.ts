export interface QueuedTransaction {
  clientTxnId: string;
  createdAt: string;
  payload: Record<string, unknown>;
  attempts: number;
  lastError?: string;
}

const STORAGE_KEY = "umkm_smart_offline_pos_queue_v1";

export function readOfflineQueue(): QueuedTransaction[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as QueuedTransaction[]) : [];
  } catch {
    return [];
  }
}

export function writeOfflineQueue(items: QueuedTransaction[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function enqueueOfflineTransaction(payload: Record<string, unknown>): QueuedTransaction {
  const clientTxnId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `off-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const entry: QueuedTransaction = {
    clientTxnId,
    createdAt: new Date().toISOString(),
    payload: { ...payload, clientTxnId },
    attempts: 0,
  };
  const queue = readOfflineQueue();
  queue.push(entry);
  writeOfflineQueue(queue);
  return entry;
}

export async function flushOfflineQueue(): Promise<{ synced: number; failed: number }> {
  const queue = readOfflineQueue();
  if (queue.length === 0) return { synced: 0, failed: 0 };

  const remaining: QueuedTransaction[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction: item.payload }),
      });

      if (res.ok || res.status === 409) {
        // 409 = duplikat idempotency key yang sudah tersimpan di server
        synced += 1;
      } else {
        const body = await res.json().catch(() => ({}));
        remaining.push({
          ...item,
          attempts: item.attempts + 1,
          lastError: body.error || `HTTP ${res.status}`,
        });
      }
    } catch (err) {
      remaining.push({
        ...item,
        attempts: item.attempts + 1,
        lastError: err instanceof Error ? err.message : "Koneksi terputus",
      });
    }
  }

  writeOfflineQueue(remaining);
  return { synced, failed: remaining.length };
}
