// Pure comparison for showcase rate cards. Counts never fall below the
// embedded peak, or below a higher value already shown on this page.
(function (root) {
  function parseCount(raw) {
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
    if (raw == null) return null;
    var text = String(raw).trim().replace(/,/g, "");
    if (!text) return null;
    var match = text.match(/^([+-]?)([\d.]+)\s*([KMB%])?$/i);
    if (!match) return null;
    var n = Number(match[2]);
    if (!Number.isFinite(n)) return null;
    var unit = (match[3] || "").toUpperCase();
    if (unit === "K") n *= 1e3;
    else if (unit === "M") n *= 1e6;
    else if (unit === "B") n *= 1e9;
    if (unit === "K" || unit === "M" || unit === "B") n = Math.round(n);
    if (match[1] === "-") n = -n;
    return n;
  }

  function highWater(peak, live, held) {
    var best = null;
    [peak, live, held].forEach(function (value) {
      var n = parseCount(value);
      if (n == null) return;
      if (best == null || n > best) best = n;
    });
    return best;
  }

  var api = { parseCount: parseCount, highWater: highWater };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root && typeof root === "object") root.RatesHighWater = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
//# sourceMappingURL=highwater.js.map
