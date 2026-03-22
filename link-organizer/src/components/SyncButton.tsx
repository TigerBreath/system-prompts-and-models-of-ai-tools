"use client";

import { useState } from "react";

export function SyncButton() {
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setResult(null);

    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();

      if (res.ok) {
        setResult(`Imported ${data.imported} links`);
        // Reload page to show new links
        window.location.reload();
      } else {
        setResult(data.error || "Sync failed");
      }
    } catch {
      setResult("Network error");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleSync}
        disabled={syncing}
        className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg bg-primary text-white hover:bg-primary-hover disabled:opacity-50 transition-colors"
      >
        <svg
          className={`w-5 h-5 ${syncing ? "animate-spin" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        {syncing ? "Syncing Gmail..." : "Sync Gmail"}
      </button>
      {result && (
        <p className="mt-1 px-3 text-xs text-muted">{result}</p>
      )}
    </div>
  );
}
