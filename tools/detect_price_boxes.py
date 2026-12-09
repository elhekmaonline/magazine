"""Finds the printed PRICE ROUNDELS on the 8 magazine page images and matches them to the hotspot offers.
Output: tools/price_boxes.json  {hotspot_id: {"box":[x0,y0,x1,y1] (% of page, union of price disc + old-price disc),
                                               "circle":[cx,cy,d] (% of page width/height/width: smallest circle enclosing both discs), "bg":"#hex"}}
build_edition.py merges these into data/current.json (price_box / price_circle / price_bg); the viewer paints a live price stamp
over each one. Entries with "manual": true are never overwritten (hand corrections). No entry = no confident match = print stays.

Run: python tools/detect_price_boxes.py [--overlays DIR]     (downloads the page images once into tools/.cache/, git-ignored)
The colour palettes below are per page: the main disc colour(s) and the (darker/muted) old-price disc colour(s)."""
import json, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.optimize import linear_sum_assignment

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, '.cache'); OUT = os.path.join(HERE, 'price_boxes.json')
ED = json.load(open(os.path.join(ROOT, 'data', 'current.json'), encoding='utf-8'))
W0 = 800   # working width

# page -> (main colours, old-price colours, tolerance (euclidean RGB))
MAGENTA, PINK = (239, 25, 146), (237, 92, 159)
PAL = {
    2: ([MAGENTA], [(168, 70, 130), (176, 85, 140)], 38),
    3: ([MAGENTA], [(160, 60, 120), (170, 75, 130)], 38),
    4: ([MAGENTA, (236, 70, 160)], [(160, 60, 120), (170, 75, 130)], 38),
    6: ([(146, 199, 57), (150, 200, 60)], [(30, 100, 50), (20, 90, 45)], 42),
    7: ([(236, 152, 18), (247, 148, 29)], [(106, 11, 5), (120, 20, 15)], 42),
    8: ([PINK, (240, 100, 165)], [(179, 67, 125), (170, 60, 120)], 38),
}


def page_img(n):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, f'p{n}.jpg')
    if not os.path.exists(p):
        req = urllib.request.Request(ED['pages'][n - 1], headers={'User-Agent': 'Mozilla/5.0'})
        open(p, 'wb').write(urllib.request.urlopen(req, timeout=60).read())
    im = Image.open(p).convert('RGB')
    return im.resize((W0, round(W0 * im.height / im.width)), Image.LANCZOS)


def mask_for(a, refs, tol):
    m = np.zeros(a.shape[:2], bool)
    for r in refs:
        m |= np.sqrt(((a.astype(int) - np.array(r)) ** 2).sum(-1)) < tol
    return m


def blobs(m, amin, amax, fill_min=0.5):
    m = ndi.binary_closing(m, iterations=2)
    m = ndi.binary_fill_holes(m)            # the white digits / riyal sign are holes in the disc
    lab, n = ndi.label(m)
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        area = (lab[sl] == i).sum()
        if not (amin <= area <= amax): continue
        if not (fill_min <= area / (h * w) <= 0.93) or not (0.6 <= w / h <= 1.7): continue
        out.append(dict(x0=sl[1].start, y0=sl[0].start, x1=sl[1].stop, y1=sl[0].stop, area=int(area), lab=i, sl=sl, L=lab))
    return out


def enclosing_circle(pts):
    """Smallest circle containing every pixel of the price disc (+ old-price disc): (cx, cy, r) in px."""
    from scipy.spatial import ConvexHull
    from scipy.optimize import minimize
    hp = pts[ConvexHull(pts).vertices].astype(float)
    f = lambda c: np.hypot(hp[:, 0] - c[0], hp[:, 1] - c[1]).max()
    r = minimize(f, hp.mean(0), method='Nelder-Mead', options=dict(xatol=0.05, fatol=0.05))
    return float(r.x[0]), float(r.x[1]), float(r.fun) + 2.0   # +2 px (of 800): anti-aliased disc edges are excluded by the colour mask


def detect(n):
    im = page_img(n); a = np.asarray(im); H, W = a.shape[:2]
    mains, olds, tol = PAL[n]
    A = W * W * (2.4 if n == 8 else 1)     # page 8 prints bigger roundels
    mb = blobs(mask_for(a, mains, tol), 0.0025 * W * W, 0.014 * A, 0.55)
    ob = blobs(mask_for(a, olds, tol), 0.0006 * W * W, 0.008 * A, 0.45)
    res = []
    for b in mb:
        cx, cy = (b['x0'] + b['x1']) / 2, (b['y0'] + b['y1']) / 2; d = max(b['x1'] - b['x0'], b['y1'] - b['y0'])
        best = None
        for o in ob:   # the old-price disc touches / overlaps the main disc and is smaller
            ox, oy = (o['x0'] + o['x1']) / 2, (o['y0'] + o['y1']) / 2
            gap = max(o['x0'] - b['x1'], b['x0'] - o['x1'], o['y0'] - b['y1'], b['y0'] - o['y1'], 0)
            if o['area'] < b['area'] and gap < 0.25 * d and np.hypot(ox - cx, oy - cy) < 1.3 * d:
                if best is None or np.hypot(ox - cx, oy - cy) < best[0]: best = (np.hypot(ox - cx, oy - cy), o)
        o = best[1] if best else None
        x0, y0, x1, y1 = (
            min(b['x0'], o['x0']) if o else b['x0'], min(b['y0'], o['y0']) if o else b['y0'],
            max(b['x1'], o['x1']) if o else b['x1'], max(b['y1'], o['y1']) if o else b['y1'])
        lab = b['L'] == b['lab']; px = a[lab]
        ys, xs = np.nonzero(lab); pts = np.c_[xs, ys]
        if o: oy_, ox_ = np.nonzero(o['L'] == o['lab']); pts = np.r_[pts, np.c_[ox_, oy_]]
        circ = enclosing_circle(pts)
        bg = '#%02x%02x%02x' % tuple(int(v) for v in np.median(px, axis=0))
        res.append(dict(page=n, cx=cx, cy=cy, box=[x0, y0, x1, y1], circ=circ, old=bool(o), bg=bg, W=W, H=H))
    return res


def to_pct(r):
    W, H = r['W'], r['H']; x0, y0, x1, y1 = r['box']
    return dict(box=[round(x0 / W * 100, 2), round(y0 / H * 100, 2), round(x1 / W * 100, 2), round(y1 / H * 100, 2)],
                circle=[round(r['circ'][0] / W * 100, 2), round(r['circ'][1] / H * 100, 2), round(2 * r['circ'][2] / W * 100, 2)],   # [cx %, cy %, diameter % of page width]: encloses every pixel of both discs
                bg=r['bg'])


def dist_to_box(r, h):
    W, H = r['W'], r['H']; b = h['box']
    x, y = r['cx'] / W * 100, r['cy'] / H * 100
    dx = max(b[0] - x, 0, x - b[2]); dy = max(b[1] - y, 0, y - b[3])
    return float(np.hypot(dx, dy * ED['ratio']))   # % of page width


def main(overlay_dir=None):
    old = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    manual = {k: v for k, v in old.items() if v.get('manual')}
    out = dict(manual); report = []
    for n in sorted(PAL):
        hs = [h for h in ED['hotspots'] if h['page'] == n and h['kind'] == 'product' and h['id'] not in manual]
        rs = detect(n)
        used_manual = [v for k, v in manual.items() if k.startswith(f'p{n}-')]
        # roundels already covered by a manual entry are not matched again
        rs = [r for r in rs if not any(abs(r['cx'] / r['W'] * 100 - v['circle'][0]) < 3 and abs(r['cy'] / r['H'] * 100 - v['circle'][1]) < 3 for v in used_manual if 'circle' in v)]
        match = {}
        if hs and rs:
            C = np.array([[dist_to_box(r, h) for r in rs] for h in hs])
            C = np.where(C > 22, 1e3, C)       # a roundel more than 22 % of the page width from every box is not that offer's
            ri, ci = linear_sum_assignment(C)
            for i, j in zip(ri, ci):
                if C[i, j] < 1e3: match[hs[i]['id']] = rs[j]
        for hid, r in match.items(): out[hid] = to_pct(r)
        report.append((n, len(rs), len(hs), sorted(match), [h['id'] for h in hs if h['id'] not in match]))
    json.dump(dict(sorted(out.items())), open(OUT, 'w', encoding='utf-8'), indent=1)
    for p, nr, nh, m, u in report: print(f'page {p}: {nr} roundels, {nh} hotspots, matched {len(m)}; unmatched hotspots {u}')
    print('total entries', len(out), 'of', sum(h['kind'] == 'product' for h in ED['hotspots']), 'product hotspots')
    if overlay_dir: overlays(out, overlay_dir)


def overlays(pb, d):
    os.makedirs(d, exist_ok=True)
    for n in range(1, 9):
        im = Image.open(os.path.join(CACHE, f'p{n}.jpg')).convert('RGB'); im = im.resize((1000, round(1000 * im.height / im.width)))
        W, H = im.size; dr = ImageDraw.Draw(im)
        for h in ED['hotspots']:
            if h['page'] != n: continue
            b = h['box']; dr.rectangle([b[0] * W / 100, b[1] * H / 100, b[2] * W / 100, b[3] * H / 100], outline=(0, 200, 0), width=2)
            dr.text((b[0] * W / 100 + 3, b[1] * H / 100 + 3), h['id'], fill=(0, 140, 0))
            if h['id'] in pb:
                q = pb[h['id']]['box']; dr.rectangle([q[0] * W / 100, q[1] * H / 100, q[2] * W / 100, q[3] * H / 100], outline=(255, 0, 0), width=3)
                dr.text((q[0] * W / 100, q[3] * H / 100 + 2), h['id'], fill=(255, 0, 0))
                cx, cy, dd = pb[h['id']]['circle']; rr = dd / 100 * W / 2 * 1.04   # the stamp circle the viewer paints (blue)
                dr.ellipse([cx * W / 100 - rr, cy * H / 100 - rr, cx * W / 100 + rr, cy * H / 100 + rr], outline=(0, 90, 255), width=2)
        im.save(os.path.join(d, f'p{n}.png'))


def pin(hid, x, y):
    """--pin <hotspot_id> <x%> <y%>: force the roundel under that point (in % of the page) onto this hotspot; saved as manual (never overwritten)."""
    n = int(hid[1:].split('-')[0]); rs = detect(n)
    r = min(rs, key=lambda r: np.hypot(r['cx'] / r['W'] * 100 - x, r['cy'] / r['H'] * 100 - y))
    db = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    db[hid] = dict(to_pct(r), manual=True); json.dump(dict(sorted(db.items())), open(OUT, 'w', encoding='utf-8'), indent=1); print('pinned', hid, db[hid])


if __name__ == '__main__':
    if '--pin' in sys.argv:
        i = sys.argv.index('--pin'); pin(sys.argv[i + 1], float(sys.argv[i + 2]), float(sys.argv[i + 3])); sys.exit(0)
    main(sys.argv[sys.argv.index('--overlays') + 1] if '--overlays' in sys.argv else None)
