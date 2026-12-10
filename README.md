# Elhekma shoppable magazine

Viewer and data for the shoppable magazine page on elhekmaonline.com (`/pages/magazine`).

- `dist/magazine.js` - the viewer (flip book on desktop, scrolling pages + product sheet on mobile, GA4 events via GTM `gtmDataLayer`).
- `data/current.json` - the live edition: page images (on Zid media), hotspots, offer prices, product links.
- `tools/build_edition.py` - builds `data/current.json` from `tools/offers_spec.py` and the store's product data.

The store loads it with a small loader in Zid "Edit JS" that runs only on the magazine page:

```js
/* MAGAZINE LOADER */(function(){try{if(!/\/pages\/(129131|magazine)\//.test(location.pathname+'/'))return;var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/noureldeenloutah/elhekma-magazine@main/dist/magazine.js';s.async=true;document.head.appendChild(s);}catch(e){}})();
```

New edition: upload the new page images to the Zid page, update the spec, run the build, rebuild the share card (`python tools/make_share_image.py`, check its crop boxes and the `?v=` on `og:image`), update the two cover `<link rel=preload>` URLs in `index.html` to the new first page, push, then purge the jsDelivr cache:
`https://purge.jsdelivr.net/gh/noureldeenloutah/elhekma-magazine@main/dist/magazine.js` and `.../data/current.json`.
If anything fails, the page keeps showing its plain images.

Page flip: [StPageFlip](https://github.com/Nodlik/StPageFlip) (MIT), loaded from jsDelivr.

## Printed QR codes depend on this URL — never rename
Branch stands (printed once, Dec 2026) carry a QR to
`https://elhekmaonline.github.io/magazine/?utm_source=qr&utm_medium=branch&utm_campaign=magazine`.
Do not rename this repository (elhekmaonline/magazine) or the elhekmaonline organization, and do not disable GitHub Pages: every printed stand would break.
Each new edition only replaces `data/current.json` (+ the page images); between editions show the "coming soon" teaser instead of an empty page.

## Fonts
Almarai (SIL Open Font License 1.1) is self-hosted in `assets/fonts/` (Arabic + Latin subsets, 400/700/800, copied from the Google Fonts files; licence in `OFL.txt`). The standalone `index.html` loads `assets/fonts/almarai.css`; on elhekmaonline.com the store's own Almarai is used (the viewer only forces the family on its own markup).

## Links into a page or an offer
`#p=N` (also the older `#hkm-pN`) opens the magazine at page N; the viewer keeps `#p=N` in the address bar while reading (replaceState, no history entries), so Back / reload / share return to the same page, and after coming back from the store the last page read is restored (hash, else sessionStorage).
`#o=<hotspot id>` (e.g. `#o=p3-10`) opens the offer's page, highlights it and opens its quick view; the quick view's «شارك العرض» / «انسخ رابط العرض» button builds that link (`utm_source=share&utm_medium=offer_share`).

## Bundle contents
The quick view lists a bundle's parts (name × quantity) from the Zid group product, copied by the build. A list that contradicts the printed art is excluded in `tools/build_edition.py` (`NO_CONTENTS`); never type contents by hand.

## Search keywords
Each product hotspot carries `kw` in `data/current.json`: Zid names (Arabic + English) of the offer and its bundle parts, plus every spelling from `BRANDS` and `SYNONYMS` in `tools/build_edition.py`. A new brand in an edition needs one line in `BRANDS`.
