"use client";

import TagBadge from "./TagBadge";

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

export default function LinkCard({
  link,
  onTagClick,
  onDelete,
}: {
  link: LinkData;
  onTagClick?: (tagId: string) => void;
  onDelete?: (id: string) => void;
}) {
  const domain = (() => {
    try {
      return new URL(link.url).hostname.replace("www.", "");
    } catch {
      return link.siteName || "";
    }
  })();

  return (
    <div
      className="rounded-xl border overflow-hidden transition-shadow hover:shadow-lg"
      style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}
    >
      {link.imageUrl && (
        <a href={link.url} target="_blank" rel="noopener noreferrer">
          <img
            src={link.imageUrl}
            alt=""
            className="w-full h-40 object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </a>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-sm leading-tight hover:underline line-clamp-2"
            style={{ color: "var(--text)" }}
          >
            {link.title || link.url}
          </a>
          {onDelete && (
            <button
              onClick={() => onDelete(link.id)}
              className="text-xs shrink-0 px-1.5 py-0.5 rounded hover:bg-red-100"
              style={{ color: "var(--danger)" }}
              title="Delete link"
            >
              x
            </button>
          )}
        </div>

        {link.description && (
          <p
            className="text-xs mt-1.5 line-clamp-2"
            style={{ color: "var(--text-secondary)" }}
          >
            {link.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-3">
          <span
            className="text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            {domain}
          </span>
          <span
            className="text-xs"
            style={{ color: "var(--text-secondary)", opacity: 0.5 }}
          >
            {new Date(link.createdAt).toLocaleDateString()}
          </span>
        </div>

        {link.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {link.tags.map((tag) => (
              <TagBadge
                key={tag.id}
                tag={tag}
                onClick={() => onTagClick?.(tag.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
