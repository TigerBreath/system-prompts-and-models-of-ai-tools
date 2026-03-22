import { db } from "@/db";
import { users, links } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { fetchMetadata } from "./metadata";

const GMAIL_API = "https://www.googleapis.com/gmail/v1/users/me";

// URLs to ignore (tracking pixels, unsubscribe links, etc.)
const IGNORE_PATTERNS = [
  /unsubscribe/i,
  /mailto:/i,
  /tracking/i,
  /pixel/i,
  /\.gif\?/i,
  /fonts\.googleapis/i,
  /schemas\.microsoft/i,
  /w3\.org/i,
];

function extractUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"')\]},;]+/g;
  const matches = text.match(urlRegex) || [];

  return [...new Set(matches)]
    .map((url) => url.replace(/[.)]+$/, "")) // strip trailing punctuation
    .filter((url) => !IGNORE_PATTERNS.some((pattern) => pattern.test(url)));
}

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf-8");
}

function getBody(payload: {
  mimeType?: string;
  body?: { data?: string };
  parts?: Array<{
    mimeType?: string;
    body?: { data?: string };
    parts?: Array<{ mimeType?: string; body?: { data?: string } }>;
  }>;
}): string {
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.parts) {
    // Prefer HTML part for better URL extraction
    const htmlPart = payload.parts.find((p) => p.mimeType === "text/html");
    if (htmlPart?.body?.data) {
      return decodeBase64Url(htmlPart.body.data);
    }
    const textPart = payload.parts.find((p) => p.mimeType === "text/plain");
    if (textPart?.body?.data) {
      return decodeBase64Url(textPart.body.data);
    }
    // Check nested parts (multipart/alternative inside multipart/mixed)
    for (const part of payload.parts) {
      if (part.parts) {
        const nested = getBody(part);
        if (nested) return nested;
      }
    }
  }

  return "";
}

interface GmailHeader {
  name: string;
  value: string;
}

export async function syncGmail(userId: string) {
  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user[0]?.googleAccessToken) {
    throw new Error("No Google access token found. Please re-authenticate.");
  }

  const accessToken = user[0].googleAccessToken;
  const userEmail = user[0].email;

  // Build query: emails from me to me
  let query = `from:${userEmail} to:${userEmail}`;
  if (user[0].lastSyncAt) {
    const afterDate = Math.floor(user[0].lastSyncAt.getTime() / 1000);
    query += ` after:${afterDate}`;
  }

  // Fetch message list
  const listRes = await fetch(
    `${GMAIL_API}/messages?q=${encodeURIComponent(query)}&maxResults=50`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!listRes.ok) {
    const err = await listRes.text();
    throw new Error(`Gmail API error: ${err}`);
  }

  const listData = await listRes.json();
  const messages: Array<{ id: string }> = listData.messages || [];

  let importedCount = 0;

  for (const msg of messages) {
    // Fetch full message
    const msgRes = await fetch(`${GMAIL_API}/messages/${msg.id}?format=full`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!msgRes.ok) continue;

    const msgData = await msgRes.json();
    const headers: GmailHeader[] = msgData.payload?.headers || [];
    const subject =
      headers.find((h: GmailHeader) => h.name === "Subject")?.value || "";
    const dateStr =
      headers.find((h: GmailHeader) => h.name === "Date")?.value || "";

    const body = getBody(msgData.payload || {});
    const urls = extractUrls(body);

    for (const url of urls) {
      // Check if link already exists for this user
      const existing = await db
        .select()
        .from(links)
        .where(and(eq(links.userId, userId), eq(links.url, url)))
        .limit(1);

      if (existing.length > 0) continue;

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
        // metadata fetch failed, save link without it
      }

      await db.insert(links).values({
        userId,
        url,
        title: metadata.title || null,
        description: metadata.description || null,
        imageUrl: metadata.imageUrl || null,
        siteName: metadata.siteName || null,
        sourceEmailSubject: subject,
        sourceEmailDate: dateStr ? new Date(dateStr) : null,
      });

      importedCount++;
    }
  }

  // Update last sync time
  await db
    .update(users)
    .set({ lastSyncAt: new Date() })
    .where(eq(users.id, userId));

  return { imported: importedCount, processed: messages.length };
}
