// DXF writer for parsed .studio3 documents.
// Output: DXF R12 (AC1009) ASCII, the version every cutter and laser program reads (LightBurn, Brother
// CanvasWorkspace, Inkscape, LibreCAD, Glowforge via SVG...). Units are millimetres. Curves are flattened to
// polylines within `tolerance` mm of the true Bézier. DXF has y pointing up, so y is mirrored about the page.

/** Flatten one cubic Bézier into points (excluding the start) within tol mm, by recursive subdivision. */
function flattenCubic(p0, p1, p2, p3, tol, out, depth = 0) {
  // flatness: max distance of control points to the chord
  const dx = p3[0] - p0[0], dy = p3[1] - p0[1];
  const len = Math.hypot(dx, dy);
  const dist = (p) => len < 1e-9 ? Math.hypot(p[0] - p0[0], p[1] - p0[1]) : Math.abs((p[0] - p0[0]) * dy - (p[1] - p0[1]) * dx) / len;
  if (depth >= 16 || Math.max(dist(p1), dist(p2)) <= tol) { out.push(p3); return; }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const a = mid(p0, p1), b = mid(p1, p2), c = mid(p2, p3), d = mid(a, b), e = mid(b, c), m = mid(d, e);
  flattenCubic(p0, a, d, m, tol, out, depth + 1);
  flattenCubic(m, e, c, p3, tol, out, depth + 1);
}

/** Polylines (arrays of [x, y] in page mm, y down) for a parsed path. */
export function polylines(path, tol = 0.01) {
  const lines = [];
  for (const sp of path.subpaths) {
    const pts = sp.points;
    if (!pts.length) continue;
    const out = [[pts[0].x, pts[0].y]];
    const seg = (a, b) => {
      if (!a.out && !b.in) { out.push([b.x, b.y]); return; }
      const c1 = a.out ? [a.x + a.out[0], a.y + a.out[1]] : [a.x, a.y];
      const c2 = b.in ? [b.x + b.in[0], b.y + b.in[1]] : [b.x, b.y];
      flattenCubic([a.x, a.y], c1, c2, [b.x, b.y], tol, out);
    };
    for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
    if (sp.closed && pts.length > 1) {
      seg(pts[pts.length - 1], pts[0]);
      out.pop(); // closing point equals the first; the closed flag draws that edge
    }
    lines.push({ closed: sp.closed && out.length > 1, points: out });
  }
  return lines;
}

const num = (n) => {
  const s = (+n.toFixed(4)).toString();
  return s === '-0' ? '0' : s;
};

/**
 * @param {{ page: {widthMm:number,heightMm:number}|null, shapes: any[] }} doc
 * @param {{ tolerance?: number, layer?: string }} [opts]
 */
export function toDxf(doc, opts = {}) {
  const tol = opts.tolerance ?? 0.01;
  const layer = (opts.layer ?? 'CUT').replace(/[^A-Za-z0-9_-]/g, '_') || 'CUT';
  // Mirror about the page height when known, else about the content's max y, so nothing goes negative.
  let flipY = doc.page?.heightMm;
  const all = doc.shapes.map((s) => polylines(s.path, tol));
  if (!flipY) {
    flipY = 0;
    for (const ls of all) for (const l of ls) for (const p of l.points) flipY = Math.max(flipY, p[1]);
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const body = [];
  const g = (code, value) => body.push(String(code), String(value));
  for (const ls of all) for (const l of ls) {
    if (l.points.length < 2) continue;
    g(0, 'POLYLINE'); g(8, layer); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, l.closed ? 1 : 0);
    for (const [x, y0] of l.points) {
      const y = flipY - y0;
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      g(0, 'VERTEX'); g(8, layer); g(10, num(x)); g(20, num(y)); g(30, 0);
    }
    g(0, 'SEQEND'); g(8, layer);
  }
  if (!Number.isFinite(minX)) { minX = minY = 0; maxX = maxY = 1; }
  const extMax = doc.page ? [Math.max(maxX, doc.page.widthMm), Math.max(maxY, doc.page.heightMm)] : [maxX, maxY];
  const head = [
    0, 'SECTION', 2, 'HEADER',
    9, '$ACADVER', 1, 'AC1009',
    9, '$INSBASE', 10, 0, 20, 0, 30, 0,
    9, '$EXTMIN', 10, num(Math.min(0, minX)), 20, num(Math.min(0, minY)), 30, 0,
    9, '$EXTMAX', 10, num(extMax[0]), 20, num(extMax[1]), 30, 0,
    9, '$LIMMIN', 10, 0, 20, 0,
    9, '$LIMMAX', 10, num(extMax[0]), 20, num(extMax[1]),
    9, '$MEASUREMENT', 70, 1,
    0, 'ENDSEC',
    0, 'SECTION', 2, 'TABLES',
    0, 'TABLE', 2, 'LTYPE', 70, 1,
    0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0,
    0, 'ENDTAB',
    0, 'TABLE', 2, 'LAYER', 70, 1,
    0, 'LAYER', 2, layer, 70, 0, 62, 1, 6, 'CONTINUOUS',
    0, 'ENDTAB',
    0, 'ENDSEC',
    0, 'SECTION', 2, 'ENTITIES',
  ].map(String);
  return [...head, ...body, '0', 'ENDSEC', '0', 'EOF', ''].join('\r\n');
}
