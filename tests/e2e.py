"""Browser test: serve dist/, open the French page, convert 3 fixtures + 1 bad file, download SVG, DXF, ZIP and
check them (ezdxf for DXF). Usage: python3 build.py && python3 tests/e2e.py"""
import os, sys, threading, http.server, functools, zipfile, io, tempfile, ezdxf
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', 'dist')
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
port = srv.server_address[1]
site = os.environ.get('E2E_URL') or f'http://127.0.0.1:{port}/'  # E2E_URL: test the live site
fx = [os.path.join(here, 'fixtures', f) for f in ('a4-poker-v3.studio3', 'legal-domino-v1.studio3', 'a3-tarot-v2.studio3')]
bad = os.path.join(tempfile.mkdtemp(), 'old.studio'); open(bad, 'wb').write(b'silhouette04;' + b'\0' * 2000)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(accept_downloads=True)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(f'{site}fr/')
    assert 'studio3' in pg.title() and pg.locator('html').get_attribute('lang') == 'fr'
    pg.set_input_files('#pick', fx + [bad])
    pg.wait_for_selector('.file >> nth=3')
    assert pg.locator('.file svg path').count() > 10, 'no paths drawn'
    assert 'ancienne version' in pg.locator('.file').nth(3).inner_text(), pg.locator('.file').nth(3).inner_text()
    assert pg.locator('.file img').count() == 3, 'thumbnails'
    with pg.expect_download() as d: pg.locator('.file a', has_text='DXF').first.click()
    dxf = d.value.path(); doc = ezdxf.readfile(dxf); assert not doc.audit().has_errors
    n = len([e for e in doc.modelspace() if e.dxftype() == 'POLYLINE']); assert n == 8, n
    with pg.expect_download() as d: pg.locator('.file a', has_text='SVG').first.click()
    svg = open(d.value.path(), encoding='utf-8').read(); assert svg.count('<path') == 8 and 'width="296.926mm"' in svg, svg[:300]
    with pg.expect_download() as d: pg.locator('.file a', has_text='PDF').first.click()
    import pymupdf; pdoc = pymupdf.open(d.value.path()); assert len(pdoc[0].get_drawings()) == 8
    with pg.expect_download() as d: pg.locator('.file button.png').first.click()
    pix = pymupdf.Pixmap(d.value.path()); assert pix.width == 3507 and pix.alpha, (pix.width, pix.alpha)
    from PIL import Image
    im = Image.open(d.value.path()); assert im.format == 'PNG' and round(im.info['dpi'][0]) == 300, im.info
    with pg.expect_download() as d: pg.locator('.file button.jpg').first.click()
    assert d.value.suggested_filename.endswith('.jpg')
    im = Image.open(d.value.path()); assert im.format == 'JPEG' and im.mode == 'RGB' and im.width == 3507, (im.format, im.mode, im.width)
    assert im.info.get('dpi') == (300, 300) and im.info.get('jfif_unit') == 1, im.info
    px = list(zip(*[iter(im.convert('RGB').tobytes())] * 3)); white = sum(min(c) > 245 for c in px) / len(px); assert white > 0.9, white  # white background
    assert any(r > 150 and g < 100 for r, g, _ in px), 'red cut lines drawn'
    pg.select_option('#fit', 'content')
    with pg.expect_download() as d: pg.click('#all')
    z = zipfile.ZipFile(d.value.path()); names = sorted(z.namelist()); assert len(names) == 9, names
    assert z.testzip() is None
    assert 'width="296.926mm"' not in z.read('a4-poker-v3.svg').decode()  # cropped
    pg.goto(f'{site}'); assert pg.locator('html').get_attribute('lang') == 'en'
    for l in ('de', 'nl', 'es', 'it', 'pt'): pg.goto(f'{site}{l}/'); assert pg.locator('h1').inner_text()
    pg.goto(f'{site}de/studio3-datei-in-jpg-umwandeln/'); assert 'JPG' in pg.locator('h1').inner_text() and pg.locator('#pick').count() == 1  # JPG guide page
    # a guide page carries the same working converter widget
    pg.goto(f'{site}es/convertir-studio3-a-svg/'); assert pg.locator('html').get_attribute('lang') == 'es' and 'SVG' in pg.locator('h1').inner_text()
    pg.set_input_files('#pick', fx[:1]); pg.wait_for_selector('.file svg')
    with pg.expect_download() as d: pg.locator('.file a[download$=".svg"]').first.click()
    assert open(d.value.path(), encoding='utf-8').read().lstrip().startswith(('<svg', '<?xml'))
    pg.goto(f'{site}'); assert pg.locator('footer nav.guides a').count() >= 6
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.goto(f'{site}fr/')
    pg.set_input_files('#pick', fx[:1]); pg.wait_for_selector('.file svg')
    pg.screenshot(path=os.path.join(here, '..', 'docs', 'screenshot-mobile-fr.png'), full_page=False)
    b.close()
assert not errors, errors
print('e2e ok')
