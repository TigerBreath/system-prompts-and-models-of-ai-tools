"use client";

import { useState, useEffect, useCallback } from "react";
import { LinkCard } from "@/components/LinkCard";
import { SearchBar } from "@/components/SearchBar";
import { AddLinkDialog } from "@/components/AddLinkDialog";

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface LinkData {
  id: string;
  url: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
  tags: Tag[];
  createdAt: string;
}

export default function LinksPage() {
  const [links, setLinks] = useState<LinkData[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchLinks = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    selectedTags.forEach((t) => params.append("tag", t));

    const res = await fetch(`/api/links?${params}`);
    const data = await res.json();
    setLinks(data);
    setLoading(false);
  }, [search, selectedTags]);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then(setTags);
  }, []);

  // Parse initial tag filter from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tagId = params.get("tag");
    if (tagId) setSelectedTags([tagId]);
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this link?")) return;
    await fetch(`/api/links/${id}`, { method: "DELETE" });
    fetchLinks();
  }

  function toggleTag(tagId: string) {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((t) => t !== tagId)
        : [...prev, tagId]
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">All Links</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-hover"
        >
          + Add Link
        </button>
      </div>

      <div className="flex gap-4 mb-6">
        <div className="flex-1">
          <SearchBar value={search} onChange={setSearch} />
        </div>
      </div>

      {/* Tag filters */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => toggleTag(tag.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${
                selectedTags.includes(tag.id)
                  ? "ring-2 ring-offset-1"
                  : "opacity-70 hover:opacity-100"
              }`}
              style={{
                backgroundColor: tag.color + "20",
                color: tag.color,
                borderColor: tag.color + "40",
                ...(selectedTags.includes(tag.id)
                  ? { ringColor: tag.color }
                  : {}),
              }}
            >
              {tag.name}
            </button>
          ))}
          {selectedTags.length > 0 && (
            <button
              onClick={() => setSelectedTags([])}
              className="px-3 py-1 text-xs text-muted hover:text-gray-700"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-muted">Loading...</div>
      ) : links.length === 0 ? (
        <div className="text-center py-12 bg-surface rounded-lg border border-border">
          <p className="text-muted">
            {search || selectedTags.length > 0
              ? "No links match your filters."
              : "No links yet. Sync Gmail or add one manually."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {links.map((link) => (
            <LinkCard
              key={link.id}
              link={link}
              onTagClick={toggleTag}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <AddLinkDialog
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onAdded={fetchLinks}
      />
    </div>
  );
}
