"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";

interface TagWithCount {
  id: string;
  name: string;
  color: string;
  linkCount: number;
}

const PRESET_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f97316", "#eab308", "#22c55e", "#06b6d4",
  "#3b82f6", "#64748b",
];

export default function TagsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tags, setTags] = useState<TagWithCount[]>([]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(PRESET_COLORS[0]);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");

  const loadTags = useCallback(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setTags(d.tags || []));
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (session) loadTags();
  }, [session, status, router, loadTags]);

  async function createTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), color: newColor }),
    });

    setNewName("");
    loadTags();
  }

  async function updateTag(id: string) {
    await fetch(`/api/tags/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName.trim(), color: editColor }),
    });
    setEditId(null);
    loadTags();
  }

  async function deleteTag(id: string) {
    if (!confirm("Delete this tag? Links won't be deleted.")) return;
    await fetch(`/api/tags/${id}`, { method: "DELETE" });
    loadTags();
  }

  if (status === "loading") return <p style={{ color: "var(--text-secondary)" }}>Loading...</p>;
  if (!session) return null;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Manage Tags</h1>

      {/* Create new tag */}
      <form
        onSubmit={createTag}
        className="flex gap-2 mb-8 p-4 rounded-xl border"
        style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}
      >
        <input
          type="text"
          placeholder="New tag name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none"
          style={{
            background: "var(--bg)",
            borderColor: "var(--border)",
            color: "var(--text)",
          }}
        />
        <div className="flex gap-1 items-center">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setNewColor(c)}
              className="w-6 h-6 rounded-full transition-transform"
              style={{
                background: c,
                transform: newColor === c ? "scale(1.3)" : "scale(1)",
                border: newColor === c ? "2px solid white" : "none",
                boxShadow: newColor === c ? `0 0 0 2px ${c}` : "none",
              }}
            />
          ))}
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: "var(--primary)" }}
        >
          Create
        </button>
      </form>

      {/* Tag list */}
      <div className="space-y-2">
        {tags.map((tag) => (
          <div
            key={tag.id}
            className="flex items-center gap-3 p-3 rounded-xl border"
            style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}
          >
            {editId === tag.id ? (
              <>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 px-2 py-1 rounded border text-sm outline-none"
                  style={{
                    background: "var(--bg)",
                    borderColor: "var(--border)",
                    color: "var(--text)",
                  }}
                  autoFocus
                />
                <div className="flex gap-1">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEditColor(c)}
                      className="w-5 h-5 rounded-full"
                      style={{
                        background: c,
                        transform: editColor === c ? "scale(1.3)" : "scale(1)",
                        border: editColor === c ? "2px solid white" : "none",
                        boxShadow: editColor === c ? `0 0 0 1px ${c}` : "none",
                      }}
                    />
                  ))}
                </div>
                <button
                  onClick={() => updateTag(tag.id)}
                  className="text-xs px-2 py-1 rounded font-medium"
                  style={{ color: "var(--primary)" }}
                >
                  Save
                </button>
                <button
                  onClick={() => setEditId(null)}
                  className="text-xs px-2 py-1 rounded"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ background: tag.color }}
                />
                <span className="flex-1 text-sm font-medium">{tag.name}</span>
                <span
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {tag.linkCount} link{tag.linkCount !== 1 ? "s" : ""}
                </span>
                <button
                  onClick={() => {
                    setEditId(tag.id);
                    setEditName(tag.name);
                    setEditColor(tag.color);
                  }}
                  className="text-xs px-2 py-1 rounded"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteTag(tag.id)}
                  className="text-xs px-2 py-1 rounded"
                  style={{ color: "var(--danger)" }}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        ))}

        {tags.length === 0 && (
          <p className="text-center py-8" style={{ color: "var(--text-secondary)" }}>
            No tags yet. Create one above!
          </p>
        )}
      </div>
    </div>
  );
}
