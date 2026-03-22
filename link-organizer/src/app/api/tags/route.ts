import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { tags, linkTags } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const allTags = await db
    .select({
      id: tags.id,
      name: tags.name,
      color: tags.color,
      createdAt: tags.createdAt,
      linkCount: sql<number>`count(${linkTags.linkId})::int`,
    })
    .from(tags)
    .leftJoin(linkTags, eq(tags.id, linkTags.tagId))
    .where(eq(tags.userId, session.user.id))
    .groupBy(tags.id)
    .orderBy(tags.name);

  return NextResponse.json({ tags: allTags });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, color } = await req.json();

  if (!name?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const [tag] = await db
    .insert(tags)
    .values({
      userId: session.user.id,
      name: name.trim(),
      color: color || "#6366f1",
    })
    .returning();

  return NextResponse.json({ tag }, { status: 201 });
}
