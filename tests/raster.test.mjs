// node --test tests/ : image export size and the resolution written into PNG and JPG files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rasterSize, setJpegDpi, setPngDpi } from '../lib/raster.js';
import { crc32Update } from '../lib/zip.js';

const chunk = (type, data) => {
  const c = new Uint8Array(12 + data.length); const v = new DataView(c.buffer);
  v.setUint32(0, data.length); c.set([...type].map((x) => x.charCodeAt(0)), 4); c.set(data, 8);
  v.setUint32(8 + data.length, crc32Update(0, c.subarray(4, 8 + data.length)));
  return c;
};
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const png = (...extra) => cat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', new Uint8Array(13)), ...extra, chunk('IEND', new Uint8Array(0)));
const chunks = (b) => { const out = []; for (let p = 8; p < b.length;) { const v = new DataView(b.buffer, b.byteOffset + p); const n = v.getUint32(0); out.push({ type: String.fromCharCode(...b.subarray(p + 4, p + 8)), data: b.subarray(p + 8, p + 8 + n), crc: v.getUint32(8 + n), raw: b.subarray(p + 4, p + 8 + n) }); p += 12 + n; } return out; };

test('rasterSize: 300 dpi, capped at 8000 px', () => {
  assert.deepEqual(rasterSize(25.4, 50.8), { width: 300, height: 600, dpi: 300 });
  const big = rasterSize(1000, 500); // 11811 px at 300 dpi -> capped
  assert.equal(big.width, 8000); assert.equal(big.height, 4000); assert.ok(Math.abs(big.dpi - 203.2) < 1e-9);
  assert.equal(rasterSize(0.01, 0.01).width, 1);
});

test('setPngDpi: pHYs after IHDR, valid CRC, replaces an old one', () => {
  for (const src of [png(), png(chunk('pHYs', new Uint8Array(9)))]) {
    const c = chunks(setPngDpi(src, 300));
    assert.deepEqual(c.map((x) => x.type), ['IHDR', 'pHYs', 'IEND']);
    const v = new DataView(c[1].data.buffer, c[1].data.byteOffset);
    assert.equal(v.getUint32(0), 11811); assert.equal(v.getUint32(4), 11811); assert.equal(c[1].data[8], 1);
    for (const x of c) assert.equal(x.crc, crc32Update(0, x.raw));
  }
  const notPng = new Uint8Array([1, 2, 3]); assert.deepEqual(setPngDpi(notPng, 300), notPng);
});

test('setJpegDpi: JFIF density in dots per inch', () => {
  const jfif = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
  const out = setJpegDpi(jfif, 300);
  assert.deepEqual([...out.subarray(13, 18)], [1, 1, 44, 1, 44]);
  assert.equal(out.length, jfif.length); assert.deepEqual([...out.subarray(18)], [...jfif.subarray(18)]);
  const exif = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 4, 0, 0]); assert.deepEqual(setJpegDpi(exif, 300), exif);
});
