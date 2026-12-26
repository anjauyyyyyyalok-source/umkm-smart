"use client";

import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { flushOfflineQueue, readOfflineQueue } from "@/lib/offline-queue";

export function OfflineBanner() {
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshQueue = () => setPendingCount(readOfflineQueue().length);

  const doSync = async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    try {
      await flushOfflineQueue();
      refreshQueue();
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    setOnline(navigator.onLine);
    refreshQueue();

    const onOnline = () => {
      setOnline(true);
      doSync();
    };
    const onOffline = () => setOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const interval = setInterval(refreshQueue, 5000);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      clearInterval(interval);
    };
  }, []);

  if (online && pendingCount === 0) return null;

  return (
    <div className="no-print mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#F4B740]/40 bg-[#F4B740]/15 px-4 py-2.5 text-xs font-medium text-amber-900 backdrop-blur-xl dark:text-amber-200 md:mx-6">
      <div className="flex items-center gap-2">
        <CloudOff className="h-4 w-4 shrink-0 text-[#F4B740]" />
        <span>
          {!online
            ? "Mode offline aktif — transaksi kasir disimpan lokal & disinkronkan otomatis."
            : `${pendingCount} transaksi offline menunggu sinkronisasi ke server.`}
        </span>
      </div>
      {online && pendingCount > 0 && (
        <button
          onClick={doSync}
          disabled={syncing}
          className="inline-flex items-center gap-1 rounded-xl bg-[#F4B740] px-3 py-1 text-[11px] font-semibold text-white transition hover:brightness-95 disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Menyinkronkan..." : "Sinkronkan"}
        </button>
      )}
    </div>
  );
}
