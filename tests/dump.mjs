// Usage: node tests/dump.mjs in.studio3 outdir  -> writes .svg, .dxf and a .json summary (bounds) for checks.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseStudio3 } from '../lib/studio3.js';
import { toSvg, bounds } from '../lib/svg.js';
import { toDxf } from '../lib/dxf.js';
import { toPdf } from '../lib/pdf.js';
const [inp, outDir] = process.argv.slice(2);
const doc = parseStudio3(readFileSync(inp));
const b = basename(inp, '.studio3');
writeFileSync(join(outDir, b + '.svg'), toSvg(doc));
writeFileSync(join(outDir, b + '.dxf'), toDxf(doc));
if (doc.page) writeFileSync(join(outDir, b + '.pdf'), toPdf(doc));
writeFileSync(join(outDir, b + '.json'), JSON.stringify({ page: doc.page, shapes: doc.shapes.length,
  subpaths: doc.shapes.reduce((s, x) => s + x.path.subpaths.filter((p) => p.points.length).length, 0), bounds: bounds(doc.shapes) }));
