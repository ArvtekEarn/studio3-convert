"""Independent DXF check with ezdxf: file audits clean, polyline count = subpath count, extents match the
exact Bézier bounds from the SVG writer (mirrored y) within 0.02 mm. Usage: python3 check_dxf.py dir"""
import sys, json, glob, os, ezdxf
from ezdxf import bbox
bad = 0; n = 0
for j in sorted(glob.glob(os.path.join(sys.argv[1], '*.json'))):
    meta = json.load(open(j)); n += 1
    doc = ezdxf.readfile(j[:-5] + '.dxf'); auditor = doc.audit()
    msp = doc.modelspace()
    polys = [e for e in msp if e.dxftype() == 'POLYLINE']
    errs = []
    if auditor.has_errors: errs.append('audit errors %s' % [str(e) for e in auditor.errors][:3])
    if len(polys) != meta['subpaths']: errs.append('polylines %d != subpaths %d' % (len(polys), meta['subpaths']))
    if meta['bounds']:
        ext = bbox.extents(msp, fast=True)
        H = meta['page']['heightMm'] if meta['page'] else None
        b = meta['bounds']
        if H is not None:
            want = (b['minX'], H - b['maxY'], b['maxX'], H - b['minY'])
            got = (ext.extmin.x, ext.extmin.y, ext.extmax.x, ext.extmax.y)
            d = max(abs(a - c) for a, c in zip(want, got))
            if d > 0.02: errs.append('extents off by %.3f mm' % d)
    if errs: bad += 1; print(os.path.basename(j), errs)
print('%d files, %d bad' % (n, bad)); sys.exit(1 if bad else 0)
