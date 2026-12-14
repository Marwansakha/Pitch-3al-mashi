import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ratesHost, { RATES_HOST, hostIsRates, routeRatesPath } from "../netlify/edge-functions/rates-host.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

assert.equal(hostIsRates("https://rates.marwandoesai.com/mm/", ""), true);
assert.equal(hostIsRates("http://127.0.0.1:8899/mm", "rates.marwandoesai.com"), true);
assert.equal(hostIsRates("http://localhost:8888/", "rates.marwandoesai.com:8888"), true);
assert.equal(hostIsRates("https://marwandoesai.com/", "marwandoesai.com"), false);
assert.equal(hostIsRates("https://marwandoesai.com/", "rates.marwandoesai.com"), false);
assert.equal(hostIsRates("https://deploy-preview-9--loquacious-cobbler-451547.netlify.app/", "rates.marwandoesai.com"), false);
assert.equal(hostIsRates("https://loquacious-cobbler-451547.netlify.app/", ""), false);

assert.equal(routeRatesPath("/"), "/rates/index.html");
assert.equal(routeRatesPath("/mm"), "/rates/mm/index.html");
assert.equal(routeRatesPath("/mm/"), "/rates/mm/index.html");
assert.equal(routeRatesPath("/c7"), "/rates/c7/index.html");
assert.equal(routeRatesPath("/c7/"), "/rates/c7/index.html");
assert.equal(routeRatesPath("/a8"), "/rates/a8/index.html");
assert.equal(routeRatesPath("/a8/"), "/rates/a8/index.html");
assert.equal(routeRatesPath("/kk"), "/rates/kk/index.html");
assert.equal(routeRatesPath("/kk/"), "/rates/kk/index.html");
assert.equal(routeRatesPath("/bio"), "/rates/bio/index.html");
assert.equal(routeRatesPath("/bio/"), "/rates/bio/index.html");
assert.equal(routeRatesPath("/bio.html"), "/rates/bio/index.html");
assert.equal(routeRatesPath("/bio.htm"), "/rates/bio/index.html");
assert.equal(routeRatesPath("/bio/index.html"), "/rates/bio/index.html");
assert.equal(routeRatesPath("/bio/index.htm"), "/rates/bio/index.html");
assert.equal(routeRatesPath("/index.html"), "/rates/index.html");
assert.equal(routeRatesPath("/index.htm"), "/rates/index.html");
assert.equal(routeRatesPath("/links"), "/rates/links/index.html");
assert.equal(routeRatesPath("/links/index.html"), "/rates/links/index.html");
assert.equal(routeRatesPath("/grok-workshop"), "/rates/grok-workshop/index.html");
assert.equal(routeRatesPath("/grok-workshop/index.html"), "/rates/grok-workshop/index.html");
assert.equal(routeRatesPath("/rates"), null);
assert.equal(routeRatesPath("/rates/"), null);
assert.equal(routeRatesPath("/rates/mm"), null);
assert.equal(routeRatesPath("/rates/mm/"), null);
assert.equal(routeRatesPath("/rates/c7"), null);
assert.equal(routeRatesPath("/rates/c7/"), null);
assert.equal(routeRatesPath("/rates/a8"), null);
assert.equal(routeRatesPath("/rates/a8/"), null);
assert.equal(routeRatesPath("/rates/insights.js"), null);
assert.equal(routeRatesPath("/rates/card.css"), null);
assert.equal(routeRatesPath("/rates/marwan.jpg"), null);
assert.equal(routeRatesPath("/rates/insights/insight-1.webp"), null);
assert.equal(routeRatesPath("/rates/fonts/fraunces-roman-500.woff2"), null);
assert.equal(routeRatesPath("/.netlify/functions/creator-metrics"), null);
assert.equal(routeRatesPath("/js/track.js"), null);
assert.equal(routeRatesPath("/js/facebook-grid.js"), "/rates/.not-a-page");
const ratesTrack = await ratesHost(new Request("https://rates.marwandoesai.com/js/track.js"));
assert.equal(ratesTrack, undefined);
const mainTrack = await ratesHost(new Request("https://marwandoesai.com/js/track.js"));
assert.equal(mainTrack, undefined);
assert.equal(routeRatesPath("/favicon.ico"), null);
assert.equal(routeRatesPath("/favicon.svg"), null);
assert.equal(routeRatesPath("/favicon-32.png"), null);
assert.equal(routeRatesPath("/apple-touch-icon.png"), null);
assert.equal(routeRatesPath("/grok-workshop/register"), "/rates/.not-a-page");
assert.equal(routeRatesPath("/bio/google-maps-leads"), "/rates/.not-a-page");
assert.equal(routeRatesPath("/links/avatar.svg"), "/rates/.not-a-page");
assert.equal(routeRatesPath("/.."), null);

assert.equal(RATES_HOST, "rates.marwandoesai.com");

function headerRules(toml) {
  const rules = [];
  for (const part of toml.split("[[headers]]").slice(1)) {
    const block = part.split(/\n\[\[/)[0];
    const pathMatch = block.match(/^\s*for\s*=\s*"([^"]+)"/m);
    const robots = block.match(/X-Robots-Tag\s*=\s*"([^"]+)"/);
    if (pathMatch && robots) rules.push({ for: pathMatch[1], robots: robots[1] });
  }
  return rules;
}

function ruleMatches(pattern, pathname) {
  const body = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp("^" + body + "$").test(pathname);
}

function robotsHeader(pathname, rules) {
  const hits = rules.filter((rule) => ruleMatches(rule.for, pathname));
  return hits.length ? hits[hits.length - 1].robots : "";
}

function fileFor(pathname) {
  let rel = pathname;
  if (rel.endsWith("/")) rel += "index.html";
  else if (!path.posix.extname(rel)) rel += "/index.html";
  return path.join(root, rel.replace(/^\/+/, ""));
}

const robotsRules = headerRules(fs.readFileSync(path.join(root, "netlify.toml"), "utf8"));

async function resolveCard(publicUrl) {
  const request = new Request(publicUrl);
  const rewritten = await ratesHost(request);
  const servedPath = rewritten ? new URL(rewritten).pathname : new URL(publicUrl).pathname;
  const file = fileFor(servedPath);
  const html = fs.readFileSync(file, "utf8");
  return { servedPath, file, html, robots: robotsHeader(servedPath, robotsRules) };
}

for (const publicUrl of [
  "https://marwandoesai.com/rates/c7/",
  "https://rates.marwandoesai.com/c7/"
]) {
  const resolved = await resolveCard(publicUrl);
  assert.equal(resolved.file.endsWith(`${path.sep}rates${path.sep}c7${path.sep}index.html`), true, publicUrl);
  assert.match(resolved.html, /<meta name="robots" content="noindex">/, publicUrl);
  assert.equal(resolved.robots, "noindex", publicUrl + " " + resolved.servedPath);
}

for (const publicUrl of [
  "https://marwandoesai.com/rates/a8/",
  "https://rates.marwandoesai.com/a8/"
]) {
  const resolved = await resolveCard(publicUrl);
  assert.equal(resolved.file.endsWith(`${path.sep}rates${path.sep}a8${path.sep}index.html`), true, publicUrl);
  assert.match(resolved.html, /<meta name="robots" content="noindex">/, publicUrl);
  assert.equal(resolved.robots, "noindex", publicUrl + " " + resolved.servedPath);
}

console.log("rates host tests passed");
