# Third-party libraries

These ship unchanged in `src/vendor/`, each with its licence file beside it. All allow commercial use.

| Library | Licence | Used for |
|---|---|---|
| pdf-lib | MIT | Writing PDFs (merge, split, sign, fill forms, Word to PDF, resume) |
| pdf.js (pdfjs-dist, legacy build) | Apache-2.0 | Reading and drawing PDF pages (`pdf.min.mjs`, `pdf.worker.min.mjs`, `pdfjs/`) |
| Tesseract.js and tesseract.js-core | Apache-2.0 | Text recognition (OCR) |
| tessdata_best_int language files (`ocr/lang/`) | Apache-2.0 | OCR language data (English, Spanish, French, German, Portuguese) |
| mammoth | BSD-2-Clause | Reading Word .docx files |
| fflate | MIT | Zip, unzip, and our .docx/.xlsx writers |
| zxing-wasm | MIT | QR and barcode scanning |
| JsBarcode | MIT | Barcode generator |
| marked | MIT | Markdown to HTML |
| gifenc | MIT | GIF maker |
| qrcode-generator (Kazuhiko Arase) | MIT | QR code generator ("QR Code" is a registered trademark of DENSO WAVE) |
