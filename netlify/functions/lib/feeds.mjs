export function feedUrls() {
  return String(Netlify.env.get("CAL_ICS_URLS") || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);
}
