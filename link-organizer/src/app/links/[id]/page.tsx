"use client";

import { useState, useEffect, use } from "react";
import { TagSelector } from "@/components/TagSelector";
import { useRouter } from "next/navigation";

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface LinkDetail {
  id: string;
  url: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
  sourceEmailSubject: string | null;
  sourceEmailDate: string | null;
  createdAt: string;
  tags: Tag[];
}

export default function LinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [link, setLink] = useState<LinkDetail | null>(null);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/links/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setLink(data);
        setTagIds(data.tags?.map((t: Tag) => t.id) || []);
      });
  }, [id]);

  async function saveTags(newTagIds: string[]) {
    setTagIds(newTagIds);
    setSaving(true);
    await fetch(`/api/links/${id}/tags`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tagIds: newTagIds }),
    });
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm("Delete this link?")) return;
    await fetch(`/api/links/${id}`, { method: "DELETE" });
    router.push("/links");
  }

  if (!link) {
    return <div className="text-center py-12 text-muted">Loading...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button
        onClick={() => router.back()}
        className="text-sm text-muted hover:text-gray-700 mb-4 inline-flex items-center gap-1"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      {link.imageUrl && (
        <img
          src={link.imageUrl}
          alt=""
          className="w-full h-56 object-cover rounded-lg mb-6"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      )}

      <h1 className="text-2xl font-bold mb-2">{link.title || "Untitled"}</h1>
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm text-primary hover:underline break-all"
      >
        {link.url}
      </a>

      {link.description && (
        <p className="text-gray-600 mt-4">{link.description}</p>
      )}

      <div className="mt-6 space-y-4">
        <div>
          <p className="text-sm font-medium text-gray-700 mb-1">
            Site: {link.siteName || "Unknown"}
          </p>
          <p className="text-sm text-muted">
            Added: {new Date(link.createdAt).toLocaleDateString()}
          </p>
          {link.sourceEmailSubject && (
            <p className="text-sm text-muted">
              From email: {link.sourceEmailSubject}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tags {saving && <span className="text-muted">(saving...)</span>}
          </label>
          <TagSelector selectedTagIds={tagIds} onChange={saveTags} />
        </div>
      </div>

      <div className="mt-8 pt-6 border-t border-border">
        <button
          onClick={handleDelete}
          className="text-sm text-red-500 hover:text-red-700"
        >
          Delete this link
        </button>
      </div>
    </div>
  );
}
