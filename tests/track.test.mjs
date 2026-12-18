import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAX_DAY_EVENTS,
  ammanDate,
  appendEvents,
  areaFromPath,
  buildEvents,
  cleanPath,
  cleanRef,
  sourceFromSearch,
  visitSource,
  eventKey,
  isBot,
  validVid
} from "../analytics/track.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const now = "2026-11-28T18:00:00.000Z";

assert.equal(eventKey("marwandoesai.com", "2026-11-28"), "events:prod:2026-11-28");
assert.equal(eventKey("WWW.marwandoesai.com", "2026-11-28"), "events:prod:2026-11-28");
assert.equal(eventKey("www.marwandoesai.com:443", "2026-11-28"), "events:prod:2026-11-28");
assert.equal(eventKey("rates.marwandoesai.com", "2026-11-28"), "events:prod:2026-11-28");
assert.equal(eventKey("rates.marwandoesai.com:443", "2026-11-29"), "events:prod:2026-11-29");
assert.equal(eventKey("deploy-preview-14--loquacious-cobbler-451547.netlify.app", "2026-11-28"), "events:preview:2026-11-28");
assert.equal(eventKey("localhost", "2026-11-28"), "events:preview:2026-11-28");
assert.equal(eventKey("", "2026-11-28"), "events:preview:2026-11-28");

assert.equal(areaFromPath("/", "marwandoesai.com"), "home");
assert.equal(areaFromPath("", "marwandoesai.com"), "home");
assert.equal(areaFromPath("/bio", "marwandoesai.com"), "bio");
assert.equal(areaFromPath("/bio/mirofish-howto", "marwandoesai.com"), "bio");
assert.equal(areaFromPath("/bio/mirofish-howto/", "marwandoesai.com"), "bio");
assert.equal(areaFromPath("/links", "marwandoesai.com"), "bio");
assert.equal(areaFromPath("/links/some-video", "marwandoesai.com"), "bio");
assert.equal(areaFromPath("/grok-workshop", "marwandoesai.com"), "workshop");
assert.equal(areaFromPath("/grok-workshop/register", "marwandoesai.com"), "workshop");
assert.equal(areaFromPath("/grok-workshop/thanks", "marwandoesai.com"), "workshop");
assert.equal(areaFromPath("/grok-private", "marwandoesai.com"), "grok-private");
assert.equal(areaFromPath("/grok-private/", "marwandoesai.com"), "grok-private");
assert.equal(areaFromPath("/mirofish-howto", "marwandoesai.com"), "mirofish");
assert.equal(areaFromPath("/mirofish-howto/guide.pdf", "marwandoesai.com"), "mirofish");
assert.equal(areaFromPath("/tiktok", "marwandoesai.com"), "tiktok");
assert.equal(areaFromPath("/tiktok/", "marwandoesai.com"), "tiktok");
assert.equal(areaFromPath("/tiktok/extra", "marwandoesai.com"), "tiktok");
assert.equal(areaFromPath("/tiktok/videos", "marwandoesai.com"), "tiktok");
assert.equal(areaFromPath("/tiktok/videos/", "marwandoesai.com"), "tiktok");
assert.equal(areaFromPath("/tiktok?src=tiktok", "marwandoesai.com"), "tiktok");
assert.equal(areaFromPath("/facebook", "marwandoesai.com"), "facebook");
assert.equal(areaFromPath("/facebook/", "marwandoesai.com"), "facebook");
assert.equal(areaFromPath("/facebook/extra", "marwandoesai.com"), "facebook");
assert.equal(areaFromPath("/facebook/videos", "marwandoesai.com"), "facebook");
assert.equal(areaFromPath("/facebook/videos/", "marwandoesai.com"), "facebook");
assert.equal(areaFromPath("/facebook?src=facebook", "marwandoesai.com"), "facebook");
assert.equal(areaFromPath("/rates", "marwandoesai.com"), "rates");
assert.equal(areaFromPath("/rates/mm", "marwandoesai.com"), "rates");
assert.equal(areaFromPath("/rates/c7", "marwandoesai.com"), "rates");
assert.equal(areaFromPath("/rates/a8", "marwandoesai.com"), "rates");
assert.equal(areaFromPath("/", "rates.marwandoesai.com"), "rates");
assert.equal(areaFromPath("/mm", "rates.marwandoesai.com"), "rates");
assert.equal(areaFromPath("/c7", "rates.marwandoesai.com"), "rates");
assert.equal(areaFromPath("/a8", "rates.marwandoesai.com"), "rates");
assert.equal(areaFromPath("/somewhere", "marwandoesai.com"), "other");

assert.equal(cleanPath("/thanks?email=test@example.com"), "/thanks");
assert.equal(cleanPath("/thanks/?email=test@example.com#paid"), "/thanks");
assert.equal(cleanPath("https://marwandoesai.com/grok-workshop/thanks?email=test@example.com#x"), "/grok-workshop/thanks");
assert.equal(cleanPath("https://workshop.marwandoesai.com/grok-workshop?src=bio"), "/grok-workshop");
assert.equal(cleanPath("https://workshop.marwandoesai.com/grok-workshop?src=tiktok&utm_source=tiktok&utm_medium=bio"), "/grok-workshop");
assert.equal(areaFromPath("https://workshop.marwandoesai.com/grok-workshop?src=bio", "marwandoesai.com"), "workshop");
assert.equal(cleanPath("https://buy.stripe.com/abc?prefilled_email=test@example.com"), "/abc");
assert.equal(cleanPath("/grok-workshop/"), "/grok-workshop");
assert.equal(cleanPath("/"), "/");
assert.equal(cleanPath(""), "");
assert.equal(cleanPath("#agenda"), "");
assert.equal(cleanPath("mailto:test@example.com"), "");
assert.equal(cleanRef("https://instagram.com/p/abc?utm=1"), "instagram.com");
assert.equal(cleanRef("https://marwandoesai.com/bio/foo?email=test@example.com"), "marwandoesai.com/bio/foo");
assert.equal(cleanRef("https://rates.marwandoesai.com/mm?x=1#y"), "rates.marwandoesai.com/mm");
assert.equal(cleanRef("https://rates.marwandoesai.com/c7?x=1#y"), "rates.marwandoesai.com/c7");
assert.equal(cleanRef("https://rates.marwandoesai.com/a8?x=1#y"), "rates.marwandoesai.com/a8");
assert.equal(cleanRef("https://www.marwandoesai.com/"), "www.marwandoesai.com");
assert.equal(cleanRef("mailto:test@example.com"), "");

assert.equal(isBot(""), true);
assert.equal(isBot("   "), true);
assert.equal(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), true);
assert.equal(isBot("JackBot/1.0"), true);
assert.equal(isBot("website-monitor"), true);
assert.equal(isBot("Mozilla/5.0 (compatible; Netlify/1.0)"), true);
assert.equal(isBot("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"), false);

assert.equal(validVid("abcdefgh"), true);
assert.equal(validVid("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"), true);
assert.equal(validVid("abc_def-1"), true);
assert.equal(validVid("short"), false);
assert.equal(validVid("has space"), false);
assert.equal(validVid("bad.vid!!"), false);
assert.equal(validVid("a".repeat(65)), false);

assert.equal(ammanDate("2026-11-28T20:59:59.000Z"), "2026-11-28");
assert.equal(ammanDate("2026-11-28T21:00:00.000Z"), "2026-11-29");
assert.equal(ammanDate("2026-11-28T22:30:00.000Z"), "2026-11-29");

const preview = buildEvents({
  t: "pv",
  path: "/",
  host: "marwandoesai.com",
  area: "home",
  country: "US",
  vid: "visitor_1",
  email: "test@example.com",
  ip: "203.0.113.8",
  ua: "Mozilla/5.0"
}, {
  host: "deploy-preview-9--loquacious-cobbler-451547.netlify.app",
  country: "JO",
  now: "2026-11-28T21:30:00.000Z"
});
assert.equal(preview.length, 1);
assert.equal(preview[0].host, "deploy-preview-9--loquacious-cobbler-451547.netlify.app");
assert.equal(preview[0].area, "home");
assert.equal(preview[0].country, "JO");
assert.equal(preview[0].at, "2026-11-28T21:30:00.000Z");
assert.equal(preview[0].path, "/");
assert.equal("email" in preview[0], false);
assert.equal("ip" in preview[0], false);
assert.equal("ua" in preview[0], false);

const ratesHome = buildEvents({
  t: "pv",
  path: "/",
  area: "home",
  vid: "abcdefgh"
}, { host: "rates.marwandoesai.com", country: "", now: now });
assert.equal(ratesHome[0].area, "rates");
assert.equal(ratesHome[0].country, undefined);
assert.equal(eventKey(ratesHome[0].host, ammanDate(now)), "events:prod:2026-11-28");

const click = buildEvents({
  events: [{
    t: "click",
    path: "/grok-workshop/thanks?email=test@example.com",
    vid: "abcdefgh",
    label: "  ادفع الآن  ",
    href: "https://buy.stripe.com/abc?prefilled_email=test@example.com",
    ref: "https://marwandoesai.com/grok-workshop/register?email=test@example.com",
    email: "test@example.com",
    ip: "203.0.113.8",
    ua: "Mozilla/5.0",
    lang: "ar"
  }, {
    t: "click",
    path: "/bio",
    vid: "abcdefgh"
  }, {
    t: "pv",
    path: "/bio/mirofish-howto?email=test@example.com#top",
    vid: "abcdefgh",
    label: "should-not-stick",
    href: "/ignored",
    lang: "fr"
  }]
}, { host: "marwandoesai.com", country: "JO", now: now });
assert.equal(click.length, 2);
assert.equal(click[0].t, "click");
assert.equal(click[0].label, "ادفع الآن");
assert.equal(click[0].path, "/grok-workshop/thanks");
assert.equal(click[0].href, "/abc");
assert.equal(click[0].ref, "marwandoesai.com/grok-workshop/register");
assert.equal(click[0].area, "workshop");
assert.equal(click[0].lang, "ar");
assert.equal(click[1].t, "pv");
assert.equal(click[1].path, "/bio/mirofish-howto");
assert.equal(click[1].area, "bio");
assert.equal(click[1].label, undefined);
assert.equal(click[1].href, undefined);
assert.equal(click[1].lang, undefined);
assert.equal(JSON.stringify(click).includes("test@example.com"), false);
assert.equal(JSON.stringify(click).includes("203.0.113.8"), false);
assert.equal(JSON.stringify(click).includes("email"), false);

const single = buildEvents({ t: "pv", path: "/mirofish-howto/", vid: "abcdefgh" }, { host: "marwandoesai.com", now: now });
assert.equal(single[0].path, "/mirofish-howto");
assert.equal(single[0].area, "mirofish");
assert.equal(buildEvents({ events: [{ t: "pv", path: "/", vid: "no" }] }, { host: "marwandoesai.com", now: now }).length, 0);

assert.equal(visitSource("tiktok"), "tiktok");
assert.equal(visitSource("facebook"), "facebook");
assert.equal(visitSource("bio"), "instagram-bio");
assert.equal(visitSource("instagram"), "instagram-bio");
assert.equal(visitSource("instagram-bio"), "instagram-bio");
assert.equal(visitSource("direct/original"), "direct/original");
assert.equal(visitSource("other"), "");
assert.equal(sourceFromSearch("?src=tiktok&utm_medium=bio"), "tiktok");
assert.equal(sourceFromSearch("utm_source=tiktok&utm_medium=bio"), "tiktok");
assert.equal(sourceFromSearch("?src=facebook&utm_medium=bio"), "facebook");
assert.equal(sourceFromSearch("utm_source=facebook&utm_medium=bio"), "facebook");
assert.equal(sourceFromSearch("?src=bio"), "instagram-bio");
assert.equal(sourceFromSearch("?utm_source=instagram&utm_medium=bio"), "instagram-bio");
assert.equal(sourceFromSearch(""), "");
const tiktokVisit = buildEvents({ t: "pv", path: "/grok-workshop?src=tiktok", vid: "abcdefgh", src: "tiktok" }, { host: "marwandoesai.com", now: now });
assert.equal(tiktokVisit[0].path, "/grok-workshop");
assert.equal(tiktokVisit[0].area, "workshop");
assert.equal(tiktokVisit[0].src, "tiktok");
const facebookVisit = buildEvents({ t: "pv", path: "/grok-workshop?src=facebook", vid: "abcdefgh", src: "facebook" }, { host: "marwandoesai.com", now: now });
assert.equal(facebookVisit[0].path, "/grok-workshop");
assert.equal(facebookVisit[0].area, "workshop");
assert.equal(facebookVisit[0].src, "facebook");
const bioVisit = buildEvents({ t: "click", path: "/grok-workshop/register", vid: "abcdefgh", label: "احجز", src: "bio" }, { host: "marwandoesai.com", now: now });
assert.equal(bioVisit[0].src, "instagram-bio");
const directVisit = buildEvents({ t: "pv", path: "/grok-workshop", vid: "abcdefgh" }, { host: "marwandoesai.com", now: now });
assert.equal(directVisit[0].src, "direct/original");
const homeVisit = buildEvents({ t: "pv", path: "/", vid: "abcdefgh", src: "tiktok" }, { host: "marwandoesai.com", now: now });
assert.equal(homeVisit[0].src, undefined);

const batch = [];
for (let i = 0; i < 25; i++) batch.push({ t: "pv", path: "/bio", vid: "abcdefgh" });
assert.equal(buildEvents({ events: batch }, { host: "marwandoesai.com", now: now }).length, 20);

const full = [];
for (let i = 0; i < MAX_DAY_EVENTS; i++) full.push({ t: "pv", path: "/", vid: "abcdefgh", n: i });
const capped = appendEvents(full, [{ t: "pv", path: "/bio", vid: "abcdefgh", n: "new" }]);
assert.equal(capped.length, MAX_DAY_EVENTS);
assert.equal(capped[0].n, 1);
assert.equal(capped[capped.length - 1].n, "new");
assert.equal(appendEvents(null, [{ t: "pv" }]).length, 1);

const clientTrack = fs.readFileSync(path.join(root, "js/track.js"), "utf8");
assert.match(clientTrack, /if \(key === "tiktok"\) return "tiktok";/);
assert.match(clientTrack, /if \(key === "facebook"\) return "facebook";/);
const register = fs.readFileSync(path.join(root, "grok-workshop/register/index.html"), "utf8");
const thanks = fs.readFileSync(path.join(root, "grok-workshop/thanks/index.html"), "utf8");
assert.match(register, /stored === "tiktok" \|\| stored === "facebook" \|\| stored === "instagram-bio"/);
assert.match(thanks, /stored === "tiktok" \|\| stored === "facebook" \|\| stored === "instagram-bio"/);

const tag = '<script src="/js/track.js" defer></script>';
for (const file of [
  "index.html",
  "links/index.html",
  "grok-workshop/index.html",
  "grok-workshop/register/index.html",
  "grok-workshop/thanks/index.html",
  "grok-private/index.html",
  "mirofish-howto/index.html",
  "rates/index.html",
  "rates/mm/index.html",
  "rates/c7/index.html",
  "rates/a8/index.html",
  "rates/about/index.html",
  "rates/q6/index.html",
  "rates/h5/index.html"
]) {
  const html = fs.readFileSync(path.join(root, file), "utf8");
  assert.equal(html.split(tag).length - 1, 1, file);
}
const builder = fs.readFileSync(path.join(root, "rates/build.mjs"), "utf8");
assert.equal(builder.split(tag).length - 1, 3, "rates/build.mjs");

console.log("track passed");
