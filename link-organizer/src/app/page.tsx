"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import LinkCard from "@/components/LinkCard";
import AddLinkDialog from "@/components/AddLinkDialog";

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

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [recentLinks, setRecentLinks] = useState<LinkData[]>([]);
  const [tags, setTags] = useState<TagWithCount[]>([]);
  const [totalLinks, setTotalLinks] = useState(0);
  const [showAdd, setShowAdd] = useState(false);

  const loadData = useCallback(() => {
    fetch("/api/links?limit=8")
      .then((r) => r.json())
      .then((d) => {
        setRecentLinks(d.links || []);
        setTotalLinks(d.total || 0);
      });
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setTags(d.tags || []));
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (session) loadData();
  }, [session, status, router, loadData]);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center h-full">
        <p style={{ color: "var(--text-secondary)" }}>Loading...</p>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {totalLinks} links saved across {tags.length} tags
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: "var(--primary)" }}
        >
          + Add Link
        </button>
      </div>

      {/* Tag cloud */}
      {tags.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-secondary)" }}>
            Tags
          </h2>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag.id}
                onClick={() => router.push(`/links?tag=${tag.id}`)}
                className="px-3 py-1.5 rounded-full text-sm font-medium transition-opacity hover:opacity-80"
                style={{
                  background: `${tag.color}20`,
                  color: tag.color,
                  border: `1px solid ${tag.color}40`,
                }}
              >
                {tag.name}
                <span className="ml-1.5 opacity-60">{tag.linkCount}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recent links */}
      <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--text-secondary)" }}>
        Recent Links
      </h2>
      {recentLinks.length === 0 ? (
        <div
          className="text-center py-16 rounded-xl border"
          style={{ borderColor: "var(--border)", background: "var(--bg-secondary)" }}
        >
          <p className="text-lg font-medium mb-2">No links yet</p>
          <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
            Add a link manually or sync your Gmail to get started
          </p>
          <button
            onClick={() => setShowAdd(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: "var(--primary)" }}
          >
            + Add your first link
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {recentLinks.map((link) => (
            <LinkCard
              key={link.id}
              link={link}
              onTagClick={(tagId) => router.push(`/links?tag=${tagId}`)}
            />
          ))}
        </div>
      )}

      <AddLinkDialog
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onAdded={loadData}
      />
    </div>
  );
}
