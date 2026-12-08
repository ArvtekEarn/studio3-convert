#!/bin/sh
# Full check: convert every fixture (and CORPUS dir if set, e.g. the 197 public card templates), verify DXF with
# ezdxf and PDF with PyMuPDF, then the browser test. Needs node, python3 with ezdxf, pymupdf, playwright.
set -e
cd "$(dirname "$0")/.."
node --test tests/ >/dev/null && echo "unit ok"
out=$(mktemp -d)
for f in tests/fixtures/*.studio3 ${CORPUS:+$CORPUS/*.studio3}; do node tests/dump.mjs "$f" "$out"; done
python3 tests/check_dxf.py "$out"
python3 tests/check_pdf.py "$out"
python3 build.py >/dev/null
python3 tests/seo_check.py
python3 tests/e2e.py 2>&1 | grep -v '"GET '
