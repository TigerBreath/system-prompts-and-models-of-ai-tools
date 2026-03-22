"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import SyncButton from "./SyncButton";

interface Tag {
  id: string;
  name: string;
  color: string;
  linkCount: number;
}

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [tags, setTags] = useState<Tag[]>([]);

  useEffect(() => {
    if (session) {
      fetch("/api/tags")
        .then((r) => r.json())
        .then((d) => setTags(d.tags || []));
    }
  }, [session]);

  if (!session) return null;

  const navItems = [
    { href: "/", label: "Dashboard", icon: "~" },
    { href: "/links", label: "All Links", icon: "#" },
    { href: "/tags", label: "Manage Tags", icon: "@" },
  ];

  return (
    <aside
      className="w-64 h-screen flex flex-col border-r"
      style={{ background: "var(--bg-secondary)", borderColor: "var(--border)" }}
    >
      <div className="p-4 border-b" style={{ borderColor: "var(--border)" }}>
        <h1 className="text-lg font-bold" style={{ color: "var(--primary)" }}>
          Link Organizer
        </h1>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-auto">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
            style={{
              background:
                pathname === item.href ? "var(--bg-tertiary)" : "transparent",
              color:
                pathname === item.href ? "var(--text)" : "var(--text-secondary)",
            }}
          >
            <span className="w-5 text-center font-mono">{item.icon}</span>
            {item.label}
          </Link>
        ))}

        {tags.length > 0 && (
          <div className="pt-4">
            <p
              className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Tags
            </p>
            {tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/links?tag=${tag.id}`}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: tag.color }}
                />
                {tag.name}
                <span className="ml-auto text-xs opacity-60">
                  {tag.linkCount}
                </span>
              </Link>
            ))}
          </div>
        )}
      </nav>

      <div
        className="p-3 border-t space-y-2"
        style={{ borderColor: "var(--border)" }}
      >
        <SyncButton />
        <div className="flex items-center gap-2 px-2">
          {session.user?.image && (
            <img
              src={session.user.image}
              alt=""
              className="w-7 h-7 rounded-full"
            />
          )}
          <span className="text-sm truncate flex-1" style={{ color: "var(--text-secondary)" }}>
            {session.user?.name}
          </span>
          <button
            onClick={() => signOut()}
            className="text-xs px-2 py-1 rounded"
            style={{ color: "var(--danger)" }}
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
