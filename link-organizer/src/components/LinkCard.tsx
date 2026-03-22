"use client";

import { TagBadge } from "./TagBadge";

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

export function LinkCard({
  link,
  onTagClick,
  onDelete,
}: {
  link: LinkData;
  onTagClick?: (tagId: string) => void;
  onDelete?: (id: string) => void;
}) {
  const displayTitle = link.title || link.url;
  const hostname = (() => {
    try {
      return new URL(link.url).hostname;
    } catch {
      return link.siteName || "";
    }
  })();

  return (
    <div className="border border-border rounded-lg overflow-hidden hover:shadow-md transition-shadow bg-white group">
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
            className="text-sm font-semibold text-gray-900 hover:text-primary line-clamp-2 flex-1"
          >
            {displayTitle}
          </a>
          {onDelete && (
            <button
              onClick={() => onDelete(link.id)}
              className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all shrink-0"
              title="Delete link"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>
        <p className="text-xs text-muted mt-1">{hostname}</p>
        {link.description && (
          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
            {link.description}
          </p>
        )}
        {link.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {link.tags.map((tag) => (
              <TagBadge
                key={tag.id}
                tag={tag}
                onClick={() => onTagClick?.(tag.id)}
              />
            ))}
          </div>
        )}
        <p className="text-xs text-gray-400 mt-2">
          {new Date(link.createdAt).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
