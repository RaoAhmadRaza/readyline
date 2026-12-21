import { updates, updatesUpdated } from "@/components/trustpages/load";
import { rss } from "@/components/trustpages/logic";
import { SITE_URL } from "@/data/examCards";

/** RSS 2.0 of /updates. Reads nothing per request, so it is prerendered with the page. */
export async function GET() {
  const items = updates.map(({ slug, date, title, body, examLabel }) => ({
    slug,
    date,
    title: `${title} (${examLabel})`,
    // Plain text: links, bold and code marks dropped.
    description: body.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*|`/g, ""),
  }));
  return new Response(rss(items, SITE_URL.replace(/\/$/, ""), updatesUpdated), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
