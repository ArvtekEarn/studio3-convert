# studio3-convert (Lab #39, small bet; his GO 6 Dec 2026 22:38)

## What
Static page: .studio3 → SVG / DXF / PDF / PNG / JPG, batch ZIP, in 7 languages, in the browser.

## Why (evidence, 6 Dec 2026)
- Silhouette: 5M+ users (vendor). Basic (free) saves only .studio3; SVG export needs Business Edition
  (Silhouette School, 6 Jul 2026: "You'll need ... Business Edition upgrade to save an SVG").
- Google autocomplete (6 Dec) has the query in every language: "convert studio3 to svg free/online",
  "convertir fichier studio3 en svg", "studio3 datei in svg umwandeln online", "studio3 in dxf umwandeln",
  "studio3 bestand omzetten naar svg", "convertir archivo studio3 a svg online", "convertire file studio3 in svg",
  "converter studio3 em svg", plus PNG/JPG/PDF variants.
- Rivals: Ideas R Us (closed, 10/day, credits), zaydmulani09/studio3svg (free, EN only, SVG only, launched Oct 2026).
  Our edge: 7 languages as separate SEO pages, DXF + PDF + PNG, batch ZIP.

## v1 (done 6 Dec)
- lib/studio3.js, lib/svg.js vendored (MIT); lib/dxf.js, lib/pdf.js ours; lib/zip.js from photo-dates-back.
- Checked on 197 public .studio3 files (Alan-Cha/silhouette-card-maker @0da09b7): all parse; every DXF passes ezdxf
  audit with polyline count = subpath count and extents = exact Bézier bounds ±0.02 mm; every PDF has the right page
  size, one path per subpath and bounds ±0.05 mm (PyMuPDF). Chromium e2e: FR page, 3 files + an old one, SVG/DXF/PDF/PNG/JPG/ZIP.

## Out
Colours, layers, print & cut images, effects (puncher, emboss), old `silhouette04` files, writing .studio3.

## Money
Free page. Revenue only if traffic comes: a "buy me a coffee" link, or later a paid batch/colour-layer feature.
Expected €0–200/yr; the test is traffic. Kill if < 300 visits in 8 weeks after Search Console indexing.

## Next
1. His yes → public repo ArvtekEarn/studio3-convert + GitHub Pages (no Netlify credits).
2. Search Console (his account) → submit sitemap. 3. Mention where people ask (Silhouette School comments, r/silhouettecutters) – his call.
