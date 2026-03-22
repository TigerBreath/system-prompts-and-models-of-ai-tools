import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { links, linkTags, tags } from "@/db/schema";
import { eq, and, or, ilike, desc, inArray } from "drizzle-orm";
import { fetchMetadata } from "@/lib/metadata";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = req.nextUrl.searchParams;
  const search = searchParams.get("search");
  const tagIds = searchParams.getAll("tag");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "24");
  const offset = (page - 1) * limit;

  // Base condition
  const conditions = [eq(links.userId, session.user.id)];

  // Search filter
  if (search) {
    conditions.push(
      or(
        ilike(links.title, `%${search}%`),
        ilike(links.description, `%${search}%`),
        ilike(links.url, `%${search}%`)
      )!
    );
  }

  // If filtering by tags, find link IDs that have those tags
  let tagFilterLinkIds: string[] | null = null;
  if (tagIds.length > 0) {
    const taggedLinks = await db
      .select({ linkId: linkTags.linkId })
      .from(linkTags)
      .where(inArray(linkTags.tagId, tagIds));
    tagFilterLinkIds = taggedLinks.map((tl) => tl.linkId);

    if (tagFilterLinkIds.length === 0) {
      return NextResponse.json({ links: [], total: 0 });
    }
    conditions.push(inArray(links.id, tagFilterLinkIds));
  }

  const where = and(...conditions);

  const [allLinks, countResult] = await Promise.all([
    db
      .select()
      .from(links)
      .where(where)
      .orderBy(desc(links.createdAt))
      .limit(limit)
      .offset(offset),
    db.select().from(links).where(where),
  ]);

  // Fetch tags for each link
  const linkIds = allLinks.map((l) => l.id);
  let linkTagsMap: Record<string, Array<{ id: string; name: string; color: string }>> = {};

  if (linkIds.length > 0) {
    const tagRelations = await db
      .select({
        linkId: linkTags.linkId,
        tagId: tags.id,
        tagName: tags.name,
        tagColor: tags.color,
      })
      .from(linkTags)
      .innerJoin(tags, eq(linkTags.tagId, tags.id))
      .where(inArray(linkTags.linkId, linkIds));

    for (const rel of tagRelations) {
      if (!linkTagsMap[rel.linkId]) linkTagsMap[rel.linkId] = [];
      linkTagsMap[rel.linkId].push({
        id: rel.tagId,
        name: rel.tagName,
        color: rel.tagColor,
      });
    }
  }

  const enrichedLinks = allLinks.map((link) => ({
    ...link,
    tags: linkTagsMap[link.id] || [],
  }));

  return NextResponse.json({
    links: enrichedLinks,
    total: countResult.length,
    page,
    totalPages: Math.ceil(countResult.length / limit),
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { url, tagIds: bodyTagIds } = body;

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  // Check for duplicate
  const existing = await db
    .select()
    .from(links)
    .where(and(eq(links.userId, session.user.id), eq(links.url, url)))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      { error: "Link already exists", link: existing[0] },
      { status: 409 }
    );
  }

  // Fetch metadata
  let metadata: {
    title?: string;
    description?: string;
    imageUrl?: string;
    siteName?: string;
  } = {};
  try {
    metadata = await fetchMetadata(url);
  } catch {
    // continue without metadata
  }

  const [newLink] = await db
    .insert(links)
    .values({
      userId: session.user.id,
      url,
      title: metadata.title || null,
      description: metadata.description || null,
      imageUrl: metadata.imageUrl || null,
      siteName: metadata.siteName || null,
    })
    .returning();

  // Attach tags if provided
  if (bodyTagIds?.length > 0) {
    await db.insert(linkTags).values(
      bodyTagIds.map((tagId: string) => ({
        linkId: newLink.id,
        tagId,
      }))
    );
  }

  return NextResponse.json({ link: newLink }, { status: 201 });
}
