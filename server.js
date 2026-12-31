// News proxy only. Accounts and data live in Supabase.
import express from "express";
const app = express(), MIN = 60000, hits = new Map();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.get("/healthz", (_, res) => res.send("ok"));
app.use((req, res, next) => {
  const now = Date.now(), h = hits.get(req.ip)?.until > now ? hits.get(req.ip) : { n: 0, until: now + MIN };
  hits.set(req.ip, h);
  if (hits.size > 5000) hits.clear();
  ++h.n > 120 ? res.status(429).json({ error: "Too many requests" }) : next();
});
// Live news: fixed feed list only (no user-supplied URLs), cached 15 minutes
const gn = q => "https://news.google.com/rss/search?hl=en-IN&gl=IN&ceid=IN:en&q=" + encodeURIComponent(q + " when:30d");
const FEEDS = [["Claims", gn("India insurance claim settlement")], ["IRDAI", gn("IRDAI insurance rules")], ["Disputes", gn("India insurance ombudsman OR consumer commission claim")], ["ET BFSI", "https://bfsi.economictimes.indiatimes.com/rss/insurance"], ["Mint", "https://www.livemint.com/rss/insurance"]];
let cache = { at: 0 };
const tag = (x, t) => (new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(x)?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim();
async function feed([name, url]) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 ClaimMadad" } });
    const items = [...(await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(([, x]) => ({ title: tag(x, "title"), link: tag(x, "link"), source: tag(x, "source") || name, date: Date.parse(tag(x, "pubDate")) || 0, topic: name })).filter(i => i.title && i.link.startsWith("https://"));
    return { name, ok: items.length > 0, items };
  } catch { return { name, ok: false, items: [] }; }
}
app.get("/api/live", async (_, res) => {
  if (Date.now() - cache.at > 15 * MIN) {
    const all = await Promise.all(FEEDS.map(feed));
    cache = { at: all.some(f => f.ok) ? Date.now() : 0, sources: all.map(({ name, ok }) => ({ name, ok })), items: all.flatMap(f => f.items).sort((a, b) => b.date - a.date) };
  }
  res.json(cache);
});
app.listen(process.env.PORT || 4000, process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
