"use client";

import { useEffect, useState } from "react";

interface Tag {
  id: string;
  name: string;
  color: string;
}

export default function TagSelector({
  linkId,
  currentTags,
  onUpdate,
}: {
  linkId: string;
  currentTags: Tag[];
  onUpdate: () => void;
}) {
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [selected, setSelected] = useState<string[]>(
    currentTags.map((t) => t.id)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setAllTags(d.tags || []));
  }, []);

  useEffect(() => {
    setSelected(currentTags.map((t) => t.id));
  }, [currentTags]);

  async function save(newSelected: string[]) {
    setSaving(true);
    await fetch(`/api/links/${linkId}/tags`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tagIds: newSelected }),
    });
    setSaving(false);
    onUpdate();
  }

  function toggle(tagId: string) {
    const newSelected = selected.includes(tagId)
      ? selected.filter((id) => id !== tagId)
      : [...selected, tagId];
    setSelected(newSelected);
    save(newSelected);
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {allTags.map((tag) => (
        <button
          key={tag.id}
          onClick={() => toggle(tag.id)}
          disabled={saving}
          className="px-2.5 py-1 rounded-full text-xs font-medium transition-all"
          style={{
            background: selected.includes(tag.id) ? tag.color : `${tag.color}20`,
            color: selected.includes(tag.id) ? "white" : tag.color,
            border: `1px solid ${tag.color}60`,
            opacity: saving ? 0.5 : 1,
          }}
        >
          {tag.name}
        </button>
      ))}
    </div>
  );
}
