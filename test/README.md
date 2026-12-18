# Toolbox checks

Serve the site first: `python3 -m http.server -d public 8130` (from the repo root). Test files live in `$TB_FIX` (default `/tmp/tb`): small.jpg, small.png, gps.jpg (photo with GPS), photo.jpg, t3.pdf (3 text pages), a.pdf, b.pdf, scanned.pdf, form.pdf (fillable), photos.pdf, report.docx, grades.xlsx, bundle.zip, clip.mp4, clip.mp3, logo.svg, subs.srt, class.csv, note.txt, new.json, fake.heic.

- `sweep.cjs [id,id]`: every tool page (list in `$TB_FIX/ids.json`): types text or numbers, or feeds a matching real file, and fails on errors, empty results, NaN or "undefined". Dec 18: 543 of 543 pass (fill-pdf-form and compress-pdf get form.pdf and photos.pdf).
- `known.cjs`: answers worked out by hand for core calculators.
- `newtools.cjs`: hands-on checks of the Dec 15 classroom and everyday tools (word search really contains every word, quiz key is right, lists survive a reload, print pages build).
- `smart.cjs`, `sf.cjs`: the home page smart box with typed text and real files; `pwa.cjs`: offline worker, manifest, share target, Get the app card.
- `newtools2.cjs`: the Dec 18 tools: known answers through prefill links (feels like, tire, PPI, cat years, ring, paycheck, MPG, unit circle), expense tracker survives a reload, crossword, quiz scoring, math drill, certificate drawing, magnifier camera, every phone gadget opens without sensors.
