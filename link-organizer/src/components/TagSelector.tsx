"use client";

import { useState, useEffect } from "react";
import { TagBadge } from "./TagBadge";

interface Tag {
  id: string;
  name: string;
  color: string;
}

export function TagSelector({
  selectedTagIds,
  onChange,
}: {
  selectedTagIds: string[];
  onChange: (tagIds: string[]) => void;
}) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then(setTags);
  }, []);

  const selectedTags = tags.filter((t) => selectedTagIds.includes(t.id));
  const availableTags = tags.filter((t) => !selectedTagIds.includes(t.id));

  return (
    <div className="relative">
      <div className="flex flex-wrap gap-1 min-h-[36px] p-2 border border-border rounded-lg bg-white">
        {selectedTags.map((tag) => (
          <TagBadge
            key={tag.id}
            tag={tag}
            onRemove={() =>
              onChange(selectedTagIds.filter((id) => id !== tag.id))
            }
          />
        ))}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="text-xs text-muted hover:text-gray-700 px-1"
        >
          + Add tag
        </button>
      </div>

      {open && availableTags.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-border rounded-lg shadow-lg max-h-40 overflow-y-auto">
          {availableTags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => {
                onChange([...selectedTagIds, tag.id]);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-surface-hover flex items-center gap-2"
            >
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: tag.color }}
              />
              {tag.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
