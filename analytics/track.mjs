export const STORE = "site-analytics";
export const MAX_BODY = 16_384;
export const MAX_BATCH = 20;
export const MAX_DAY_EVENTS = 20_000;

const PROD_HOSTS = new Set(["marwandoesai.com", "www.marwandoesai.com", "rates.marwandoesai.com"]);
const SAME_SITE = /(?:^|\.)marwandoesai\.com$|loquacious-cobbler-451547\.netlify\.app$/i;
const BOT = /bot|spider|crawl|slurp|facebookexternalhit|pingdom|lighthouse|headless|prerender|netlify|jackbot|website-monitor/i;

export function bareHost(host) {
  return String(host || "").trim().toLowerCase().split(":")[0];
}

export function eventKey(host, day) {
  const name = bareHost(host);
  const scope = PROD_HOSTS.has(name) ? "prod" : "preview";
  return "events:" + scope + ":" + day;
}

export function ammanDate(iso) {
  const parsed = new Date(iso || Date.now());
  const when = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(when);
  const pick = (type) => parts.find((part) => part.type === type).value;
  return pick("year") + "-" + pick("month") + "-" + pick("day");
}

export function cleanPath(urlOrPath) {
  const raw = String(urlOrPath == null ? "" : urlOrPath).trim();
  if (!raw) return "";
  let path = "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith("//")) {
    let url;
    try {
      url = new URL(raw, "https://marwandoesai.com");
    } catch (error) {
      return "";
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    path = url.pathname || "/";
  } else {
    path = raw.split(/[?#]/)[0];
  }
  if (!path) return "";
  try {
    path = decodeURIComponent(path);
  } catch (error) {
    /* keep the raw path when it is not valid encoding */
  }
  path = path.split(/[?#]/)[0];
  if (!path.startsWith("/")) path = "/" + path;
  path = path.replace(/\/{2,}/g, "/");
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (path.length > 300) path = path.slice(0, 300);
  return path || "";
}

export function cleanRef(referrer) {
  const raw = String(referrer || "").trim();
  if (!raw) return "";
  let url;
  try {
    url = new URL(raw);
  } catch (error) {
    return "";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "";
  const host = url.hostname.toLowerCase();
  if (!host) return "";
  let path = url.pathname || "/";
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  const out = SAME_SITE.test(host) && path !== "/" ? host + path : host;
  return out.slice(0, 200);
}

const VISIT_SOURCES = {
  tiktok: "tiktok",
  facebook: "facebook",
  bio: "instagram-bio",
  instagram: "instagram-bio",
  "instagram-bio": "instagram-bio",
  "direct/original": "direct/original"
};

export function visitSource(value) {
  const key = String(value || "").trim().toLowerCase();
  return VISIT_SOURCES[key] || "";
}

export function sourceFromSearch(search) {
  const raw = String(search || "").trim().replace(/^\?/, "");
  if (!raw) return "";
  const params = new URLSearchParams(raw);
  return visitSource(params.get("src")) || visitSource(params.get("utm_source")) || "";
}

export function areaFromPath(path, host) {
  if (bareHost(host) === "rates.marwandoesai.com") return "rates";
  const clean = (cleanPath(path) || "/").toLowerCase();
  if (!clean || clean === "/") return "home";
  if (clean === "/rates" || clean.startsWith("/rates/")) return "rates";
  if (clean === "/bio" || clean.startsWith("/bio/") || clean === "/links" || clean.startsWith("/links/")) return "bio";
  if (clean === "/grok-workshop" || clean.startsWith("/grok-workshop/")) return "workshop";
  if (clean === "/grok-private" || clean.startsWith("/grok-private/")) return "grok-private";
  if (clean === "/mirofish-howto" || clean.startsWith("/mirofish-howto/")) return "mirofish";
  if (clean === "/tiktok" || clean.startsWith("/tiktok/")) return "tiktok";
  if (clean === "/facebook" || clean.startsWith("/facebook/")) return "facebook";
  return "other";
}

export function isBot(userAgent) {
  const ua = String(userAgent || "").trim();
  if (!ua) return true;
  return BOT.test(ua);
}

export function validVid(vid) {
  return /^[A-Za-z0-9_-]{8,64}$/.test(String(vid || ""));
}

function validAt(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return false;
  return Number.isFinite(Date.parse(value));
}

function stamp(now) {
  if (now instanceof Date && !Number.isNaN(now.getTime())) return now.toISOString();
  if (validAt(now)) return now;
  return new Date().toISOString();
}

function clipLabel(value) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

function eventList(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return [];
  if (Array.isArray(body.events)) return body.events;
  if (body.t) return [body];
  return [];
}

function normalizeEvent(input, ctx) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  if (input.t !== "pv" && input.t !== "click") return null;
  if (!validVid(input.vid)) return null;
  const path = cleanPath(input.path) || "/";
  const host = bareHost(ctx.host);
  const event = {
    t: input.t,
    at: validAt(input.at) ? input.at : stamp(ctx.now),
    path: path,
    host: host,
    area: areaFromPath(path, host),
    vid: String(input.vid)
  };
  const ref = cleanRef(input.ref);
  if (ref) event.ref = ref;
  if (input.lang === "ar" || input.lang === "en") event.lang = input.lang;
  if (event.area === "workshop") event.src = visitSource(input.src) || "direct/original";
  if (input.t === "click") {
    const label = clipLabel(input.label);
    if (!label) return null;
    event.label = label;
    const href = cleanPath(input.href);
    if (href) event.href = href;
  }
  const country = String(ctx.country || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(country)) event.country = country;
  return event;
}

export function buildEvents(body, context) {
  const ctx = context || {};
  const incoming = eventList(body).slice(0, MAX_BATCH);
  const events = [];
  for (const item of incoming) {
    const event = normalizeEvent(item, ctx);
    if (event) events.push(event);
  }
  return events;
}

export function appendEvents(existing, incoming) {
  const base = Array.isArray(existing) ? existing : [];
  const extra = Array.isArray(incoming) ? incoming : [];
  const next = base.concat(extra);
  if (next.length <= MAX_DAY_EVENTS) return next;
  return next.slice(next.length - MAX_DAY_EVENTS);
}
