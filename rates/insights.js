(function () {
  var root = document.querySelector(".insights");
  if (!root) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tabs = Array.prototype.slice.call(root.querySelectorAll("[role='tab']"));
  var panels = Array.prototype.slice.call(root.querySelectorAll("[role='tabpanel']"));

  function selectTab(id) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute("aria-controls") === id;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (panel) {
      var on = panel.id === id;
      panel.hidden = !on;
      if (!on) return;
      panel.classList.add("is-in");
    });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectTab(tab.getAttribute("aria-controls"));
    });
    tab.addEventListener("keydown", function (event) {
      var next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[next].focus();
      selectTab(tabs[next].getAttribute("aria-controls"));
    });
  });

  function writeCount(el, raw) {
    var prefix = el.dataset.prefix || "";
    var suffix = el.dataset.suffix || "";
    var count = 0;
    var decimals = 0;
    var text = "";
    if (typeof raw === "string" && /^[+-]?[\d.]+[KMB%]$/i.test(raw.trim())) {
      var match = raw.trim().match(/^([+-]?)([\d.]+)([KMB%])$/i);
      var sign = prefix || match[1];
      decimals = match[2].indexOf(".") >= 0 ? 1 : 0;
      suffix = match[3] === "%" ? "%" : match[3].toUpperCase();
      count = Number(match[2]);
      var body = count.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
      text = sign + body + suffix;
      prefix = sign;
    } else if (suffix === "%" && typeof raw === "number") {
      count = Math.round(raw * 10) / 10;
      decimals = 1;
      text = prefix + count.toFixed(1) + "%";
    } else if (typeof raw === "number") {
      count = Math.abs(raw);
      decimals = 0;
      suffix = "";
      text = prefix + count.toLocaleString("en-US");
    } else {
      return;
    }
    el.dataset.count = String(count);
    el.dataset.decimals = String(decimals);
    if (prefix) el.dataset.prefix = prefix;
    if (suffix) el.dataset.suffix = suffix;
    else delete el.dataset.suffix;
    el.dataset.text = text;
    el.textContent = text;
    el._token = (el._token || 0) + 1;
  }

  function updateBars(group, parts) {
    if (!Array.isArray(parts)) return false;
    var rows = root.querySelectorAll('[data-metric-group="' + group + '"]');
    if (!rows.length) return false;
    var scale = group === "countries" ? "percent" : (rows[0].getAttribute("data-scale") || "percent");
    var raised = false;
    var kept = [];
    parts.forEach(function (part) {
      var row = null;
      rows.forEach(function (candidate) {
        if (candidate.getAttribute("data-metric-label") === part.label) row = candidate;
      });
      if (!row) return;
      var value = Number(part.value);
      if (!Number.isFinite(value)) return;
      var label = row.querySelector(".bar-val");
      var shown = label ? parseFloat(label.textContent) : NaN;
      var next = value;
      if (Number.isFinite(shown) && value <= shown + 0.05) next = shown;
      else if (Number.isFinite(shown)) raised = true;
      kept.push({ row: row, value: next, label: label, rose: Number.isFinite(shown) && value > shown + 0.05 });
    });
    var max = 100;
    if (scale === "max") {
      max = 0;
      kept.forEach(function (item) { max = Math.max(max, item.value || 0); });
    }
    kept.forEach(function (item) {
      var fill = item.row.querySelector(".bar-fill");
      if (fill && max) fill.style.setProperty("--w", ((item.value / max) * 100).toFixed(2) + "%");
      if (item.label && item.rose) item.label.textContent = item.value.toFixed(1) + "%";
    });
    return raised;
  }

  function hasMetric(metrics, key) {
    return Object.prototype.hasOwnProperty.call(metrics, key) && metrics[key] != null && metrics[key] !== "";
  }

  function ammanYMD(date) {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Amman",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);
    var pick = function (type) {
      return Number(parts.filter(function (part) { return part.type === type; })[0].value);
    };
    return { y: pick("year"), m: pick("month"), d: pick("day") };
  }

  function shiftDays(ymd, days) {
    var date = new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d));
    date.setUTCDate(date.getUTCDate() + days);
    return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
  }

  function formatYMD(ymd, withYear) {
    var options = { timeZone: "UTC", day: "numeric", month: "short" };
    if (withYear) options.year = "numeric";
    return new Intl.DateTimeFormat("en-GB", options).format(new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d)));
  }

  function pickInstant(payload, names) {
    var sources = [payload, payload.metrics || {}];
    for (var s = 0; s < sources.length; s++) {
      for (var i = 0; i < names.length; i++) {
        var value = sources[s] && sources[s][names[i]];
        if (!value) continue;
        var date = new Date(value);
        if (!Number.isNaN(date.getTime())) return date;
      }
    }
    return null;
  }

  function rangeParts(payload) {
    var start = pickInstant(payload, ["windowStart", "since", "periodStart"]);
    var end = pickInstant(payload, ["windowEnd", "until", "periodEnd"]);
    var startYmd = start ? ammanYMD(start) : null;
    var endYmd = end ? ammanYMD(end) : null;
    if (!endYmd && payload.updatedAt) {
      var updated = new Date(payload.updatedAt);
      if (!Number.isNaN(updated.getTime())) {
        endYmd = ammanYMD(updated);
        startYmd = shiftDays(endYmd, -30);
      }
    }
    if (!startYmd || !endYmd) return null;
    return { startYmd: startYmd, endYmd: endYmd };
  }

  function ymdIso(ymd) {
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return ymd.y + "-" + pad(ymd.m) + "-" + pad(ymd.d);
  }

  function rangeText(payload) {
    var parts = rangeParts(payload);
    if (!parts) return "";
    var startLabel = formatYMD(parts.startYmd, parts.startYmd.y !== parts.endYmd.y);
    return "last 30 days (" + startLabel + " – " + formatYMD(parts.endYmd, true) + ")";
  }

  function hideMissing(metrics) {
    root.querySelectorAll("[data-live-key]").forEach(function (el) {
      var keys = el.getAttribute("data-live-key").split(/\s+/);
      var present = keys.every(function (key) { return hasMetric(metrics, key); });
      if (el.classList.contains("shot-backed")) {
        el.hidden = false;
        return;
      }
      el.hidden = !present;
    });
  }

  function applyMetric(el, raw) {
    var api = window.RatesHighWater;
    if (!api || !api.highWater || !api.parseCount) return false;
    var floor = el.getAttribute("data-text") || el.textContent;
    var peak = el.getAttribute("data-peak") || floor;
    var held = el.dataset.shown || floor;
    var next = api.highWater(peak, raw, held);
    if (typeof next !== "number" || !Number.isFinite(next)) return false;
    var current = api.parseCount(held);
    if (current != null && next <= current + 1e-9) {
      el.dataset.shown = String(current);
      return false;
    }
    el.dataset.shown = String(next);
    writeCount(el, next);
    var peakN = api.parseCount(peak);
    return peakN != null && next > peakN + 1e-9;
  }

  function applyLive(payload) {
    var metrics = payload && payload.metrics;
    if (!metrics || typeof metrics !== "object") return;
    var highwater = root.getAttribute("data-mode") === "highwater";
    if (!highwater) hideMissing(metrics);
    var range = root.querySelector(".insights-title .range");
    var label = rangeText(payload);
    if (range && label && !highwater) range.textContent = "· " + label;
    if (range && highwater) {
      var parts = rangeParts(payload);
      if (parts) {
        range.setAttribute("data-range-start", ymdIso(parts.startYmd));
        range.setAttribute("data-range-end", ymdIso(parts.endYmd));
        if (window.RatesQ6 && window.RatesQ6.paintRange) window.RatesQ6.paintRange();
        else if (label) range.textContent = "· " + label;
      }
    }
    var liveWon = false;
    root.querySelectorAll("[data-metric]").forEach(function (el) {
      var key = el.dataset.metric;
      var present = hasMetric(metrics, key);
      if (!present && !highwater) return;
      if (!highwater) {
        var box = el.closest("[data-live-key]");
        if (box && box.hidden) return;
      }
      if (applyMetric(el, present ? metrics[key] : null)) liveWon = true;
    });
    ["gender", "age", "countries", "cities", "languages"].forEach(function (group) {
      if (updateBars(group, metrics[group])) liveWon = true;
    });
    if (Array.isArray(metrics.gender)) {
      var men = metrics.gender.filter(function (part) { return part.label === "Men"; })[0];
      var arc = root.querySelector(".donut-arc");
      if (men && arc) {
        var current = parseFloat(arc.style.getPropertyValue("--men"));
        if (!Number.isFinite(current)) {
          var match = (arc.getAttribute("style") || "").match(/--men:\s*([0-9.]+)/);
          current = match ? parseFloat(match[1]) : NaN;
        }
        if (!Number.isFinite(current) || men.value > current + 0.05) {
          if (Number.isFinite(current) && men.value > current + 0.05) liveWon = true;
          arc.style.setProperty("--men", String(men.value));
        }
      }
    }
    var nonEl = root.querySelector('[data-metric="nonFollowerViews"]');
    var folEl = root.querySelector('[data-metric="followerViews"]');
    var parseShown = window.RatesHighWater && window.RatesHighWater.parseCount;
    var non = nonEl && parseShown ? parseShown(nonEl.dataset.shown || nonEl.getAttribute("data-text")) : NaN;
    var fol = folEl && parseShown ? parseShown(folEl.dataset.shown || folEl.getAttribute("data-text")) : NaN;
    if (non > 0 && fol > 0) {
      var total = non + fol;
      var nonBar = root.querySelector(".split-non");
      var folBar = root.querySelector(".split-fol");
      if (nonBar) nonBar.style.setProperty("--w", ((non / total) * 100).toFixed(2) + "%");
      if (folBar) folBar.style.setProperty("--w", ((fol / total) * 100).toFixed(2) + "%");
    }
    var note = root.querySelector(".live-note");
    var stamp = ammanStamp(payload.updatedAt);
    if (note && !highwater && stamp) {
      note.hidden = false;
      note.textContent = "Live numbers updated " + stamp + " (Amman time)";
    } else if (note && highwater) {
      var captured = note.getAttribute("data-captured");
      if (liveWon && stamp) {
        note.hidden = false;
        note.setAttribute("data-note-mode", "live");
        note.setAttribute("data-live-iso", payload.updatedAt || "");
        note.setAttribute("data-live-stamp", stamp);
      } else if (captured) {
        note.hidden = false;
        note.setAttribute("data-note-mode", "peak");
      }
      if (window.RatesQ6 && window.RatesQ6.paintNote) window.RatesQ6.paintNote();
      else if (note.getAttribute("data-note-mode") === "live" && stamp) {
        note.textContent = "Live numbers updated " + stamp + " (Amman time)";
      } else if (captured) {
        note.textContent = "Peak numbers as of " + captured;
      }
    }
  }

  function ammanStamp(iso) {
    var date = new Date(iso);
    if (!iso || Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Amman",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(date);
  }

  fetch("/.netlify/functions/creator-metrics", { headers: { accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.json();
    })
    .then(applyLive)
    .catch(function () {});

  function reveal(panel) {
    panel.classList.add("is-in");
  }

  if (panels.length) {
    var seen = false;
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || seen) return;
          seen = true;
          var current = panels.filter(function (panel) { return !panel.hidden; })[0];
          if (current) reveal(current);
          observer.disconnect();
        });
      }, { threshold: 0.2 });
      observer.observe(root);
    } else {
      panels.forEach(reveal);
    }
  }

  var gallery = root.querySelector(".gallery");
  root.querySelectorAll("[data-gallery]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (!gallery) return;
      var dir = button.getAttribute("data-gallery") === "next" ? 1 : -1;
      gallery.scrollBy({
        left: dir * Math.max(220, gallery.clientWidth * 0.8),
        behavior: reduced ? "auto" : "smooth"
      });
    });
  });

  var lightbox = document.querySelector(".lightbox");
  if (!lightbox) return;
  var frame = lightbox.querySelector(".lb-frame");
  var scroll = lightbox.querySelector(".lb-scroll");
  var image = lightbox.querySelector("img");
  var highlight = lightbox.querySelector(".hl");
  var title = lightbox.querySelector("#lb-title");
  var lastFocus = null;

  function focusBox(el, full) {
    if (full) return null;
    if (!el.dataset.w) return null;
    return {
      x: Number(el.dataset.x || 0),
      y: Number(el.dataset.y || 0),
      w: Number(el.dataset.w || 1),
      h: Number(el.dataset.h || 1)
    };
  }

  function openShot(source, full) {
    var shot = source.getAttribute("data-shot");
    var figure = document.getElementById("shot-" + shot);
    if (!figure) return;
    var thumb = figure.querySelector("img");
    var box = focusBox(source, full);
    lastFocus = source;
    image.src = thumb.currentSrc || thumb.src;
    image.alt = thumb.alt;
    title.textContent = figure.querySelector("figcaption").textContent;
    var zoom = 1;
    if (box && box.w < 0.85) zoom = Math.min(1.75, Math.max(1.15, 0.62 / box.w));
    frame.style.width = (zoom * 100) + "%";
    if (!box) {
      highlight.hidden = true;
    } else {
      highlight.hidden = false;
      highlight.style.left = (box.x * 100) + "%";
      highlight.style.top = (box.y * 100) + "%";
      highlight.style.width = (box.w * 100) + "%";
      highlight.style.height = (box.h * 100) + "%";
    }
    lightbox.hidden = false;
    document.documentElement.classList.add("lb-open");
    lightbox.querySelector(".lb-close").focus();
    function center() {
      if (highlight.hidden) {
        scroll.scrollTop = 0;
        scroll.scrollLeft = 0;
        return;
      }
      var hl = highlight.getBoundingClientRect();
      var sc = scroll.getBoundingClientRect();
      scroll.scrollTop += hl.top - sc.top - (sc.height - hl.height) / 2;
      scroll.scrollLeft += hl.left - sc.left - (sc.width - hl.width) / 2;
    }
    if (image.complete) requestAnimationFrame(center);
    else image.addEventListener("load", function once() {
      image.removeEventListener("load", once);
      center();
    });
  }

  function closeShot() {
    lightbox.hidden = true;
    document.documentElement.classList.remove("lb-open");
    if (lastFocus) lastFocus.focus();
  }

  root.querySelectorAll(".see").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      openShot(link, false);
    });
  });
  root.querySelectorAll(".shot-open").forEach(function (button) {
    button.addEventListener("click", function () {
      openShot(button, true);
    });
  });
  lightbox.addEventListener("click", function (event) {
    if (event.target.closest("[data-close]") || event.target === lightbox) closeShot();
  });
  document.addEventListener("keydown", function (event) {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeShot();
  });
})();
