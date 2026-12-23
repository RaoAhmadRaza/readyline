// Shared by the routes anyone can post to without an account.
import type { NextRequest } from "next/server";

/** The first address in X-Forwarded-For is the visitor's on Vercel, which sets the header itself. */
export const visitorIp = (request: NextRequest) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

/** The body as text, or null as soon as it passes the limit: a length header can be missing or wrong. */
export async function readBody(request: NextRequest, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > maxBytes) return null; // leaving the loop cancels the stream
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
