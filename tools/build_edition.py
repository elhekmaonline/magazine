"""Builds data/current.json (the live edition) from the hotspot spec + the local Zid product copy. Read-only on Zid.
Run: python tools/build_edition.py
Each new edition: upload the page images to the Zid magazine page, update EDITION below + tools/offers_spec.py, run this, commit, push, purge jsDelivr."""
import json, os, sys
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


hs = []
for i, o in enumerate(OFFERS, 1):
    p = find(o)
    if p is None:
        continue                      # no product on Zid yet: no hotspot (no dead link)
    hs.append(dict(id=f'p{o["page"]}-{i:02d}', page=o['page'], box=list(o['box']), kind='product', title=o['title'],
                   price=o['printed'][0], old=o['printed'][1], url=p.html_url, img=thumb(p), pid=p.id, **({'avail': o['avail']} if o.get('avail') else {})))
    if o.get('alt_sku'):                # one offer, several scents/colours: each one the store sells becomes a choice
        vs = [p] + [m.iloc[0] for k in o['alt_sku'] for m in [z[z.sku.astype(str) == k]] if not m.empty]
        hs[-1]['variants'] = [dict(title=v['name.ar'], url=v.html_url, img=thumb(v), pid=v.id) for v in vs]

for k, (box, tgt) in enumerate(GOALS, 1):
    hs.append(dict(id=f'p5-g{k}', page=5, box=list(box), kind='goto', target=tgt, title=f'الهدف {k}'))
for k, e in enumerate(EDITION.pop('extra'), 1):
    hs.append(dict(id=f'p{e["page"]}-x{k}', page=e['page'], box=e['box'], kind=e['kind'], title=e['title']))
DOT = {'p4-14': 'bl', 'p8-29': 'tr', 'p2-08': 'bl', 'p2-07': 'bl', 'p2-09': 'bl', 'p6-20': 'tr', 'p6-22': 'tr', 'p2-05': 'bl'}   # corner of the + marker: bl/tr/br keep it off printed text and off the price stamps
BOX = {'p4-16': [4, 80, 31, 94], 'p2-05': [14, 68, 25, 88]}   # boxes adjusted after review (8 Dec)   # marker corner where top-left hides printed text
PB = json.load(open(f'{HERE}/price_boxes.json', encoding='utf-8')) if os.path.exists(f'{HERE}/price_boxes.json') else {}   # tools/detect_price_boxes.py
for h in hs:
    if h['id'] in DOT: h['dot'] = DOT[h['id']]
    if h['id'] in BOX: h['box'] = BOX[h['id']]
    if h['kind'] == 'product' and h['id'] in PB:     # printed price roundel(s): the viewer paints a live price stamp over them
        h['price_box'] = PB[h['id']]['box']; h['price_circle'] = PB[h['id']]['circle']; h['price_bg'] = PB[h['id']]['bg']
EDITION['hotspots'] = hs
os.makedirs(f'{ROOT}/data', exist_ok=True)
json.dump(EDITION, open(f'{ROOT}/data/current.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('hotspots', len(hs), 'products', sum(h['kind'] == 'product' for h in hs), 'with image', sum(bool(h.get('img')) for h in hs), 'with price stamp', sum('price_box' in h for h in hs))
