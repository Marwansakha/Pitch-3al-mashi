import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const toml = fs.readFileSync(path.join(root, "netlify.toml"), "utf8");
const robots = fs.readFileSync(path.join(root, "robots.txt"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");

const pages = [
  ["m1/index.html", "https://marwandoesai.com/proposals/m1/", "/proposals/m1/ar/", "https://marwandoesai.com/proposals/m1/preview.jpg"],
  ["m1/ar/index.html", "https://marwandoesai.com/proposals/m1/ar/", "/proposals/m1/", "https://marwandoesai.com/proposals/m1/preview.jpg"],
  ["r1/index.html", "https://marwandoesai.com/proposals/r1/", "/proposals/r1/ar/", "https://marwandoesai.com/proposals/r1/preview.jpg"],
  ["r1/ar/index.html", "https://marwandoesai.com/proposals/r1/ar/", "/proposals/r1/", "https://marwandoesai.com/proposals/r1/preview.jpg"],
];

for (const [file, url, langHref, image] of pages) {
  const html = fs.readFileSync(path.join(root, "proposals", file), "utf8");
  assert.match(html, /noindex,\s*nofollow/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${url}">`));
  assert.match(html, new RegExp(`<meta property="og:url" content="${url}">`));
  assert.match(html, new RegExp(`<meta property="og:image" content="${image}">`));
  assert.match(html, new RegExp(`<meta name="twitter:image" content="${image}">`));
  assert.match(html, new RegExp(`href="${langHref}"`));
  assert.equal(html.includes("mds-proposals-1214.netlify.app"), false, file);
  assert.equal(html.includes("proposals.marwandoesai.com"), false, file);
}

for (const image of ["m1/preview.jpg", "r1/preview.jpg"]) {
  const bytes = fs.readFileSync(path.join(root, "proposals", image));
  assert.equal(bytes.subarray(0, 3).toString("hex"), "ffd8ff", image);
}

assert.match(robots, /^Allow: \/$/m);
assert.match(robots, /^Disallow: \/proposals\/$/m);
assert.match(robots, /^Sitemap: https:\/\/marwandoesai\.com\/sitemap\.xml$/m);
assert.equal(sitemap.includes("/proposals"), false);
assert.equal(sitemap.includes("proposals"), false);

assert.match(toml, /from = "\/proposals\/m1"\n\s*to = "\/proposals\/m1\/index\.html"\n\s*status = 200\n\s*force = true/);
assert.match(toml, /from = "\/proposals\/m1\/ar"\n\s*to = "\/proposals\/m1\/ar\/index\.html"\n\s*status = 200\n\s*force = true/);
assert.match(toml, /from = "\/proposals\/r1"\n\s*to = "\/proposals\/r1\/index\.html"\n\s*status = 200\n\s*force = true/);
assert.match(toml, /from = "\/proposals\/r1\/ar"\n\s*to = "\/proposals\/r1\/ar\/index\.html"\n\s*status = 200\n\s*force = true/);
assert.match(toml, /for = "\/proposals"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/proposals\/"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);
assert.match(toml, /for = "\/proposals\/\*"\n\s*\[headers\.values\]\n\s*X-Robots-Tag = "noindex, nofollow"/);

function walk(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "proposals") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else if (entry.name.endsWith(".html") || entry.name.endsWith(".xml")) found.push(full);
  }
  return found;
}

for (const file of walk(root)) {
  const text = fs.readFileSync(file, "utf8");
  assert.equal(text.includes("/proposals"), false, path.relative(root, file) + " links to /proposals");
}

console.log("proposal page tests passed");
