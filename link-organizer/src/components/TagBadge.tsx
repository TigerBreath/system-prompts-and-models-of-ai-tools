"use client";

interface Tag {
  id: string;
  name: string;
  color: string;
}

export function TagBadge({
  tag,
  onClick,
  onRemove,
}: {
  tag: Tag;
  onClick?: () => void;
  onRemove?: () => void;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer transition-opacity hover:opacity-80"
      style={{ backgroundColor: tag.color + "20", color: tag.color }}
      onClick={onClick}
    >
      {tag.name}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="hover:opacity-100 opacity-60"
        >
          &times;
        </button>
      )}
    </span>
  );
}
