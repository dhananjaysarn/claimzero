// Local demo server. Users, 2FA secrets and claims are stored unencrypted in data.json.
import express from "express";
import fs from "fs";
import crypto from "crypto";

const app = express(), FILE = "data.json", MIN = 60000;
const db = { users: {}, events: [], ...(fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {}) };
const persist = () => { fs.writeFileSync(FILE + ".tmp", JSON.stringify(db)); fs.renameSync(FILE + ".tmp", FILE); };
const sessions = new Map(), hits = new Map(), strikes = new Map(), blocked = new Map();

function log(req, type, email = "") {
  db.events = [{ at: new Date().toISOString(), type, ip: req.ip, email: String(email).slice(0, 80), path: req.path.slice(0, 80) }, ...db.events].slice(0, 200);
  persist();
}
// 30 bad events from one IP in 10 minutes blocks it for 10 minutes
function strike(req, type, email) {
  log(req, type, email);
  const recent = [...(strikes.get(req.ip) ?? []).filter(t => Date.now() - t < 10 * MIN), Date.now()];
  strikes.set(req.ip, recent);
  if (recent.length >= 30) { blocked.set(req.ip, Date.now() + 10 * MIN); strikes.delete(req.ip); log(req, "ip_blocked"); }
}
const limit = (name, max) => (req, res, next) => {
  const key = name + req.ip, now = Date.now();
  const h = hits.get(key)?.until > now ? hits.get(key) : { n: 0, until: now + MIN };
  hits.set(key, h);
  if (++h.n <= max) return next();
  if (h.n === max + 1) strike(req, "rate_limited");
  res.status(429).json({ error: "Too many requests. Wait a minute." });
};

app.disable("x-powered-by");
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));
app.get("/healthz", (_, res) => res.send("ok"));
app.use((req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store", "Content-Security-Policy": "default-src 'none'" });
  if (blocked.get(req.ip) > Date.now()) return res.status(403).json({ error: "Temporarily blocked." });
  next();
});
app.use(limit("all", 300));
// CSRF guard: other sites cannot send this custom header without CORS permission
app.use((req, res, next) => {
  if (req.method !== "GET" && req.get("x-cz") !== "1") { strike(req, "csrf_blocked"); return res.status(403).json({ error: "Blocked." }); }
  next();
});
app.use(express.json({ limit: "200kb" }));

// TOTP (RFC 6238), works with Google or Microsoft Authenticator
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const newSecret = () => Array.from(crypto.randomBytes(32), b => A[b % 32]).join("");
function totp(secret, step) {
  const bits = [...secret].map(c => A.indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2)));
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac("sha1", key).update(msg).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString("hex");

const cookie = req => /(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie ?? "")?.[1];
function start(res, email, full) {
  const id = crypto.randomBytes(32).toString("hex"), age = (full ? 30 : 5) * MIN;
  sessions.set(id, { email, full, exp: Date.now() + age });
  res.cookie("sid", id, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: age });
}
const session = req => { const s = sessions.get(cookie(req)); return s && s.exp > Date.now() ? s : null; };
const auth = (req, res, next) => {
  const s = session(req);
  if (!s?.full) return res.status(401).json({ error: "Please log in." });
  req.user = db.users[s.email]; next();
};
const admin = (req, res, next) => req.user.role === "admin" ? next() : (strike(req, "forbidden", req.user.email), res.status(403).json({ error: "Admins only." }));

const creds = req => ({ email: String(req.body?.email ?? "").trim().toLowerCase(), password: String(req.body?.password ?? "") });
// Step 1: password. Step 2: authenticator code.
const needCode = (res, u) => { start(res, u.email, false); res.json({ step: "code", secret: u.verified ? null : u.secret }); };

app.post("/api/register", limit("auth", 20), (req, res) => {
  const { email, password } = creds(req);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 80 || password.length < 10 || password.length > 128 || db.users[email]) {
    strike(req, "register_rejected", email);
    return res.status(400).json({ error: "Could not register. Use a valid email and 10+ characters." });
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const first = process.env.NODE_ENV === "production" ? email === process.env.ADMIN_EMAIL?.toLowerCase() : Object.keys(db.users).length === 0;
  const u = db.users[email] = { email, salt, pw: hash(password, salt), secret: newSecret(), verified: false, role: first ? "admin" : "user", fails: 0, lockedUntil: 0, lastStep: 0, data: { policies: [], claims: [] } };
  persist(); needCode(res, u);
});
function fail(req, u) {
  if (u && ++u.fails >= 5) { u.fails = 0; u.lockedUntil = Date.now() + 15 * MIN; log(req, "account_locked", u.email); }
  strike(req, "failed_login", u?.email);
}
app.post("/api/login", limit("auth", 20), (req, res) => {
  const { email, password } = creds(req);
  const u = Object.hasOwn(db.users, email) ? db.users[email] : null;
  const h = hash(password.slice(0, 128), u?.salt ?? "dummy");
  if (!u || u.lockedUntil > Date.now() || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.pw))) {
    fail(req, u && u.lockedUntil <= Date.now() ? u : null);
    return res.status(401).json({ error: "Login failed. After 5 wrong tries, wait 15 minutes." });
  }
  needCode(res, u);
});
app.post("/api/verify", limit("auth", 20), (req, res) => {
  const s = session(req), u = s && !s.full && db.users[s.email];
  if (!u || u.lockedUntil > Date.now()) return res.status(401).json({ error: "Start again from password." });
  const now = Math.floor(Date.now() / 30000), code = String(req.body?.code ?? "");
  const step = [now - 1, now, now + 1].find(t => t > u.lastStep && totp(u.secret, t) === code);
  if (!step) { fail(req, u); return res.status(401).json({ error: "Wrong or used code." }); }
  Object.assign(u, { lastStep: step, verified: true, fails: 0 });
  sessions.delete(cookie(req)); start(res, u.email, true); log(req, "login_ok", u.email);
  res.json({ email: u.email, role: u.role });
});
app.post("/api/logout", (req, res) => { sessions.delete(cookie(req)); res.clearCookie("sid").json({ ok: true }); });
app.get("/api/me", auth, (req, res) => res.json({ email: req.user.email, role: req.user.role }));
app.get("/api/db", auth, (req, res) => res.json(req.user.data));
app.put("/api/db", auth, (req, res) => {
  const { policies, claims } = req.body ?? {};
  if (!Array.isArray(policies) || !Array.isArray(claims)) { strike(req, "invalid_input", req.user.email); return res.status(400).json({ error: "Invalid data" }); }
  req.user.data = { policies, claims }; persist(); res.json({ ok: true });
});
app.get("/api/admin/events", auth, admin, (_, res) => res.json(db.events.slice(0, 50)));
// Live news: fixed feed list only (no user-supplied URLs), cached 15 minutes
const gn = q => "https://news.google.com/rss/search?hl=en-IN&gl=IN&ceid=IN:en&q=" + encodeURIComponent(q + " when:30d");
const FEEDS = [["Claims", gn("India insurance claim settlement")], ["IRDAI", gn("IRDAI insurance rules")], ["Disputes", gn("India insurance ombudsman OR consumer commission claim")], ["ET BFSI", "https://bfsi.economictimes.indiatimes.com/rss/insurance"], ["Mint", "https://www.livemint.com/rss/insurance"]];
let cache = { at: 0 };
const tag = (x, t) => (new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(x)?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim();
async function feed([name, url]) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 ClaimZero" } });
    const items = [...(await r.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map(([, x]) => ({ title: tag(x, "title"), link: tag(x, "link"), source: tag(x, "source") || name, date: Date.parse(tag(x, "pubDate")) || 0, topic: name })).filter(i => i.title && i.link.startsWith("https://"));
    return { name, ok: items.length > 0, items };
  } catch { return { name, ok: false, items: [] }; }
}
app.get("/api/live", auth, async (_, res) => {
  if (Date.now() - cache.at > 15 * MIN) {
    const all = await Promise.all(FEEDS.map(feed));
    cache = { at: all.some(f => f.ok) ? Date.now() : 0, sources: all.map(({ name, ok }) => ({ name, ok })), items: all.flatMap(f => f.items).sort((a, b) => b.date - a.date) };
  }
  res.json(cache);
});
// Anything else under /api is treated as probing
app.use((req, res) => { strike(req, "probe"); res.status(404).json({ error: "Not found" }); });
app.use((err, req, res, _next) => { strike(req, "bad_request"); res.status(err.status ?? 500).json({ error: "Request failed" }); });
const PORT = process.env.PORT || 4000, HOST = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
app.listen(PORT, HOST, () => console.log("API on " + PORT));
