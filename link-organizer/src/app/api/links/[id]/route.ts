import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { links, linkTags, tags } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { fetchMetadata } from "@/lib/metadata";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const [link] = await db
    .select()
    .from(links)
    .where(and(eq(links.id, id), eq(links.userId, session.user.id)));

  if (!link) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const lt = await db
    .select({ tag: tags })
    .from(linkTags)
    .innerJoin(tags, eq(linkTags.tagId, tags.id))
    .where(eq(linkTags.linkId, link.id));

  return NextResponse.json({ ...link, tags: lt.map((r) => r.tag) });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  // If URL changed, re-fetch metadata
  if (body.url) {
    const metadata = await fetchMetadata(body.url);
    Object.assign(body, {
      title: metadata.title ?? body.title,
      description: metadata.description ?? body.description,
      imageUrl: metadata.imageUrl ?? body.imageUrl,
      siteName: metadata.siteName ?? body.siteName,
    });
  }

  const [updated] = await db
    .update(links)
    .set({ ...body, updatedAt: new Date() })
    .where(and(eq(links.id, id), eq(links.userId, session.user.id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const [deleted] = await db
    .delete(links)
    .where(and(eq(links.id, id), eq(links.userId, session.user.id)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
