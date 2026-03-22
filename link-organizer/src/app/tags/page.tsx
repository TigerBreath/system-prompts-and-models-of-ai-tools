"use client";

import { useState, useEffect } from "react";

interface Tag {
  id: string;
  name: string;
  color: string;
}

const TAG_COLORS = [
  "#6366f1",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#84cc16",
  "#f97316",
];

export default function TagsPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(TAG_COLORS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");

  useEffect(() => {
    fetchTags();
  }, []);

  async function fetchTags() {
    const res = await fetch("/api/tags");
    setTags(await res.json());
  }

  async function createTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    await fetch("/api/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), color: newColor }),
    });

    setNewName("");
    setNewColor(TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)]);
    fetchTags();
  }

  async function updateTag(id: string) {
    await fetch(`/api/tags/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, color: editColor }),
    });
    setEditingId(null);
    fetchTags();
  }

  async function deleteTag(id: string) {
    if (!confirm("Delete this tag? It will be removed from all links.")) return;
    await fetch(`/api/tags/${id}`, { method: "DELETE" });
    fetchTags();
  }

  function startEdit(tag: Tag) {
    setEditingId(tag.id);
    setEditName(tag.name);
    setEditColor(tag.color);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Tags</h1>

      {/* Create tag form */}
      <form
        onSubmit={createTag}
        className="flex items-center gap-3 mb-8 p-4 bg-surface rounded-lg border border-border"
      >
        <div className="flex gap-1">
          {TAG_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setNewColor(color)}
              className={`w-6 h-6 rounded-full transition-transform ${
                newColor === color ? "scale-125 ring-2 ring-offset-1 ring-gray-400" : ""
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Tag name"
          className="flex-1 px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
        <button
          type="submit"
          className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-hover"
        >
          Create
        </button>
      </form>

      {/* Tag list */}
      {tags.length === 0 ? (
        <div className="text-center py-12 bg-surface rounded-lg border border-border">
          <p className="text-muted">No tags yet. Create one above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-surface-hover"
            >
              {editingId === tag.id ? (
                <>
                  <div className="flex gap-1">
                    {TAG_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setEditColor(color)}
                        className={`w-5 h-5 rounded-full transition-transform ${
                          editColor === color
                            ? "scale-125 ring-2 ring-offset-1 ring-gray-400"
                            : ""
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-2 py-1 border border-border rounded text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") updateTag(tag.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                  />
                  <button
                    onClick={() => updateTag(tag.id)}
                    className="text-sm text-primary hover:text-primary-hover"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-sm text-muted"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="flex-1 text-sm font-medium">{tag.name}</span>
                  <button
                    onClick={() => startEdit(tag)}
                    className="text-sm text-muted hover:text-gray-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteTag(tag.id)}
                    className="text-sm text-red-400 hover:text-red-600"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
