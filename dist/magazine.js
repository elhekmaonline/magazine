/*! Elhekma shoppable magazine viewer v3 - (c) Elhekma. Page flip: StPageFlip (MIT). Loads data/current.json next to this file. */
(function () {
  'use strict';
  if (window.__hkmMag) return; window.__hkmMag = 1;
  // Inside an iframe (e.g. embedded in a product description in the store app) every link must leave the frame:
  // window.open hands the URL to the app / browser, which opens product pages natively.
  var FRAMED = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  function goto(u) { if (FRAMED) { var w = window.open(u, '_blank'); if (!w) location.href = u; } else location.href = u; }
  if (FRAMED) { try { var bt = document.createElement('base'); bt.target = '_blank'; document.head.appendChild(bt); } catch (e) {} }
  var SCRIPT = document.currentScript && document.currentScript.src || '';
  var BASE = SCRIPT ? SCRIPT.replace(/dist\/magazine(\.min)?\.js.*$/, '') : '';
  var FLIP_JS = 'https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.js';
  // R2 (design review r0 item 8): colours are CSS variables (:root-like block below); C.pink is the text-safe sale pink, C.accent the brand pink for fills/icons
  var C = { green: 'var(--hk-primary)', green2: 'var(--hk-primary-tint)', pink: 'var(--hk-sale)', accent: 'var(--hk-accent)', pink2: 'var(--hk-accent-tint)', ink: 'var(--hk-ink)', mute: 'var(--hk-muted)', line: 'var(--hk-line)', bg: 'var(--hk-stage)' };
  var dl = window.gtmDataLayer = window.gtmDataLayer || [];   // GTM on elhekmaonline.com listens on gtmDataLayer
  var ED = null;
  // ON_STORE: embedded on elhekmaonline.com (GTM reads gtmDataLayer). Otherwise standalone (QR / WhatsApp / app links):
  // events go straight to GA4 through gtag (index.html loads it), and every product link carries UTMs.
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ON_STORE = /(^|\.)elhekmaonline\.com$/.test(location.hostname);
  var QS = new URLSearchParams(location.search);
  var ENTRY = { source: QS.get('utm_source') || (document.referrer ? 'referral' : 'direct'), medium: QS.get('utm_medium') || (QS.get('utm_source') ? '' : 'none'), campaign: QS.get('utm_campaign') || 'magazine' };
  function send(ev, o, beacon) {
    if (o.ecommerce) dl.push({ ecommerce: null });   // GTM (store): clear the previous ecommerce object, the GA4 tag reads ecommerce.items
    dl.push(o);
    if (!ON_STORE && typeof window.gtag === 'function') { var g = {}; for (var k in o) if (k !== 'event' && k !== 'ecommerce') g[k] = o[k]; if (beacon) g.transport_type = 'beacon'; window.gtag('event', ev, g); }   // gtag (standalone) takes items / currency / value at the top level
  }
  // R4: product identity on the click / preview events: item_id = Zid product id (the chosen kind's own id), price = the price shown now, items[] in GA4 shape
  function ident(h) {
    if (!h) return {};
    var pr = (h.__pr || { now: h.price }).now, it = { item_id: h.pid, item_name: h.title, price: pr, item_category: (ED && ED.sections && ED.sections[h.page]) || '' };
    var o = { item_id: h.pid, item_name: h.title, price: pr, currency: 'SAR', value: pr, items: [it] };
    if (ON_STORE) o.ecommerce = { currency: 'SAR', value: pr, items: [it] };
    return o;
  }
  function track(ev, p, beacon) {   // beacon: the page is about to navigate away (standalone: GA4 sends it with sendBeacon so the hit survives)
    try {
      var o = { event: ev, magazine: 'elhekma-magazine', magazine_edition: ED && ED.id, magazine_host: ON_STORE ? 'store' : 'standalone', magazine_entry_source: ENTRY.source, magazine_entry_medium: ENTRY.medium };
      var hh = p && p._h; for (var k in p) if (k !== '_h') o[k] = p[k];
      if (hh) { var id = ident(hh); for (var q in id) if (o[q] == null) o[q] = id[q]; }
      send(ev, o, beacon);
      if (ev === 'select_promotion') { var c = {}; for (var j in o) c[j] = o[j]; c.event = 'magazine_product_click'; send('magazine_product_click', c, beacon); }
    } catch (x) {}
  }
  function shareUrl(u, content) { try { var x = new URL(u, location.href); ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { x.searchParams.delete(k); }); x.searchParams.set('utm_source', 'whatsapp'); x.searchParams.set('utm_medium', 'list_share'); x.searchParams.set('utm_campaign', 'magazine_' + ((ED && ED.id) || 'edition')); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; } }
  function utm(u, content) {   // standalone only: keep the original channel (qr, app, whatsapp...) on the store visit
    if (ON_STORE || !/^https:\/\/(www\.)?elhekmaonline\.com\//.test(u || '')) return u;
    try { var x = new URL(u); x.searchParams.set('utm_source', ENTRY.source === 'direct' ? 'magazine' : ENTRY.source); x.searchParams.set('utm_medium', ENTRY.medium && ENTRY.medium !== 'none' ? ENTRY.medium : 'magazine');
      x.searchParams.set('utm_campaign', 'magazine_' + ((ED && ED.id) || 'edition')); if (content) x.searchParams.set('utm_content', content); return x.toString(); } catch (e) { return u; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sar(v) { return v == null || isNaN(v) ? '' : (Math.round(v * 100) / 100).toLocaleString('en-US'); }
  function media(src) { var m = String(src || '').match(/https:\/\/media\.zid\.store\/[^?#\s]+/); return m ? m[0] : src; }
  function sized(src, w) { src = media(src); return /^https:\/\/media\.zid\.store\//.test(src) ? 'https://img.zid.store/img/fit=scale-down,width=' + w + '/' + src : src; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(d, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  /* Icons: Lucide (ISC License, https://lucide.dev; parts derived from Feather, MIT, Cole Bemis) */
  function lu(inner, sz, sw) { return '<svg viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>'; }
  var LU = {
    cartplus: '<path d="M16 5h6"/><path d="M19 2v6"/><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.564 5H12"/><path d="M6.25 14h12.712a2 2 0 0 0 1.991-1.57l.172-1.041"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.34-4.34"/>',
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>'
  };
  var I = {
    r: svg('M9 6l6 6-6 6', 22), l: svg('M15 6l-6 6 6 6', 22), bag: svg('M6 7h12l-1 13H7L6 7zm3 0a3 3 0 016 0', 16), cart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.06 15.19l.37-2.07c.43-2.45.65-3.67 1.5-4.4C5.78 8 7.01 8 9.47 8h5.06c2.46 0 3.68 0 4.54.72.85.73 1.07 1.95 1.5 4.4l.37 2.07c.6 3.39.9 5.08-.02 6.2-.92 1.11-2.62 1.11-6.02 1.11H9.1c-3.4 0-5.1 0-6.02-1.11-.92-1.12-.62-2.81-.02-6.2z" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 8l.17-2.01A4.35 4.35 0 0112 2a4.35 4.35 0 014.33 3.99L16.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    list: svg('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'), share: svg('M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v14'), full: svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'),
    x: svg('M6 6l12 12M18 6L6 18'), check: svg('M5 12l5 5L20 7', 16), search: svg('M11 18a7 7 0 100-14 7 7 0 000 14zm9 3l-4.3-4.3', 16),
    storebag: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.06 15.19l.37-2.07c.43-2.45.65-3.67 1.5-4.4C5.78 8 7.01 8 9.47 8h5.06c2.46 0 3.68 0 4.54.72.85.73 1.07 1.95 1.5 4.4l.37 2.07c.6 3.39.9 5.08-.02 6.2-.92 1.11-2.62 1.11-6.02 1.11H9.1c-3.4 0-5.1 0-6.02-1.11-.92-1.12-.62-2.81-.02-6.2z" stroke="currentColor" stroke-width="1.9"/><path d="M7.5 8l.17-2.01A4.35 4.35 0 0112 2a4.35 4.35 0 014.33 3.99L16.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    trolley: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 4h2.6l2.3 10.2h10.1l2.1-7.4H6.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.2" cy="18.6" r="1.7" fill="currentColor"/><circle cx="16.4" cy="18.6" r="1.7" fill="currentColor"/></svg>',
    shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8zm3 0V7a3 3 0 016 0v1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
  };

  I.cart = lu(LU.cartplus, 18); I.bag = lu(LU.ext, 17); I.list = lu(LU.grid, 18); I.share = lu(LU.share, 18); I.x = lu(LU.x, 20, 2); I.check = lu(LU.check, 18, 2.4); I.search = lu(LU.search, 17); I.heart = lu(LU.heart, 18);
  // official Saudi riyal symbol (same path as the store theme's price icon), used as a mask so it takes the text colour
  var SRCW = [600, 750, 900, 1200, 1600];   // page image widths offered to the browser
  var SAR_URI = 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1124.14 1256.39'><path d='M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z'/><path d='M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z'/></svg>") + '")';
  var CSS = [
    '.hkm-on .blog-title{display:none!important}.hkm-on .blog-text{margin-top:8px!important}',
    '.hkm{direction:rtl;color:' + C.ink + ';max-width:1440px;margin:0 auto;-webkit-font-smoothing:antialiased;overflow-x:clip}',
    '.hkm *{box-sizing:border-box}.hkm button,.hkm-sheet button,.hkm-drw button,.hkm-lb button,.hkm-tipbox button,.hkm-toast button,.hkm-fnav,.hkm-sheet,.hkm-drw,.hkm-lb,.hkm-tipbox,.hkm-toast{font-family:inherit;line-height:1.25}.hkm-sheet,.hkm-drw,.hkm-lb,.hkm-tipbox,.hkm-toast,.hkm-fnav{font-family:Almarai,Tahoma,Arial,sans-serif}',
    '.hkm-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px}',
    '.hkm-ttl{display:flex;flex-direction:column;gap:3px;min-width:0}.hkm-ttl small{color:' + C.pink + ';font-weight:700;font-size:12px}.hkm-ttl b{font-size:20px;line-height:1.3}',
    '.hkm-chip{display:inline-flex;align-items:center;gap:6px;background:' + C.green2 + ';color:' + C.green + ';border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;width:max-content;max-width:100%}',
    '.hkm-chip i{width:7px;height:7px;border-radius:50%;background:' + C.green + ';display:inline-block;flex:none}.hkm-chip.urgent{background:' + C.pink2 + ';color:' + C.pink + '}.hkm-chip.urgent i{background:' + C.pink + '}',
    '.hkm-acts{display:flex;gap:8px}.hkm-ic{display:inline-flex;align-items:center;gap:6px;height:44px;min-width:44px;padding:0 14px;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13.5px;cursor:pointer;transition:border-color .15s,color .15s}',
    '.hkm-ic:hover,.hkm-ic:focus-visible{border-color:' + C.green + ';color:' + C.green + ';outline:none}.hkm-ic:focus-visible,.hkm-add:focus-visible,.hkm-x:focus-visible{box-shadow:0 0 0 3px rgba(15,120,63,.35)}.hkm-ic.pri{background:' + C.green + ';border-color:' + C.green + ';color:#fff}.hkm-ic.pri:hover{color:#fff;filter:brightness(1.05)}',
    '.hkm-page{position:relative;background:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}.hkm-page>img{display:block;width:100%!important;height:auto;margin:0!important;max-width:none!important;cursor:zoom-in;background:#f3eef1}',
    '.hkm-hs{min-height:0!important;max-height:none!important;min-width:0!important;position:absolute;display:block;border-radius:12px;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}',
    '.hkm-hs:before{content:"";position:absolute;inset:0;border-radius:12px;border:2px solid transparent;transition:border-color .2s,background .2s}',
    '.hkm-hs:hover:before,.hkm-hs:focus-visible:before,.hkm-hs.hl:before{border-color:' + C.green + ';background:rgba(15,120,63,.08)}',
    '.hkm-dot{position:absolute;left:6px;top:6px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.96);color:' + C.green + ';display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px ' + C.green + ',0 0 0 4px rgba(255,255,255,.85),0 3px 10px rgba(0,0,0,.3);pointer-events:none;transition:transform .3s cubic-bezier(.34,1.56,.64,1),background .15s,color .15s}',
    '.hkm-dot svg{width:20px;height:20px}.hkm-seen .hkm-dot{animation:hkmpop .34s cubic-bezier(.34,1.56,.64,1) both}.hkm-seen .hkm-hs:nth-child(3n+2) .hkm-dot{animation-delay:.06s}.hkm-seen .hkm-hs:nth-child(3n) .hkm-dot{animation-delay:.12s}@keyframes hkmpop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}',
    '',
    '.hkm-hs:hover .hkm-dot,.hkm-hs.hl .hkm-dot{transform:scale(1.12);background:' + C.green + ';color:#fff;box-shadow:0 0 0 2px #fff,0 3px 12px rgba(15,120,63,.45)}.hkm-hs.hkm-k-goto .hkm-dot{left:50%;top:50%;margin:-17px 0 0 -17px;background:' + C.green + ';color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.9),0 3px 10px rgba(0,0,0,.3)}',
    '@media (max-width:420px){.hkm-dot{width:30px;height:30px;left:4px;top:4px}.hkm-dot svg{width:18px;height:18px}}@keyframes hkmring{0%{transform:scale(.7);opacity:1}100%{transform:scale(1.55);opacity:0}}',
    '.hkm-tipbox{position:fixed;z-index:99998;width:280px;background:#fff;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:12px;display:flex;flex-direction:column;gap:10px;opacity:0;pointer-events:none;transition:opacity .15s;direction:rtl}.hkm-tipbox.on{opacity:1;pointer-events:auto}',
    '.hkm-tipbox .tp{display:flex;gap:10px;align-items:center}.hkm-tipbox .tb{display:flex;gap:8px}.hkm-tipbox .hkm-add{flex:1;height:40px}.hkm-tipbox .hkm-sec{height:40px;padding:0 12px;font-size:13px;border-radius:10px}',
    '.hkm-tipbox img{width:56px!important;height:56px;object-fit:contain;border-radius:8px;background:#fafafa;flex:none}.hkm-tipbox>span{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45;min-width:0}.hkm-tipbox em{font-style:normal;color:var(--hk-primary);font-weight:700;font-size:12px}',
    '.hkm-tip-unused{position:absolute;z-index:5;bottom:calc(50% + 22px);right:50%;transform:translateX(50%) translateY(6px);width:240px;background:#fff;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.2);padding:10px;display:flex;gap:10px;align-items:center;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s}',
    '.hkm-hs:hover .hkm-tip,.hkm-hs:focus-visible .hkm-tip{opacity:1;transform:translateX(50%) translateY(0)}',
    '.hkm-tip img{width:56px!important;height:56px;object-fit:contain;border-radius:8px;background:#fafafa;flex:none}.hkm-tip>span{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45;min-width:0}',
    '.hkm-now{color:' + C.pink + ';font-weight:800;font-size:15px;white-space:nowrap}.hkm-was{color:' + C.mute + ';text-decoration:line-through;font-size:12px;white-space:nowrap}',
    '.hkm-off{display:inline-block;background:' + C.pink2 + ';color:var(--hk-sale);font-weight:700;font-size:12px;border-radius:6px;padding:1px 6px;white-space:nowrap}.hkm-oos{color:#a8322d;font-size:12px;font-weight:700}',
    '.hkm-br{display:inline-flex;align-items:center;gap:5px;background:' + C.green2 + ';color:' + C.green + ';font-weight:700;font-size:11.5px;border-radius:8px;padding:2px 8px;width:max-content}.hkm-add.br{background:#fff;color:' + C.green + ';border:1px solid ' + C.green + '}.hkm-hs.hkm-k-br .hkm-dot{background:' + C.green + '}',
    '.hkm-pr{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px}',
    '@media (prefers-reduced-motion:reduce){.hkm-seen .hkm-dot{animation:none}.hkm *,.hkm-sheet *,.hkm-lb *,.hkm-drw *{transition:none!important;animation:none!important}}',
    '.hkm-desk{display:none}.hkm-dwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}.hkm-dwrap>*{min-width:0;max-width:100%}.hkm-side{min-width:0;overflow:hidden}',
    '.hkm-stage{position:relative;display:flex;justify-content:center;align-items:center;padding:14px 66px;background:radial-gradient(ellipse at center,#fff 0,' + C.bg + ' 72%);border-radius:22px;min-height:300px}',
    '.hkm-book{transition:transform .45s ease}.hkm-arrow{position:absolute;top:50%;transform:translateY(-50%);width:50px;height:50px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.09);z-index:3;transition:opacity .2s,color .15s}',
    '.hkm-arrow:hover{color:' + C.green + ';border-color:' + C.green + '}.hkm-arrow[disabled]{opacity:.25;cursor:default}.hkm-arrow.next{left:8px}.hkm-arrow.prev{right:8px}',
    '.hkm-pno{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(31,42,36,.85);color:#fff;font-size:12px;border-radius:999px;padding:3px 12px;z-index:3}',
    '.hkm-thumbs{display:flex;gap:8px;justify-content:center;margin:12px 0 0;flex-wrap:wrap}.hkm-th{width:50px;border-radius:6px;overflow:hidden;border:2px solid transparent;cursor:pointer;opacity:.55;transition:opacity .15s,border-color .15s;background:#fff;padding:0}',
    '.hkm-th img{display:block;width:100%!important;height:auto}.hkm-th.on,.hkm-th:hover{opacity:1;border-color:' + C.green + '}',
    '.hkm-side{background:#fff;border:1px solid ' + C.line + ';border-radius:20px;padding:14px}.hkm-side h3{margin:0 0 4px;font-size:16px;color:' + C.green + '}.hkm-side>p{margin:0 0 10px;color:' + C.mute + ';font-size:12px}',
    '.hkm-side .hkm-items{display:flex;flex-direction:column;gap:10px}',
    '@media (min-width:1280px){.hkm-dwrap{grid-template-columns:minmax(0,1fr) 330px}.hkm-side{position:sticky;top:calc(var(--hkm-top,90px) + 10px);max-height:calc(100vh - var(--hkm-top,90px) - 30px);overflow:auto}}',
    '@media (min-width:900px) and (max-width:1279px){.hkm-side .hkm-items{flex-direction:row;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.hkm-side .hkm-it{flex:0 0 300px;scroll-snap-align:start}}',
    '.hkm-it{display:flex;gap:10px;align-items:center;border:1px solid ' + C.line + ';border-radius:14px;padding:9px;background:#fff;transition:border-color .15s,box-shadow .15s}',
    '.hkm-it:hover,.hkm-it.hl{border-color:' + C.green + ';box-shadow:0 6px 18px rgba(15,120,63,.12)}.hkm-it>a.im{flex:none;display:block}.hkm-it img{width:64px!important;height:64px;object-fit:contain;border-radius:10px;background:#fafafa;display:block}',
    '.hkm-it .tx{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.hkm-it .nm{font-size:12.5px;font-weight:700;line-height:1.45;color:' + C.ink + '!important;text-decoration:none!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.hkm-add{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:44px;min-width:44px;padding:0 12px;border-radius:10px;border:0;background:' + C.green + ';color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:filter .15s,background .2s,transform .1s}.hkm-add:active{transform:scale(.97)}.hkm-add svg{flex:none}',
    '.hkm-add:hover{filter:brightness(1.06)}.hkm-add.ok{background:' + C.green + '}.hkm-add.view{background:' + C.green + ';color:#fff;border:0}.hkm-add.ok svg path{stroke-dasharray:24;stroke-dashoffset:24;animation:hkmdraw .3s .05s cubic-bezier(.2,0,0,1) forwards}@keyframes hkmdraw{to{stroke-dashoffset:0}}.hkm-add[disabled]{opacity:.5;cursor:default}',
    '.hkm-list{display:block}.hkm-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 10px;scrollbar-width:none}.hkm-chips::-webkit-scrollbar{display:none}',
    '.hkm-chip2{flex:none;width:44px;border-radius:6px;overflow:hidden;border:2px solid transparent;padding:0;background:#fff;opacity:.6;position:relative}.hkm-chip2 img{display:block;width:100%!important;height:auto}.hkm-chip2.on{border-color:' + C.green + ';opacity:1}',
    '.hkm-chip2 span{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);background:rgba(31,42,36,.8);color:#fff;font-size:10px;border-radius:6px;padding:0 5px;line-height:15px}',
    '.hkm-pg{background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.06);margin:0 0 18px;scroll-margin-top:calc(var(--hkm-top,0px) + 10px)}',
    '.hkm-pg .hkm-shop{padding:12px 12px 14px;border-top:1px solid ' + C.line + '}.hkm-pg .hkm-shop h3{margin:0 0 8px;font-size:14.5px;color:' + C.green + '}',
    '.hkm-pg .hkm-items{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:4px;scrollbar-width:none}.hkm-pg .hkm-items::-webkit-scrollbar{display:none}.hkm-pg .hkm-it{flex:0 0 86%;scroll-snap-align:start}',
    '.hkm-fnav{position:fixed;left:50%;bottom:calc(16px + var(--hkm-bb,0px) + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);z-index:9998;display:flex;align-items:center;gap:2px;background:rgba(31,42,36,.9);color:#fff;border-radius:999px;padding:3px;box-shadow:0 6px 20px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;direction:rtl}',
    'body.hkm-toasting .hkm-fnav{opacity:0!important;pointer-events:none!important}.hkm-fnav.show{opacity:1;pointer-events:auto;transform:translateX(-50%)}.hkm-fnav button{width:44px;height:44px;border-radius:50%;border:0;background:transparent;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}.hkm-fnav span{font-size:12.5px;padding:0 4px;white-space:nowrap}',
    '@media (min-width:900px){.hkm-desk{display:block}.hkm-list,.hkm-fnav{display:none!important}}',
    '@media (max-width:899px){.hkm-ttl b{font-size:17px}.hkm-bar{margin-bottom:8px}.hkm-ic span{display:none}.hkm-ic{width:44px;padding:0;justify-content:center}.hkm-ic.pri span{display:inline}.hkm-ic.pri{width:auto;padding:0 12px}.hkm-ic.full{display:none}}',
    '.hkm-sheet,.hkm-drw,.hkm-lb{position:fixed;inset:0;z-index:99999;display:none;direction:rtl}.hkm-sheet.open,.hkm-drw.open,.hkm-lb.open{display:block}',
    '.hkm-bg{position:absolute;inset:0;background:rgba(20,20,20,.5);animation:hkmfade .2s}',
    '.hkm-sheet .box{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:22px 22px 0 0;padding:10px 18px calc(18px + env(safe-area-inset-bottom));animation:hkmup .38s cubic-bezier(.05,.7,.1,1);box-shadow:0 -8px 30px rgba(0,0,0,.2);max-width:560px;margin:0 auto;max-height:85vh;overflow:auto}',
    '.hkm-grab{width:44px;height:5px;border-radius:3px;background:#ddd;margin:0 auto 12px}.hkm-sheet .hkm-row{display:flex;gap:14px;align-items:center}',
    '.hkm-sheet .hkm-row img{width:100px!important;height:100px;object-fit:contain;border-radius:14px;background:#fafafa;flex:none}.hkm-sheet h4{margin:0 0 8px;font-size:15px;line-height:1.5;font-weight:700}',
    '.hkm-sheet .vat{color:' + C.mute + ';font-size:11.5px;margin-top:4px}.hkm-sheet .acts{display:flex;gap:10px;margin-top:16px}.hkm-sheet .hkm-add{flex:1;height:52px;font-size:15.5px;border-radius:14px}',
    '.hkm-sheet .box .hkm-x.qx{position:absolute;top:12px;left:12px;z-index:2}.hkm-sheet .qv{display:grid;grid-template-columns:110px 1fr;gap:16px;align-items:start}',
    '.hkm-sheet .qi{background:#fff;border-radius:16px;display:flex;align-items:center;justify-content:center;aspect-ratio:1}.hkm-sheet .qi img{width:100%!important;height:100%;object-fit:contain;border-radius:16px}',
    '.hkm-sheet .qd h4{margin:0 0 8px;font-size:16px;line-height:1.5;font-weight:700;padding-left:40px}.hkm-sheet .qd .hkm-now{font-size:20px}',
    '.hkm-sheet .qs{margin:12px 0 0;padding:0 18px 0 0;color:' + C.ink + ';font-size:13px;line-height:1.7}.hkm-sheet .qs li{margin:0 0 2px}.hkm-sheet .qs li.sk{list-style:none;height:12px;border-radius:6px;background:#f1ecef;margin:6px 0}',
    '.hkm-sheet .acts{display:flex;gap:10px;margin-top:16px;align-items:stretch}.hkm-qty,.hkm-sheet .qty{display:flex;align-items:center;border:1px solid ' + C.line + ';border-radius:14px;overflow:hidden;flex:none}',
    '.hkm-sheet .qty button{width:44px;height:50px;border:0;background:#fff;font-size:20px;cursor:pointer;color:' + C.ink + '}.hkm-sheet .qty span{min-width:28px;text-align:center;font-weight:700}',
    '.hkm-sheet .qlink{display:inline-block;margin-top:12px;color:' + C.green + '!important;font-weight:700;font-size:13.5px;text-decoration:none!important}',
    '@media (max-width:899px){.hkm-sheet .qv{grid-template-columns:1fr}.hkm-sheet .qi{max-height:220px;aspect-ratio:auto;height:220px}.hkm-sheet .qd h4{padding-left:0}}',
    '@media (min-width:900px){.hkm-sheet .box{top:50%;bottom:auto;left:50%;right:auto;transform:translate(-50%,-50%);width:min(820px,92vw);max-width:none;border-radius:22px;padding:26px;animation:hkmfade .2s}.hkm-sheet .hkm-grab{display:none}.hkm-sheet .qv{grid-template-columns:330px 1fr;gap:26px}}',
    '.hkm-sec{height:50px;padding:0 16px;border-radius:14px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + '!important;font-size:14px;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none!important;white-space:nowrap}',
    '.hkm-drw .box{position:absolute;top:0;bottom:0;right:0;width:min(420px,100%);background:#fff;display:flex;flex-direction:column;animation:hkmin .34s cubic-bezier(.05,.7,.1,1);box-shadow:-8px 0 30px rgba(0,0,0,.2)}',
    '.hkm-drw .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid ' + C.line + '}.hkm-drw .hd b{font-size:16px}',
    '.hkm-drw .sr{margin:12px 16px 4px;display:flex;align-items:center;gap:8px;border:1px solid ' + C.line + ';border-radius:12px;padding:0 12px;height:44px;color:' + C.mute + '}.hkm-drw .sr input{border:0;outline:0;flex:1;font:inherit;font-size:14px;background:transparent;min-width:0}',
    '.hkm-drw .bd{overflow:auto;padding:8px 16px 24px;flex:1}.hkm-drw h5{margin:14px 0 8px;font-size:13px;color:' + C.green + ';display:flex;justify-content:space-between;align-items:center}.hkm-drw h5 button{border:0;background:none;color:' + C.pink + ';font-size:12px;cursor:pointer}',
    '.hkm-drw .hkm-items{display:flex;flex-direction:column;gap:8px}.hkm-x{width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;color:' + C.ink + '}',
    '.hkm-lb .box{position:absolute;inset:0;display:flex;flex-direction:column}.hkm-lb .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;background:rgba(20,20,20,.8);color:#fff;position:relative;z-index:2}',
    '.hkm-lb .hd .grp{display:flex;gap:8px}.hkm-lb .hd button{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:20px}',
    '.hkm-lb .sc{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;position:relative;z-index:1}.hkm-lb .pg{margin:0 auto;transition:width .2s}',
    '.hkm-toast{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:100000;background:' + C.ink + ';color:#fff;border-radius:14px;padding:10px 14px;display:flex;gap:12px;align-items:center;font-size:13.5px;box-shadow:0 8px 24px rgba(0,0,0,.25);direction:rtl;animation:hkmup2 .25s ease;max-width:calc(100% - 32px)}',
    '.hkm-toast{min-width:min(300px,calc(100% - 32px))}.hkm-toast.top{bottom:auto;top:calc(14px + env(safe-area-inset-top));animation:hkmfade .2s}.hkm-sheet .box:focus,.hkm-drw .box:focus,.hkm-lb .box:focus{outline:none}',
    '.hkm-hs.d-bl .hkm-dot{top:auto;bottom:6px}.hkm-hs.d-br .hkm-dot{top:auto;bottom:6px;left:auto;right:6px}.hkm-hs.d-tr .hkm-dot{left:auto;right:6px}',
    '.hkm-hs.hkm-k-goto .hkm-dot{left:4px!important;top:50%!important;margin:-11px 0 0!important;width:22px!important;height:22px!important}.hkm-hs.hkm-k-goto .hkm-dot svg{width:14px;height:14px}',
    '.hkm-it .nm{-webkit-line-clamp:3}.hkm-pg .hkm-it .hkm-add.view,.hkm-side .hkm-it .hkm-add.view{width:44px;padding:0;font-size:0;gap:0}.hkm-pg .hkm-it .hkm-add.view svg,.hkm-side .hkm-it .hkm-add.view svg{width:19px;height:19px}',
    '.hkm-drw h5 button{color:' + C.green + '!important;font-weight:700;min-height:44px;padding:0 6px}.hkm-ttl small{color:' + C.green + '!important}.hkm-hs.hl:before{border-color:' + C.green + '!important;background:rgba(15,120,63,.08)!important}',
    '.hkm-drw .sr{height:48px}.hkm-drw .sr input{height:44px}.hkm-drw .sr input::-webkit-search-cancel-button{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#e9e2e6 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%235c6a63%27 stroke-width=%273%27%3E%3Cpath d=%27M18 6 6 18M6 6l12 12%27/%3E%3C/svg%3E") center/10px no-repeat;cursor:pointer}',
    '.hkm-off{color:var(--hk-sale)!important}@media (max-width:899px){.hkm{padding-bottom:70px}}',
    '@media (prefers-reduced-motion:reduce){.hkm-fnav,.hkm-toast{transition:none!important;animation:none!important}}',
    '.hkm-pr,del.hkm-was{position:relative}.hkm-sr{position:absolute!important;top:0;left:0;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}del.hkm-was{text-decoration:line-through}',
    '.hkm-hs:focus-visible{outline:3px solid ' + C.green + ';outline-offset:2px;border-radius:12px}.hkm-drw .sr:focus-within{border-color:' + C.green + ';box-shadow:0 0 0 3px rgba(15,120,63,.25)}',
    '@media (max-width:480px){.hkm-pg .hkm-it,.hkm-lstd .hkm-it,.hkm-drw .hkm-it{flex-wrap:wrap;row-gap:8px}.hkm-pg .hkm-it .tx,.hkm-lstd .hkm-it .tx,.hkm-drw .hkm-it .tx{flex:1 1 calc(100% - 80px)}.hkm-pg .hkm-it .hkm-add,.hkm-lstd .hkm-it .hkm-add,.hkm-drw .hkm-it .hkm-add{flex:1;width:auto!important;font-size:13px!important;gap:5px!important;padding:0 10px!important}.hkm-pg .hkm-it{flex:0 0 78%}.hkm-it .nm{-webkit-line-clamp:2}}',
    '.hkm-it.hl,.hkm-it:hover{border-color:' + C.green + '!important;box-shadow:0 6px 18px rgba(15,120,63,.12)!important}',
    '@media (max-width:899px){.hkm-toast:not(.top){bottom:calc(78px + var(--hkm-bb,0px) + env(safe-area-inset-bottom))}}',
    '.hkm-sheet .qd{min-width:0}@media (max-width:899px){.hkm-sheet .qv{grid-template-columns:minmax(0,1fr)!important}}@media (min-width:900px){.hkm-sheet .qv{grid-template-columns:330px minmax(0,1fr)!important}}',
    '.hkm-chip2{width:52px!important;overflow:visible!important}.hkm-chip2 em{display:block;font-style:normal;font-size:10px;line-height:1.3;color:' + C.ink + ';text-align:center;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hkm-chip2 img{border-radius:6px}',
    '.hkm-hs.hkm-k-app .hkm-dot{top:auto;bottom:-14px;left:50%;margin-left:-17px}.hkm-chip2 span{bottom:20px!important}.hkm-chips{padding-bottom:14px!important}.hkm-lstd .hkm-it{padding-left:9px!important}',
    '@media (max-width:899px){body.hkm-onstore .hkm-fnav{bottom:calc(76px + var(--hkm-bb,0px) + env(safe-area-inset-bottom))}body.hkm-onstore .hkm-toast:not(.top){bottom:calc(140px + var(--hkm-bb,0px) + env(safe-area-inset-bottom))}}',
    '.hkm-pg .hkm-items{-webkit-mask-image:linear-gradient(to left,#000 94%,transparent);mask-image:linear-gradient(to left,#000 94%,transparent)}.hkm-it .nm{min-height:44px;display:-webkit-box}',
    '.hkm-it .nm{line-height:22px!important;min-height:44px}.hkm-drw .hkm-it .nm{min-height:0}',
    '.hkm-lb .hkm-bg{background:rgba(12,14,13,.94)!important}.hkm-lb .hd button[data-z="x"]{background:#fff!important;color:' + C.ink + '!important}',
    '.hkm-dot{width:28px!important;height:28px!important;box-shadow:0 0 0 1.5px ' + C.green + ',0 2px 6px rgba(0,0,0,.22)!important}.hkm-dot svg{width:18px!important;height:18px!important}@media (max-width:420px){.hkm-dot{width:26px!important;height:26px!important}.hkm-dot svg{width:16px!important;height:16px!important}}',
    '.hkm-hs.hkm-k-app .hkm-dot{bottom:-24px!important}',
    '.hkm-side .hkm-it{flex-wrap:wrap}.hkm-side .hkm-it .tx{flex:1 1 calc(100% - 76px)}.hkm-side .hkm-it .hkm-add{flex:1;width:auto!important;font-size:13px!important;gap:5px!important;padding:0 10px!important}',
    '.hkm-sib .it .hkm-now{font-size:14px;color:' + C.pink + ';font-weight:800}.hkm-sibwrap.scrolls:not(.end) .hkm-sibrow{-webkit-mask-image:linear-gradient(to left,#000 85%,transparent);mask-image:linear-gradient(to left,#000 85%,transparent)}',
    '.hkm-add,.hkm-start,.hkm-sheet .hkm-add,.hkm-lstd .ft .hkm-add,.hkm-wa{border-radius:12px!important}',
    '.hkm-wa svg{color:#25d366}.hkm-wa:hover{background:' + C.green2 + '}',
    '.hkm-sheet .soon{display:inline-block;margin-top:8px;padding:3px 10px;border-radius:999px;background:' + C.pink2 + ';color:var(--hk-sale);font-weight:700;font-size:12px;line-height:18px}',
    '.hkm-th:focus-visible,.hkm-arrow:focus-visible,.hkm-chip2:focus-visible,.hkm-sv:focus-visible,.hkm-start:focus-visible,.hkm-wa:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(15,120,63,.35)}',
    '.hkm-chip2 em{font-size:11px!important}.hkm-chip2{opacity:1!important}.hkm-chip2:not(.on) img{opacity:.6}.hkm-side>p{text-wrap:balance}',
    '.hkm-sv.on svg,.hkm-x.qh.on svg{animation:hkmlike .28s cubic-bezier(.2,0,0,1)}@keyframes hkmlike{50%{transform:scale(1.25)}}',
    '.hkm-sheet.closing,.hkm-drw.closing{display:block}.hkm-sheet.closing .box{animation:hkmdown .2s cubic-bezier(.3,0,1,1) forwards}.hkm-drw.closing .box{animation:hkmout .2s cubic-bezier(.3,0,1,1) forwards}.hkm-sheet.closing .hkm-bg,.hkm-drw.closing .hkm-bg{animation:hkmfadeout .2s forwards}',
    '@keyframes hkmdown{to{transform:translateY(100%)}}@keyframes hkmout{to{transform:translateX(100%)}}@keyframes hkmfadeout{to{opacity:0}}@media (min-width:900px){.hkm-sheet.closing .box{animation:hkmfadeout .18s forwards}}',
    '.hkm-sheet .box .hkm-x.qh:focus-visible,.hkm-sib .it:focus-visible,.hkm-it .nm:focus-visible,.hkm-sheet .qty button:focus-visible,.hkm-lb .hd button:focus-visible,.hkm-toast button:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(15,120,63,.35)!important}',
    '.hkm-sibwrap{position:relative}.hkm-sibnav{display:none;position:absolute;top:50%;margin-top:-22px;width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.14);z-index:2;transition:opacity .15s,color .15s}.hkm-sibnav:hover{color:' + C.green + ';border-color:' + C.green + '}.hkm-sibnav[disabled]{opacity:0;pointer-events:none}.hkm-sibnav.prev{right:-8px}.hkm-sibnav.next{left:-8px}.hkm-sibwrap.scrolls .hkm-sibnav{display:flex}.hkm-sibnav:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(15,120,63,.35)}',
    '.hkm-sib{margin-top:16px;border-top:1px solid ' + C.line + ';padding-top:12px}.hkm-sib h5{margin:0 0 8px;font-size:13.5px;color:' + C.green + '}.hkm-sib .hkm-sibrow{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px}.hkm-sib .hkm-sibrow::-webkit-scrollbar{display:none}',
    '.hkm-var{margin:2px 0 12px}.hkm-var h5{margin:0 0 6px;font-size:13px;color:' + C.green + '}.hkm-var .vr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hkm-var .vc{display:flex;align-items:center;gap:8px;min-height:52px;border:1.5px solid ' + C.line + ';border-radius:12px;background:#fff;padding:6px 8px;cursor:pointer;font:inherit;font-size:12.5px;line-height:1.4;text-align:right;color:' + C.ink + '}.hkm-var .vc img{width:40px!important;height:40px;object-fit:contain;flex:none}.hkm-var .vc:hover{border-color:' + C.green + '}.hkm-var .vc.on{border-color:' + C.green + ';box-shadow:0 0 0 2px rgba(15,120,63,.2);font-weight:700}.hkm-var .vc:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(15,120,63,.35)}',
    '.hkm-sib .it{flex:1 0 118px;max-width:180px;display:flex;flex-direction:column;gap:4px;text-align:right;border:1px solid ' + C.line + ';border-radius:14px;background:#fff;padding:8px;cursor:pointer;font:inherit}.hkm-sib .it img{width:64px!important;height:64px;object-fit:contain;align-self:center}.hkm-sib .it span{font-size:12px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:' + C.ink + '}.hkm-sib .it b{font-weight:400}.hkm-sib .it .hkm-was,.hkm-sib .it .hkm-off{display:none}',
    '.hkm-lstd .ft .sv{background:' + C.green2 + ';color:' + C.green + ';font-weight:700;font-size:13.5px;border-radius:12px;padding:8px 12px;text-align:center}',
    '.hkm-start{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 12px 14px;width:calc(100% - 24px);height:50px;border:0;border-radius:14px;background:' + C.green + ';color:#fff;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer}.hkm-start svg{width:20px;height:20px}',
    '.hkm-toast button{color:#fff!important;font-weight:700;text-decoration:underline;background:none;border:0;cursor:pointer;font-size:13.5px;white-space:nowrap}',
    '@keyframes hkmup{from{transform:translateY(100%)}to{transform:none}}@keyframes hkmup2{from{transform:translate(-50%,20px);opacity:0}to{transform:translateX(-50%);opacity:1}}@keyframes hkmin{from{transform:translateX(100%)}to{transform:none}}@keyframes hkmfade{from{opacity:0}to{opacity:1}}',
    '.hkm-lst{position:relative}.hkm-badge{position:absolute;top:-4px;left:-4px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:' + C.pink + ';color:#fff;font:700 11px/19px inherit;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}.hkm-badge.bump{animation:hkmbump .35s cubic-bezier(.2,0,0,1)}@keyframes hkmbump{40%{transform:scale(1.35)}}',
    '.hkm-sv{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid ' + C.line + ';background:#fff;color:' + C.mute + ';display:flex;align-items:center;justify-content:center;cursor:pointer;transition:color .1s,background .1s,transform .1s}.hkm-sv.on{color:' + C.pink + ';background:' + C.pink2 + ';border-color:' + C.pink2 + '}.hkm-sv.on svg path{fill:currentColor}.hkm-sv:active{transform:scale(.9)}',
    '.hkm-sheet .box .hkm-x.qh{position:absolute;top:12px;right:12px;left:auto;width:auto;padding:0 14px;gap:6px;border-radius:999px;font-weight:700;font-size:13.5px;z-index:2;color:' + C.ink + ';background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.08);transition:color .1s,transform .1s}.hkm-sheet .box .hkm-x.qh.on{color:' + C.pink + ';border-color:' + C.pink2 + ';background:' + C.pink2 + '}.hkm-x.qh.on svg path{fill:currentColor}.hkm-x.qh:active{transform:scale(.9)}',
    '.hkm-lstd .box{display:flex;flex-direction:column}.hkm-lstd .bd{flex:1;overflow:auto;padding:10px 16px}.hkm-lstd .hkm-it{position:relative;padding-left:40px}.hkm-rm:after{content:"";position:absolute;inset:-8px}.hkm-rm{position:absolute;left:8px;top:8px;width:28px;height:28px;border-radius:50%;border:0;background:#f4eff2;color:' + C.mute + ';display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.hkm-lstd .ft{border-top:1px solid ' + C.line + ';padding:12px 16px calc(14px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}.hkm-lstd .ft:empty{display:none}.hkm-lstd .tt{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;color:' + C.mute + '}.hkm-lstd .tt b{font-size:18px;color:' + C.ink + '}',
    '.hkm-lstd .ft .hkm-add{height:50px;font-size:15px;border-radius:14px}.hkm-wa{height:50px;border-radius:14px;border:0;background:#fff;border:1.5px solid ' + C.green + '!important;color:' + C.green + ';font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}',
    '.hkm-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:48px 24px;color:' + C.mute + '}.hkm-empty svg{color:' + C.pink + ';opacity:.6}.hkm-empty b{color:' + C.ink + ';font-size:16px}.hkm-empty span{font-size:13.5px;line-height:1.7}',
    '.hkm-note{text-align:center;color:' + C.mute + ';font-size:12px;margin:12px 0 0}',
    // price stamps: live HTML price laid over the printed roundel (diameter / position come from the page art, text scales with the page width)
    '.hkm-stamp{position:absolute;z-index:3;width:calc(var(--d,.12)*100%);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);margin:0;padding:0;min-height:0!important;min-width:0!important;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:Almarai,Tahoma,Arial,sans-serif;font-weight:800;font-size:max(13px,calc(var(--pw,360px)*var(--d,.12)*.36*var(--k,1)));line-height:1.08;text-shadow:0 1px 2px rgba(0,0,0,.35);text-align:center;direction:rtl;cursor:pointer;overflow:visible;-webkit-tap-highlight-color:transparent;outline:none}',
    '.hkm-stamp:after{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%);border-radius:50%}',
    '.hkm-stamp .n{display:inline-flex;align-items:center;gap:.14em;white-space:nowrap}.hkm-stamp bdi{unicode-bidi:isolate}.hkm-stamp del{font-size:max(9px,.56em);font-weight:700;opacity:.88;text-decoration:line-through;text-decoration-thickness:.09em;line-height:1;white-space:nowrap}',
    '.hkm-sar{display:inline-block;width:.7em;height:.7em;background:currentColor;-webkit-mask:' + SAR_URI + ' center/contain no-repeat;mask:' + SAR_URI + ' center/contain no-repeat;flex:none}',
    '.hkm-stamp .b{font-size:max(8.5px,.46em);font-weight:800;line-height:1;background:rgba(255,255,255,.94);color:' + C.green + ';border-radius:99px;padding:.18em .55em;margin-top:.2em;text-shadow:none;white-space:nowrap}',
    '.hkm-stamp:hover,.hkm-stamp.hl{box-shadow:0 0 0 3px ' + C.green + ',0 3px 12px rgba(0,0,0,.35)}.hkm-stamp:focus-visible{outline:3px solid ' + C.green + ';outline-offset:3px}',
    '.hkm-seen .hkm-stamp{animation:hkmstamp .32s cubic-bezier(.34,1.56,.64,1) both}@keyframes hkmstamp{from{transform:translate(-50%,-50%) scale(.6);opacity:0}to{transform:translate(-50%,-50%);opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.hkm-seen .hkm-stamp{animation:none}}',

    // ---- R2 (design review r0: items 1,2,3,6,7,8,9,10 + art-director M6 tokens) ----
    '.hkm,.hkm-sheet,.hkm-drw,.hkm-lb,.hkm-tipbox,.hkm-toast,.hkm-fnav{--hk-primary:#0F783F;--hk-primary-strong:#0A5C2F;--hk-primary-tint:#E6F3EA;--hk-accent:#EE148C;--hk-sale:#B8105F;--hk-accent-tint:#FDE7F2;--hk-ink:#1F2A24;--hk-muted:#5C6A63;--hk-surface:#fff;--hk-surface-2:#FAF6F8;--hk-stage:#FBEFEA;--hk-line:#EADFE5;--hk-line-strong:#C9BCC3;--hk-shadow-1:0 2px 8px rgba(31,42,36,.08);--hk-shadow-2:0 12px 32px rgba(31,42,36,.20);--hk-r-s:10px;--hk-r-m:16px;--hk-r-l:22px;font-family:Almarai,Tahoma,Arial,sans-serif}',
    '.hkm *,.hkm-sheet *,.hkm-drw *,.hkm-tipbox *,.hkm-toast *,.hkm-fnav *,.hkm-lb *{font-family:inherit}',
    '.hkm-stage{background:radial-gradient(ellipse at center,#fff 0,var(--hk-stage) 78%)}.hkm-list{background:var(--hk-stage);border-radius:var(--hk-r-l);padding:8px 8px 1px}.hkm-list .hkm-pg{box-shadow:var(--hk-shadow-1)}',
    // buttons: tonal in cards, solid only for the quick-view primary, the list primary and «ابدأ التسوّق»; the header "all products" is an outline
    '.hkm-add{position:relative;height:40px;padding:0 14px;border-radius:var(--hk-r-s)!important;background:var(--hk-primary-tint);color:var(--hk-primary);font-size:13px;font-weight:700}.hkm-add:after{content:"";position:absolute;inset:-2px 0}.hkm-add:hover{filter:none;background:#D3EBDB}.hkm-add.ok,.hkm-add.view{background:var(--hk-primary-tint);color:var(--hk-primary);border:0}.hkm-add.br{background:#fff;color:var(--hk-primary);border:1px solid var(--hk-primary)}',
    '.hkm-sheet .hkm-add,.hkm-lstd .ft .hkm-add{background:var(--hk-primary);color:#fff;font-weight:800}.hkm-sheet .hkm-add:hover,.hkm-lstd .ft .hkm-add:hover{background:var(--hk-primary-strong)}.hkm-sheet .hkm-add.ok,.hkm-sheet .hkm-add.view,.hkm-lstd .ft .hkm-add.ok{background:var(--hk-primary);color:#fff}.hkm-sheet .hkm-add.br{background:#fff;color:var(--hk-primary)}.hkm-sheet .hkm-add[disabled]{background:#CFD8D3;color:var(--hk-muted);opacity:1}',
    '.hkm-start{background:var(--hk-primary);font-weight:800}.hkm-ic.pri{background:#fff;color:var(--hk-primary);border:1.5px solid var(--hk-primary);font-weight:700}.hkm-ic.pri:hover{color:var(--hk-primary-strong);filter:none;background:var(--hk-primary-tint)}',
    '.hkm-chip{font-size:13px}.hkm-chip i{width:6px;height:6px}.hkm-side h3,.hkm-pg .hkm-shop h3{color:var(--hk-ink);font-weight:800}.hkm-side h3{font-size:17px}.hkm-pg .hkm-shop h3{font-size:16px}.hkm-drw h5,.hkm-var h5,.hkm-sib h5{color:var(--hk-ink)}.hkm-drw h5{font-size:14px;font-weight:800}',
    // price system (items 1, 2): one component, three sizes (S sibling strip + tooltip, M cards, L quick view)
    '.hkm-pr{display:flex;align-items:center;flex-wrap:nowrap;gap:8px;min-width:0}.hkm-now,.hkm-was{font-variant-numeric:tabular-nums lining-nums}',
    '.hkm-now{color:var(--hk-sale);font-weight:800;font-size:19px;line-height:24px;display:inline-flex;align-items:center;white-space:nowrap}.hkm-was{color:var(--hk-muted);font-size:13px;line-height:18px;font-weight:400;text-decoration:line-through;text-decoration-thickness:1.5px}',
    '.hkm-off{display:inline-flex;align-items:center;gap:.3em;height:20px;padding:0 8px;border-radius:999px;background:var(--hk-sale);color:#fff!important;font-size:12px;font-weight:700;line-height:20px;white-space:nowrap}',
    '.hkm-now .hkm-sar,.hkm-add .hkm-sar,.hkm-lstd .sv .hkm-sar{width:.78em;height:.86em;margin-inline-start:.18em;vertical-align:-.06em}',
    '@media (max-width:899px){.hkm-now{font-size:20px}}',
    '.hkm-tipbox .hkm-now,.hkm-sheet .qd .hkm-sib .it .hkm-now,.hkm-sib .it .hkm-now{font-size:16px;line-height:20px}.hkm-tipbox .hkm-was{font-size:12px}.hkm-tipbox .hkm-off{height:18px;line-height:18px;font-size:11px;padding:0 7px}',
    '.hkm-sheet .qd .hkm-now{font-size:26px;line-height:30px}.hkm-sheet .qd .hkm-was{font-size:15px;line-height:20px}.hkm-sheet .qd .hkm-off{height:24px;line-height:24px;font-size:13px;padding:0 10px}',
    '@media (min-width:900px){.hkm-sheet .qd .hkm-now{font-size:28px;line-height:32px}}',
    '@container (max-width:230px){.hkm-it .hkm-pr{flex-wrap:wrap;gap:2px 6px}.hkm-it .hkm-off .l{display:none}}',   // narrow cards keep the old price: before / after / % (wraps if needed)
    '.hkm-lstd .tt b{font-size:20px;line-height:24px}.hkm-lstd .tt .hkm-now{color:var(--hk-ink)}',
    // cards (items 3, 6, 9): image + name / price / action, heart on the image, whole card opens the quick view
    '.hkm-it{container-type:inline-size;position:relative;padding:12px;gap:12px;border:1px solid var(--hk-line);border-radius:var(--hk-r-m)}.hkm-qv{cursor:pointer}',
    '.hkm-it .nm{font-size:14px;line-height:21px!important;font-weight:400;min-height:44px;-webkit-line-clamp:2}.hkm-drw .hkm-it .nm{min-height:0}',
    '.hkm-side .hkm-it,.hkm-pg .hkm-it{--im:80px;display:grid;grid-template-columns:var(--im) minmax(0,1fr);grid-template-areas:"im nm" "im pz" "im ac";column-gap:12px;row-gap:6px;align-items:start;align-content:start}',
    '.hkm-pg .hkm-it{--im:88px}.hkm-side .hkm-it .tx,.hkm-pg .hkm-it .tx{display:contents}.hkm-side .hkm-it>a.im,.hkm-pg .hkm-it>a.im{grid-area:im}.hkm-side .hkm-it .nm,.hkm-pg .hkm-it .nm{grid-area:nm}.hkm-side .hkm-it .pz,.hkm-pg .hkm-it .pz{grid-area:pz;min-width:0}',
    '.hkm-side .hkm-it .hkm-add,.hkm-pg .hkm-it .hkm-add{grid-area:ac;justify-self:start;width:auto!important;flex:none;margin-top:2px;font-size:13px!important;gap:6px!important;padding:0 14px!important}.hkm-side .hkm-it .hkm-add.view,.hkm-pg .hkm-it .hkm-add.view{font-size:13px!important;gap:6px!important;width:auto!important;padding:0 14px!important}',
    '.hkm-side .hkm-it .hkm-add.view svg,.hkm-pg .hkm-it .hkm-add.view svg{width:16px;height:16px}',
    '.hkm-side .hkm-it img,.hkm-pg .hkm-it img{width:var(--im)!important;height:var(--im);border-radius:12px;background:#fff;mix-blend-mode:multiply}',
    '.hkm-side .hkm-it .hkm-sv,.hkm-pg .hkm-it .hkm-sv{position:absolute;top:18px;right:calc(12px + var(--im) - 38px);width:32px;height:32px;border:0;background:rgba(255,255,255,.94);box-shadow:var(--hk-shadow-1);color:var(--hk-muted);z-index:1}.hkm-side .hkm-it .hkm-sv:after,.hkm-pg .hkm-it .hkm-sv:after{content:"";position:absolute;inset:-6px;border-radius:50%}.hkm-side .hkm-it .hkm-sv svg,.hkm-pg .hkm-it .hkm-sv svg{width:17px;height:17px}',
    '.hkm-sv.on,.hkm-side .hkm-it .hkm-sv.on,.hkm-pg .hkm-it .hkm-sv.on{color:var(--hk-accent);background:var(--hk-accent-tint)}.hkm-empty svg{color:var(--hk-accent)}',
    '@media (max-width:480px){.hkm-pg .hkm-it{flex:0 0 calc(75% - 12px);flex-wrap:nowrap;grid-template-areas:"im nm" "im pz" "ac ac"}.hkm-pg .hkm-it .hkm-add{justify-self:stretch;width:100%!important;margin-top:0}}',
    '@media (min-width:481px) and (max-width:899px){.hkm-pg .hkm-it{flex:0 0 min(72%,340px)}}',
    '@media (max-width:360px){.hkm-pg .hkm-it{--im:84px;grid-template-columns:minmax(0,1fr);grid-template-areas:"im" "nm" "pz" "ac"}.hkm-pg .hkm-it>a.im{justify-self:center}.hkm-pg .hkm-it .hkm-sv{right:14px}}',
    '.hkm-it:hover,.hkm-it.hl{box-shadow:0 8px 20px rgba(15,120,63,.12)!important}',
    // quick view (item 7)
    '.hkm-sheet .qd .pz{margin:0 0 8px}.hkm-sheet .qd h4{margin:0 0 10px;font-size:17px;line-height:1.45;font-weight:700;text-wrap:balance}@media (min-width:900px){.hkm-sheet .qd h4{font-size:19px}.hkm-sheet .qd .pz{padding-left:44px}}',
    '.hkm-sheet .vat{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 4px;font-size:12px}.hkm-sheet .vat .cx{display:inline-flex;align-items:center;min-height:24px;padding:0 10px;border-radius:999px;background:var(--hk-surface-2);color:var(--hk-muted);font-size:12px;font-weight:700;line-height:18px}.hkm-sheet .vat .st{background:var(--hk-primary-tint);color:var(--hk-primary)}.hkm-sheet .vat .soon{margin:0;background:var(--hk-accent-tint);color:var(--hk-sale);padding:0 10px;font-size:12px;line-height:18px}',
    '.hkm-sheet .acts{align-items:stretch}.hkm-sheet .acts .hkm-add{font-size:16px;font-weight:800;padding:0 14px}.hkm-sheet .box .hkm-x.qh{position:relative;top:auto;right:auto;left:auto;flex:none;width:52px;height:52px;padding:0;border-radius:12px;border:1.5px solid var(--hk-primary);background:#fff;color:var(--hk-primary);box-shadow:none;justify-content:center}.hkm-sheet .box .hkm-x.qh.on{background:var(--hk-accent-tint);border-color:var(--hk-accent);color:var(--hk-accent)}',
    '@media (max-width:420px){.hkm-sheet .qty button{width:36px}.hkm-sheet .acts{gap:8px}.hkm-sheet .acts .hkm-add{font-size:15px;padding:0 10px;gap:5px}}@media (max-width:359px){.hkm-sheet .acts{flex-wrap:wrap}.hkm-sheet .acts .qty{order:0;flex:1 0 100%;justify-content:space-between}.hkm-sheet .acts .hkm-add{order:1;flex:1 1 calc(100% - 60px)}.hkm-sheet .acts .hkm-x.qh{order:2}.hkm-sheet .qty button{width:56px}}',
    // dots: one ring pulse the first time a page is seen (reuses hkmring), reduced-motion safe
    '.hkm-dot:after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px var(--hk-primary);opacity:0}.hkm-pulse .hkm-dot:after{animation:hkmring 1.4s .5s 2 ease-out both}@media (prefers-reduced-motion:reduce){.hkm-pulse .hkm-dot:after{animation:none}}',
    '.hkm:fullscreen{background:#fff;padding:16px 20px;overflow:auto;max-width:none}',
    // ---- R3: sticky compact bar on phones, hit areas, dots ----
    '.hkm-pgi{display:none}',
    '.hkm-hs:after{content:"";position:absolute;top:calc(-1*var(--hx-t,0px));right:calc(-1*var(--hx-r,0px));bottom:calc(-1*var(--hx-b,0px));left:calc(-1*var(--hx-l,0px))}',
    // dots: 24 px solid green, white "+", 2 px white ring, centred on a bottom corner of the hotspot box (half outside it); the viewer's data picks the corner away from price stamps
    '.hkm .hkm-hs.hkm-k-product .hkm-dot,.hkm .hkm-hs.hkm-k-app .hkm-dot{width:24px!important;height:24px!important;margin:0;left:-12px;top:auto;right:auto;bottom:-12px;background:var(--hk-primary)!important;color:#fff!important;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)!important;pointer-events:auto;cursor:pointer}',
    '.hkm .hkm-hs.hkm-k-product .hkm-dot svg,.hkm .hkm-hs.hkm-k-app .hkm-dot svg{width:15px!important;height:15px!important}',
    '.hkm .hkm-hs.hkm-k-product.d-br .hkm-dot{left:auto;right:-12px}.hkm .hkm-hs.hkm-k-product.d-tl .hkm-dot{top:-12px;bottom:auto}.hkm .hkm-hs.hkm-k-product.d-tr .hkm-dot{left:auto;right:-12px;top:-12px;bottom:auto}',
    '.hkm .hkm-hs.hkm-k-app .hkm-dot{left:50%;margin-left:-12px;bottom:-30px!important}',
    '.hkm .hkm-hs.hkm-k-goto .hkm-dot{box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)!important}',
    '.hkm-dot:after{box-shadow:0 0 0 2px var(--hk-primary)}',
    '.hkm-pg .hkm-chips img,.hkm-chip2 img{aspect-ratio:499/683}',
    '@media (max-width:899px){',
    '.hkm{--hkm-bar:52px}.hkm-bar{display:contents}',
    '.hkm-ttl{flex-direction:row;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:4px 0 6px}.hkm-ttl small{display:none}.hkm-ttl b{font-size:15.5px;line-height:22px}.hkm-ttl .hkm-chip{font-size:12px;padding:2px 9px;line-height:18px;flex:none}.hkm-ttl .hkm-chip .nt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.hkm-acts{position:sticky;top:max(var(--hkm-top,0px),env(safe-area-inset-top,0px));z-index:40;height:var(--hkm-bar);padding:4px 0;gap:6px;align-items:center;background:#fff;box-shadow:0 0 0 100vmax #fff;clip-path:inset(0 -100vmax)}',
    '.hkm-acts:after{content:"";position:absolute;left:-100vmax;right:-100vmax;bottom:0;height:1px;background:var(--hk-line)}',
    '.hkm-acts .hkm-ic{height:44px;font-size:13px;padding:0 12px;gap:5px}.hkm-acts .hkm-ic.pri .ct{display:none}.hkm-acts .hkm-lst{width:auto;padding:0 12px}.hkm-acts .hkm-lst span{display:inline}',
    '.hkm-acts .hkm-pgi{display:inline-flex;align-items:center;margin-inline-start:auto;padding:0 4px;font-size:13px;font-weight:700;color:var(--hk-muted);white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.hkm-pg{scroll-margin-top:calc(var(--hkm-top,0px) + var(--hkm-bar) + 8px)}',
    '.hkm-list{padding:4px 8px 1px;margin-top:0}.hkm-chips{padding:2px 2px 6px!important;gap:4px}.hkm-chip2{flex:1 1 0!important;width:auto!important;min-width:34px;max-width:46px}.hkm-chip2 em{display:none!important}.hkm-chip2 span{bottom:2px!important;font-size:9.5px;line-height:13px;padding:0 4px}',
    '}',
    '@media (max-width:359px){.hkm-acts .hkm-lst span{display:none}.hkm-acts .hkm-lst{width:44px;padding:0}.hkm-acts .hkm-ic{padding:0 10px}}',
    // ---- R4 ----
    '.hkm-stamp del{font-size:max(11px,.56em);opacity:1}.hkm-stamp.dk{text-shadow:none}.hkm-stamp:before{content:"";position:absolute;inset:-3px;border-radius:50%;border:1.5px solid rgba(15,120,63,.55);opacity:0;pointer-events:none}.hkm-pulse .hkm-stamp.pls:before{animation:hkmpls 1.2s var(--dl,.5s) 1 ease-out}',
    '@keyframes hkmpls{0%{transform:scale(.95);opacity:.9}100%{transform:scale(1.5);opacity:0}}',
    '.hkm-lb .hkm-hs.has-stamp .hkm-dot,.hkm .hkm-hs.has-stamp .hkm-dot{display:none}.hkm-dot:after{box-shadow:0 0 0 1.5px rgba(15,120,63,.5)}.hkm-pulse .hkm-dot:after{animation:none}.hkm-pulse .hkm-dot.pls:after{animation:hkmpls 1.2s var(--dl,.5s) 1 ease-out}',
    '@media (max-width:420px){.hkm .hkm-hs.hkm-k-app .hkm-dot,.hkm .hkm-hs.hkm-k-goto .hkm-dot{width:22px!important;height:22px!important}.hkm .hkm-hs.hkm-k-app .hkm-dot{margin-left:-11px}.hkm .hkm-hs.hkm-k-app .hkm-dot svg,.hkm .hkm-hs.hkm-k-goto .hkm-dot svg{width:13px!important;height:13px!important}}',
    '.hkm-sheet .vat .cx,.hkm-acts .hkm-pgi{gap:.3em}',
    '.hkm-pg .hkm-it .nm{-webkit-line-clamp:3;min-height:66px;font-size:14px;line-height:22px!important}',
    '.hkm-goals{padding:12px 12px 14px;border-top:1px solid var(--hk-line)}.hkm-goals h3{margin:0 0 10px;font-size:16px;font-weight:800;color:var(--hk-ink)}.hkm-goals .gl{display:flex;flex-direction:column;gap:8px}',
    '.hkm-goals .gc{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;padding:6px 12px;border:1px solid var(--hk-line);border-radius:var(--hk-r-m);background:#fff;font:inherit;color:var(--hk-ink);text-align:right;cursor:pointer;-webkit-tap-highlight-color:transparent}.hkm-goals .gc:active{background:var(--hk-primary-tint)}.hkm-goals .gc:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(15,120,63,.35)}',
    '.hkm-goals .gc b{flex:none;width:26px;height:26px;border-radius:50%;background:var(--hk-primary-tint);color:var(--hk-primary);display:inline-flex;align-items:center;justify-content:center;font-size:13px}.hkm-goals .gc span{flex:1;min-width:0;font-size:14px;line-height:1.4;font-weight:700}.hkm-goals .gc em{flex:none;font-style:normal;font-size:12px;font-weight:700;color:var(--hk-primary);white-space:nowrap}',
    '@media (min-width:900px){.hkm-bar{flex-wrap:nowrap;margin:0 0 8px}.hkm-ttl{flex-direction:row;align-items:center;flex-wrap:wrap;gap:2px 12px}.hkm-ttl b{font-size:19px}',
    '.hkm-stage{padding:10px 54px}.hkm-arrow{width:44px;height:44px}.hkm-arrow.next{left:6px}.hkm-arrow.prev{right:6px}.hkm-thumbs{margin:12px 0 0;gap:6px;flex-wrap:nowrap}.hkm-th{width:40px}.hkm-dwrap{gap:12px}}',
    '@media (min-width:1280px){.hkm-dwrap{grid-template-columns:minmax(0,1fr) 288px}.hkm-side{padding:12px;max-height:var(--hkm-sh,calc(100vh - var(--hkm-top,90px) - 30px))}}',
    '@media (min-width:900px) and (max-height:959px){.hkm-desk .hkm-note{display:none}}',
    '.hkm-side .hkm-pr{flex-wrap:wrap;row-gap:2px}',
    '.hkm .hkm-hs.hkm-k-app .hkm-dot{top:-12px!important;bottom:auto!important}',   // above the QR, off the printed order / discount banners at the foot of the page
    '.hkm-sheet.over{z-index:100000}',
    // ---- R5: list filters / sort, share-one-offer, bundle contents, offer deep-link highlight ----
    '.hkm-flt{display:flex;flex-wrap:wrap;gap:6px;padding:8px 16px 4px}.hkm-flt button{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;min-width:44px;padding:0 12px;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}.hkm-flt button[hidden]{display:none}.hkm-flt em{font-style:normal;font-weight:400;font-size:12px;color:' + C.mute + '}.hkm-flt button svg{flex:none}',
    '.hkm-flt button[aria-pressed=true]{background:var(--hk-primary);border-color:var(--hk-primary);color:#fff}.hkm-flt button[aria-pressed=true] em{color:#fff}.hkm-flt button:focus-visible,.hkm-qsh:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(15,120,63,.35)}',
    '.hkm-sheet .qfoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin-top:8px}.hkm-sheet .qfoot .qlink{margin:0;display:inline-flex;align-items:center;min-height:44px}.hkm-qsh{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;margin-inline-start:auto;border-radius:999px;border:1px solid ' + C.line + ';background:#fff;color:' + C.ink + ';font-size:13px;font-weight:700;cursor:pointer}.hkm-sheet .qfoot .qlink[style*="none"]+.hkm-qsh{flex:1;justify-content:center}',
    '.hkm-comps{margin-top:12px;border-top:1px solid ' + C.line + ';padding-top:12px}.hkm-comps h5{margin:0 0 8px;font-size:13.5px;color:' + C.ink + '}.hkm-comps ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.hkm-comps li{display:flex;align-items:center;gap:10px;min-height:44px;font-size:13px;line-height:1.5}.hkm-comps img{width:44px!important;height:44px;object-fit:contain;flex:none;border-radius:8px;background:#fff;border:1px solid ' + C.line + '}.hkm-comps li span{flex:1;min-width:0}.hkm-comps li b{flex:none;font-size:13px;color:var(--hk-primary)}',
    '.hkm-hs.hkm-flash:before{border-color:var(--hk-primary)!important;background:rgba(15,120,63,.14)!important}.hkm-stamp.hkm-flash,.hkm-sheet .qv.hkm-flash .qi{box-shadow:0 0 0 4px var(--hk-primary),0 0 0 9px rgba(15,120,63,.28)}.hkm-sheet .qv .qi{transition:box-shadow .4s}',
    '@media (prefers-reduced-motion:no-preference){.hkm-hs.hkm-flash:before,.hkm-page .hkm-stamp.hkm-flash{animation:hkmflash .6s ease-in-out 3 alternate}.hkm-seen .hkm-stamp.hkm-flash{animation:hkmstamp .32s both,hkmflash .6s ease-in-out 3 alternate}}@keyframes hkmflash{50%{box-shadow:0 0 0 8px rgba(15,120,63,.45)}}',
    // ---- R6: a goal whose page is already open (outline + panel cards), first-visit hint inside the page art ----
    '.hkm-page.hkm-here:after{content:"";position:absolute;inset:0;z-index:6;pointer-events:none;box-shadow:inset 0 0 0 4px var(--hk-primary),inset 0 0 0 7px #fff}.hkm-side .hkm-it.hkm-here{border-color:var(--hk-primary)!important;background:var(--hk-primary-tint);box-shadow:inset 0 0 0 2px var(--hk-primary)!important}',
    '@media (prefers-reduced-motion:no-preference){.hkm-page.hkm-here:after{animation:hkmhere 1.6s ease-in-out both}}@keyframes hkmhere{0%{opacity:0}12%,35%{opacity:1}50%{opacity:.4}65%,85%{opacity:1}100%{opacity:0}}',
    '.hkm-hint{position:absolute;left:12px;right:12px;margin:0 auto;width:fit-content;max-width:calc(100% - 24px);z-index:4;background:var(--hk-ink);color:#fff;border-radius:14px;padding:9px 14px;font-size:13.5px;line-height:1.5;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25);pointer-events:none;animation:hkmfade .2s}'
  ].join('');

  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  /* ---------- live product data (price, stock) from the Zid storefront; falls back to the printed offer ---------- */
  var STORE = svg('M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6', 14);
  var LIVE = {}, Q = [], RUN = 0;
  function pump() {
    while (RUN < 3 && Q.length) {
      var job = Q.shift(); RUN++;
      zid.products.get(job.pid).then(function (r) { var p = r && (r.data || r.product || r); return p && p.id ? p : null; }).catch(function () { return null; })
        .then((function (j) { return function (p) { RUN--; j.done(p); pump(); }; })(job));
    }
  }
  function live(h) {   // the store's live product (price, stock); queued, at most 3 requests at a time
    if (!h.pid || !window.zid || !zid.products || !zid.products.get) return Promise.resolve(null);
    if (!LIVE[h.pid]) LIVE[h.pid] = new Promise(function (ok) { Q.push({ pid: h.pid, done: ok }); pump(); });
    return LIVE[h.pid];
  }
  var LAZY = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { LAZY.unobserve(e.target); e.target.__live && e.target.__live(); } }); }, { rootMargin: '300px' }) : null;
  function whenVisible(node, fn) { if (LAZY) { node.__live = fn; LAZY.observe(node); } else fn(); }
  function priceOf(h, p) {
    var branches = h.avail === 'branches';
    if (p && p.price != null) {
      var now = p.sale_price != null ? +p.sale_price : +p.price, old = p.sale_price != null ? +p.price : null;
      var stock = !!(p.is_infinite || p.in_stock !== false && (p.quantity == null || p.quantity > 0));
      h.__pr = { now: now, old: old, live: true, stock: stock && !branches, branches: branches || !stock, oos: !stock && !branches }; return h.__pr;
    }
    if (h.__pr) return h.__pr;
    return { now: h.price, old: h.old, live: false, stock: !branches, branches: branches };
  }
  var OOS_TXT = 'غير متوفر أونلاين حالياً · اسأل عنه في الفروع';   // sold out on the store: no promise that a branch has it
  function money(v) { return '<bdi>' + sar(v) + '</bdi><i class="hkm-sar" aria-hidden="true"></i><span class="hkm-sr"> ريال</span>'; }   // digits + riyal symbol (screen readers get the word)
  function NOCART() { return !(window.zid && zid.cart && zid.cart.addProduct); }
  function priceHTML(pr) {
    var off = pr.old && pr.now && pr.old > pr.now ? Math.round((1 - pr.now / pr.old) * 100) : 0;
    return '<span class="hkm-pr"><span class="hkm-now">' + money(pr.now) + '</span>' + (pr.old ? '<del class="hkm-was"><span class="hkm-sr">بدل </span><bdi>' + sar(pr.old) + '</bdi></del>' : '') + (off ? '<span class="hkm-off"><span class="l">وفّر </span><bdi>' + off + '%</bdi></span>' : '') + '</span>' + (pr.branches ? '<span class="hkm-br">' + STORE + ' ' + (pr.oos ? OOS_TXT : 'متوفر في الفروع فقط') + '</span>' : '');
  }

  function mount(box, data, pageImgs) {
    ED = data;   // R4: the reserved height stays (the phone list and the desktop stage are both taller than it), so nothing below the magazine moves when it mounts
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (x) {}
    if (!ON_STORE) { (data.hotspots || []).forEach(function (h) { if (h.url) h.url = utm(h.url, h.id); (h.variants || []).forEach(function (v) { if (v.url) v.url = utm(v.url, h.id); }); }); if (data.branches_url) data.branches_url = utm(data.branches_url, 'branches'); if (data.app) data.app = utm(data.app, 'app'); }
    var srcs = pageImgs && pageImgs.length ? pageImgs : data.pages;
    var match = srcs.length === data.pages.length && data.pages.every(function (u, k) { return srcs[k].split('?')[0].indexOf(u.split('/').pop().split('.')[0]) > -1; });
    var end = new Date(data.valid_to + 'T23:59:59+03:00'), expired = new Date() > end;
    var isLive = match && !expired, N = srcs.length, byPage = {}, R = data.ratio || 1.369;
    if (isLive) data.hotspots.forEach(function (h) { (byPage[h.page] = byPage[h.page] || []).push(h); });
    var allProducts = isLive ? data.hotspots.filter(function (h) { return h.kind === 'product'; }) : [];
    if (!document.getElementById('hkm-css')) { var st = el('style'); st.id = 'hkm-css'; st.textContent = CSS; document.head.appendChild(st); }
    document.body.classList.add('hkm-on'); if (ON_STORE) document.body.classList.add('hkm-onstore');
    var touch = window.matchMedia('(hover: none)').matches;
    var daysLeft = Math.ceil((end - new Date()) / 864e5);
    var until = end.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long' });
    var start = data.valid_from ? new Date(data.valid_from + 'T00:00:00+03:00') : null, notYet = start && new Date() < start;
    var startTxt = start ? start.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long' }) : '';
    var chipTxt = !isLive ? (expired ? 'انتهت عروض هذا العدد' : esc(data.note)) : notYet ? 'العروض تبدأ <bdi>' + esc(startTxt) + '</bdi>' : daysLeft <= 1 ? 'آخر يوم للعروض' : daysLeft === 2 ? 'تنتهي العروض بعد يومين' : daysLeft <= 8 ? 'تنتهي العروض خلال <bdi>' + daysLeft + '</bdi> أيام' : 'العروض سارية حتى <bdi>' + esc(until) + '</bdi>';
    var root = el('div', 'hkm');
    root.innerHTML = '<div class="hkm-bar"><div class="hkm-ttl">' + (ON_STORE && !/\/categories\//.test(location.pathname) ? '<small>مجلة الحكمة</small>' : '') + '<b>' + esc(data.name) + '</b><span class="hkm-chip' + (isLive && !notYet && daysLeft <= 8 ? ' urgent' : '') + '"><i></i>' + chipTxt + (isLive ? '<span class="nt"> · ' + esc(data.note) + '</span>' : '') + '</span></div>' +
      '<div class="hkm-acts">' + (allProducts.length ? '<button type="button" class="hkm-ic pri" data-a="all">' + I.list + '<span>كل المنتجات <bdi class="ct">(' + allProducts.length + ')</bdi></span></button>' : '') +
      '<button type="button" class="hkm-ic hkm-lst" data-a="list" aria-label="قائمتي">' + I.heart + '<span>قائمتي</span><em class="hkm-badge" hidden>0</em></button>' +
      '<button type="button" class="hkm-ic" data-a="share" aria-label="مشاركة">' + I.share + '<span>مشاركة</span></button><button type="button" class="hkm-ic full" data-a="full" aria-label="ملء الشاشة">' + I.full + '<span>ملء الشاشة</span></button><span class="hkm-pgi" aria-hidden="true">ص <bdi dir="ltr">1/' + N + '</bdi></span></div></div>';

    var toastT = null;
    var LIVE_RGN = el('div', 'hkm-sr'); LIVE_RGN.setAttribute('role', 'status'); LIVE_RGN.setAttribute('aria-live', 'polite'); document.body.appendChild(LIVE_RGN);
    function toast(html) { var t = document.querySelector('.hkm-toast'); if (t) t.remove(); t = el('div', 'hkm-toast', html); LIVE_RGN.textContent = ''; setTimeout(function () { LIVE_RGN.textContent = [].map.call(t.children, function (c) { return c.textContent.trim(); }).join('، '); }, 60); if (anyOpen()) t.classList.add('top'); document.body.appendChild(t); document.body.classList.add('hkm-toasting'); clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); document.body.classList.remove('hkm-toasting'); }, 4500); return t; }
    function untoast() { var t = document.querySelector('.hkm-toast'); if (t) t.remove(); var n = document.querySelector('.hkm-hint'); if (n) n.remove(); document.body.classList.remove('hkm-toasting'); }
    function openCart() { try { if (typeof window.showShoppingCart === 'function') { window.showShoppingCart(); return; } } catch (x) {} location.href = '/cart/view'; }
    function addToCart(h, btn, view, qty) {
      if (!h.pid || !window.zid || !zid.cart || !zid.cart.addProduct) { goto(h.url); return; }
      btn.disabled = true; var old = btn.innerHTML; btn.innerHTML = '...';
      zid.cart.addProduct({ product_id: h.pid, quantity: qty || 1 }).then(function () {
        btn.disabled = false; btn.classList.add('ok'); btn.innerHTML = I.check + ' أضيف';
        setTimeout(function () { btn.classList.remove('ok'); btn.innerHTML = old; }, 2500);
        var t = toast('<span>أضيف «' + esc(h.title.slice(0, 38)) + '» إلى السلة</span><button type="button">عرض السلة</button>');
        t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openCart, 60); };
        try { if (typeof window.fetchCart === 'function') window.fetchCart(); } catch (x) {}
        track('magazine_add_to_cart', { item_id: h.pid, item_name: h.title, magazine_page: h.page, magazine_view: view });
      }).catch(function () { btn.disabled = false; btn.innerHTML = old; goto(h.url); });
    }
    var tip = el('div', 'hkm-tipbox'); tip.setAttribute('role', 'group'); tip.setAttribute('aria-label', 'معاينة المنتج'); document.body.appendChild(tip);
    function tipShow(h, a) {
      clearTimeout(tipT);
      if (tip.__h === h.id && tip.className.indexOf('on') > -1) return;
      tip.innerHTML = '<div class="tp">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="56" height="56">' : '') + '<span><b>' + esc(h.title) + '</b><span class="pz">' + priceHTML(priceOf(h, null)) + '</span></span></div>' +
        '<div class="tb"><button type="button" class="hkm-add">' + I.cart + ' أضف إلى السلة</button><button type="button" class="hkm-sec">التفاصيل</button></div>';
      var tb = tip.querySelector('.hkm-add');
      function tstate(pr, final) { tb.classList.remove('br', 'view'); if (pr.branches) { tb.classList.add('br'); tb.innerHTML = STORE + (pr.oos ? ' اسأل في الفروع' : ' متوفر في الفروع'); } else if (final && !pr.live) { tb.classList.add('view'); tb.innerHTML = I.bag + ' تسوّق الآن'; } }
      tstate(priceOf(h, null), NOCART());
      var multi = h.variants && h.variants.length > 1;
      if (multi) { tb.className = 'hkm-add'; tb.innerHTML = 'اختر من <bdi>' + h.variants.length + '</bdi> أنواع'; tb.onclick = function () { openSheet(h, 'tooltip', tip.__a); }; }
      if (!multi) tb.onclick = function () { if (tb.classList.contains('br')) return goBranches(h, 'tooltip'); if (tb.classList.contains('view')) { track('select_promotion', { promotion_name: 'elhekma-magazine', promotion_id: h.id, creative_slot: 'tooltip', item_name: h.title, magazine_page: h.page, _h: h }, true); goto(h.url); return; } addToCart(h, tb, 'tooltip'); };
      tip.querySelector('.hkm-sec').onclick = function () { openSheet(h, 'tooltip', tip.__a); };
      live(h).then(function (p) { if (tip.__h === h.id) { var pr = priceOf(h, p); tip.querySelector('.pz').innerHTML = priceHTML(pr); if (!multi) tstate(pr, true); } });
      tip.__h = h.id; tip.__a = a; tip.className = 'hkm-tipbox on';
      var r = a.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, gap = 10;
      var x = Math.max(8, Math.min(vw - tw - 8, r.left + r.width / 2 - tw / 2)), y = r.top - th + 4;
      if (y < (stickyTop() || 0) + 8) y = r.bottom - 4;   // overlap the product edge a little so the pointer can move onto the card   // no room above: show it under the product
      tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
    }
    var tipT = null;
    function tipHide(now) { clearTimeout(tipT); tipT = setTimeout(function () { tip.className = 'hkm-tipbox'; tip.__h = null; }, now === true ? 0 : 220); }
    tip.addEventListener('mouseenter', function () { clearTimeout(tipT); }); tip.addEventListener('mouseleave', tipHide);
    window.addEventListener('scroll', function () { tipHide(true); }, { passive: true });
    function goBranches(h, slot) { track('magazine_branches_click', { item_name: h.title, magazine_page: h.page, creative_slot: slot, _h: h }); goto(data.branches_url || '/pages/stores'); }
    function hl(id, on) { [].forEach.call(document.querySelectorAll('[data-h="' + id + '"]'), function (e) { e.classList.toggle('hl', on); }); }
    function item(h, slot) {
      var QV = slot === 'spread_panel' || slot === 'cover_top_offers' || /_strip$/.test(slot) || slot === 'drawer' || slot === 'list';   // side panel, phone strip, «كل المنتجات» (+ search) and «قائمتي»: the card body opens the quick view; its CTA is the exit to the store
      var d = el('div', 'hkm-it' + (QV ? ' hkm-qv' : '')); d.setAttribute('data-h', h.id);
      d.innerHTML = '<a class="im" href="' + esc(h.url) + '" tabindex="-1" aria-hidden="true">' + (h.img ? '<img src="' + esc(h.img) + '" alt="" width="88" height="88" loading="lazy">' : '') + '</a><div class="tx"><a class="nm" href="' + esc(h.url) + '"' + (QV ? ' role="button" aria-haspopup="dialog"' : '') + '>' + esc(h.title) + '</a><div class="pz">' + priceHTML(priceOf(h, null)) + '</div></div>' +
        '<button type="button" class="hkm-sv' + (inList(h.id) ? ' on' : '') + '" aria-pressed="' + inList(h.id) + '" aria-label="' + (inList(h.id) ? 'احذف من قائمتي' : 'احفظ في قائمتي') + '">' + I.heart + '</button><button type="button" class="hkm-add">' + I.cart + ' أضف</button>';
      var b = d.querySelector('.hkm-add'), sv = d.querySelector('.hkm-sv');
      sv.onclick = function (ev) { ev.stopPropagation(); var on = toggleList(h, slot); sv.classList.toggle('on', on); sv.setAttribute('aria-pressed', on); sv.setAttribute('aria-label', on ? 'احذف من قائمتي' : 'احفظ في قائمتي'); };
      b.onclick = function () {
        if (b.classList.contains('br')) return goBranches(h, slot);
        if (b.classList.contains('view')) { track('select_promotion', { promotion_name: 'elhekma-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true); goto(h.url); return; }
        addToCart(h, b, slot);
      };
      function state(pr, final) {   // button: add to cart / branches only / view (product not live yet)
        b.classList.remove('br', 'view');
        if (pr.branches) { b.classList.add('br'); b.innerHTML = STORE + ' الفروع'; }
        else if (final && !pr.live) { b.classList.add('view'); b.innerHTML = I.bag + ' تسوّق'; b.setAttribute('aria-label', 'تسوّق ' + h.title); }
        else b.innerHTML = I.cart + ' أضف';
      }
      state(priceOf(h, null), NOCART());
      whenVisible(d, function () { live(h).then(function (p) { var pr = priceOf(h, p); d.querySelector('.pz').innerHTML = priceHTML(pr); state(pr, true); }); });
      [].forEach.call(d.querySelectorAll('a'), function (a) {
        a.addEventListener('click', function (ev) {
          if (QV && !(ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button)) { ev.preventDefault(); return; }   // plain click: the card handler opens the quick view (which tracks magazine_product_preview)
          track('select_promotion', { promotion_name: 'elhekma-magazine', promotion_id: h.id, creative_slot: slot, item_name: h.title, magazine_page: h.page, _h: h }, true);
        });
      });
      if (QV) {
        d.addEventListener('click', function (ev) { if (ev.target.closest('.hkm-add,.hkm-sv') || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return; openSheet(h, slot, d.querySelector('.nm')); });
        var nm = d.querySelector('.nm'); nm.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); nm.click(); } });   // role=button: Space as well as Enter
      }
      d.addEventListener('mouseenter', function () { hl(h.id, true); }); d.addEventListener('mouseleave', function () { hl(h.id, false); });
      return d;
    }

    var sheet = el('div', 'hkm-sheet'); sheet.innerHTML = '<div class="hkm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="المنتج"><div class="hkm-grab"></div><div class="body"></div></div>'; document.body.appendChild(sheet);
    function txt(v) { if (v && typeof v === 'object') v = v.ar || v.en || Object.keys(v).map(function (k) { return v[k]; })[0]; var d = document.createElement('div'); d.innerHTML = String(v || '').replace(/<(br|\/p|\/li|\/div)[^>]*>/gi, '\n'); return (d.textContent || '').replace(/ /g, ' '); }
    function summary(p) {   // the essentials only: up to 4 short lines from the product's short description (or its description)
      var t = txt(p && p.short_description).trim() || txt(p && p.description).trim(); if (!t) return [];
      var lines = t.split(/\n|•|·|\s-\s|✔|✓|★/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(function (x) { return x.length > 3; });
      if (lines.length < 2) { var one = (lines[0] || t).replace(/\s+/g, ' '); return [one.length > 220 ? one.slice(0, 217) + '…' : one]; }
      return lines.slice(0, 4).map(function (x) { return x.length > 110 ? x.slice(0, 107) + '…' : x; });
    }
    function bigImg(p, h) { try { var i = p.images[0].image; return i.medium || i.small || i.full_size || h.img; } catch (x) { return h.img; } }
    function variantOf(base, i) { var v = base.variants[i], o = {}; for (var k in base) if (k !== '__pr') o[k] = base[k]; o.title = v.title; o.url = v.url; o.img = v.img; o.pid = v.pid; o.__base = base; o.__vi = i; return o; }
    function varName(base, t) {   // drop the words every kind shares ("سفن جرين … 120 جم") so the choices read short
      var all = base.variants.map(function (v) { return v.title.split(' '); }), w = t.split(' '), a = 0, z = 0;
      while (a < w.length - 1 && all.every(function (x) { return x[a] === w[a]; })) a++;
      while (z < w.length - a - 1 && all.every(function (x) { return x[x.length - 1 - z] === w[w.length - 1 - z]; })) z++;
      return w.slice(a, w.length - z).join(' ') || t;
    }
    function openSheet(h, view, opener, quiet) {   // quiet: choosing another kind inside the open quick view is a variant_select, not a new preview
      tipHide(true);
      var wasOpen = sheet.classList.contains('open'), over = wasOpen ? !!sheet.__over : (drw.classList.contains('open') || lst.classList.contains('open') || lb.classList.contains('open'));   // opened from «كل المنتجات» / «قائمتي»: it sits on top of the list, closing returns to the list
      sheet.__h = h.id; sheet.querySelector('.box').setAttribute('aria-label', h.title);
      var body = sheet.querySelector('.body'), qty = 1, cur = priceOf(h, null); if (NOCART()) cur.final = true;
      body.innerHTML = '<button type="button" class="hkm-x qx" aria-label="إغلاق">' + I.x + '</button>' +
        '<div class="qv"><div class="qi">' + (h.img ? '<img src="' + esc(h.img) + '" alt="' + esc(h.title) + '">' : '') + '</div><div class="qd">' +
        '<div class="pz">' + priceHTML(cur) + '</div><h4>' + esc(h.title) + '</h4><div class="vat"><span class="cx">' + esc(data.note) + '</span>' + (isLive ? (notYet && !(cur.live && cur.old) ? '<span class="cx soon">العرض يبدأ <bdi>' + esc(startTxt) + '</bdi></span>' : '<span class="cx st">العرض ساري حتى <bdi>' + esc(until) + '</bdi></span>') : '') + '</div>' +
        '<ul class="qs"><li class="sk"></li><li class="sk" style="width:70%"></li></ul>' +
        '<div class="acts"><div class="qty" role="group" aria-label="الكمية"><button type="button" data-q="+" aria-label="زيادة">+</button><span>1</span><button type="button" data-q="-" aria-label="إنقاص">−</button></div>' +
        '<button type="button" class="hkm-add"></button>' +
        '<button type="button" class="hkm-x qh' + (inList(h.id) ? ' on' : '') + '" aria-pressed="' + inList(h.id) + '" aria-label="احفظ في قائمتي">' + I.heart + '<span class="hkm-sr">' + (inList(h.id) ? 'محفوظ' : 'احفظ') + '</span></button></div>' +
        '<div class="qfoot"><a class="qlink" href="' + esc(h.url) + '">كل تفاصيل المنتج ←</a><button type="button" class="hkm-qsh">' + I.share + '<span>' + (navigator.share ? 'شارك العرض' : 'انسخ رابط العرض') + '</span></button></div>' +
        (h.comps && h.comps.length ? '<div class="hkm-comps"><h5>محتويات الباقة</h5><ul>' + h.comps.map(function (c) { return '<li>' + (c.img ? '<img src="' + esc(c.img) + '" alt="" width="44" height="44" loading="lazy">' : '') + '<span>' + esc(c.name) + '</span><b><span class="hkm-sr">الكمية </span><bdi dir="ltr">×' + (+c.qty) + '</bdi></b></li>'; }).join('') + '</ul></div>' : '') +
        '</div></div>';
      body.querySelector('.hkm-qsh').onclick = function () { shareOffer(h); };
      if (view === 'deeplink' && !wasOpen) { var qvEl = body.querySelector('.qv'); qvEl.classList.add('hkm-flash'); setTimeout(function () { qvEl.classList.remove('hkm-flash'); }, 1600); }
      if (parseOffer(location.hash)) setHash('#o=' + h.id);   // another product opened from a shared-offer view: the address bar follows
      var base = h.__base || h;
      if (base.variants && base.variants.length > 1) {   // one offer, several kinds (e.g. 4 soap bars): every kind sold online is a choice
        var vw = el('div', 'hkm-var', '<h5>اختر النوع</h5><div class="vr" role="group" aria-label="اختر النوع"></div>'), vr = vw.querySelector('.vr');
        base.variants.forEach(function (v, i) {
          var on = (h.__vi || 0) === i, c = el('button', 'vc' + (on ? ' on' : ''), (v.img ? '<img src="' + esc(v.img) + '" alt="" width="40" height="40" loading="lazy">' : '') + '<span>' + esc(varName(base, v.title)) + '</span>');
          c.type = 'button'; c.setAttribute('aria-pressed', on);
          c.onclick = function () { if (on) return; var vh = variantOf(base, i); track('magazine_variant_select', { magazine_page: base.page, item_name: v.title, _h: vh }); openSheet(vh, view, undefined, true); };
          vr.appendChild(c);
          if (!on) live({ pid: v.pid }).then(function (p) { if (p && !priceOf({ price: base.price, old: base.old }, p).stock) c.remove(); });
        });
        var h4 = body.querySelector('.qd h4'); h4.parentNode.insertBefore(vw, h4.nextSibling);
      }
      var b = body.querySelector('.hkm-add'), q = body.querySelector('.qty');
      function paint() {
        b.classList.remove('br', 'view'); q.style.display = '';
        if (cur.branches) { b.classList.add('br'); b.innerHTML = STORE + (cur.oos ? ' اسأل عنه في الفروع · اعرف أقرب فرع' : ' متوفر في الفروع · اعرف أقرب فرع'); q.style.display = 'none'; }
        else if (cur.final && !cur.live) { b.classList.add('view'); b.innerHTML = I.bag + ' تسوّق الآن'; q.style.display = 'none'; var ql = body.querySelector('.qlink'); if (ql) ql.style.display = 'none'; }
        else b.innerHTML = I.cart + ' أضف للسلة · ' + money(cur.now * qty);
        q.querySelector('span').textContent = qty;
      }
      paint();
      q.querySelector('[data-q="+"]').onclick = function () { qty = Math.min(10, qty + 1); paint(); };
      q.querySelector('[data-q="-"]').onclick = function () { qty = Math.max(1, qty - 1); paint(); };
      b.onclick = function () { if (b.classList.contains('br')) return goBranches(h, view + '_quickview'); if (b.classList.contains('view')) { track('select_promotion', { promotion_name: 'elhekma-magazine', promotion_id: h.id, creative_slot: view + '_quickview', item_name: h.title, magazine_page: h.page, _h: h }, true); goto(h.url); return; } addToCart(h, b, view + '_quickview', qty); setTimeout(paint, 2600); };
      body.querySelector('.qx').onclick = function () { closeTop(); };
      var qh = body.querySelector('.qh'); qh.onclick = function () { var on = toggleList(h, view + '_quickview'); qh.classList.toggle('on', on); qh.setAttribute('aria-pressed', on); qh.querySelector('span').textContent = on ? 'محفوظ' : 'احفظ'; };
      body.querySelector('.qlink').addEventListener('click', function () { track('select_promotion', { promotion_name: 'elhekma-magazine', promotion_id: h.id, creative_slot: 'quickview_details', item_name: h.title, magazine_page: h.page, magazine_view: view, _h: h }, true); });
      live(h).then(function (p) {
        if (!sheet.classList.contains('open')) return;
        cur = priceOf(h, p); cur.final = true; body.querySelector('.pz').innerHTML = priceHTML(cur); paint();
        var bi = bigImg(p, h), im = body.querySelector('.qi img'); if (im && bi) im.src = bi;
        var sm = summary(p), ul = body.querySelector('.qs');
        if (sm.length) ul.innerHTML = sm.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); else ul.remove();
      });
      var sib = (byPage[h.page] || []).filter(function (x) { return x.kind === 'product' && x.id !== h.id; });
      if (sib.length) {
        var sp = el('div', 'hkm-sib', '<h5>من نفس الصفحة</h5><div class="hkm-sibrow"></div>'), row = sp.querySelector('.hkm-sibrow');
        sib.forEach(function (x) { var t = el('button', 'it', (x.img ? '<img src="' + esc(x.img) + '" alt="" loading="lazy" width="64" height="64">' : '') + '<span>' + esc(x.title) + '</span><b>' + priceHTML(priceOf(x, null)) + '</b>'); t.type = 'button'; t.onclick = function () { openSheet(x, 'same_page'); /* openSheet tracks the preview once */ }; row.appendChild(t); });
        var wrapS = el('div', 'hkm-sibwrap'); row.parentNode.insertBefore(wrapS, row); wrapS.appendChild(row);
        var bPrev = el('button', 'hkm-sibnav prev', I.r), bNext = el('button', 'hkm-sibnav next', I.l);
        bPrev.type = bNext.type = 'button'; bPrev.setAttribute('aria-label', 'المنتجات السابقة'); bNext.setAttribute('aria-label', 'المنتجات التالية');
        wrapS.appendChild(bPrev); wrapS.appendChild(bNext);
        var step = function (dir) { row.scrollBy({ left: dir * -Math.max(140, row.clientWidth * 0.8), behavior: RM ? 'auto' : 'smooth' }); };   // RTL: "next" moves left
        bNext.onclick = function () { step(1); }; bPrev.onclick = function () { step(-1); };
        var navState = function () { var max = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft); wrapS.classList.toggle('scrolls', max > 4); wrapS.classList.toggle('end', x > max - 4); bPrev.disabled = x < 4; bNext.disabled = x > max - 4; };
        row.addEventListener('scroll', navState, { passive: true }); setTimeout(navState, 60); setTimeout(navState, 400); if (window.ResizeObserver) new ResizeObserver(navState).observe(row);
        body.querySelector('.qd').appendChild(sp);
      }
      body.parentNode.scrollTop = 0;
      sheet.classList.add('open'); sheet.classList.toggle('over', over); sheet.__over = over; fnav.classList.remove('show'); opened(opener, over, wasOpen);
      if (!quiet) track('magazine_product_preview', { magazine_page: h.page, item_name: h.title, magazine_view: view, _h: h });
    }

    /* ---------- one offer: its own link («#o=<id>»), shared from the quick view ---------- */
    function setHash(h) { try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch (x) {} }
    function parseOffer(h) { var m = /^#o=([\w-]+)$/.exec(h || ''); return m && HBY.hasOwnProperty(m[1]) ? m[1] : ''; }
    function offerURL(id) { return location.origin + location.pathname + '?utm_source=share&utm_medium=offer_share&utm_campaign=magazine_' + ((ED && ED.id) || 'edition') + '&utm_content=' + encodeURIComponent(id) + '#o=' + id; }
    function shareOffer(h) {
      var url = offerURL(h.id);
      track('magazine_offer_share', { magazine_page: h.page, promotion_id: h.id, item_name: h.title, method: navigator.share ? 'native' : 'copy', _h: h });
      if (navigator.share) { navigator.share({ title: h.title + ' - مجلة الحكمة', url: url }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('<span>تم نسخ رابط العرض</span>'); }).catch(function () { window.prompt('انسخ الرابط', url); });
    }

    /* ---------- «قائمتي»: save for later, works without a cart (standalone), share on WhatsApp, add all to cart on the store ---------- */
    var LK = 'hkm_list_' + (data.id || 'ed'), LIST = [];
    try { LIST = JSON.parse(localStorage.getItem(LK) || '[]'); } catch (x) { LIST = []; }
    var HBY = {}; allProducts.forEach(function (h) { HBY[h.id] = h; }); LIST = LIST.filter(function (id) { return HBY[id]; });
    function inList(id) { return LIST.indexOf(id) > -1; }
    function syncHearts(id) { var on = inList(id); [].forEach.call(document.querySelectorAll('.hkm-it[data-h="' + id + '"] .hkm-sv'), function (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'احذف من قائمتي' : 'احفظ في قائمتي'); }); var q = sheet.querySelector('.qh'); if (q && sheet.__h === id) { q.classList.toggle('on', on); q.setAttribute('aria-pressed', on); var sp = q.querySelector('span'); if (sp) sp.textContent = on ? 'محفوظ' : 'احفظ'; } }
    function saveList() { try { localStorage.setItem(LK, JSON.stringify(LIST)); } catch (x) {} badge(); }
    function badge(bump) { [].forEach.call(document.querySelectorAll('.hkm-badge'), function (b) { b.textContent = LIST.length; b.hidden = !LIST.length; if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }); }
    function toggleList(h, slot) {
      var on = !inList(h.id);
      if (on) LIST.push(h.id); else LIST.splice(LIST.indexOf(h.id), 1);
      saveList(); badge(on); syncHearts(h.id);
      track(on ? 'magazine_list_add' : 'magazine_list_remove', { item_name: h.title, promotion_id: h.id, magazine_page: h.page, creative_slot: slot, _h: h });
      if (on && !lst.classList.contains('open')) { var t = toast('<span style="white-space:nowrap;display:inline-flex;gap:6px;align-items:center">' + I.check + ' حُفظ في قائمتي</span><button type="button">عرض القائمة</button>'); t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openList, 60); }; }
      if (lst.classList.contains('open')) paintList();
      return on;
    }
    var lst = el('div', 'hkm-drw hkm-lstd'); lst.innerHTML = '<div class="hkm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="قائمتي"><div class="hd"><b>قائمتي</b><button type="button" class="hkm-x" aria-label="إغلاق">' + I.x + '</button></div><div class="bd"></div><div class="ft"></div></div>';
    document.body.appendChild(lst);
    function paintList() {
      var bd = lst.querySelector('.bd'), ft = lst.querySelector('.ft'); bd.innerHTML = ''; ft.innerHTML = '';
      if (!LIST.length) { bd.innerHTML = '<div class="hkm-empty">' + lu(LU.heart, 40, 1.5) + '<b>قائمتك فاضية</b><span>اضغط ♡ على أي منتج وتلقاه هنا</span></div>'; return; }
      var tot = 0, sav = 0, wrap = el('div', 'hkm-items');
      LIST.forEach(function (id) {
        var h = HBY[id], d = item(h, 'list'), pr = priceOf(h, null); if (pr.now) tot += pr.now; if (pr.old && pr.now && pr.old > pr.now) sav += pr.old - pr.now;
        var rm = el('button', 'hkm-rm', lu(LU.x, 16, 2.2)); rm.type = 'button'; rm.setAttribute('aria-label', 'احذف من القائمة'); rm.onclick = function () { toggleList(h, 'list'); };
        wrap.appendChild(d);
      });
      bd.appendChild(wrap);
      ft.innerHTML = (sav > 0 ? '<div class="sv">توفيرك ' + money(sav) + ' مقارنة بالسعر قبل العرض</div>' : '') + '<div class="tt"><span>المجموع التقريبي (<bdi>' + LIST.length + '</bdi> ' + (LIST.length >= 3 && LIST.length <= 10 ? 'منتجات' : 'منتج') + ')</span><b class="hkm-now">' + money(tot) + '</b></div>' +
        (ON_STORE ? '<button type="button" class="hkm-add all">' + I.cart + ' أضف الكل للسلة</button>' : '') +
        '<button type="button" class="hkm-wa">' + '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2zm5.8 14.1c-.25.7-1.45 1.33-2 1.37-.53.05-1.02.25-3.45-.72-2.9-1.15-4.76-4.13-4.9-4.32-.14-.2-1.17-1.56-1.17-2.98s.74-2.1 1-2.4c.27-.3.58-.37.78-.37h.56c.18 0 .42-.07.66.5.25.6.84 2.05.91 2.2.08.15.12.33.03.52-.1.2-.15.32-.3.5-.14.17-.3.38-.43.5-.14.15-.29.3-.12.6.17.29.75 1.24 1.6 2 1.1.98 2.04 1.29 2.33 1.43.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.3.39-.25.65-.15.27.1 1.7.8 1.99.95.29.15.48.22.56.34.07.12.07.7-.18 1.4z"/></svg>' + ' شارك قائمتك على واتساب</button>';
      var all = ft.querySelector('.all'); if (all) all.onclick = function () { addAll(all); };
      ft.querySelector('.hkm-wa').onclick = function () {
        var lines = LIST.map(function (id, i) { var h = HBY[id], pr = priceOf(h, null); return (i + 1) + '. ' + h.title + (pr.now ? ' — ' + sar(pr.now) + ' ر.س' : '') + '\n' + shareUrl(h.url, h.id); });
        var tot2 = LIST.reduce(function (a, id) { var pr = priceOf(HBY[id], null); return a + (pr.now || 0); }, 0); var msg = 'قائمتي من مجلة عروض الحكمة 🛍️\n\n' + lines.join('\n\n') + '\n\nالمجموع التقريبي: ' + sar(tot2) + ' ر.س' + (isLive ? '\nالعروض سارية حتى ' + until : '');
        track('magazine_list_share', { magazine_list_size: LIST.length });
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
      };
    }
    function addAll(btn) {
      if (!window.zid || !zid.cart || !zid.cart.addProduct) return;
      btn.disabled = true; btn.innerHTML = '...';
      var ids = LIST.filter(function (id) { var pr = priceOf(HBY[id], null); return HBY[id].pid && !pr.branches; }), ok = 0;
      ids.reduce(function (p, id) { return p.then(function () { return zid.cart.addProduct({ product_id: HBY[id].pid, quantity: 1 }).then(function () { ok++; }).catch(function () {}); }); }, Promise.resolve()).then(function () {
        btn.disabled = false; btn.classList.add('ok'); btn.innerHTML = I.check + ' أضيف ' + ok + ' منتج للسلة';
        try { if (typeof window.fetchCart === 'function') window.fetchCart(); } catch (x) {}
        track('magazine_list_add_all', { magazine_list_size: ids.length, magazine_added: ok });
        var t = toast('<span>أضيفت منتجات قائمتك للسلة</span><button type="button">عرض السلة</button>'); t.querySelector('button').onclick = function () { t.remove(); closeAll(); setTimeout(openCart, 60); };
      });
    }
    function openList(ev) { paintList(); lst.classList.add('open'); fnav.classList.remove('show'); opened(ev && ev.currentTarget); track('magazine_list_open', { magazine_list_size: LIST.length }); }
    lst.querySelector('.hd .hkm-x').onclick = function () { closeAll(); }; lst.querySelector('.hkm-bg').onclick = function () { closeAll(); };

    var drw = el('div', 'hkm-drw'); drw.innerHTML = '<div class="hkm-bg"></div><div class="box" role="dialog" aria-modal="true" aria-label="كل المنتجات"><div class="hd"><b>كل منتجات المجلة (' + allProducts.length + ')</b><button type="button" class="hkm-x" aria-label="إغلاق">' + I.x + '</button></div>' +
      '<label class="sr">' + I.search + '<input type="search" placeholder="ابحث عن منتج في المجلة"></label><div class="hkm-flt" role="group" aria-label="تصفية وترتيب"></div><div class="bd"></div></div>';
    document.body.appendChild(drw);
    var drwBuilt = false;
    function openDrawer(ev) {
      if (!drwBuilt) {
        drwBuilt = true; var bd = drw.querySelector('.bd');
        for (var p = 1; p <= N; p++) {
          var items = (byPage[p] || []).filter(function (h) { return h.kind === 'product'; }); if (!items.length) continue;
          var sec = el('section'); sec.innerHTML = '<h5><span>صفحة ' + p + '</span><button type="button">افتح الصفحة</button></h5>';
          (function (pp) { sec.querySelector('h5 button').onclick = function () { closeAll(); setTimeout(function () { go(pp); }, 140); }; })(p);
          var wrap = el('div', 'hkm-items'); items.forEach(function (h) { wrap.appendChild(item(h, 'drawer')); }); sec.appendChild(wrap); bd.appendChild(sec);
        }
        var nrm = function (t) { return String(t || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').split(' ').map(function (w) { return w.length > 3 ? w.replace(/^(وال|بال|فال|كال|لل|ال)/, '') : w; }).join(' '); };
        var SYN = { 'سيرم': ['سيروم', 'سيرم'], 'سيروم': ['سيروم', 'سيرم'], 'كريمات': ['كريم'], 'شامبوهات': ['شامبو'], 'عسل': ['عسل'], 'زيوت': ['زيت'], 'فيتامينات': ['فيتامين'], 'تفتيح': ['تفتيح', 'تبييض', 'وايت'], 'شعر': ['شعر', 'شامبو', 'وسمه', 'جذور', 'تساقط'] };
        var STOP = { 'ماركه': 1, 'ماركة': 1, 'منتج': 1, 'منتجات': 1, 'عرض': 1, 'عروض': 1, 'من': 1 };
        var input = drw.querySelector('input'), flt = drw.querySelector('.hkm-flt');
        input.setAttribute('aria-label', 'ابحث في منتجات المجلة');
        var flat = el('div', 'hkm-items'); flat.style.display = 'none'; bd.appendChild(flat);   // sorted view: one list, no page headings
        var none = el('div', 'hkm-empty'); none.style.display = 'none'; bd.appendChild(none);
        // the rows in page order, each with the wrapper it belongs to
        var rows = [].map.call(bd.querySelectorAll('.hkm-it'), function (it, i) { return { el: it, home: it.parentNode, h: HBY[it.getAttribute('data-h')], i: i }; });
        // «متاح» only where stock can be known: the store's product data (embedded), or an offer marked branches-only
        var canStock = !!(window.zid && zid.products && zid.products.get) || allProducts.some(function (h) { return h.avail === 'branches'; });
        var F = { available: false, bundles: false, sort: '' };
        function avail(h) { return h.__any != null ? h.__any : !priceOf(h, null).branches; }
        function offOf(h) { var q = priceOf(h, null); return q.old && q.now && q.old > q.now ? 1 - q.now / q.old : 0; }
        var SORTIC = lu('<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>', 15, 2);
        [['all', 'الكل'], ['available', 'متاح'], ['bundles', 'الباقات'], ['biggest_discount', 'أكبر خصم'], ['cheapest', 'الأرخص']].forEach(function (c) {
          var sort = c[0] === 'biggest_discount' || c[0] === 'cheapest', b = el('button', null, (sort ? SORTIC : '') + '<span>' + c[1] + '</span>' + (sort ? '' : ' <em></em>'));
          b.type = 'button'; b.setAttribute('data-f', c[0]); if (sort) b.setAttribute('aria-label', 'رتّب: ' + c[1]);
          if ((c[0] === 'available' && !canStock) || (c[0] === 'bundles' && !allProducts.some(function (h) { return h.bundle; }))) b.hidden = true;
          b.onclick = function () { chip(c[0]); }; flt.appendChild(b);
        });
        function apply() {   // search + filters + sort over the rows already built; returns the number shown
          var raw = input.value.trim(), words = nrm(raw).split(' ').filter(function (w) { return w && !STOP[w]; }), hits = 0, n = { all: 0, available: 0, bundles: 0 };
          rows.forEach(function (r) {
            var t = nrm(r.el.textContent + ' ' + ((r.h && SEC[r.h.page]) || '') + ' ' + ((r.h && r.h.kw) || '')), found = !words.length || words.every(function (w) { return (SYN[w] || [w]).some(function (x) { return t.indexOf(x) > -1; }); });
            var av = avail(r.h), bu = !!r.h.bundle, ok = found && (!F.available || av) && (!F.bundles || bu);
            if (found) { n.all++; if (av && (!F.bundles || bu)) n.available++; if (bu && (!F.available || av)) n.bundles++; }
            r.el.style.display = ok ? '' : 'none'; if (ok) hits++;
          });
          var order = rows.slice(); if (F.sort) order.sort(function (a, b) { return (F.sort === 'cheapest' ? priceOf(a.h, null).now - priceOf(b.h, null).now : offOf(b.h) - offOf(a.h)) || a.i - b.i; });
          order.forEach(function (r) { var to = F.sort ? flat : r.home; if (F.sort || r.el.parentNode !== to) to.appendChild(r.el); });
          flat.style.display = F.sort && hits ? '' : 'none';
          [].forEach.call(bd.querySelectorAll('section'), function (sc) { sc.style.display = !F.sort && [].some.call(sc.querySelectorAll('.hkm-it'), function (i) { return i.style.display !== 'none'; }) ? '' : 'none'; });
          var filtered = F.available || F.bundles;
          none.style.display = (words.length || filtered) && !hits ? '' : 'none';
          none.innerHTML = words.length ? '<b>ما لقينا «' + esc(raw) + '»</b><span>' + (filtered ? 'اختر «الكل» أو جرّب كلمة أقصر' : 'جرّب اسم الماركة أو كلمة أقصر') + '</span>' : '<b>ما فيه منتجات بهذه التصفية</b><span>اختر «الكل» لعرض كل المنتجات</span>';
          drw.querySelector('.hd b').textContent = words.length ? 'نتائج البحث (' + hits + ')' : filtered ? 'المعروض (' + hits + ' من ' + allProducts.length + ')' : 'كل منتجات المجلة (' + allProducts.length + ')';
          [].forEach.call(flt.children, function (b) {
            var k = b.getAttribute('data-f'), em = b.querySelector('em'); if (em) em.innerHTML = '<bdi>' + n[k] + '</bdi>';
            b.setAttribute('aria-pressed', k === 'all' ? !filtered : k === 'available' || k === 'bundles' ? F[k] : F.sort === k);
          });
          return hits;
        }
        var allAsked = false;
        function askAll() {   // store only: price and stock of every offer (3 at a time), then the filter / order is applied again
          if (allAsked || !(window.zid && zid.products && zid.products.get)) return; allAsked = true;
          Promise.all(allProducts.map(function (h) {
            var main = live(h).then(function (p) { return p ? priceOf(h, p) : null; });
            if (!h.variants || h.variants.length < 2) return main;
            return Promise.all([main].concat(h.variants.slice(1).map(function (v) { return live({ pid: v.pid }).then(function (p) { return p ? priceOf({ price: h.price, old: h.old }, p) : null; }); }))).then(function (all) { if (all.some(Boolean)) h.__any = all.some(function (q) { return q && q.stock; }); });
          })).then(function () { var y = bd.scrollTop; apply(); bd.scrollTop = y; });
        }
        function chip(k) {
          var on = true;
          if (k === 'all') F.available = F.bundles = false;
          else if (k === 'available' || k === 'bundles') on = F[k] = !F[k];
          else { on = F.sort !== k; F.sort = on ? k : ''; }
          if (k !== 'all' && k !== 'bundles') askAll();
          var hits = apply(); bd.scrollTop = 0;
          track('magazine_list_filter', { filter: k, filter_on: on, results_count: hits });
        }
        apply();
        var sT = null, sSeen = {};   // «magazine_search»: once per distinct term, 800 ms after the last keystroke, 2+ characters
        input.addEventListener('input', function () {
          var nHits = apply(), term = this.value.trim().replace(/\s+/g, ' '); clearTimeout(sT);
          if (term.length >= 2) sT = setTimeout(function () { var key = term.toLowerCase(); if (sSeen[key]) return; sSeen[key] = 1; track('magazine_search', { search_term: term, results_count: nHits }); }, 800);
        });
      }
      drw.classList.add('open'); drw.querySelector('.bd').scrollTop = drw.__y || 0; fnav.classList.remove('show'); opened(ev && ev.currentTarget); track('magazine_all_products', {});
    }

    var lb = el('div', 'hkm-lb'); lb.innerHTML = '<div class="hkm-bg" style="background:rgba(0,0,0,.88)"></div><div class="box" role="dialog" aria-modal="true" aria-label="تكبير الصفحة"><div class="hd"><b class="t"></b><div class="grp"><button type="button" data-z="-" aria-label="تصغير">−</button><button type="button" data-z="+" aria-label="تكبير">+</button><button type="button" data-z="x" aria-label="إغلاق">' + I.x + '</button></div></div><div class="sc"><div class="pg"></div></div></div>';
    document.body.appendChild(lb);
    var lbZ = 1;
    function lbSize() { var sc = lb.querySelector('.sc'), base = Math.min(sc.clientWidth, (sc.clientHeight - 10) / R); lb.querySelector('.pg').style.width = Math.round(base * lbZ) + 'px'; }
    function openZoom(n) {
      lbZ = touch ? 2 : 1.25; var pg = lb.querySelector('.pg'); pg.innerHTML = ''; pg.appendChild(pageNode(n, 'zoom', 1600));
      lb.querySelector('.t').textContent = 'صفحة ' + n + ' من ' + N; lb.classList.add('open'); fnav.classList.remove('show'); opened(); lbSize(); var sc = lb.querySelector('.sc'), pw = sc.querySelector('.pg'); if (touch) sc.scrollLeft = (pw.offsetWidth - sc.clientWidth) / 2 * (getComputedStyle(sc).direction === 'rtl' ? -1 : 1);
      track('magazine_zoom', { magazine_page: n });
    }
    lb.querySelector('[data-z="+"]').onclick = function () { lbZ = Math.min(3, lbZ + 0.5); lbSize(); };
    lb.querySelector('[data-z="-"]').onclick = function () { lbZ = Math.max(1, lbZ - 0.5); lbSize(); };
    function anyOpen() { return sheet.classList.contains('open') || drw.classList.contains('open') || lb.classList.contains('open') || lst.classList.contains('open'); }
    var LISTIN = false, STARTVIS = false, BASEFOCUS = null, OVERFOCUS = null, LAYERS = 0, HIST = 0, SKIPPOP = 0;
    function isOpen(x) { return x.classList.contains('open'); }
    function setInert(on) {   // everything outside the TOP overlay is inert (a quick view on top of the list makes the list inert too)
      var top = [sheet, drw, lb, lst].filter(isOpen)[0];
      [].forEach.call(document.body.children, function (e) {
        var skip = e === top || e === LIVE_RGN || e.tagName === 'SCRIPT' || e.tagName === 'STYLE';
        if (on && !skip) { if (!e.hasAttribute('inert')) { e.setAttribute('inert', ''); e.__hkmInert = 1; } }
        else if (e.__hkmInert) { e.removeAttribute('inert'); e.__hkmInert = 0; }
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab' || !anyOpen()) return;
      var o = [sheet, drw, lb, lst].filter(isOpen)[0], bx = o && o.querySelector('.box'); if (!bx) return;
      var f = [].filter.call(bx.querySelectorAll('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; }); if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === a || document.activeElement === bx)) { ev.preventDefault(); z.focus(); }
      else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
    });
    function focusTopBox() { setTimeout(function () { var o = [sheet, drw, lb, lst].filter(isOpen)[0], bx = o && o.querySelector('.box'); if (bx) { bx.setAttribute('tabindex', '-1'); bx.focus({ preventScroll: true }); } }, 30); }
    // opener: the element that opened the overlay (focus returns to it). Moving inside an open quick view (same-page card, another kind) never replaces it;
    // a quick view opened over «كل المنتجات» / «قائمتي» is a second layer with its own opener (the row), the first layer keeps the toolbar button.
    function opened(opener, over, reopen) {
      untoast();
      if (!reopen) { if (over) OVERFOCUS = opener || document.activeElement; else if (!LAYERS) BASEFOCUS = opener || document.activeElement; }
      LAYERS = Math.max(LAYERS, over ? 2 : 1); document.documentElement.style.overflow = 'hidden'; setInert(true); focusTopBox();
      try { while (HIST < LAYERS) { history.pushState({ hkm: HIST + 1 }, ''); HIST++; } } catch (x) {}
    }
    function restoreFocus(el, fallback) { try { if (el && el.focus && document.documentElement.contains(el)) el.focus({ preventScroll: true }); else if (fallback) fallback.focus({ preventScroll: true }); } catch (x) {} }
    function closeSheetOnly(fromPop) {   // the quick view on top of a list closes; the list stays (scroll position and search kept)
      if (!RM) { sheet.classList.add('closing'); setTimeout(function () { sheet.classList.remove('closing'); sheet.classList.remove('over'); }, 200); } else sheet.classList.remove('over');
      sheet.classList.remove('open'); sheet.__over = false; untoast(); LAYERS = 1; setInert(true);
      var under = [drw, lst, lb].filter(isOpen)[0]; restoreFocus(OVERFOCUS, under && under.querySelector('.box')); OVERFOCUS = null;
      if (!fromPop && HIST > 1) { HIST--; SKIPPOP++; try { history.back(); } catch (x) { SKIPPOP--; } }
    }
    function closeTop() { if (sheet.classList.contains('open') && sheet.__over) closeSheetOnly(); else closeAll(); }
    function closeAll(fromPop) {
      var was = anyOpen(); if (isOpen(drw)) drw.__y = drw.querySelector('.bd').scrollTop; [sheet, drw, lst].forEach(function (o) { if (o.classList.contains('open') && !RM) { o.classList.add('closing'); setTimeout(function () { o.classList.remove('closing'); }, 200); } });
      sheet.classList.remove('open'); sheet.__over = false; drw.classList.remove('open'); lb.classList.remove('open'); lst.classList.remove('open'); untoast(); [].forEach.call(document.querySelectorAll('.hkm-hs.hl,.hkm-it.hl'), function (e) { e.classList.remove('hl'); });
      if (was) { document.documentElement.style.overflow = ''; setInert(false); if (!wide()) fnav.classList.toggle('show', LISTIN && !STARTVIS); restoreFocus(BASEFOCUS); }
      LAYERS = 0; BASEFOCUS = OVERFOCUS = null;
      if (HIST) { var n = HIST; HIST = 0; SKIPPOP++; try { history.go(-n); } catch (x) { SKIPPOP--; } }
    }
    window.addEventListener('popstate', function () {
      if (SKIPPOP) { SKIPPOP--; return; }
      if (HIST) HIST--;
      if (!anyOpen()) return;
      if (HIST >= 1 && sheet.classList.contains('open') && sheet.__over) closeSheetOnly(true); else closeAll(true);
    });
    [sheet, drw, lb].forEach(function (o) { o.querySelector('.hkm-bg').addEventListener('click', function () { if (o === sheet) closeTop(); else closeAll(); }); });
    drw.querySelector('.hkm-x').onclick = function () { closeAll(); }; lb.querySelector('[data-z="x"]').onclick = function () { closeAll(); };

    /* ---------- price stamps: live price laid over each printed roundel (print is ~9 px on a phone) ---------- */
    var PWO = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { e.target.style.setProperty('--pw', e.target.clientWidth + 'px'); fitHits(e.target); }); }) : null;
    // every hotspot gets a tap area of at least 44x44 CSS px: the box is grown symmetrically (kept inside the page) through the --hx-* extents of its :after;
    // where two grown areas would overlap, the overlap is split down the middle, and a hotspot never takes over another one's visible box
    var MINHIT = 44;
    function fitHits(d) {
      var W = d.clientWidth, H = d.clientHeight; if (!W || !H) return;
      function grow(lo, hi, max) { var need = Math.max(0, MINHIT - (hi - lo)) / 2, a = lo - need, b = hi + need; if (a < 0) { b = Math.min(max, b - a); a = 0; } if (b > max) { a = Math.max(0, a - (b - max)); b = max; } return [a, b]; }
      var as = [].slice.call(d.querySelectorAll('.hkm-hs')), R = as.map(function (a) {
        var l = a.offsetLeft, t = a.offsetTop, r = l + a.offsetWidth, b = t + a.offsetHeight, gx = grow(l, r, W), gy = grow(t, b, H);
        return { l: l, t: t, r: r, b: b, L: gx[0], R: gx[1], T: gy[0], B: gy[1] };
      });
      for (var pass = 0; pass < 2; pass++) for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
        var a = R[i], b = R[j], ox = Math.min(a.R, b.R) - Math.max(a.L, b.L), oy = Math.min(a.B, b.B) - Math.max(a.T, b.T);
        if (ox <= 0 || oy <= 0) continue;
        var u, v, mid;
        if (oy <= ox) { u = a.t + a.b <= b.t + b.b ? a : b; v = u === a ? b : a; mid = (v.T + u.B) / 2; u.B = Math.min(Math.max(mid, u.b), Math.max(v.t, u.b)); v.T = Math.max(Math.min(mid, v.t), Math.min(u.b, v.t)); }
        else { u = a.l + a.r <= b.l + b.r ? a : b; v = u === a ? b : a; mid = (v.L + u.R) / 2; u.R = Math.min(Math.max(mid, u.r), Math.max(v.l, u.r)); v.L = Math.max(Math.min(mid, v.l), Math.min(u.r, v.l)); }
      }
      R.forEach(function (q, k) {   // a hotspot that lost room on one side to a neighbour takes it back on its free side (e.g. the first and last of six stacked rows), never into another hotspot
        var need = MINHIT - (q.B - q.T), cy = q.t + q.b, cx = q.l + q.r;
        if (need > 0.5) {
          var up = 0, dn = H; R.forEach(function (o, m) { if (m === k || o.R <= q.L + 1.5 || o.L >= q.R - 1.5) return; if (o.t + o.b < cy) up = Math.max(up, Math.min(o.B, q.t)); else dn = Math.min(dn, Math.max(o.T, q.b)); });
          var t = Math.max(up, q.T - need); need -= q.T - t; q.T = t; q.B = Math.min(dn, q.B + Math.max(0, need));
        }
        need = MINHIT - (q.R - q.L);
        if (need > 0.5) {
          var lf = 0, rt = W; R.forEach(function (o, m) { if (m === k || o.B <= q.T + 1.5 || o.T >= q.B - 1.5) return; if (o.l + o.r < cx) lf = Math.max(lf, Math.min(o.R, q.l)); else rt = Math.min(rt, Math.max(o.L, q.r)); });
          var l = Math.max(lf, q.L - need); need -= q.L - l; q.L = l; q.R = Math.min(rt, q.R + Math.max(0, need));
        }
      });
      as.forEach(function (a, k) { var q = R[k], st = a.style; st.setProperty('--hx-l', Math.max(0, q.l - q.L).toFixed(1) + 'px'); st.setProperty('--hx-r', Math.max(0, q.R - q.r).toFixed(1) + 'px'); st.setProperty('--hx-t', Math.max(0, q.t - q.T).toFixed(1) + 'px'); st.setProperty('--hx-b', Math.max(0, q.B - q.b).toFixed(1) + 'px'); });
    }
    // WCAG contrast: white ink if it reaches 4.5:1 on the printed fill, else dark ink; if neither does (hot pink), the fill is darkened a touch until white does
    function lumOf(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
    function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    function crOf(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
    function hex3(x) { var m = /^#?([0-9a-f]{6})$/i.exec(String(x || '')); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4), 16)] : [209, 20, 111]; }
    function stampInk(bgHex) {
      var c = hex3(bgHex), Lb = lumOf(c), dark = c[1] > c[0] && c[1] > c[2] ? [10, 63, 32] : [43, 26, 34], Ld = lumOf(dark);
      if (c[0] > 200 && c[1] < 130 && c[2] > 100) return { bg: [226, 19, 131], fg: [255, 255, 255], dark: false };   // every printed pink (hot or light) gets the same fuchsia disc with white price
      if (crOf(1, Lb) >= 4.5) return { bg: c, fg: [255, 255, 255], dark: false };
      if (crOf(Ld, Lb) >= 4.5) return { bg: c, fg: dark, dark: true };
      for (var k = 0.97; k > 0.4; k -= 0.02) { var d = [c[0] * k, c[1] * k, c[2] * k].map(Math.round); if (crOf(1, lumOf(d)) >= 4.5) return { bg: d, fg: [255, 255, 255], dark: false }; }
      return { bg: c, fg: [255, 255, 255], dark: false };
    }
    function rgbs(c) { return 'rgb(' + c.join(',') + ')'; }
    function paintStamp(b, h, pr) {
      if (pr.now == null || isNaN(pr.now)) return;
      var off = pr.old && pr.old > pr.now ? Math.round((1 - pr.now / pr.old) * 100) : 0;
      b.style.setProperty('--k', Math.min(1, 2.1 / (sar(pr.now).length * 0.5 + 0.84)).toFixed(3));   // long prices (1,499) shrink so they stay inside the circle
      b.innerHTML = (off ? '<del aria-hidden="true"><bdi>' + sar(pr.old) + '</bdi></del>' : '') + '<span class="n" aria-hidden="true"><bdi>' + sar(pr.now) + '</bdi><i class="hkm-sar"></i></span>' + (pr.branches ? '<span class="b" aria-hidden="true">' + (pr.oos ? 'نفد أونلاين' : 'بالفروع') + '</span>' : '');
      b.setAttribute('aria-label', h.title + '، السعر ' + sar(pr.now) + ' ريال' + (off ? ' بدل ' + sar(pr.old) + '، وفّر ' + off + '%' : '') + (pr.branches ? (pr.oos ? '، غير متوفر أونلاين حالياً' : '، متوفر في الفروع فقط') : ''));
    }
    function addStamp(d, h, view) {
      var c = h.price_circle, b = el('button', 'hkm-stamp'); b.type = 'button'; b.setAttribute('data-stamp', h.id); b.setAttribute('aria-haspopup', 'dialog');
      var ink = stampInk(h.price_bg || '#d1146f'); if (ink.dark) b.classList.add('dk');
      b.style.cssText = 'left:' + c[0] + '%;top:' + c[1] + '%;--d:' + (c[2] * 1.015 / 100).toFixed(4) + ';background:' + rgbs(ink.bg) + ';color:' + rgbs(ink.fg);
      paintStamp(b, h, priceOf(h, null));
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, view, b); });
      if (!touch) { b.addEventListener('mouseenter', function () { tipShow(h, b); }); b.addEventListener('mouseleave', tipHide); }
      d.appendChild(b);
      whenVisible(b, function () { live(h).then(function (p) { if (p) paintStamp(b, h, priceOf(h, p)); }); });   // the store's current price replaces the printed one
    }

    function goal(h, n, slot) { closeAll(); var here = !!flip && wide() && spread(flip.getCurrentPageIndex()).indexOf(h.target) > -1; go(h.target); if (here) spot(h.target); track('magazine_goal_click', { magazine_page: n, target_page: h.target, creative_slot: slot }); }   // page 5: a goal line (printed hotspot or chip) jumps to the page of its products
    var spotT = null;
    function spot(p) {   // desktop: the goal's page is already open, so nothing would move: outline that page and light up its cards in the side panel
      var side = desk.querySelector('.hkm-side'), art = bookEl.querySelector('.hkm-page[data-page="' + p + '"]');
      var cards = [].filter.call(side.querySelectorAll('.hkm-it'), function (c) { var h = HBY[c.getAttribute('data-h')]; return h && h.page === p; });
      var off = function () { [].forEach.call(desk.querySelectorAll('.hkm-here'), function (e) { e.classList.remove('hkm-here'); }); };
      clearTimeout(spotT); off(); void bookEl.offsetWidth;   // a second click restarts the animation
      [art].concat(cards).forEach(function (e) { if (e) e.classList.add('hkm-here'); });
      side.scrollTop = 0; side.querySelector('.hkm-items').scrollLeft = 0;
      spotT = setTimeout(off, 1600);
    }
    function pageNode(n, view, w) {
      var d = el('div', 'hkm-page'); d.setAttribute('data-page', n);
      var im = el('img'); im.src = sized(srcs[n - 1], w); im.alt = 'صفحة ' + n + ' من مجلة الحكمة';
      // R4: the hidden twin (the phone list on desktop, never shown) stays lazy; the flip book loads the cover now and its neighbours when show() asks for them
      im.loading = view === 'zoom' ? 'eager' : view === 'flip' ? (n === 1 ? 'eager' : 'lazy') : (n <= 2 && !wide()) ? 'eager' : 'lazy';
      if (n === 1 && (view === 'flip' || (view === 'list' && !wide()))) try { im.fetchPriority = 'high'; } catch (x) {} im.decoding = 'async'; im.draggable = false;
      if (view !== 'zoom' && /media\.zid\.store/.test(media(srcs[n - 1]))) {   // srcset sized to the displayed width (same list as the <link rel=preload> in index.html, so the preloaded cover is the one used)
        im.srcset = SRCW.map(function (x) { return sized(srcs[n - 1], x) + ' ' + x + 'w'; }).join(', ');
        im.sizes = view === 'flip' ? (pw || 504) + 'px' : '(max-width: 600px) calc(100vw - 32px), 600px';
      }
      im.width = w; im.height = Math.round(w * R); d.appendChild(im);
      if (view !== 'zoom') {   // tap/click the page itself (not a product) to zoom; on the flip book a drag turns the page instead
        var sx = 0, sy = 0;
        im.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
        im.addEventListener('click', function (e) { if (Math.abs(e.clientX - sx) < 6 && Math.abs(e.clientY - sy) < 6) openZoom(n); });
      }
      (byPage[n] || []).forEach(function (h) {
        var b = h.box, a = el('a', 'hkm-hs hkm-k-' + h.kind + (h.avail === 'branches' ? ' hkm-k-br' : '') + (h.dot ? ' d-' + h.dot : '') + (h.kind === 'product' && h.price_circle ? ' has-stamp' : ''));   /* has-stamp: the price stamp is the tap affordance, no "+" dot */ a.setAttribute('data-h', h.id);
        a.style.cssText = 'left:' + b[0] + '%;top:' + b[1] + '%;width:' + (b[2] - b[0]) + '%;height:' + (b[3] - b[1]) + '%';
        a.setAttribute('aria-label', h.kind === 'goto' ? 'انتقل إلى صفحة ' + h.target : h.title + (h.price ? ' - ' + sar(h.price) + ' ريال' : ''));
        var dotEl = el('span', 'hkm-dot', h.kind === 'goto' ? I.l : h.kind === 'app' ? lu('<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>', 18, 2) : lu(LU.plus, 20, 3));
        if (h.kind === 'product' && h.dot_at && b[2] > b[0] && b[3] > b[1]) { dotEl.style.left = 'calc(' + ((h.dot_at[0] - b[0]) / (b[2] - b[0]) * 100).toFixed(2) + '% - 12px)'; dotEl.style.top = 'calc(' + ((h.dot_at[1] - b[1]) / (b[3] - b[1]) * 100).toFixed(2) + '% - 12px)'; dotEl.style.right = dotEl.style.bottom = 'auto'; }   // data picks the spot: a bottom corner, nudged off printed labels and away from the price stamps
        a.appendChild(dotEl);
        if (h.kind === 'product') {
          a.href = h.url; a.setAttribute('aria-haspopup', 'dialog');
          if (!touch) { a.addEventListener('mouseenter', function () { tipShow(h, a); }); a.addEventListener('mouseleave', tipHide); a.addEventListener('focus', function () { tipShow(h, a); }); a.addEventListener('blur', tipHide); }
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openSheet(h, view, a); });
          a.addEventListener('mouseenter', function () { hl(h.id, true); }); a.addEventListener('mouseleave', function () { hl(h.id, false); });
        } else if (h.kind === 'goto') {
          a.href = '#p=' + h.target;
          a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); goal(h, n, 'hotspot'); });
        } else if (h.kind === 'app') {
          a.href = data.app; a.addEventListener('click', function (ev) { ev.stopPropagation(); track('magazine_app_click', { magazine_page: n }); });
        }
        d.appendChild(a);
      });
      (byPage[n] || []).forEach(function (h) { if (h.kind === 'product' && h.price_circle) addStamp(d, h, view); });
      if (PWO) PWO.observe(d); else d.style.setProperty('--pw', w + 'px');
      return d;
    }

    /* -------- mobile / narrow -------- */
    var SEC = data.sections || {}, SECS = data.sections_short || {};
    var list = el('div', 'hkm-list'), chips = el('div', 'hkm-chips');
    /* R4: the phone list is built only when a narrow screen needs it (on desktop it is never shown: ~0.6 s of main-thread work saved at 4x CPU) */
    var listBuilt = false;
    function ensureList() {
      if (listBuilt) return; listBuilt = true;
    for (var c = 1; c <= N; c++) { (function (p) { var b = el('button', 'hkm-chip2', '<img src="' + esc(sized(srcs[p - 1], 120)) + '" alt="" loading="lazy"><span>' + p + '</span>' + (SECS[p] ? '<em>' + esc(SECS[p]) + '</em>' : '')); b.type = 'button'; b.setAttribute('aria-label', 'صفحة ' + p + (SEC[p] ? ' – ' + SEC[p] : '')); b.onclick = function () { go(p); }; chips.appendChild(b); })(c); }
      list.appendChild(chips);
      for (var n = 1; n <= N; n++) {
        var pg = el('article', 'hkm-pg'); pg.id = 'hkm-p' + n; pg.appendChild(pageNode(n, 'list', 900));
        if (n === 1 && N > 1) { var go1 = el('button', 'hkm-start', 'ابدأ التسوّق ' + I.l); go1.type = 'button'; go1.onclick = function () { track('magazine_start_click', {}); go(2); }; pg.appendChild(go1); }
        var its = (byPage[n] || []).filter(function (h) { return h.kind === 'product'; });
        if (its.length) {
          var shop = el('div', 'hkm-shop', '<h3>منتجات الصفحة (' + its.length + ')</h3>'), wrap = el('div', 'hkm-items');
          its.forEach(function (h) { wrap.appendChild(item(h, 'page_' + h.page + '_strip')); });
          shop.appendChild(wrap); pg.appendChild(shop);
        }
        var gl = (byPage[n] || []).filter(function (h) { return h.kind === 'goto'; });
        if (gl.length) {   // R4: the printed goal lines are 19-24 px tall on a phone; the same six jumps as 44 px+ chips under the page
          var gw = el('div', 'hkm-goals', '<h3>اختر هدفك وروح لمنتجاته</h3>'), gx = el('div', 'gl');
          gl.forEach(function (h, i) { var tp = h.target, bt = el('button', 'gc', '<b>' + (i + 1) + '</b><span>' + esc(h.title) + '</span><em>' + (SECS[tp] ? esc(SECS[tp]) + ' · ' : '') + 'ص <bdi>' + tp + '</bdi></em>'); bt.type = 'button'; bt.onclick = function () { goal(h, h.page, 'p5_chip'); }; gx.appendChild(bt); });
          gw.appendChild(gx); pg.appendChild(gw);
        }
        list.appendChild(pg);
      }
      list.appendChild(el('p', 'hkm-note', esc(data.note) + ' · اضغط على الصفحة للتكبير' + (ON_STORE ? ' · السعر النهائي في السلة' : ' · السعر المعتمد هو سعر المتجر وقت الطلب')));
      watchList();
    }
    var fnav = el('nav', 'hkm-fnav', '<button type="button" aria-label="الصفحة السابقة">' + I.r + '</button><span aria-live="polite">صفحة 1 من ' + N + '</span><button type="button" aria-label="الصفحة التالية">' + I.l + '</button>'); fnav.setAttribute('aria-label', 'تصفّح الصفحات');
    document.body.appendChild(fnav);
    var curList = 1, userMoved = false, hashT = null, PGI = root.querySelector('.hkm-pgi'), SK = 'hkm_last_' + (data.id || 'ed');
    function parseHash(h) { var m = /^#(?:p=?|hkm-p)(\d+)$/.exec(h || ''); var n = m ? +m[1] : 0; return n >= 1 && n <= N ? n : 0; }
    var INITO = parseOffer(location.hash), INITP = INITO ? HBY[INITO].page : parseHash(location.hash), HASHLOCK = !!INITO || INITP > 1;   // a deep link is pending: leave the URL alone until we have gone there
    if (!INITP) { try { var nv = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; if (nv && nv.type === 'back_forward') { INITP = +sessionStorage.getItem(SK) || 0; HASHLOCK = INITP > 1; } } catch (x) {} }   // back from the store (no bfcache): reopen the last page read
    try { if (history.state && history.state.hkm) history.replaceState(null, ''); } catch (x) {}
    function syncHash(p, now) {   // keep «#p=N» in the address bar (replaceState: no history entries) so back / reload / share return to the page being read
      if (HASHLOCK || anyOpen()) return; clearTimeout(hashT);
      var run = function () { try { var h = p > 1 ? '#p=' + p : ''; if (h !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + h); } catch (x) {} try { sessionStorage.setItem(SK, String(p)); } catch (x) {} };
      if (now) run(); else hashT = setTimeout(run, 180);
    }
    function barH() { var a = root.querySelector('.hkm-acts'); return wide() || !a ? 0 : a.offsetHeight; }
    function curFromScroll() {   // the page under a line just below the sticky bar
      var probe = (parseFloat(root.style.getPropertyValue('--hkm-top')) || 0) + barH() + 110, cur = 1;
      [].forEach.call(list.querySelectorAll('.hkm-pg'), function (a, i) { if (a.getBoundingClientRect().top <= probe) cur = i + 1; });
      return cur;
    }
    function updateCur(p) {
      if (wide() || anyOpen()) return; p = p || curFromScroll();
      if (PGI && PGI.__p === p) return;
      curList = p; if (PGI) { PGI.__p = p; PGI.innerHTML = 'ص <bdi dir="ltr">' + p + '/' + N + '</bdi>'; }
      fnav.children[1].textContent = 'صفحة ' + p + ' من ' + N + (SEC[p] ? ' · ' + SEC[p] : ''); [].forEach.call(chips.children, function (b, i) { b.classList.toggle('on', i + 1 === p); });
      syncHash(p);
    }
    function readingPage() { return flip && wide() ? spread(flip.getCurrentPageIndex())[0] : curList; }
    ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { userMoved = true; }, { passive: true, capture: true }); });
    var scRaf = 0, lastSt = 0;
    window.addEventListener('scroll', function () { if (scRaf || wide()) return; scRaf = requestAnimationFrame(function () { scRaf = 0; var n = Date.now(); if (n - lastSt > 400) { lastSt = n; stickyTop(); } updateCur(); }); }, { passive: true });
    fnav.children[0].onclick = function () { go(Math.max(1, curList - 1)); };
    fnav.children[2].onclick = function () { go(Math.min(N, curList + 1)); };

    /* -------- desktop -------- */
    var desk = el('div', 'hkm-desk');
    desk.innerHTML = '<div class="hkm-dwrap"><div><div class="hkm-stage"><button type="button" class="hkm-arrow prev" aria-label="الصفحة السابقة">' + I.r + '</button><div class="hkm-book"></div><button type="button" class="hkm-arrow next" aria-label="الصفحة التالية">' + I.l + '</button><span class="hkm-pno" aria-live="polite"></span></div><div class="hkm-thumbs"></div></div>' +
      '<aside class="hkm-side"><h3></h3><p></p><div class="hkm-items"></div></aside></div><p class="hkm-note">' + esc(data.note) + ' · قلّب بالأسهم أو اسحب طرف الصفحة' + (ON_STORE ? ' · السعر النهائي في السلة' : ' · السعر المعتمد هو سعر المتجر وقت الطلب') + '</p>';
    var thumbs = desk.querySelector('.hkm-thumbs');
    for (var t = 1; t <= N; t++) { (function (p) { var b = el('button', 'hkm-th'); b.type = 'button'; b.setAttribute('aria-label', 'اذهب إلى صفحة ' + p); b.innerHTML = '<img src="' + esc(sized(srcs[p - 1], 120)) + '" alt="" width="40" height="55">'; b.onclick = function () { go(p); }; thumbs.appendChild(b); })(t); }

    if (wide()) desk.querySelector('.hkm-stage').style.height = (Math.max(480, Math.min(window.innerHeight - 210, 1000)) + 20) + 'px';   // provisional height before the first layout, so measuring does not paint a short stage; refined right after
    root.appendChild(desk); root.appendChild(list);
    box.innerHTML = ''; box.appendChild(root);

    function bottomBar() { try { var y = innerHeight - 4, els = document.elementsFromPoint(innerWidth / 2, y), h = 0; els.forEach(function (e) { if (e.closest && e.closest('.hkm-fnav,.hkm-toast,.hkm-sheet,.hkm-drw,.hkm-lb')) return; for (var n = e; n && n !== document.body; n = n.parentElement) { var cs = getComputedStyle(n); if (cs.position === 'fixed' || cs.position === 'sticky') { var r = n.getBoundingClientRect(); if (r.bottom >= innerHeight - 2 && r.height < innerHeight / 3) h = Math.max(h, innerHeight - r.top); break; } } }); document.documentElement.style.setProperty('--hkm-bb', h + 'px'); } catch (x) {} }
    function stickyTop() {
      var top = 0, vw = window.innerWidth;
      // any element pinned to the top edge across most of the width (the store's header, announcement bar...), whatever its class name
      [].forEach.call(document.elementsFromPoint ? document.elementsFromPoint(vw / 2, 2).concat(document.elementsFromPoint(vw / 2, 40), document.elementsFromPoint(vw / 2, 90)) : [], function (h) {
        for (var e = h; e && e !== document.body; e = e.parentElement) {
          if (root.contains(e) || /hkm-/.test(e.className)) return;
          var cs = getComputedStyle(e);
          if (cs.position === 'fixed' || cs.position === 'sticky') {
            var r = e.getBoundingClientRect();
            if (r.top <= 1 && r.width > vw * 0.6 && r.height < window.innerHeight / 2 && r.bottom > top) top = r.bottom;
            return;
          }
        }
      });
      root.style.setProperty('--hkm-top', Math.round(top) + 'px'); return Math.round(top);
    }

    var seen = {}, OFFERLINK = false, HINTING = false;   // OFFERLINK: a «#o=» link is being shown, no first-visit hint over its highlight
    // R6: the first-visit hint sits INSIDE the page art (the art holds no HTML buttons, so it can never cover a «تسوّق» one), on the part on screen and clear of the price stamps
    function hint(p) {
      var art = list.querySelector('.hkm-page[data-page="' + p + '"]'); if (!art || anyOpen() || wide()) return;
      var text = window.innerWidth <= 360 ? 'اضغط على السعر لتفاصيل المنتج' : 'اضغط على سعر أي منتج لتشوف تفاصيله وتحفظه';
      var n = el('div', 'hkm-hint', text); art.appendChild(n);
      var r = art.getBoundingClientRect(), nr = n.getBoundingClientRect(), hh = nr.height;
      var from = Math.max(8, stickyTop() + barH() + 8 - r.top), to = Math.min(r.height, window.innerHeight - 80 - r.top) - 8;   // 80: the floating page bar
      if (to - from < hh) { n.remove(); return; }   // too little of the page in view: try again at the next page that comes in
      var stamps = [].map.call(art.querySelectorAll('.hkm-stamp'), function (x) { return x.getBoundingClientRect(); }), y;
      for (y = to - hh; y >= from; y -= 6) if (!stamps.some(function (q) { return q.top - r.top < y + hh + 4 && q.bottom - r.top > y - 4 && q.left < nr.right && q.right > nr.left; })) break;
      n.style.top = Math.round(y < from ? to - hh : y) + 'px';
      try { localStorage.setItem('hkm_hint', '1'); } catch (x) {}
      LIVE_RGN.textContent = text;
      var gone = function () { n.remove(); window.removeEventListener('scroll', gone); window.removeEventListener('touchstart', gone); };
      setTimeout(gone, 3500);
      setTimeout(function () { window.addEventListener('scroll', gone, { passive: true, once: true }); window.addEventListener('touchstart', gone, { passive: true, once: true }); }, 700);
    }
    function pulse(node) {   // R4: once, the 3 stamps (or, on a page without prices, dots) nearest the middle of the screen, staggered
      if (RM) return;
      var c = [].slice.call(node.querySelectorAll('.hkm-stamp')); if (!c.length) c = [].slice.call(node.querySelectorAll('.hkm-hs:not(.has-stamp) .hkm-dot'));
      var my = window.innerHeight / 2, mx = window.innerWidth / 2;
      c.map(function (e) { var r = e.getBoundingClientRect(); return { e: e, d: Math.abs(r.top + r.height / 2 - my) + Math.abs(r.left + r.width / 2 - mx) * .3 }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3).forEach(function (x, i) { x.e.style.setProperty('--dl', (0.5 + i * 0.12).toFixed(2) + 's'); x.e.classList.add('pls'); });
    }
    function seenPage(p, v) {
      [].forEach.call(root.querySelectorAll('.hkm-page[data-page="' + p + '"]'), function (x) { x.classList.add('hkm-seen'); if (!seen[p]) { x.classList.add('hkm-pulse'); if (x.offsetParent) pulse(x); } });   // one ring pulse on a few stamps the first time a page is seen
      try { if (!HINTING && !wide() && !OFFERLINK && !localStorage.getItem('hkm_hint') && (byPage[p] || []).some(function (h) { return h.kind === 'product'; })) { HINTING = true; setTimeout(function () { HINTING = false; hint(p); }, 900); } } catch (x) {}   // first-visit hint: gone after 3.5 s or at the first scroll / tap
      if (seen[p]) return; seen[p] = 1; track('magazine_page_view', { magazine_page: p, magazine_view: v });
    }
    var io = null;
    function watchList() {   // page-view / current-page observers for the phone list (called when the list is built)
      if (!io) return;
      [].forEach.call(list.querySelectorAll('.hkm-pg'), function (x) { io.observe(x); });
      var stb = list.querySelector('.hkm-start'); if (stb) new IntersectionObserver(function (es) { STARTVIS = es[0].isIntersecting; if (!anyOpen()) fnav.classList.toggle('show', LISTIN && !STARTVIS && !wide()); }).observe(stb);
    }
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = +e.target.id.replace('hkm-p', ''); updateCur(); if (!anyOpen() && !wide()) fnav.classList.toggle('show', LISTIN && !STARTVIS && curList >= 2); seenPage(p, 'list'); } }); }, { threshold: 0.45 });
      new IntersectionObserver(function (es) { LISTIN = es[0].isIntersecting; if (!anyOpen()) fnav.classList.toggle('show', LISTIN && !STARTVIS && curList >= 2 && !wide()); }, { rootMargin: '-140px 0px -45% 0px' }).observe(list);
    }

    if (!wide()) ensureList();
    var flip = null, bookEl = desk.querySelector('.hkm-book'), pw = 0, DIMS = null;
    function wide() { return window.matchMedia('(min-width: 900px)').matches; }
    function spread(idx) { var left = N - idx, ps = [left - 1, left].filter(function (p) { return p >= 1 && p <= N; }); if (idx === N - 1) ps = [1]; if (idx === 0) ps = [N]; return ps; }
    // R4: the book's size is decided once, at mount, from the room under the header; the stage gets its final height right away, so StPageFlip loading later moves nothing
    function deskDims() {
      var stage = desk.querySelector('.hkm-stage'), top = stickyTop(), bar = root.querySelector('.hkm-bar'), thumbsH = 12 + 59;
      var rt = root.getBoundingClientRect().top + window.pageYOffset, start = Math.min(rt, top + 10);   // on the store the page is scrolled to the magazine (go() does it), so its top sits under the sticky header
      var avail = stage.clientWidth - 108, h = Math.max(480, Math.min(window.innerHeight - start - (bar.offsetHeight + 8) - thumbsH - 20 - 4, 1000)), w = Math.round(h / R);
      if (w * 2 > avail) { w = Math.floor(avail / 2); h = Math.round(w * R); }
      return { w: w, h: h };
    }
    function paintSide(ps) {
      var side = desk.querySelector('.hkm-side'), wrap = side.querySelector('.hkm-items'), pr = [];
      ps.forEach(function (p) { (byPage[p] || []).forEach(function (h) { if (h.kind === 'product') pr.push(h); }); });
      var cover = ps.length === 1 && ps[0] === 1 && isLive;
      if (cover) {   // cover: the four biggest savings in the magazine (by % off), tappable cards
        var off = function (h) { var q = priceOf(h, null); return q.old && q.now && q.old > q.now ? 1 - q.now / q.old : 0; };
        var top4 = allProducts.slice().sort(function (a, b) { return off(b) - off(a); }).slice(0, 4);
        side.querySelector('h3').textContent = 'أكبر الخصومات'; side.querySelector('p').textContent = 'اضغط على أي منتج لتفاصيله · قلّب لتشوف باقي العروض'; side.querySelector('p').style.display = '';
        wrap.innerHTML = ''; top4.forEach(function (h) { wrap.appendChild(item(h, 'cover_top_offers')); }); return;
      }
      side.querySelector('h3').textContent = pr.length ? 'في ' + (ps.length > 1 ? 'هاتين الصفحتين' : 'هذه الصفحة') + ' (' + pr.length + ')' : 'تصفّح الصفحات';
      side.querySelector('p').textContent = 'مرّر الماوس على المنتج لتشوف مكانه · اضغط على الصفحة للتكبير'; side.querySelector('p').style.display = pr.length ? '' : 'none';
      wrap.innerHTML = ''; pr.forEach(function (h) { wrap.appendChild(item(h, 'spread_panel')); });
      if (!pr.length) wrap.innerHTML = '<p style="color:' + C.mute + ';font-size:13px;margin:0">قلّب الصفحات لتظهر منتجاتها هنا، أو افتح «كل المنتجات».</p>';
    }
    function show(idx) {
      var ps = spread(idx);
      bookEl.style.transform = idx === N - 1 ? 'translateX(' + (pw / 2) + 'px)' : idx === 0 ? 'translateX(' + (-pw / 2) + 'px)' : 'none';
      desk.querySelector('.prev').disabled = idx >= N - 1; desk.querySelector('.next').disabled = idx <= 0;
      desk.querySelector('.hkm-pno').textContent = (ps.length > 1 ? 'صفحة ' + ps[0] + '–' + ps[1] : 'صفحة ' + ps[0]) + ' من ' + N;
      [].forEach.call(thumbs.children, function (b, i) { b.classList.toggle('on', ps.indexOf(i + 1) > -1); });
      paintSide(ps);
      ps.forEach(function (p) { seenPage(p, 'flip'); }); syncHash(ps[0]);
      var nx = Math.max.apply(null, ps);   // R4: this spread and the NEXT one only; everything else stays lazy
      ps.concat([nx + 1, nx + 2]).forEach(function (p) {
        var im = bookEl.querySelector('.hkm-page[data-page="' + p + '"]>img'); if (im && im.loading === 'lazy') im.loading = 'eager';
      });
    }
    var pendingGo = 0;
    function go(p, instant) {
      if (wide() && !flip) { pendingGo = p; return; }
      if (flip && wide()) { var i = Math.max(0, Math.min(N - 1, N - p)); HASHLOCK = false; flip.turnToPage(i); show(flip.getCurrentPageIndex()); window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - stickyTop() - 10, behavior: RM || instant ? 'auto' : 'smooth' }); }
      else { var tEl = document.getElementById('hkm-p' + p); if (tEl) { stickyTop(); tEl.scrollIntoView({ behavior: RM || instant ? 'auto' : 'smooth', block: 'start', inline: 'nearest' }); } }
    }
    function buildFlip() {
      if (flip || !wide() || !window.St) return;
      var dm = DIMS || deskDims(), w = dm.w, h = dm.h;
      pw = w;
      for (var i = N; i >= 1; i--) { var pn = pageNode(i, 'flip', 1600); pn.setAttribute('data-density', (i === 1 || i === N) ? 'hard' : 'soft'); bookEl.appendChild(pn); }
      flip = new St.PageFlip(bookEl, { width: w, height: h, size: 'fixed', showCover: true, mobileScrollSupport: false, maxShadowOpacity: 0.3, usePortrait: false, startPage: N - 1, clickEventForward: true, disableFlipByClick: true, flippingTime: RM ? 1 : 420 });
      flip.loadFromHTML(bookEl.querySelectorAll('.hkm-page'));
      flip.on('flip', function (e) { show(e.data); });
      show(N - 1);
      if (pendingGo) { var pg0 = pendingGo; pendingGo = 0; setTimeout(function () { go(pg0); }, 50); }
      desk.querySelector('.next').onclick = function () { flip.flipPrev(); };   // reading order is right-to-left
      desk.querySelector('.prev').onclick = function () { flip.flipNext(); };
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeTop(); return; }
      if (!flip || !wide() || /input|textarea/i.test((e.target || {}).tagName || '')) return;
      if (e.key === 'ArrowLeft') flip.flipPrev(); if (e.key === 'ArrowRight') flip.flipNext();
    });
    function startFlip() { if (!wide() || flip) return; (window.St ? Promise.resolve() : load(FLIP_JS)).then(buildFlip).catch(function () { desk.style.display = 'none'; list.style.display = 'block'; }); }
    if (wide()) { DIMS = deskDims(); desk.querySelector('.hkm-stage').style.height = (DIMS.h + 20) + 'px'; desk.style.setProperty('--hkm-sh', (DIMS.h + 20 + 71) + 'px'); paintSide([1]); }   // reserve the stage and fill the cover panel before the flip library arrives
    startFlip(); window.addEventListener('resize', function () { if (!wide()) ensureList(); startFlip(); if (lb.classList.contains('open')) lbSize(); });
    setTimeout(stickyTop, 300); setTimeout(stickyTop, 2000); setTimeout(bottomBar, 400); setTimeout(bottomBar, 2200); window.addEventListener('resize', bottomBar);

    root.querySelector('[data-a="share"]').onclick = function () {
      var p = readingPage(), url = location.origin + location.pathname + '?utm_source=share&utm_medium=magazine_share&utm_campaign=magazine_' + ((ED && ED.id) || 'edition') + (p > 1 ? '#p=' + p : '');
      track('magazine_share', { magazine_page: p });
      if (navigator.share) { navigator.share({ title: 'مجلة الحكمة - ' + data.name, url: url }).catch(function () {}); return; }
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('<span>تم نسخ رابط الصفحة ' + p + '</span>'); }).catch(function () { window.prompt('انسخ الرابط', url); });
    };
    var fb = root.querySelector('[data-a="full"]');
    if (!document.documentElement.requestFullscreen) fb.style.display = 'none';
    fb.onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); };
    var storeLink = !ON_STORE && document.querySelector('header.top a'); if (storeLink) { storeLink.href = utm(storeLink.href, 'header'); storeLink.addEventListener('click', function () { track('magazine_store_click', { magazine_page: readingPage() }, true); }); }
    var ab = root.querySelector('[data-a="all"]'); if (ab) ab.onclick = openDrawer;
    root.querySelector('[data-a="list"]').onclick = openList; badge();
    track('magazine_open', { magazine_view: wide() ? 'flip' : 'list', magazine_live: isLive, magazine_match: match, entry: (new URLSearchParams(location.search)).get('utm_source') || 'direct' });
    function restore(p) {   // deep link «#p=N» / «#hkm-pN», or the last page read before leaving for the store
      go(p, true);
      if (!wide()) [700, 1800].forEach(function (ms) { setTimeout(function () { if (userMoved) return; var t = document.getElementById('hkm-p' + p); if (t && Math.abs(t.getBoundingClientRect().top - (stickyTop() + barH() + 8)) > 6) go(p, true); }, ms); });   // images / fonts settle: land exactly
      setTimeout(function () { HASHLOCK = false; updateCur(); syncHash(readingPage(), true); }, 2300);
    }
    function openOffer(id) {   // «#o=<hotspot id>»: go to the offer's page, light it up, then open its quick view
      var h = HBY[id], tries = 0; if (!h || anyOpen()) return;
      HASHLOCK = OFFERLINK = true;
      (function ready() {
        if (wide() && !flip && ++tries < 60) { setTimeout(ready, 150); return; }   // the page-flip library is still loading
        go(h.page, true);
        setTimeout(function () {
          var scope = wide() ? bookEl : list, marks = [].slice.call(scope.querySelectorAll('.hkm-page [data-h="' + id + '"], .hkm-page [data-stamp="' + id + '"]'));
          var target = scope.querySelector('[data-stamp="' + id + '"]') || marks[0];
          if (target && !wide()) { var tr = target.getBoundingClientRect(); if (tr.top < stickyTop() + barH() || tr.bottom > window.innerHeight - 90) target.scrollIntoView({ block: 'center' }); }   // page top first; scroll further only if the offer is below the fold
          marks.forEach(function (m) { m.classList.add('hkm-flash'); setTimeout(function () { m.classList.remove('hkm-flash'); }, 2600); });
          setTimeout(function () {
            HASHLOCK = OFFERLINK = false;
            if (anyOpen()) return;
            var rp = readingPage(); setHash(rp > 1 ? '#p=' + rp : '');   // the entry under the quick view is the page being read: closing / back lands on it, no scroll
            openSheet(h, 'deeplink', target);
            setHash('#o=' + id);
          }, 900);
        }, 350);
      })();
    }
    window.addEventListener('hashchange', function () { var o = parseOffer(location.hash); if (o) { openOffer(o); return; } var q = parseHash(location.hash); if (q && q !== readingPage() && !anyOpen()) go(q); });
    if (INITO) openOffer(INITO); else if (INITP > 1) restore(INITP); else updateCur();
  }

  function start() {
    try {
      var box = document.querySelector('[data-hkm-magazine]') || document.querySelector('.blog-text');
      if (!box && /\/categories\/1810427(\/|$)/.test(location.pathname)) {   // the magazine category: magazine on top, products below
        var at = document.querySelector('#main-content .subTitle-detail');
        if (at) {
          var w = document.createElement('div'); w.className = 'container-fluid'; w.style.cssText = 'padding-top:8px;padding-bottom:8px';
          box = document.createElement('div'); box.setAttribute('data-hkm-magazine', '');
          var h = document.createElement('p'); h.style.cssText = 'text-align:center;margin:14px 0 0;font-weight:700;color:var(--hk-primary)';
          h.textContent = 'كل منتجات المجلة ↓';
          w.appendChild(box); w.appendChild(h); at.parentNode.insertBefore(w, at.nextSibling);
          // the two "browse the magazine" cards exist for the app only; the web already shows the magazine itself
          var hideCards = function () { [].forEach.call(document.querySelectorAll('#products-list .product-item'), function (c) { var a = c.querySelector('a[href*="/products/"]'); var u = a ? decodeURIComponent(a.getAttribute('href')) : ''; if (/MAG-BROWSE|تصفح-مجلة-الحكمة|اضغط-هنا-لتصفح-المجلة/.test(u)) { var col = c.closest('.prod-col') || c; col.style.display = 'none'; } }); };
          hideCards(); try { new MutationObserver(hideCards).observe(document.getElementById('products-list') || document.body, { childList: true, subtree: true }); } catch (x) {}
        }
      }
      if (!box || box.getAttribute('data-hkm')) return;
      box.setAttribute('data-hkm', '1'); var wv = window.innerWidth || 390; box.style.minHeight = (wv < 900 ? 3000 : 840) + 'px';   // R4: reserve the space the magazine will take (phone: the list is far taller, so the footer is never in view while it mounts)
      var imgs = [].slice.call(box.querySelectorAll('img')).map(function (i) { return i.getAttribute('src'); }).filter(Boolean);
      var durl = window.HKM_DATA_URL || BASE + 'data/current.json', pre = window.__hkmPre; window.__hkmPre = null;   // standalone index.html starts the data request in <head>; fall back to a normal fetch
      (pre ? pre.then(function (r) { return r || fetch(durl, { cache: 'no-cache' }); }) : fetch(durl, { cache: 'no-cache' })).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { mount(box, d, imgs); })
        .catch(function (e) { box.removeAttribute('data-hkm'); box.style.minHeight = ''; try { console.warn('[magazine]', e); } catch (x) {} });   // the page keeps its plain images
    } catch (e) { try { console.warn('[magazine]', e); } catch (x) {} }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
