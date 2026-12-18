(function () {
  var node = document.getElementById("h5-i18n");
  if (!node) return;
  var strings = JSON.parse(node.textContent);
  var current = "en";
  var enMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var arMonths = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  var numberRe = /(?<![\p{L}\d])\+?\d[\d,]*(?:[.\u2013-]\d+)*[%KMBW]?(?![\p{L}\d])/gu;

  function pack() {
    return strings[current] || strings.en;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function wrapNumbers(scope) {
    if (!scope) return;
    var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode: function (textNode) {
        if (!textNode.nodeValue || !/\d/.test(textNode.nodeValue)) return NodeFilter.FILTER_REJECT;
        var parent = textNode.parentElement;
        if (!parent || parent.closest("script, style, .n")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (textNode) {
      var text = textNode.nodeValue;
      numberRe.lastIndex = 0;
      if (!numberRe.test(text)) return;
      numberRe.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var last = 0;
      var match;
      while ((match = numberRe.exec(text))) {
        if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
        var span = document.createElement("span");
        span.className = "n";
        span.textContent = match[0];
        frag.appendChild(span);
        last = match.index + match[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      textNode.parentNode.replaceChild(frag, textNode);
    });
  }

  function fixArabicCounts(value) {
    if (current !== "ar" || !/[\u0600-\u06FF]/.test(value)) return null;
    if (value.indexOf("+") !== -1) {
      var parts = value.split("+");
      return parts.map(function (part, index) {
        var chunk = "<bdi>" + escapeHtml(part.trim()) + "</bdi>";
        return index < parts.length - 1 ? chunk + "\u00a0<bdi dir=\"ltr\">+</bdi>\u00a0" : chunk;
      }).join("");
    }
    if (!/و\s*\d/.test(value)) return null;
    var html = "";
    var re = /(\d+)\s*([\u0600-\u06FF]+)|([A-Za-z][A-Za-z0-9]*)|([\s\S])/g;
    var match;
    while ((match = re.exec(value))) {
      if (match[1]) html += "<bdi>" + match[1] + " " + match[2] + "</bdi>";
      else if (match[3]) html += "<bdi dir=\"ltr\">" + escapeHtml(match[3]) + "</bdi>";
      else html += escapeHtml(match[4]);
    }
    return html;
  }

  function isolateLatin(value) {
    return escapeHtml(value).replace(/[A-Za-z0-9][A-Za-z0-9 .'+-]*/g, function (run) {
      var trailing = (run.match(/\s+$/) || [""])[0];
      var core = run.replace(/\s+$/, "");
      return "<bdi dir=\"ltr\">" + core + "</bdi>" + trailing;
    });
  }

  function formatDay(iso, withYear) {
    var bits = String(iso).split("-");
    var year = Number(bits[0]);
    var month = Number(bits[1]);
    var day = Number(bits[2]);
    if (!year || !month || !day) return "";
    var name = current === "ar" ? arMonths[month - 1] : enMonths[month - 1];
    return day + " " + name + (withYear ? " " + year : "");
  }

  function formatLiveStamp(iso) {
    var date = new Date(iso);
    if (!iso || Number.isNaN(date.getTime())) return "";
    var formatted = new Intl.DateTimeFormat(current === "ar" ? "ar" : "en-GB", {
      timeZone: "Asia/Amman",
      day: "numeric",
      month: current === "ar" ? "long" : "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      numberingSystem: "latn"
    }).format(date);
    return formatted;
  }

  function paintRange() {
    var range = document.querySelector(".sheet.showcase .insights-title .range");
    if (!range) return;
    var start = range.getAttribute("data-range-start");
    var end = range.getAttribute("data-range-end");
    var text = pack();
    if (!start || !end) {
      if (text.statsRange) range.textContent = text.statsRange;
    } else {
      var startYear = Number(start.slice(0, 4));
      var endYear = Number(end.slice(0, 4));
      var phrase = current === "ar" ? "آخر 30 يومًا" : "last 30 days";
      var windowText = "(" + formatDay(start, startYear !== endYear) + " – " + formatDay(end, true) + ")";
      range.innerHTML = "· " + phrase + " <bdi dir=\"ltr\">" + windowText + "</bdi>";
    }
    wrapNumbers(range);
  }

  function paintNote() {
    var note = document.querySelector(".live-note");
    if (!note) return;
    var text = pack();
    if (note.getAttribute("data-note-mode") === "live") {
      var stamp = formatLiveStamp(note.getAttribute("data-live-iso")) || note.getAttribute("data-live-stamp") || "";
      if (text.liveNote && stamp) {
        var html = escapeHtml(text.liveNote).replace("{time}", "<bdi dir=\"ltr\">" + escapeHtml(stamp) + "</bdi>");
        html = html.replace(/(\([^)]*\))/, "<bdi class=\"tz\">$1</bdi>");
        note.innerHTML = html;
      }
    } else if (text.peakNote) {
      note.textContent = text.peakNote;
    }
    wrapNumbers(note);
  }

  function apply(lang) {
    current = lang === "ar" ? "ar" : "en";
    var text = pack();
    document.documentElement.lang = current === "ar" ? "ar" : "en";
    document.documentElement.dir = current === "ar" ? "rtl" : "ltr";
    if (text.pageTitle) document.title = text.pageTitle;
    var description = document.querySelector('meta[name="description"]');
    if (description && text.pageDescription) description.setAttribute("content", text.pageDescription);
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!Object.prototype.hasOwnProperty.call(text, key)) return;
      if (el.getAttribute("data-i18n-mode") === "html") el.innerHTML = text[key];
      else if (el.getAttribute("data-i18n-ltr") === "1") el.innerHTML = "<bdi dir=\"ltr\">" + escapeHtml(text[key]) + "</bdi>";
      else if (el.getAttribute("data-i18n-bidi") === "latin") el.innerHTML = isolateLatin(text[key]);
      else {
        var counted = fixArabicCounts(text[key]);
        if (counted) el.innerHTML = counted;
        else el.textContent = text[key];
      }
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-alt");
      if (text[key]) el.setAttribute("alt", text[key]);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (text[key]) el.setAttribute("aria-label", text[key]);
    });
    var featured = document.querySelector(".sheet.showcase .featured");
    if (featured && text.featuredTitle) {
      var kicker = featured.querySelector(".kicker");
      if (kicker) kicker.textContent = text.featuredTitle;
      var row = featured.querySelector(".featured-row");
      if (row) row.setAttribute("aria-label", text.featuredTitle);
      featured.querySelectorAll(".featured-label").forEach(function (el, index) {
        if (text["featuredLabel" + index]) el.textContent = text["featuredLabel" + index];
      });
      featured.querySelectorAll(".featured-source").forEach(function (el, index) {
        if (text["featuredSource" + index]) el.innerHTML = isolateLatin(text["featuredSource" + index]);
      });
      featured.querySelectorAll("img").forEach(function (el, index) {
        if (text["featuredAlt" + index]) el.setAttribute("alt", text["featuredAlt" + index]);
      });
    }
    document.querySelectorAll("[data-set-lang]").forEach(function (button) {
      var on = button.getAttribute("data-set-lang") === current;
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    paintRange();
    paintNote();
    wrapNumbers(document.querySelector(".sheet"));
  }

  function initial() {
    var query = new URLSearchParams(window.location.search).get("lang");
    return query === "ar" ? "ar" : "en";
  }

  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      apply(button.getAttribute("data-set-lang"));
    });
  });

  window.RatesQ6 = { paintNote: paintNote, paintRange: paintRange };
  apply(initial());
})();
