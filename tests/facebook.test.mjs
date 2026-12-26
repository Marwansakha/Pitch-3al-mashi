import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "facebook/index.html"), "utf8");
const videosPage = fs.readFileSync(path.join(root, "facebook/videos/index.html"), "utf8");
const bio = fs.readFileSync(path.join(root, "links/index.html"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const data = JSON.parse(fs.readFileSync(path.join(root, "content/videos.json"), "utf8"));
const profile = data.profile;
const APPLY = "https://docs.google.com/forms/d/e/1FAIpQLSdzHPNID8SqfU9JqHYWxutpwpcV9LN7SGdZF_PYBzexhZveZg/viewform";

assert.match(html, /<html lang="ar" dir="rtl">/);
assert.match(html, /p3m-lang/);
assert.match(html, /function setLang/);
assert.match(html, /localStorage\.setItem\("p3m-lang", l\)/);
assert.match(html, /new URLSearchParams\(location\.search\)\.get\("lang"\)/);
assert.match(html, /html\[lang="ar"\] \.en,html\[lang="en"\] \.ar\{display:none!important\}/);
assert.match(html, /<script src="\/js\/track\.js" defer><\/script>/);
assert.match(html, /viewport-fit=cover/);
assert.match(html, /safe-area-inset-top/);
assert.match(html, /safe-area-inset-bottom/);
assert.match(html, /min-height:56px/);
assert.match(html, /text-align:center/);
assert.match(html, /--bg:#F8F6F1/);
assert.match(html, /IBM\+Plex\+Sans\+Arabic/);
assert.match(html, /family=Inter/);

assert.match(html, /src="\/links\/marwan\.jpg"/);
assert.match(html, /alt="مروان أبو سخا"/);
assert.match(html, /\/links\/avatar\.svg/);
assert.match(html, new RegExp(profile.nameAr));
assert.match(html, new RegExp(profile.nameEn));
assert.match(html, new RegExp(profile.bioAr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(html, new RegExp(profile.bioEn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(html, /<p class="handle" dir="ltr">@sakhamarwan<\/p>/);
assert.equal(/<a[^>]*class="handle"/.test(html), false);

assert.match(html, /src="\/links\/grok-bot-mark\.svg"/);
assert.match(html, /وفر ساعتين من يومك/);
assert.match(html, /Save 2 hours a day/);
assert.match(html, /سجّل بالورشة/);
assert.match(html, /<title>مروان أبو سخا \| روابط فيسبوك<\/title>/);
assert.match(html, /name="description" content="روابط مروان أبو سخا على فيسبوك: ورشة Grok Bot، فيديوهات، يوتيوب، وPitch على الماشي\."/);
assert.match(html, /property="og:title" content="مروان أبو سخا \| روابط فيسبوك"/);
assert.match(html, /property="og:description" content="روابط مروان أبو سخا على فيسبوك: ورشة Grok Bot، فيديوهات، يوتيوب، وPitch على الماشي\."/);
assert.match(html, /property="og:url" content="https:\/\/marwandoesai\.com\/facebook"/);
assert.match(html, /name="twitter:title" content="مروان أبو سخا \| روابط فيسبوك"/);
assert.match(html, /Marwan Abu Sakha \| Facebook links/);
assert.equal(html.includes("src=tiktok"), false);
assert.equal(html.includes("utm_source=tiktok"), false);
assert.equal(html.includes("/tiktok"), false);
assert.match(html, /<a class="btn" href="https:\/\/marwandoesai\.com\/grok-workshop\?src=facebook&amp;utm_source=facebook&amp;utm_medium=bio">/);
assert.equal(html.includes("workshop.marwandoesai.com"), false);
assert.equal(/href="\/grok-workshop/.test(html), false);
assert.equal(html.includes("/grok-workshop/register"), false);

const choices = [...html.matchAll(/<a class="choice" href="([^"]+)"([^>]*)>/g)].map((match) => ({
  href: match[1],
  rest: match[2]
}));
assert.deepEqual(choices.map((row) => row.href), [
  "/facebook/videos",
  "https://www.youtube.com/@Marwantalksbiz",
  APPLY,
  "https://www.instagram.com/sakhamarwan/"
]);
assert.equal(html.includes("mailto:"), false);
assert.match(html, /<button class="choice" type="button" id="copyEmail"/);
assert.match(html, /<p class="email-address" id="copyEmailAddress" dir="ltr">marwandoesai@gmail\.com<\/p>/);
assert.match(html, /تم نسخ الإيميل ✓/);
assert.match(html, /Email copied ✓/);
assert.match(html, /navigator\.clipboard\.writeText\(email\)/);
assert.match(html, /input\.select\(\)/);
assert.match(html, /document\.execCommand\("copy"\)/);
assert.match(html, /id="copyEmailInput"/);
choices.forEach((row) => {
  const external = row.href.startsWith("http");
  assert.equal(row.rest.includes('target="_blank"'), external, row.href);
  assert.equal(row.rest.includes('rel="noopener noreferrer"'), external, row.href);
});
assert.match(html, /روابط الفيديوهات/);
assert.match(html, /Video links/);
assert.match(html, /البودكاست على يوتيوب/);
assert.match(html, /YouTube podcast/);
assert.match(html, /سجّل في <bdi dir="ltr">Pitch<\/bdi> على الماشي/);
assert.match(html, /Register for Pitch 3al Mashi/);
assert.match(html, /للإعلانات والتعاون: راسلني/);
assert.match(html, /For ads, email me/);
assert.equal(html.includes("playlist?list="), false);
assert.equal(html.includes("linkedin.com"), false);
assert.equal(html.includes("x.com/"), false);
assert.equal(html.includes("facebook.com"), false);
assert.equal(html.includes("threads.com"), false);
assert.equal(html.includes("tiktok.com"), false);
assert.equal(html.includes('href="/bio"'), false);

const header = html.slice(html.indexOf('<header class="top">'), html.indexOf("</header>"));
assert.match(header, /href="\/"/);
assert.match(header, /id="langBtn"/);
assert.equal(header.includes("قدّم"), false);
assert.equal(header.includes("Apply"), false);
assert.equal(header.includes(APPLY), false);

for (const forbidden of [
  "/pef-startups",
  "/startups",
  "/rates",
  "rates.marwandoesai.com",
  "marwan-content.netlify.app",
  "/mirofish-howto",
  "whatsapp"
]) {
  assert.equal(html.includes(forbidden), false, forbidden);
}

assert.match(html, /rel="canonical" href="https:\/\/marwandoesai\.com\/facebook"/);
assert.match(html, /href="\/favicon\.ico"/);
assert.match(html, /href="\/apple-touch-icon\.png"/);
assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/facebook<\/loc>/);
assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/facebook\/videos<\/loc>/);
assert.match(sitemap, /<loc>https:\/\/marwandoesai\.com\/tiktok<\/loc>/);
assert.match(readme, /Facebook link-in-bio: `\/facebook`/);
assert.match(readme, /`\/facebook\/videos`/);
assert.equal(bio.includes('href="/facebook"'), false, "/bio stays free of a /facebook nav link");

assert.match(videosPage, /<html lang="ar" dir="rtl">/);
assert.match(videosPage, /p3m-lang/);
assert.match(videosPage, /function setLang/);
assert.match(videosPage, /<title>روابط الفيديوهات \| فيسبوك<\/title>/);
assert.match(videosPage, /name="description" content="فيديوهات مروان أبو سخا على فيسبوك، الأحدث أولاً\."/);
assert.match(videosPage, /property="og:url" content="https:\/\/marwandoesai\.com\/facebook\/videos"/);
assert.match(videosPage, /rel="canonical" href="https:\/\/marwandoesai\.com\/facebook\/videos"/);
assert.match(videosPage, /Video links \| Facebook/);
assert.match(videosPage, /<script src="\/js\/facebook-grid\.js" defer><\/script>/);
assert.match(html, /<script src="\/js\/facebook-grid\.js" defer><\/script>/);
assert.match(html, /<section class="reels"/);
assert.match(html, /id="grid"/);
assert.match(html, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(html, /aspect-ratio:9\/16/);
assert.match(videosPage, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
assert.match(videosPage, /aspect-ratio:9\/16/);
assert.match(videosPage, /gap:2px/);
assert.match(videosPage, /href="\/facebook"/);
assert.match(videosPage, /<script src="\/js\/track\.js" defer><\/script>/);
assert.equal(videosPage.includes("/tiktok"), false);
assert.equal(videosPage.includes('href="/bio"'), false);
assert.equal(videosPage.includes("facebookUrl"), false);
assert.equal(bio.includes("facebook/videos"), false);
assert.equal(bio.includes("facebookUrl"), false);
assert.match(readme, /Adding `facebookUrl` to a video puts it on `\/facebook`/);

const tiktokVideos = fs.readFileSync(path.join(root, "tiktok/videos/index.html"), "utf8");
assert.equal(tiktokVideos.includes("facebookUrl"), false);
assert.match(tiktokVideos, /return v && v\.slug && v\.title/);
const titled = data.videos.filter((video) => video && video.slug && video.title);
assert.equal(titled.length, 52);
const facebookEntries = titled.filter((video) => Object.hasOwn(video, "facebookUrl"));
assert.deepEqual(facebookEntries.map((video) => [video.slug, video.facebookUrl]), [
  ["new-type-of-company", "https://www.facebook.com/reel/2132912900930311"],
  ["ai-usage-arab-countries", "https://www.facebook.com/reel/4132131717089494"]
]);

const gridScript = fs.readFileSync(path.join(root, "js/facebook-grid.js"), "utf8");
assert.match(gridScript, /content\/videos\.json/);
assert.match(html, /src=facebook/);
assert.match(videosPage, /<script src="\/js\/track\.js" defer><\/script>/);
const sandbox = { URL, Date, String };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(gridScript, sandbox);
const api = sandbox.P3MFacebookGrid;
const picked = api.facebookVideos(data.videos);
assert.deepEqual(picked.map((video) => video.slug), ["new-type-of-company", "ai-usage-arab-countries"]);
assert.equal(api.facebookUrl(picked[0]), "https://www.facebook.com/reel/2132912900930311");
assert.equal(api.facebookUrl(picked[1]), "https://www.facebook.com/reel/4132131717089494");
assert.equal(api.facebookUrl({ facebookUrl: "javascript:alert(1)" }), "");
assert.equal(api.facebookUrl({ facebookUrl: "http://www.facebook.com/reel/1" }), "");
assert.equal(api.facebookUrl({ facebookUrl: "" }), "");
assert.equal(api.facebookVideos([{ slug: "x", title: "y" }]).length, 0);
assert.ok(api.postedTime(picked[0]) >= api.postedTime(picked[1]));

function domNode(tag) {
  return {
    tag,
    className: "",
    attrs: {},
    children: [],
    text: "",
    set textContent(value) {
      this.text = value;
      this.children = [];
    },
    get textContent() { return this.text; },
    setAttribute(name, value) { this.attrs[name] = value; },
    getAttribute(name) { return this.attrs[name]; },
    appendChild(child) { this.children.push(child); },
    addEventListener() {},
    remove() {}
  };
}
const doc = { createElement: domNode };
const grid = domNode("div");
api.render(doc, grid, [], "en");
assert.equal(grid.attrs["aria-busy"], "false");
assert.equal(grid.children.length, 1);
assert.equal(grid.children[0].className, "empty");
assert.equal(grid.children[0].text, "No Facebook videos yet.");
api.render(doc, grid, picked, "ar");
assert.equal(grid.children.length, 2);
assert.deepEqual(grid.children.map((tile) => tile.attrs.href), [
  "https://www.facebook.com/reel/2132912900930311",
  "https://www.facebook.com/reel/4132131717089494"
]);
for (const tile of grid.children) {
  assert.equal(tile.className, "tile");
  assert.equal(tile.attrs.target, "_blank");
  assert.match(tile.attrs.rel, /noopener/);
  assert.equal(tile.tag, "a");
}
assert.equal(grid.children[0].attrs["aria-label"], "نوع جديد من الشركات");

const copyStart = html.indexOf('var btn = document.getElementById("copyEmail")');
const copyEnd = html.indexOf("</script>", copyStart);
assert.ok(copyStart > 0 && copyEnd > copyStart);
const copyOpen = html.lastIndexOf("<script>", copyStart);
const copyScript = html.slice(copyOpen + "<script>".length, copyEnd);

function runCopy(userAgent, clipboard) {
  const calls = [];
  function field(id, value) {
    const node = {
      id,
      hidden: true,
      value,
      style: {},
      focused: false,
      selected: false,
      range: null,
      removedStyle: false,
      focus() { node.focused = true; },
      blur() { node.focused = false; },
      select() { node.selected = true; calls.push("select"); },
      setSelectionRange(start, end) { node.range = [start, end]; },
      getAttribute() { return ""; },
      setAttribute() {},
      removeAttribute(name) { if (name === "style") node.removedStyle = true; },
      addEventListener(type, fn) { node["on" + type] = fn; }
    };
    return node;
  }
  const btn = field("copyEmail", "");
  const input = field("copyEmailInput", "marwandoesai@gmail.com");
  const note = field("copyEmailNote", "");
  const nodes = { copyEmail: btn, copyEmailInput: input, copyEmailNote: note };
  const sandbox = {
    document: {
      getElementById(id) { return nodes[id] || null; },
      execCommand(command) { calls.push(command); return command === "copy"; }
    },
    navigator: { userAgent, clipboard }
  };
  vm.createContext(sandbox);
  vm.runInContext(copyScript, sandbox);
  return { btn, input, note, calls };
}

const copied = runCopy("Mozilla/5.0", {
  writeText(text) {
    assert.equal(text, "marwandoesai@gmail.com");
    return Promise.resolve();
  }
});
copied.btn.onclick();
await Promise.resolve();
assert.equal(copied.note.hidden, false);
assert.equal(copied.calls.includes("copy"), false);

const blocked = runCopy("Mozilla/5.0", {
  writeText() { return Promise.reject(new Error("blocked")); }
});
blocked.btn.onclick();
await Promise.resolve();
await Promise.resolve();
assert.equal(blocked.calls.includes("select"), true);
assert.equal(blocked.calls.includes("copy"), true);
assert.equal(blocked.note.hidden, false);
assert.deepEqual(blocked.input.range, [0, "marwandoesai@gmail.com".length]);

const webview = runCopy("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 musical_ly_32.0.0", {
  writeText() { return Promise.reject(new Error("webview")); }
});
webview.btn.onclick();
assert.equal(webview.calls.includes("select"), true);
assert.equal(webview.calls.includes("copy"), true);
assert.equal(webview.note.hidden, false);

const missing = runCopy("Mozilla/5.0", undefined);
missing.btn.onclick();
assert.equal(missing.calls.includes("select"), true);
assert.equal(missing.calls.includes("copy"), true);
assert.equal(missing.note.hidden, false);

console.log("facebook page checks passed");
