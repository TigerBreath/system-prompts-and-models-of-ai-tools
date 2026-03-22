import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { links, tags, linkTags } from "@/db/schema";
import { eq, desc, count } from "drizzle-orm";
import Link from "next/link";

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const recentLinks = await db
    .select()
    .from(links)
    .where(eq(links.userId, session.user.id))
    .orderBy(desc(links.createdAt))
    .limit(6);

  const userTags = await db
    .select()
    .from(tags)
    .where(eq(tags.userId, session.user.id));

  const totalLinks = await db
    .select({ count: count() })
    .from(links)
    .where(eq(links.userId, session.user.id));

  // Get tags with counts
  const tagCounts = await Promise.all(
    userTags.map(async (tag) => {
      const result = await db
        .select({ count: count() })
        .from(linkTags)
        .where(eq(linkTags.tagId, tag.id));
      return { ...tag, count: result[0]?.count || 0 };
    })
  );

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted text-sm mt-1">
          Welcome back, {session.user.name?.split(" ")[0]}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="p-4 bg-surface rounded-lg border border-border">
          <p className="text-2xl font-bold">{totalLinks[0]?.count || 0}</p>
          <p className="text-sm text-muted">Total Links</p>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <p className="text-2xl font-bold">{userTags.length}</p>
          <p className="text-sm text-muted">Tags</p>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <p className="text-2xl font-bold">
            {recentLinks.filter(
              (l) =>
                new Date(l.createdAt).getTime() >
                Date.now() - 7 * 24 * 60 * 60 * 1000
            ).length}
          </p>
          <p className="text-sm text-muted">This Week</p>
        </div>
      </div>

      {/* Tag Cloud */}
      {tagCounts.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Tags</h2>
          <div className="flex flex-wrap gap-2">
            {tagCounts.map((tag) => (
              <Link
                key={tag.id}
                href={`/links?tag=${tag.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: tag.color + "20",
                  color: tag.color,
                }}
              >
                {tag.name}
                <span className="text-xs opacity-60">({tag.count})</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Links */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Recent Links</h2>
          <Link
            href="/links"
            className="text-sm text-primary hover:text-primary-hover"
          >
            View all
          </Link>
        </div>
        {recentLinks.length === 0 ? (
          <div className="text-center py-12 bg-surface rounded-lg border border-border">
            <p className="text-muted">No links yet.</p>
            <p className="text-sm text-muted mt-1">
              Click &quot;Sync Gmail&quot; to import links from your email, or add one
              manually.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentLinks.map((link) => (
              <Link
                key={link.id}
                href={`/links/${link.id}`}
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-surface-hover transition-colors border border-border"
              >
                {link.imageUrl ? (
                  <img
                    src={link.imageUrl}
                    alt=""
                    className="w-12 h-12 rounded object-cover shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded bg-gray-100 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">
                    {link.title || link.url}
                  </p>
                  <p className="text-xs text-muted truncate">{link.siteName}</p>
                </div>
                <p className="text-xs text-gray-400 shrink-0">
                  {new Date(link.createdAt).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
