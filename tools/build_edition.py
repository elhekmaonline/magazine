"""Builds data/current.json (the live edition) from the hotspot spec + the local Zid product copy. Read-only on Zid.
Run: python tools/build_edition.py
Each new edition: upload the page images to the Zid magazine page, update EDITION below + tools/offers_spec.py, run this, commit, push, purge jsDelivr."""
import json, os, re, sys
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from offers_spec import OFFERS, CANDIDATES, GOALS  # noqa: E402

ZID = r'D:\Analytics\ElHekma\Dashboard\processed_data\zid_products.parquet'
MEDIA = 'https://media.zid.store/d9fe4991-995b-444c-8f22-604da0a2fa44/'
EDITION = dict(
    id='2027-new-year', name='عروض بداية العام 2027', valid_from='2026-12-16', valid_to='2027-02-03',
    note='جميع الأسعار شاملة الضريبة', ratio=683 / 499, branches_url='https://elhekmaonline.com/pages/stores',
    pages=[MEDIA + x + '.jpg' for x in ['684c2896-4d66-4578-a38e-d02eee3e425a', 'cc1286be-74f7-4221-ac16-654404900bb0',
                                        '178fd1b4-efe1-4720-b79c-0e9e8dbd74a5', '2b999912-5a22-4c35-b9c9-cf39f9b261f8',
                                        'aed7935f-4c55-46ef-80a9-159b1eab1e05', '8b31f087-0fd3-4328-9c2c-fbf696294158',
                                        'f49c3c47-f1e0-4c2f-9e44-af65301db406', '6459c38c-f85a-4764-b191-da5d9f2e60a2']],
    app='https://elhekmaonline.com/?go=app&utm_source=magazine&utm_medium=web&utm_campaign=magazine',
    sections={'2': 'العناية بالبشرة', '3': 'باقات البشرة', '4': 'العناية بالشعر', '5': 'أهداف 2027', '6': 'العسل والمختوم', '7': 'الصحة والطاقة', '8': 'الرياضة'},
    sections_short={'1': 'الغلاف', '2': 'البشرة', '3': 'باقات', '4': 'الشعر', '5': 'أهدافك', '6': 'العسل', '7': 'الصحة', '8': 'الرياضة'},
    extra=[dict(page=8, box=[8, 64, 25, 79], kind='app', title='حمّل تطبيق الحكمة')],
)

z = pd.read_parquet(ZID)


def find(o):
    k = o.get('zid')
    if k in CANDIDATES:
        m = z[z['name.ar'].isin(CANDIDATES[k][1])]
    elif k:
        m = z[z.id.str.startswith(k)]
    elif o.get('sku'):
        m = z[z.sku.astype(str) == o['sku']]
    else:
        return None
    return None if m.empty else m.iloc[0]


def thumb(p):
    try:
        im = json.loads(p['images'])
        return im[0]['image']['thumbnail'] if im else None
    except Exception:  # noqa: BLE001
        return None


# Bundle contents come from Zid's own group product (component, quantity, picture), never typed or guessed. Excluded by hand: a list that contradicts the printed art.
NO_CONTENTS = {'p6-24'}   # print: marjoram + chamomile + parsley/celery; Zid's bundle: chamomile + parsley/celery + chamomile/anise (no marjoram)


def bundle(p):
    """(is a Zid bundle, [{name, qty, img}]). One part without a name or a quantity drops the whole list."""
    try:
        parts = json.loads(p['group_products']) or []
    except Exception:  # noqa: BLE001
        return False, []
    out = []
    for e in parts:
        item = e.get('item') or {}
        name, qty = (item.get('name') or {}).get('ar'), e.get('item_quantity')
        if not name or not isinstance(qty, int) or qty < 1:
            return True, []
        try:
            img = item['images'][0]['image']['thumbnail']
        except Exception:  # noqa: BLE001
            img = None
        out.append(dict(name=' '.join(name.split()), qty=qty, **({'img': img} if img else {})))
    return bool(parts), out


# Search keywords (R6). BRANDS: every spelling of a brand; one spelling found in an offer's names adds them all.
BRANDS = [
    ['أكسس واي', 'اكسس واي', 'axis-y', 'axis y', 'access'], ['أرينسيا', 'arencia', 'aryncia'], ['ميديكيوب', 'medicube'], ['اي سي ام', 'acm', 'depiwhite', 'ديبي وايت'],
    ['ذا أورديناري', 'أورديناري', 'the ordinary', 'ordinary'], ['سيليماكس', 'celimax', 'cellimax'], ['إمبريوليس', 'embryolisse'],
    ['كي سيكريت', 'k-secret', 'k secret', 'ki secret', 'seoul 1988'], ['أم سوري فور ماي سكين', "i'm sorry for my skin", 'im sorry for my skin', 'amsory'],
    ['إيكوال بيري', 'equalberry', 'equal berry'], ['بيوديرما', 'bioderma', 'sebium'], ['بيوتي أوف جوسون', 'beauty of joseon'], ['دازي', 'dazy'],
    ['فرمونا', 'farmona', 'fermona'], ['بي بي لاب', 'بى بى لاب', 'bb lab', 'bblab'], ['دوف', 'dove'], ['لاروش بوزاي', 'la roche-posay', 'la roche posay'],
    ['كارسيل', 'karseell', 'karsil'], ['جولدن هورس', 'golden horse'], ['ميلي', 'mielle'], ['فينو', 'fino', 'shiseido'], ['كلر واو', 'color wow', 'colour wow'],
    ['سفن جرين', 'seven green', '7green'], ['فيفاء', 'fayfa', 'fyfa'], ['هانيويل', 'honeywell', 'honey well'], ['هميرا', 'هيميرا', 'hemera', 'himira'],
    ['بالسراي', 'balsarayi', 'balsaray'], ['سايد', 'samsidae', 'side'], ['اكس بوند', 'إكس بوند', 'x-bond', 'x bond', 'xbond'], ['كنوز فيتنس', 'knoz', 'kunooz'],
]
# SYNONYMS (small, by hand): what people type vs what the names say. Any one found in an offer's names adds the whole group.
SYNONYMS = [
    ['غسول', 'منظف', 'cleanser', 'face wash'], ['واقي شمس', 'صن بلوك', 'sunscreen', 'sunblock', 'spf'], ['سيروم', 'سيرم', 'serum', 'ampoule', 'أمبولة'],
    ['مرطب', 'ترطيب', 'moisturizer'], ['كريم', 'cream'], ['شامبو', 'shampoo'], ['ماسك', 'mask'], ['تونر', 'toner'],
    ['ريتينول', 'ريتينال', 'retinol', 'retinal'], ['كولاجين', 'collagen'], ['هيالورونيك', 'hyaluronic'], ['فيتامين سي', 'vitamin c'],
    ['عسل', 'honey'], ['صابون', 'صابونة', 'soap'], ['ميزان', 'scale'], ['دراجة', 'عجلة', 'bike'], ['جهاز سير', 'مشاية', 'treadmill'], ['مجفف', 'استشوار', 'dryer'],
]

def norm(s):
    """Same folding as the viewer's search (dist/magazine.js nrm), punctuation as spaces, for whole-word matching."""
    s = re.sub(r'[\u064B-\u0652\u0640]', '', str(s or '').lower()).translate(str.maketrans('أإآةىؤئ', 'اااهيوي'))
    return ' ' + ' '.join(re.sub(r'^(وال|بال|فال|كال|لل|ال)', '', w) if len(w) > 3 else w for w in re.split(r'[^\w]+', s) if w) + ' '


def keywords(h, products):
    """Search words the card does not show: Zid names (Arabic + English) of the offer, its kinds and its bundle parts, then brand spellings and synonyms."""
    names = [h['title']]
    for p in products:
        names += [p['name.ar'], p['name.en']]
        if h['id'] in NO_CONTENTS:
            continue
        try:
            for e in json.loads(p['group_products']) or []:
                n = (e.get('item') or {}).get('name') or {}
                names += [n.get('ar'), n.get('en')]
        except (TypeError, ValueError):
            pass                       # a single product has no parts
    names = [n for n in names if isinstance(n, str)]
    found = [norm(n) for n in names]
    for group in BRANDS + SYNONYMS:
        if any(norm(t) in f for t in group for f in found):
            names += group
    return ' '.join(dict.fromkeys(w for n in names for w in (x.strip('():,.+*') for x in n.lower().split()) if any(c.isalnum() for c in w)))


hs = []
for i, o in enumerate(OFFERS, 1):
    p = find(o)
    if p is None:
        continue                      # no product on Zid yet: no hotspot (no dead link)
    hs.append(dict(id=f'p{o["page"]}-{i:02d}', page=o['page'], box=list(o['box']), kind='product', title=o['title'],
                   price=o['printed'][0], old=o['printed'][1], url=o.get('link') or p.html_url, img=thumb(p), pid=p.id, **({'avail': o['avail']} if o.get('avail') else {})))
    is_bundle, parts = bundle(p)
    if is_bundle:
        hs[-1]['bundle'] = True
        if parts and hs[-1]['id'] not in NO_CONTENTS:
            hs[-1]['comps'] = parts
    if o.get('alt_sku'):                # one offer, several scents/colours: each one the store sells becomes a choice
        vs = [p] + [m.iloc[0] for k in o['alt_sku'] for m in [z[z.sku.astype(str) == k]] if not m.empty]
        hs[-1]['variants'] = [dict(title=v['name.ar'], url=v.html_url, img=thumb(v), pid=v.id) for v in vs]
    hs[-1]['kw'] = keywords(hs[-1], vs if o.get('alt_sku') else [p])

GOAL_TITLES = ['شعر صحي وكثيف', 'بشرة صافية ومرتاحة بدون إجهاد', 'أوصل للوزن والقوام اللي يرضين',   # the printed goal lines on page 5 (the p5 chips under the page use them)
               'أضيف لروتيني منتجات صحية طبيعية', 'عناية تكفيني طول اليوم، وعناية تليق فيني', 'أتحرك أكثر، وتصير الرياضة جزء عادي من روتيني']
for k, (box, tgt) in enumerate(GOALS, 1):
    hs.append(dict(id=f'p5-g{k}', page=5, box=list(box), kind='goto', target=tgt, title=GOAL_TITLES[k - 1]))
for k, e in enumerate(EDITION.pop('extra'), 1):
    hs.append(dict(id=f'p{e["page"]}-x{k}', page=e['page'], box=e['box'], kind=e['kind'], title=e['title']))
DOT_MANUAL = {}   # id -> 'bl' | 'br' | 'tl' | 'tr': hand override of the automatic corner below
BOX = {'p4-16': [4, 80, 31, 94], 'p2-05': [14, 68, 25, 88]}   # boxes adjusted after review (8 Dec)
PB = json.load(open(f'{HERE}/price_boxes.json', encoding='utf-8')) if os.path.exists(f'{HERE}/price_boxes.json') else {}   # tools/detect_price_boxes.py
for h in hs:
    if h['id'] in BOX: h['box'] = BOX[h['id']]
    if h['kind'] == 'product' and h['id'] in PB:     # printed price roundel(s): the viewer paints a live price stamp over them
        h['price_box'] = PB[h['id']]['box']; h['price_circle'] = PB[h['id']]['circle']; h['price_bg'] = PB[h['id']]['bg']

# R3: the "+" dot is a 24 px solid-green disc (+ 2 px white ring) centred on a BOTTOM corner of the hotspot box (half outside it), and must never sit on a price stamp.
# Geometry is in page-width units (1 = page width; heights x ratio). Worst case page width is ~288 px (a 320 px phone), so the dot's radius incl. ring = 14 px = DOT_R.
DOT_R = 14 / 288; PAD = 0.006; RATIO = EDITION['ratio']
def _corner(box, c):
    x0, y0, x1, y1 = box; return {'bl': (x0, y1), 'br': (x1, y1), 'tl': (x0, y0), 'tr': (x1, y0)}[c]
def _clear(pt, h, placed):                   # smallest gap (page-width units) between a dot at pt and every stamp on the page / dot already placed
    best = 9.0
    for o in hs:
        if o['page'] != h['page'] or o['kind'] != 'product' or 'price_circle' not in o: continue
        cx, cy, d = o['price_circle']; r = d * 1.015 / 200 + 0.004     # stamp radius + its 2 px border
        best = min(best, ((pt[0] / 100 - cx / 100) ** 2 + ((pt[1] - cy) * RATIO / 100) ** 2) ** .5 - r - DOT_R)
    for q in placed:
        best = min(best, ((pt[0] - q[0]) ** 2 + ((pt[1] - q[1]) * RATIO) ** 2) ** .5 / 100 - 2 * DOT_R)
    x, y = pt; edge = min(x / 100, 1 - x / 100, y * RATIO / 100 - 0, (100 - y) * RATIO / 100) - DOT_R   # keep the whole dot inside the page
    return min(best, edge + 0.002)
try:                                          # printed content under a dot (text, packs): measured on the cached page art (tools/.cache/pN.jpg), so the dot lands on plain background
    import numpy as np
    from PIL import Image
    ART = {}
    def _ink(page, pt):
        if page not in ART: ART[page] = np.asarray(Image.open(f'{HERE}/.cache/p{page}.jpg').convert('L'), dtype=float)
        a = ART[page]; hh, ww = a.shape; r = int(DOT_R * ww * 0.92); cx, cy = int(pt[0] / 100 * ww), int(pt[1] / 100 * hh)
        yy, xx = np.ogrid[:hh, :ww]; y0, y1, x0, x1 = max(0, cy - r), min(hh, cy + r), max(0, cx - r), min(ww, cx + r)
        if y1 <= y0 or x1 <= x0: return 1.0
        win = a[y0:y1, x0:x1]; m = ((xx[:, x0:x1] - cx) ** 2 + (yy[y0:y1] - cy) ** 2) <= r * r; v = win[m]
        return float((abs(v - np.median(v)) > 38).mean())          # share of the disc that is NOT plain background
except Exception:  # noqa: BLE001
    def _ink(page, pt): return 0.0
placed_by_page = {}
STEPS = [-4.5, -3, -1.5, 0, 1.5, 3, 4.5]
for h in sorted([h for h in hs if h['kind'] == 'product'], key=lambda h: (h['page'], h['box'][1], h['box'][0])):
    placed = placed_by_page.setdefault(h['page'], [])
    if h['id'] in DOT_MANUAL: c = DOT_MANUAL[h['id']]; pt = _corner(h['box'], c)
    else:
        best = None                                  # (score, corner, point): the bottom corner, nudged up to 4.5 % so the dot dodges printed labels, never onto a stamp
        for c0 in ('bl', 'br', 'tl', 'tr'):
            for dx in STEPS:
                for dy in STEPS:
                    q0 = _corner(h['box'], c0); q = (q0[0] + dx, q0[1] + dy)
                    if _clear(q, h, placed) < PAD: continue
                    sc = 4 * _ink(h["page"], q) + (0.15 if c0[0] == 't' else 0) + 0.01 * (abs(dx) + abs(dy)) / 1.5 + (0.01 if c0 in ('br', 'tr') else 0)
                    if best is None or sc < best[0]: best = (sc, c0, q)
        if best is None: best = (9, 'bl', _corner(h['box'], 'bl'))
        c, pt = best[1], best[2]; print('  ', h['id'], c, [round(x, 1) for x in pt], 'ink', round(best[0], 2))
    h['dot'] = c; h['dot_at'] = [round(pt[0], 1), round(pt[1], 1)]; placed.append(pt)
EDITION['hotspots'] = hs
os.makedirs(f'{ROOT}/data', exist_ok=True)
json.dump(EDITION, open(f'{ROOT}/data/current.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('hotspots', len(hs), 'products', sum(h['kind'] == 'product' for h in hs), 'with image', sum(bool(h.get('img')) for h in hs), 'with price stamp', sum('price_box' in h for h in hs))
