import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { links, linkTags, tags } from "@/db/schema";
import { eq, desc, ilike, or, and, inArray } from "drizzle-orm";
import { fetchMetadata } from "@/lib/metadata";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = req.nextUrl.searchParams;
  const search = searchParams.get("search");
  const tagIds = searchParams.getAll("tag");

  const conditions = [eq(links.userId, session.user.id)];

  if (search) {
    conditions.push(
      or(
        ilike(links.title, `%${search}%`),
        ilike(links.description, `%${search}%`),
        ilike(links.url, `%${search}%`)
      )!
    );
  }

  let userLinks = await db
    .select()
    .from(links)
    .where(and(...conditions))
    .orderBy(desc(links.createdAt));

  // Filter by tags if specified
  if (tagIds.length > 0) {
    const taggedLinkIds = await db
      .select({ linkId: linkTags.linkId })
      .from(linkTags)
      .where(inArray(linkTags.tagId, tagIds));

    const linkIdSet = new Set(taggedLinkIds.map((t) => t.linkId));
    userLinks = userLinks.filter((l) => linkIdSet.has(l.id));
  }

  // Fetch tags for each link
  const linksWithTags = await Promise.all(
    userLinks.map(async (link) => {
      const lt = await db
        .select({ tag: tags })
        .from(linkTags)
        .innerJoin(tags, eq(linkTags.tagId, tags.id))
        .where(eq(linkTags.linkId, link.id));

      return { ...link, tags: lt.map((r) => r.tag) };
    })
  );

  return NextResponse.json(linksWithTags);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { url, tagIds } = await req.json();

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  // Check for duplicate
  const existing = await db
    .select({ id: links.id })
    .from(links)
    .where(and(eq(links.userId, session.user.id), eq(links.url, url)))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      { error: "Link already exists" },
      { status: 409 }
    );
  }

  // Fetch metadata
  const metadata = await fetchMetadata(url);

  const [newLink] = await db
    .insert(links)
    .values({
      userId: session.user.id,
      url,
      title: metadata.title,
      description: metadata.description,
      imageUrl: metadata.imageUrl,
      siteName: metadata.siteName,
    })
    .returning();

  // Attach tags if provided
  if (tagIds?.length > 0) {
    await db.insert(linkTags).values(
      tagIds.map((tagId: string) => ({
        linkId: newLink.id,
        tagId,
      }))
    );
  }

  return NextResponse.json(newLink, { status: 201 });
}
