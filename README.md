# Toolbox

543 free tools for school, work and everyday life, plus 564 unit-converter pages. Live at https://theboonebros.com/tools/

Everything runs in the visitor's browser: files are never uploaded, and there are no accounts, ads or trackers. Includes PDF tools (merge, split, compress, sign, fill forms, organize, PDF to images and text), text recognition (OCR) for photos and scans, Word and Excel converters, zip, a QR and barcode scanner, a resume builder, image and video tools, writing and study tools, calculators and more. The home page has a smart box: drop a file or type anything and it points out problems (a photo with its location saved, a scanned PDF, spelling slips, a suspicious link) and opens the right tool with your file already in it. Type what you need in plain words ("car loan 25k at 6% for 5 years", "split 84 between 3 with 20% tip", "QR code for wifi Home password abc") and it opens the right tool already filled in. Any tool page takes its fields as URL parameters, so a result can be shared as a link. Phone gadgets (level, compass, speedometer, magnifier, white noise) use the device sensors on the device only. It installs as a Home Screen app with a bottom tab bar and works offline.

## Build and run

Needs Node 18+ and nothing else (no npm install).

```
node build.mjs
python3 -m http.server -d public 8080   # then open http://localhost:8080/tools/
```

To host your own copy at the root of your own site: `TB_BASE='' TB_SITE=https://your.site node build.mjs`, then serve `public/`. `TB_INDEX=1` lets search engines index the pages.

## How it is put together

- Tools: `src/tools/*.js`. Each is a `TB.add({...})`; types are text, calc, gen, file, custom and conv (see `src/core.js`). Tool files must not touch the DOM when they load, because `build.mjs` reads them in a sandbox to make one page per tool.
- Unit converters: families in `src/tools/convert.js`; the build makes one page per unit pair.
- Pages: `src/pages/*.html` (first line `<!-- title:Title|Description -->`).
- Libraries: `src/vendor/`, copied to `/tools/a/v/` and loaded only by the tools that need them (see THIRD-PARTY.md).

## Licence

The Toolbox's own code is MIT (see LICENSE). Libraries in `src/vendor/` keep their own licences. The Boone Bros. name and logo are not part of the licence: if you host a copy, use your own name, privacy page and terms.

## Tests

Playwright checks are in `test/` (see `test/README.md`): every tool page is fed real typing or a real file.
