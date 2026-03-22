"use client";

import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useCallback, Suspense } from "react";
import LinkCard from "@/components/LinkCard";
import SearchBar from "@/components/SearchBar";
import AddLinkDialog from "@/components/AddLinkDialog";
import TagSelector from "@/components/TagSelector";

interface LinkTag {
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
  tags: LinkTag[];
  createdAt: string;
}

interface TagWithCount {
  id: string;
  name: string;
  color: string;
  linkCount: number;
}

function LinksContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [allLinks, setAllLinks] = useState<LinkData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [tags, setTags] = useState<TagWithCount[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);

  // Pick up tag filter from URL
  useEffect(() => {
    const tagParam = searchParams.get("tag");
    if (tagParam) {
      setSelectedTags([tagParam]);
    }
  }, [searchParams]);

  const loadLinks = useCallback(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (search) params.set("search", search);
    selectedTags.forEach((t) => params.append("tag", t));

    fetch(`/api/links?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setAllLinks(d.links || []);
        setTotal(d.total || 0);
        setTotalPages(d.totalPages || 1);
      });
  }, [page, search, selectedTags]);

  const loadTags = useCallback(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setTags(d.tags || []));
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (session) {
      loadLinks();
      loadTags();
    }
  }, [session, status, router, loadLinks, loadTags]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this link?")) return;
    await fetch(`/api/links/${id}`, { method: "DELETE" });
    loadLinks();
  }

  function toggleTagFilter(tagId: string) {
    setPage(1);
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  }

  if (status === "loading") return <p style={{ color: "var(--text-secondary)" }}>Loading...</p>;
  if (!session) return null;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">All Links</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: "var(--primary)" }}
        >
          + Add Link
        </button>
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
        <div className="flex flex-wrap gap-1.5 items-center">
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => toggleTagFilter(tag.id)}
              className="px-2.5 py-1 rounded-full text-xs font-medium transition-all"
              style={{
                background: selectedTags.includes(tag.id) ? tag.color : `${tag.color}20`,
                color: selectedTags.includes(tag.id) ? "white" : tag.color,
                border: `1px solid ${tag.color}60`,
              }}
            >
              {tag.name}
            </button>
          ))}
          {selectedTags.length > 0 && (
            <button
              onClick={() => setSelectedTags([])}
              className="text-xs px-2 py-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
        {total} link{total !== 1 ? "s" : ""} found
      </p>

      {allLinks.length === 0 ? (
        <div
          className="text-center py-16 rounded-xl border"
          style={{ borderColor: "var(--border)", background: "var(--bg-secondary)" }}
        >
          <p style={{ color: "var(--text-secondary)" }}>
            {search || selectedTags.length > 0
              ? "No links match your search/filters"
              : "No links yet. Add one or sync Gmail!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {allLinks.map((link) => (
            <div key={link.id}>
              <LinkCard
                link={link}
                onTagClick={toggleTagFilter}
                onDelete={handleDelete}
              />
              <div className="mt-2">
                {editingLinkId === link.id ? (
                  <TagSelector
                    linkId={link.id}
                    currentTags={link.tags}
                    onUpdate={() => {
                      loadLinks();
                      setEditingLinkId(null);
                    }}
                  />
                ) : (
                  <button
                    onClick={() => setEditingLinkId(link.id)}
                    className="text-xs px-2 py-1 rounded"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Edit tags
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg text-sm border disabled:opacity-30"
            style={{ borderColor: "var(--border)" }}
          >
            Previous
          </button>
          <span className="px-3 py-1.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 rounded-lg text-sm border disabled:opacity-30"
            style={{ borderColor: "var(--border)" }}
          >
            Next
          </button>
        </div>
      )}

      <AddLinkDialog open={showAdd} onClose={() => setShowAdd(false)} onAdded={loadLinks} />
    </div>
  );
}

export default function LinksPage() {
  return (
    <Suspense fallback={<p style={{ color: "var(--text-secondary)" }}>Loading...</p>}>
      <LinksContent />
    </Suspense>
  );
}
