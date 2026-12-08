import { parseStudio3, Studio3Error } from './lib/studio3.js';
import { toSvg, bounds } from './lib/svg.js';
import { toPdf } from './lib/pdf.js';
import { toDxf } from './lib/dxf.js';
import { writeZip } from './lib/zip.js';
import { rasterSize, setJpegDpi, setPngDpi } from './lib/raster.js';

const T = window.T;
const $ = (id) => document.getElementById(id);
const done = []; // {base, svg, dxf, png}
const results = []; // {name, bytes} for re-render on fit change

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const url = (data, type) => URL.createObjectURL(new Blob([data], { type }));

function box(doc, fit) {
  if (fit !== 'content' && doc.page) return { minX: 0, minY: 0, maxX: doc.page.widthMm, maxY: doc.page.heightMm };
  const b = bounds(doc.shapes) ?? { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  return { minX: b.minX - 1, minY: b.minY - 1, maxX: b.maxX + 1, maxY: b.maxY + 1 };
}

// PNG (transparent) or JPG (white background) at 300 dpi, max 8000 px, from the SVG; the resolution is written
// into the file so it prints at the real size of the design.
async function toImage(svg, type) {
  const w = +svg.match(/width="([\d.]+)mm"/)[1], h = +svg.match(/height="([\d.]+)mm"/)[1];
  const { width, height, dpi } = rasterSize(w, h);
  const img = new Image();
  img.src = url(svg.replace(/stroke-width="[\d.]+"/, 'stroke-width="0.35"'), 'image/svg+xml');
  await img.decode();
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  if (type === 'jpg') { g.fillStyle = '#fff'; g.fillRect(0, 0, width, height); }
  g.drawImage(img, 0, 0, width, height);
  const mime = type === 'jpg' ? 'image/jpeg' : 'image/png';
  const blob = await new Promise((res) => c.toBlob(res, mime, 0.92));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return new Blob([type === 'jpg' ? setJpegDpi(bytes, dpi) : setPngDpi(bytes, dpi)], { type: mime });
}

export function convert(name, bytes, fit) {
  const base = name.replace(/\.studio3?$/i, '') || 'design';
  let doc;
  try { doc = parseStudio3(bytes); }
  catch (e) {
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 12));
    const old = head.startsWith('silhouette') || /\.studio$/i.test(name);
    return { base, error: old ? T.err_old : T.err_bad, detail: e instanceof Studio3Error ? e.message : String(e) };
  }
  if (!doc.shapes.length) return { base, error: T.none };
  return {
    base, doc,
    svg: toSvg(doc, { fit }),
    dxf: toDxf(doc),
    pdf: toPdf(doc, { bounds: box(doc, fit) }),
    png: doc.thumbnail,
    fx: doc.shapes.some((s) => s.effects.length),
  };
}

function render() {
  const fit = $('fit').value;
  done.length = 0;
  const box = $('files');
  box.innerHTML = '';
  for (const { name, bytes } of results) {
    const r = convert(name, bytes, fit);
    const div = document.createElement('div');
    div.className = 'file';
    if (r.error) {
      div.innerHTML = `<h3>${esc(name)}</h3><p class="err">${esc(r.error)}</p><p class="small">${esc(r.detail ?? '')}</p>`;
    } else {
      done.push(r);
      const p = r.doc.page;
      const size = p ? `${T.page} ${p.widthMm.toFixed(1)} × ${p.heightMm.toFixed(1)} mm · ` : '';
      div.innerHTML = `<h3>${esc(name)}</h3>
        <p class="small">${size}${r.doc.shapes.length} ${esc(T.shapes)}</p>
        <div class="pv">
          <figure>${r.svg.replace(/^<\?xml[^>]*>\s*/, '')}<figcaption>${esc(T.preview_ours)}</figcaption></figure>
          ${r.png ? `<figure><img alt="" src="${url(r.png, 'image/png')}"><figcaption>${esc(T.preview_saved)}</figcaption></figure>` : ''}
        </div>
        ${r.fx ? `<p class="small warn">${esc(T.warn_fx)}</p>` : ''}
        <a class="btn" download="${esc(r.base)}.svg" href="${url(r.svg, 'image/svg+xml')}">SVG</a>
        <a class="btn alt" download="${esc(r.base)}.dxf" href="${url(r.dxf, 'application/dxf')}">DXF</a>
        <a class="btn alt" download="${esc(r.base)}.pdf" href="${url(r.pdf, 'application/pdf')}">PDF</a>
        <button class="btn alt png">PNG</button>
        <button class="btn alt jpg">JPG</button>`;
      for (const type of ['png', 'jpg']) div.querySelector(`.${type}`).addEventListener('click', async () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(await toImage(r.svg, type)); a.download = `${r.base}.${type}`; a.click();
      });
    }
    box.appendChild(div);
  }
  $('bar').style.display = done.length > 1 ? 'flex' : 'none';
}

async function add(fileList) {
  for (const f of fileList) results.push({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
  render();
}

$('pick').addEventListener('change', (e) => add(e.target.files));
$('fit').addEventListener('change', render);
const drop = $('drop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); add(e.dataTransfer.files); });
$('all').addEventListener('click', async () => {
  const files = [];
  const used = new Set();
  for (const r of done) {
    let b = r.base, i = 2;
    while (used.has(b)) b = `${r.base} (${i++})`;
    used.add(b);
    files.push({ name: `${b}.svg`, blob: new Blob([r.svg]) }, { name: `${b}.dxf`, blob: new Blob([r.dxf]) }, { name: `${b}.pdf`, blob: new Blob([r.pdf]) });
  }
  const zip = await writeZip(files);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(zip); a.download = 'studio3-converted.zip'; a.click();
});
