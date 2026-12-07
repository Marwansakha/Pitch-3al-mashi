(function (root) {
  var DATA_URL = "/content/videos.json";

  function postedTime(v) {
    var raw = v.postedAt || v.posted_at || "";
    if (raw) {
      var full = Date.parse(raw);
      if (!isNaN(full)) return full;
    }
    if (v.date) {
      var day = Date.parse(String(v.date).slice(0, 10) + "T00:00:00");
      if (!isNaN(day)) return day;
    }
    return 0;
  }

  function sortVideos(list) {
    return list.slice().sort(function (a, b) { return postedTime(b) - postedTime(a); });
  }

  function facebookUrl(v) {
    var raw = v && typeof v.facebookUrl === "string" ? v.facebookUrl.trim() : "";
    if (!raw) return "";
    try {
      var parsed = new URL(raw);
      if (parsed.protocol !== "https:") return "";
      var host = parsed.hostname.toLowerCase().replace(/^www\./, "");
      if (host !== "facebook.com" && host !== "m.facebook.com") return "";
      return parsed.href;
    } catch (e) {
      return "";
    }
  }

  function facebookVideos(list) {
    var source = Array.isArray(list) ? list : [];
    return sortVideos(source.filter(function (v) {
      return !!(v && v.slug && v.title && facebookUrl(v));
    }));
  }

  function titleFor(v, lang) {
    if (lang === "en") return v.titleEn || v.title || "";
    return v.title || v.titleEn || "";
  }

  function safeThumb(u) {
    if (!u || typeof u !== "string") return "";
    u = u.trim();
    if (u.charAt(0) === "/" && u.indexOf("//") !== 0) return u;
    try {
      var base = root.location && root.location.origin ? root.location.origin : "https://marwandoesai.com";
      var parsed = new URL(u, base);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
    } catch (e) {}
    return "";
  }

  function playMark(doc) {
    var play = doc.createElement("span");
    play.className = "play";
    play.setAttribute("aria-hidden", "true");
    var svg = doc.createElement("svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "12");
    svg.setAttribute("height", "12");
    var path = doc.createElement("path");
    path.setAttribute("d", "M9 7.5v9l8-4.5-8-4.5z");
    path.setAttribute("fill", "currentColor");
    svg.appendChild(path);
    play.appendChild(svg);
    return play;
  }

  function render(doc, grid, videos, lang) {
    grid.textContent = "";
    grid.setAttribute("aria-busy", "false");
    if (!videos.length) {
      var empty = doc.createElement("p");
      empty.className = "empty";
      empty.textContent = lang === "en" ? "No Facebook videos yet." : "ما في فيديوهات على فيسبوك بعد.";
      grid.appendChild(empty);
      return;
    }
    var added = 0;
    videos.forEach(function (v, index) {
      var href = facebookUrl(v);
      if (!href) return;
      var a = doc.createElement("a");
      a.className = "tile";
      a.setAttribute("href", href);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
      a.setAttribute("aria-label", titleFor(v, lang));
      var src = safeThumb(v.thumbnail);
      if (src) {
        var img = doc.createElement("img");
        img.setAttribute("src", src);
        img.setAttribute("alt", "");
        img.setAttribute("loading", index < 9 ? "eager" : "lazy");
        img.setAttribute("decoding", "async");
        img.addEventListener("error", function () { img.remove(); });
        a.appendChild(img);
      }
      a.appendChild(playMark(doc));
      grid.appendChild(a);
      added += 1;
    });
    if (!added) {
      var note = doc.createElement("p");
      note.className = "empty";
      note.textContent = lang === "en" ? "No Facebook videos yet." : "ما في فيديوهات على فيسبوك بعد.";
      grid.appendChild(note);
    }
  }

  root.P3MFacebookGrid = {
    postedTime: postedTime,
    sortVideos: sortVideos,
    facebookUrl: facebookUrl,
    facebookVideos: facebookVideos,
    render: render
  };

  var doc = root.document;
  if (!doc || !doc.getElementById || !doc.createElement) return;
  var grid = doc.getElementById("grid");
  if (!grid) return;
  var videos = [];
  var status = "loading";

  function lang() {
    var value = (doc.documentElement && doc.documentElement.lang) || "ar";
    return value === "en" ? "en" : "ar";
  }

  function showError() {
    grid.textContent = "";
    grid.setAttribute("aria-busy", "false");
    var p = doc.createElement("p");
    p.className = "err";
    p.textContent = lang() === "en" ? "Couldn't load the videos." : "ما قدرنا نحمّل الفيديوهات.";
    grid.appendChild(p);
  }

  function paint() {
    if (status === "error") showError();
    else render(doc, grid, videos, lang());
  }

  if (root.MutationObserver && doc.documentElement) {
    new root.MutationObserver(function () {
      if (status !== "loading") paint();
    }).observe(doc.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  if (typeof root.fetch !== "function") return;
  root.fetch(DATA_URL, { headers: { "Accept": "application/json" } })
    .then(function (res) {
      if (!res.ok) throw new Error("bad status");
      return res.json();
    })
    .then(function (data) {
      videos = facebookVideos(data && data.videos);
      status = "ready";
      paint();
    })
    .catch(function () {
      status = "error";
      showError();
    });
})(typeof window !== "undefined" ? window : this);
