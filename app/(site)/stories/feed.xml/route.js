import { outStories } from "@/lib/stories.mjs";

export const revalidate = 600;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const items = outStories().map((s) => `<item><title>${esc(s.title)}</title><link>https://ledgedesk.com/stories/${s.slug}</link><guid>https://ledgedesk.com/stories/${s.slug}</guid><pubDate>${new Date(s.out + "T06:00:00Z").toUTCString()}</pubDate><description>${esc(s.tease)}</description></item>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Ledge Desk: true stories about countries in debt</title><link>https://ledgedesk.com/stories</link><description>A new one every Wednesday.</description>${items}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
