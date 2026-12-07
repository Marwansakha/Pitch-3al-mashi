(function () {
  try {
    var ua = navigator.userAgent || "";
    if (navigator.webdriver || !ua || /bot|spider|crawl|slurp|facebookexternalhit|pingdom|lighthouse|headless|prerender|netlify|jackbot|website-monitor/i.test(ua)) return;

    var ENDPOINT = "/.netlify/functions/track";
    var SRC_KEY = "mda-workshop-src";
    var queue = [];
    var timer = 0;
    var lastPath = "";
    var lastKey = "";
    var lastAt = 0;
    var vid = "";

    function clip(value) {
      return String(value || "").replace(/\s+/g, " ").trim().slice(0, 80);
    }

    function visitorId() {
      if (vid) return vid;
      var key = "mda-vid";
      var stored = "";
      try { stored = localStorage.getItem(key) || ""; } catch (error) {}
      if (/^[A-Za-z0-9_-]{8,64}$/.test(stored)) {
        vid = stored;
        return vid;
      }
      try {
        if (crypto.randomUUID) vid = crypto.randomUUID();
      } catch (error) {}
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(vid)) vid = fallbackId();
      try { localStorage.setItem(key, vid); } catch (error) {}
      return vid;
    }

    function fallbackId() {
      var chars = "abcdefghijklmnopqrstuvwxyz0123456789";
      var out = "v";
      var i;
      try {
        var bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        for (i = 0; i < bytes.length; i++) out += chars.charAt(bytes[i] % chars.length);
        return out;
      } catch (error) {}
      for (i = 0; i < 16; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
      return out;
    }

    function pageLang() {
      var lang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
      if (lang.indexOf("ar") === 0) return "ar";
      if (lang.indexOf("en") === 0) return "en";
      return "";
    }

    function cleanUrlPath(value) {
      if (!value) return "";
      try {
        var url = new URL(value, location.origin);
        if (url.protocol !== "http:" && url.protocol !== "https:") return "";
        var path = url.pathname || "/";
        if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
        return path || "";
      } catch (error) {
        return "";
      }
    }

    function currentPath() {
      return cleanUrlPath(location.pathname || "/") || "/";
    }

    function namedSource(value) {
      var key = String(value || "").trim().toLowerCase();
      if (key === "tiktok") return "tiktok";
      if (key === "facebook") return "facebook";
      if (key === "bio" || key === "instagram" || key === "instagram-bio") return "instagram-bio";
      return "";
    }

    function querySource() {
      var params;
      try { params = new URLSearchParams(location.search || ""); } catch (error) { return ""; }
      return namedSource(params.get("src")) || namedSource(params.get("utm_source"));
    }

    function workshopPath(path) {
      return path === "/grok-workshop" || path.indexOf("/grok-workshop/") === 0;
    }

    function workshopSource(path) {
      if (!workshopPath(path)) return "";
      var fromQuery = querySource();
      if (fromQuery) {
        try { sessionStorage.setItem(SRC_KEY, fromQuery); } catch (error) {}
        return fromQuery;
      }
      var stored = "";
      try { stored = sessionStorage.getItem(SRC_KEY) || ""; } catch (error) {}
      return namedSource(stored) || "direct/original";
    }

    function cleanRef(referrer) {
      if (!referrer) return "";
      try {
        var url = new URL(referrer);
        if (url.protocol !== "http:" && url.protocol !== "https:") return "";
        var host = url.hostname.toLowerCase();
        var same = /(^|\.)marwandoesai\.com$/i.test(host) || /loquacious-cobbler-451547\.netlify\.app$/i.test(host);
        var path = url.pathname || "/";
        if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
        var out = same && path !== "/" ? host + path : host;
        return out.slice(0, 200);
      } catch (error) {
        return "";
      }
    }

    function hidden(node) {
      if (node.getAttribute("aria-hidden") === "true" || node.hasAttribute("hidden")) return true;
      var style = window.getComputedStyle(node);
      return !style || style.display === "none" || style.visibility === "hidden";
    }

    function visibleText(el) {
      var parts = [];
      function walk(node) {
        if (node.nodeType === 3) {
          if (node.nodeValue && node.nodeValue.trim()) parts.push(node.nodeValue);
          return;
        }
        if (node.nodeType !== 1 || hidden(node)) return;
        var children = node.childNodes;
        for (var i = 0; i < children.length; i++) walk(children[i]);
      }
      var children = el.childNodes;
      for (var i = 0; i < children.length; i++) walk(children[i]);
      return clip(parts.join(" "));
    }

    function hrefOf(el) {
      var raw = el.getAttribute && el.getAttribute("href");
      if (!raw) return "";
      var trimmed = String(raw).trim();
      if (!trimmed || trimmed.charAt(0) === "#" || trimmed.charAt(0) === "?") return "";
      return cleanUrlPath(trimmed);
    }

    function labelFor(el) {
      var track = el.getAttribute("data-track");
      if (track && track !== "off" && track.trim()) return clip(track);
      var aria = el.getAttribute("aria-label");
      if (aria && aria.trim()) return clip(aria);
      var text = visibleText(el);
      if (text) return text;
      if (el.tagName === "INPUT") {
        var value = el.value || el.getAttribute("value") || "";
        if (String(value).trim()) return clip(value);
      }
      var name = el.getAttribute("name");
      if (name && name.trim()) return clip(name);
      var href = hrefOf(el);
      if (href) return clip(href);
      var img = el.querySelector && el.querySelector("img[alt]");
      var alt = img && img.getAttribute("alt");
      if (alt && alt.trim()) return clip(alt);
      return "";
    }

    function flush() {
      if (timer) {
        clearTimeout(timer);
        timer = 0;
      }
      if (!queue.length) return;
      var batch = queue.splice(0, 20);
      var body = JSON.stringify({ events: batch });
      var sent = false;
      try {
        if (navigator.sendBeacon) {
          sent = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
        }
      } catch (error) {}
      if (!sent) {
        try {
          fetch(ENDPOINT, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: body,
            keepalive: true
          }).catch(function () {});
        } catch (error) {}
      }
      if (queue.length) flush();
    }

    function enqueue(event) {
      queue.push(event);
      if (queue.length >= 5) flush();
      else if (!timer) timer = setTimeout(flush, 5000);
    }

    function pageview() {
      var path = currentPath();
      if (path === lastPath) return;
      lastPath = path;
      var event = { t: "pv", path: path, vid: visitorId() };
      var lang = pageLang();
      if (lang) event.lang = lang;
      var ref = cleanRef(document.referrer);
      if (ref) event.ref = ref;
      var src = workshopSource(path);
      if (src) event.src = src;
      enqueue(event);
    }

    function clickTarget(event) {
      var node = event.target;
      if (!node) return null;
      if (node.nodeType === 3) node = node.parentElement;
      if (!node || !node.closest) return null;
      return node.closest("a, button, [role='button'], input[type='button'], input[type='submit']");
    }

    function onClick(event) {
      var el = clickTarget(event);
      if (!el || el.getAttribute("data-track") === "off") return;
      var label = labelFor(el);
      if (!label) return;
      var href = hrefOf(el);
      var key = label + "\n" + href;
      var now = Date.now();
      if (key === lastKey && now - lastAt < 400) return;
      lastKey = key;
      lastAt = now;
      var item = { t: "click", path: currentPath(), vid: visitorId(), label: label };
      if (href) item.href = href;
      var src = workshopSource(item.path);
      if (src) item.src = src;
      var lang = pageLang();
      if (lang) item.lang = lang;
      enqueue(item);
    }

    var pushState = history.pushState;
    var replaceState = history.replaceState;
    history.pushState = function () {
      var result = pushState.apply(this, arguments);
      try { pageview(); } catch (error) {}
      return result;
    };
    history.replaceState = function () {
      var result = replaceState.apply(this, arguments);
      try { pageview(); } catch (error) {}
      return result;
    };
    window.addEventListener("popstate", function () {
      try { pageview(); } catch (error) {}
    });
    document.addEventListener("click", function (event) {
      try { onClick(event); } catch (error) {}
    }, true);
    window.addEventListener("pagehide", function () {
      try { flush(); } catch (error) {}
    });
    document.addEventListener("visibilitychange", function () {
      try {
        if (document.visibilityState === "hidden") flush();
      } catch (error) {}
    });
    pageview();
  } catch (error) {}
})();
