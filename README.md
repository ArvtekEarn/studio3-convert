# studio3 → SVG · DXF · PDF · PNG · JPG

Free in-browser converter for Silhouette Studio `.studio3` files. The free Basic Edition only saves `.studio3`;
saving SVG needs the paid Business Edition. Drop files, get the cut lines at real size (mm). Nothing is uploaded.

- Pages in EN, FR, DE, NL, ES, IT, PT (`i18n/*.json`, one static page per language, hreflang + sitemap).
- SVG (exact curves), DXF R12 (polylines within 0.01 mm), PDF (exact curves, real page size), PNG 300 dpi (transparent), JPG 300 dpi (white background); both carry their dpi so they print at real size.
- Batch: many files → one ZIP.

Build: `python3 build.py [base_url]` → `dist/`. Test: `tests/run_all.sh` (`CORPUS=dir` to add more files).

Format reader: [studio3svg](https://github.com/zaydmulani09/studio3svg) (MIT). Not affiliated with Silhouette America.
