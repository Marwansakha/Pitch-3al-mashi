# Startups directory

The page at `/startups` reads `data.json` in this folder when it loads. Arabic is the default. The English toggle uses the same `p3m-lang` save as the rest of the site.

To regenerate the directory, replace `data.json` with a new export. Keep the same shape: `generated_at`, `source_sheet`, `types`, and `startups`. No HTML edit is required. Types with no startups stay hidden.

The partner mark looks for `pef-logo.png` in this folder. Until that file is there, the page shows an empty slot labeled for the Palestinian Economic Forum.

The page is unlisted. It is not in the nav or the sitemap, and Netlify sends `X-Robots-Tag: noindex, nofollow` for `/startups` and everything under it.
