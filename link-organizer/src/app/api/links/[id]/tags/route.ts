import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { links, linkTags } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { tagIds } = await req.json();

  // Verify link belongs to user
  const [link] = await db
    .select({ id: links.id })
    .from(links)
    .where(and(eq(links.id, id), eq(links.userId, session.user.id)));

  if (!link) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Replace all tags
  await db.delete(linkTags).where(eq(linkTags.linkId, id));

  if (tagIds?.length > 0) {
    await db.insert(linkTags).values(
      tagIds.map((tagId: string) => ({
        linkId: id,
        tagId,
      }))
    );
  }

  return NextResponse.json({ success: true });
}
