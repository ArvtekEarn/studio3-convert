// Vector PDF writer for parsed .studio3 documents: one page at the real size, cut lines as exact Bézier
// curves (PDF has cubic curves natively), red hairline-ish stroke. Units: 1 mm = 72/25.4 pt; PDF y points up.

const PT = 72 / 25.4;

/**
 * @param {{ page: {widthMm:number,heightMm:number}|null, shapes: any[] }} doc
 * @param {{ bounds?: {minX:number,minY:number,maxX:number,maxY:number}, strokeMm?: number }} [opts]
 *   bounds: area to put on the page in mm (default: the document page)
 * @returns {Uint8Array}
 */
export function toPdf(doc, opts = {}) {
  const box = opts.bounds ?? (doc.page ? { minX: 0, minY: 0, maxX: doc.page.widthMm, maxY: doc.page.heightMm } : null);
  if (!box) throw new Error('no page size: pass bounds');
  const W = (box.maxX - box.minX) * PT, H = (box.maxY - box.minY) * PT;
  const f = (n) => { const s = (+n.toFixed(3)).toString(); return s === '-0' ? '0' : s; };
  const X = (x) => f((x - box.minX) * PT), Y = (y) => f(H - (y - box.minY) * PT);
  const ops = [`1 0 0 RG ${f((opts.strokeMm ?? 0.25) * PT)} w 1 j 1 J`];
  for (const s of doc.shapes) for (const sp of s.path.subpaths) {
    const pts = sp.points;
    if (!pts.length) continue;
    ops.push(`${X(pts[0].x)} ${Y(pts[0].y)} m`);
    const seg = (a, b) => {
      if (!a.out && !b.in) { ops.push(`${X(b.x)} ${Y(b.y)} l`); return; }
      const c1 = a.out ? [a.x + a.out[0], a.y + a.out[1]] : [a.x, a.y];
      const c2 = b.in ? [b.x + b.in[0], b.y + b.in[1]] : [b.x, b.y];
      ops.push(`${X(c1[0])} ${Y(c1[1])} ${X(c2[0])} ${Y(c2[1])} ${X(b.x)} ${Y(b.y)} c`);
    };
    for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
    if (sp.closed && pts.length > 1) {
      if (pts[pts.length - 1].out || pts[0].in) seg(pts[pts.length - 1], pts[0]);
      ops.push('h');
    }
    ops.push('S');
  }
  const content = ops.join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Contents 4 0 R /Resources << >> >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Producer (studio3-convert) >>',
  ];
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // latin1 bytes (content is ASCII except the binary comment)
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}
