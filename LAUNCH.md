# Launch

Live: https://arvtekearn.github.io/studio3-convert/ (GitHub Pages from the `gh-pages` branch, free, no Netlify credits)
Redeploy: `python3 build.py`, then commit the contents of `dist/` on top of the `gh-pages` branch (no force push).

- 8 Dec 2026: 22 guide pages added (i18n/routes.json, same template + widget, hreflang per intent): studio3→SVG in all 7 languages,
  →PDF EN/FR/DE/IT/ES, →PNG EN/FR/DE, →DXF EN/DE, studio3-to-cricut EN, open studio3 file EN/FR/DE/IT. Sitemap 29 URLs (same URL).
  `python3 tests/seo_check.py --live` passed. Intents from Google autocomplete 8 Dec. JPG intents ("studio3 datei umwandeln in jpg")
  skipped: we don't output JPG.
- 8 Dec 2026 (late morning): JPG export added (white background, same 300 dpi / 8000 px cap as PNG; lib/raster.js writes the dpi into
  the JPG and the PNG so both print at real size). 5 JPG guide pages from Google autocomplete 8 Dec: "studio3 to jpg / convert studio3 to jpg
  online", "studio3 datei in jpg umwandeln (online)", "studio3 bestand omzetten naar jpg", "convertir studio3 a jpg", "converter studio3 para jpg"
  (FR "convertir studio3 en jpg" not suggested: skipped). Sitemap 34 URLs. Live: `seo_check.py --live` ok (34 pages, 200),
  `E2E_URL=https://arvtekearn.github.io/studio3-convert/ tests/e2e.py` ok (JPG 3507 px, 300 dpi, white bg). Unit tests now in run_all (3/3).
