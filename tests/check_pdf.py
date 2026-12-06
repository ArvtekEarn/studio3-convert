"""Independent PDF check with PyMuPDF: page size = document page (mm), the drawn lines' bounding box = exact
Bézier bounds within 0.05 mm, one stroked path per subpath. Usage: python3 check_pdf.py dir"""
import sys, json, glob, os, warnings
warnings.filterwarnings('ignore')
import pymupdf
MM = 25.4 / 72; bad = n = 0
for j in sorted(glob.glob(os.path.join(sys.argv[1], '*.json'))):
    meta = json.load(open(j)); pdf = j[:-5] + '.pdf'
    if not os.path.exists(pdf): continue
    n += 1; errs = []
    d = pymupdf.open(pdf); pg = d[0]
    w, h = pg.rect.width * MM, pg.rect.height * MM
    if abs(w - meta['page']['widthMm']) > 0.01 or abs(h - meta['page']['heightMm']) > 0.01: errs.append('page size %.2fx%.2f' % (w, h))
    dr = pg.get_drawings()
    if len(dr) != meta['subpaths']: errs.append('paths %d != %d' % (len(dr), meta['subpaths']))
    if dr and meta['bounds']:
        r = dr[0]['rect']
        for x in dr[1:]: r |= x['rect']
        b = meta['bounds']; got = (r.x0 * MM, r.y0 * MM, r.x1 * MM, r.y1 * MM); want = (b['minX'], b['minY'], b['maxX'], b['maxY'])
        # rects include no stroke width in get_drawings; PyMuPDF uses control-point hulls for curves, so allow outward slack only
        if any(abs(a - c) > 0.05 for a, c in zip(got, want)): errs.append('bounds got %s want %s' % ([round(v,2) for v in got], [round(v,2) for v in want]))
    if errs: bad += 1; print(os.path.basename(pdf), errs)
print('%d pdf files, %d bad' % (n, bad)); sys.exit(1 if bad else 0)
