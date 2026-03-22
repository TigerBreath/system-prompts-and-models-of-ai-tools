"use client";

import { useState } from "react";

export default function SyncButton() {
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setResult(null);

    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        setResult(`Error: ${data.error}`);
      } else {
        setResult(`Synced! ${data.imported} new links from ${data.processed} emails`);
        // Reload to show new links
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch {
      setResult("Sync failed. Try again.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleSync}
        disabled={syncing}
        className="w-full px-3 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
        style={{ background: syncing ? "var(--text-secondary)" : "var(--primary)" }}
      >
        {syncing ? "Syncing Gmail..." : "Sync Gmail"}
      </button>
      {result && (
        <p className="text-xs mt-1 px-1" style={{ color: "var(--text-secondary)" }}>
          {result}
        </p>
      )}
    </div>
  );
}
