import { db } from "@/db";
import { users, links } from "@/db/schema";
import { eq, and } from "drizzle-orm";

interface GmailMessage {
  id: string;
  threadId: string;
}

interface GmailMessageDetail {
  id: string;
  payload: {
    headers: Array<{ name: string; value: string }>;
    body?: { data?: string };
    parts?: Array<{
      mimeType: string;
      body: { data?: string };
    }>;
  };
  internalDate: string;
}

const URL_REGEX =
  /https?:\/\/(?:(?!["'<>\s])[\w\-._~:/?#[\]@!$&'()*+,;=%])+/gi;

const EXCLUDED_PATTERNS = [
  /unsubscribe/i,
  /manage.preferences/i,
  /email\..*\.com\/.*track/i,
  /click\.\w+\.com/i,
  /\.gif(\?|$)/i,
  /\.png(\?|$)/i,
  /1x1/i,
  /pixel/i,
  /beacon/i,
  /mail\.google\.com/i,
  /accounts\.google\.com/i,
];

function decodeBase64Url(data: string): string {
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64").toString("utf-8");
}

function extractUrls(text: string): string[] {
  const matches = text.match(URL_REGEX) || [];
  return [...new Set(matches)].filter(
    (url) => !EXCLUDED_PATTERNS.some((pattern) => pattern.test(url))
  );
}

function getHeader(
  headers: Array<{ name: string; value: string }>,
  name: string
): string | undefined {
  return headers.find((h) => h.name.toLowerCase() === name.toLowerCase())
    ?.value;
}

function getBody(message: GmailMessageDetail): string {
  if (message.payload.body?.data) {
    return decodeBase64Url(message.payload.body.data);
  }

  if (message.payload.parts) {
    for (const part of message.payload.parts) {
      if (
        (part.mimeType === "text/plain" || part.mimeType === "text/html") &&
        part.body.data
      ) {
        return decodeBase64Url(part.body.data);
      }
    }
  }

  return "";
}

async function gmailFetch(accessToken: string, endpoint: string) {
  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/${endpoint}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!res.ok) {
    throw new Error(`Gmail API error: ${res.status} ${await res.text()}`);
  }

  return res.json();
}

export async function syncGmail(userId: string) {
  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user[0]?.googleAccessToken) {
    throw new Error("No Gmail access token found. Please re-authenticate.");
  }

  const { googleAccessToken, email, lastSyncAt } = user[0];

  // Build query: emails from me to me
  let query = `from:${email} to:${email}`;
  if (lastSyncAt) {
    const afterDate = Math.floor(lastSyncAt.getTime() / 1000);
    query += ` after:${afterDate}`;
  }

  const listData = await gmailFetch(
    googleAccessToken,
    `messages?q=${encodeURIComponent(query)}&maxResults=50`
  );

  const messages: GmailMessage[] = listData.messages || [];
  let importedCount = 0;

  for (const msg of messages) {
    const detail: GmailMessageDetail = await gmailFetch(
      googleAccessToken,
      `messages/${msg.id}?format=full`
    );

    const subject = getHeader(detail.payload.headers, "Subject") || "";
    const body = getBody(detail);
    const urls = extractUrls(body);
    const emailDate = new Date(parseInt(detail.internalDate));

    for (const url of urls) {
      // Check if this link already exists for this user
      const existing = await db
        .select({ id: links.id })
        .from(links)
        .where(and(eq(links.userId, userId), eq(links.url, url)))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(links).values({
          userId,
          url,
          sourceEmailSubject: subject,
          sourceEmailDate: emailDate,
        });
        importedCount++;
      }
    }
  }

  // Update last sync timestamp
  await db
    .update(users)
    .set({ lastSyncAt: new Date() })
    .where(eq(users.id, userId));

  return { imported: importedCount, processed: messages.length };
}
