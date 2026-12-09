(function () {
  var node = document.getElementById("q6-i18n");
  if (!node) return;
  var strings = JSON.parse(node.textContent);
  var storageKey = "rates-q6-lang";
  var current = "en";

  function pack() {
    return strings[current] || strings.en;
  }

  function paintNote() {
    var note = document.querySelector(".live-note");
    if (!note) return;
    var text = pack();
    if (note.getAttribute("data-note-mode") === "live") {
      var stamp = note.getAttribute("data-live-stamp") || "";
      if (text.liveNote && stamp) note.textContent = text.liveNote.replace("{time}", stamp);
      return;
    }
    if (text.peakNote) note.textContent = text.peakNote;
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
      else el.textContent = text[key];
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
        if (text["featuredSource" + index]) el.textContent = text["featuredSource" + index];
      });
      featured.querySelectorAll("img").forEach(function (el, index) {
        if (text["featuredAlt" + index]) el.setAttribute("alt", text["featuredAlt" + index]);
      });
    }
    document.querySelectorAll("[data-set-lang]").forEach(function (button) {
      var on = button.getAttribute("data-set-lang") === current;
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    paintNote();
    try { localStorage.setItem(storageKey, current); } catch (error) {}
  }

  function initial() {
    var query = new URLSearchParams(window.location.search).get("lang");
    if (query === "ar" || query === "en") return query;
    try {
      var saved = localStorage.getItem(storageKey);
      if (saved === "ar" || saved === "en") return saved;
    } catch (error) {}
    return "en";
  }

  document.querySelectorAll("[data-set-lang]").forEach(function (button) {
    button.addEventListener("click", function () {
      apply(button.getAttribute("data-set-lang"));
    });
  });

  window.RatesQ6 = { paintNote: paintNote };
  apply(initial());
})();
