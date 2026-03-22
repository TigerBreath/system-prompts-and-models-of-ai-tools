import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { syncGmail } from "@/lib/gmail";
import { db } from "@/db";
import { links } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { fetchMetadata } from "@/lib/metadata";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncGmail(session.user.id);

    // Fetch metadata for links that don't have titles yet
    const linksWithoutMetadata = await db
      .select()
      .from(links)
      .where(
        and(eq(links.userId, session.user.id), isNull(links.title))
      );

    let metadataCount = 0;
    for (const link of linksWithoutMetadata) {
      try {
        const metadata = await fetchMetadata(link.url);
        await db
          .update(links)
          .set({
            title: metadata.title,
            description: metadata.description,
            imageUrl: metadata.imageUrl,
            siteName: metadata.siteName,
            updatedAt: new Date(),
          })
          .where(eq(links.id, link.id));
        metadataCount++;
      } catch {
        // Skip links whose metadata can't be fetched
      }
    }

    return NextResponse.json({
      ...result,
      metadataFetched: metadataCount,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
