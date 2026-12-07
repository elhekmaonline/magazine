"""Pre-launch check: every product link in data/current.json must open a live store page (HTTP 200, not the store's 404).
Run: python tools/check_links.py   (exit code 1 if any link is broken). Read-only."""
import json, os, sys, urllib.request, urllib.error, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(ROOT, 'data', 'current.json'), encoding='utf-8'))
bad = []
for h in d['hotspots']:
    if h.get('kind') != 'product':
        continue
    req = urllib.request.Request(urllib.parse.quote(h['url'], safe=':/?&=%#+'), headers={'User-Agent': 'Mozilla/5.0 (magazine link check)'})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            code = r.status; body = r.read(200000).decode('utf-8', 'ignore')
        ok = code == 200 and 'الصفحة غير موجودة' not in body
    except urllib.error.HTTPError as e:
        code, ok = e.code, False
    except Exception as e:  # noqa: BLE001
        code, ok = type(e).__name__, False
    print(('OK  ' if ok else 'FAIL'), h['id'], code, h['title'][:50])
    if not ok:
        bad.append(h['id'])
print(f"\n{len(bad)} broken of {sum(1 for h in d['hotspots'] if h.get('kind') == 'product')}: {bad}")
sys.exit(1 if bad else 0)
