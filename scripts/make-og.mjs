// Generuje public/og.png (1200×630): obrazek podglądu linku (Open Graph).
// Uruchom po zmianie ceny albo nagłówka:
//   npm run build && NODE_PATH=$(npm root -g) node scripts/make-og.mjs
// Potrzebny Playwright z przeglądarką Chromium (npm i -g playwright).
// Bierze wykres (Rys. 1) i cenę z gotowej strony dist/index.html, więc wartości
// są zawsze takie jak w src/config.ts. Fonty: public/fonts (Fala Sans = przycięta Mona Sans).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = new URL('..', import.meta.url);
const html = readFileSync(new URL('dist/index.html', root), 'utf8');
const svg = html.match(/<svg class="nyq nyq-full"[\s\S]*?<\/svg>/)?.[0];
const price = html.match(/<span class="h2-price"[^>]*>([^<]+)<\/span>/)?.[1];
const note = html.match(/<p class="price-note"[^>]*>([^<]+)<\/p>/)?.[1];
if (!svg || !price || !note) throw new Error('Brak wykresu albo ceny w dist/index.html: najpierw npm run build');

// fonty jako data: URL – strona z setContent() nie może czytać plików z dysku
const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`public/fonts/${f}`, root)).toString('base64')}`;
const page = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Fala Sans';src:url('${font('fala-sans.woff2')}') format('woff2');font-weight:400 700;font-stretch:100% 125%}
@font-face{font-family:'Fala Sans';src:url('${font('fala-symbols.woff2')}') format('woff2');font-weight:400 700;font-stretch:100% 125%;unicode-range:U+0394,U+03A9,U+2016,U+2032-2033,U+2126,U+2197,U+2206,U+2225}
*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;background:#f6f5f0;color:#131413;font-family:'Fala Sans',sans-serif;padding:0 56px;display:flex;flex-direction:column}
.label{font-size:13px;font-weight:600;font-stretch:125%;letter-spacing:.06em;text-transform:uppercase;color:#5c5a53}
.strip{display:flex;justify-content:space-between;padding:28px 0 16px;border-bottom:1px solid #c4c4bf}
.strip i{font-style:normal;color:#8c897f;margin:0 .7em}
.main{flex:1;display:grid;grid-template-columns:470px 1fr;border-bottom:1px solid #dfdeda}
.l{padding:40px 36px 34px 0;display:flex;flex-direction:column;justify-content:space-between;border-right:1px solid #dfdeda}
h1{font-size:50px;line-height:.98;letter-spacing:-.035em;font-weight:600;font-stretch:112%;margin:0;text-wrap:balance}
h1 em{font-style:normal;color:#5c5a53}
h1 span{display:block;color:#5c5a53;font-size:24px;font-stretch:100%;line-height:1.25;letter-spacing:-.01em;margin-top:18px;font-weight:500}
.p{margin:0;font-size:42px;font-weight:600;letter-spacing:-.03em}
.n{margin:6px 0 0;font-size:17px;color:#5c5a53}
.r{padding:22px 0 14px 28px;display:flex;flex-direction:column;justify-content:center}
.cap{margin-top:8px}.cap b{color:#131413;font-weight:600}
.foot{display:flex;justify-content:space-between;align-items:center;padding:16px 0 24px}
.foot{font-size:15px;color:#5c5a53}.foot .tech{font-weight:500}
.foot b{color:#00704a;font-weight:600}
svg{width:100%;height:auto;display:block;font-family:'Fala Sans',sans-serif;font-size:15px}
.nyq-grid line{stroke:#e4e1d7}.nyq-axis line{stroke:#131413}.nyq-num text{fill:#5c5a53}
.nyq-num .nyq-unit,.nyq-dim text{fill:#131413;font-weight:500}
.nyq-dim line,.nyq-dim path{stroke:#5c5a53;stroke-width:.8;fill:none}.sub{font-size:.75em}
.nyq-trace{fill:none;stroke:#00704a;stroke-width:2}.nyq-pts circle{fill:#f6f5f0;stroke:#00704a;stroke-width:1.3}
.nyq-ann line{stroke:#131413;stroke-width:.8}.nyq-ann text{fill:#131413}
.nyq-mark{fill:#00704a;stroke:#f6f5f0}.nyq-peak{fill:#f6f5f0;stroke:#131413;stroke-width:1.4}
</style></head><body>
<div class="strip label"><span>Karta katalogowa<i>/</i>Datasheet</span><span>AD5941 + RP2040<i>/</i>USB-C</span></div>
<div class="main">
  <div class="l">
    <h1>Tani potencjostat z&nbsp;EIS. <em>Mierzy w&nbsp;przeglądarce.</em><span>Low-cost potentiostat with EIS to 200&#8239;kHz</span></h1>
    <div><p class="p">${price}</p><p class="n">${note}</p></div>
  </div>
  <div class="r">${svg}<p class="cap label"><b>Rys. 1</b>&nbsp; Nyquist, celka Randlesa / Randles cell</p></div>
</div>
<div class="foot"><span class="tech">CV · LSV · DPV · SWV · CA · OCP · EIS 0,1&#8239;Hz – 200&#8239;kHz</span><b>potentiostat.wavecross.eu</b></div>
</body></html>`;

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.setContent(page, { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: fileURLToPath(new URL('public/og.png', root)) });
await browser.close();
console.log('public/og.png zapisany');
