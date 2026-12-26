// Generuje public/og.png (1200×630): obrazek podglądu linku (Open Graph).
// Uruchom po zmianie ceny, nagłówka albo modelu płytki:
//   npm run build && NODE_PATH=$(npm root -g) node scripts/make-og.mjs
// Potrzebny Playwright z przeglądarką Chromium (npm i -g playwright) i sharp (jest z Astro).
// Cenę z dopiskiem („planowana cena” / „planned price”) i notkę o VAT bierze z gotowych stron
// dist/index.html i dist/en/index.html, więc wartości są zawsze takie jak w src/config.ts.
// Płytka to klatka kluczowa hero z public/frames (ten sam render z KiCada co na stronie,
// po scripts/render-frames.mjs) bez przezroczystych brzegów.
// Fonty: public/fonts (Fala Sans = przycięta Mona Sans).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');

const root = new URL('..', import.meta.url);
const html = readFileSync(new URL('dist/index.html', root), 'utf8');
const htmlEn = readFileSync(new URL('dist/en/index.html', root), 'utf8');
// <span class="h2-price">450 € <span class="price-plan">planowana cena</span></span>
const price = html.match(/<span class="h2-price"[^>]*>([^<]+)/)?.[1].trim();
const plan = (h) => h.match(/<span class="h2-price"[^>]*>[^<]*<span class="price-plan"[^>]*>([^<]+)<\/span>/)?.[1];
const planned = [plan(html), plan(htmlEn)].filter(Boolean).join(' / ');
const note = html.match(/<p class="price-note"[^>]*>([^<]+)<\/p>/)?.[1];
if (!price || !note) throw new Error('Brak ceny w dist/index.html: najpierw npm run build');
const frames = JSON.parse(readFileSync(new URL('public/frames/anchors.json', root), 'utf8'));
const hero = String(frames.shots.indexOf('hero') * frames.perSegment).padStart(2, '0');
const board = await sharp(fileURLToPath(new URL(`public/frames/f-${hero}.webp`, root))).trim().png().toBuffer();

// fonty jako data: URL – strona z setContent() nie może czytać plików z dysku
const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`public/fonts/${f}`, root)).toString('base64')}`;
const page = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Fala Sans';src:url('${font('fala-sans.woff2')}') format('woff2');font-weight:400 700;font-stretch:100% 125%}
@font-face{font-family:'Fala Sans';src:url('${font('fala-symbols.woff2')}') format('woff2');font-weight:400 700;font-stretch:100% 125%;unicode-range:U+0394,U+03A9,U+03B1,U+03C3,U+03C6,U+03C9,U+2016,U+2032-2033,U+2126,U+2197,U+2206,U+221A,U+2225}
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
.p small{font-size:17px;font-weight:500;letter-spacing:0;color:#5c5a53;margin-left:12px}
.n{margin:6px 0 0;font-size:17px;color:#5c5a53}
.r{padding:22px 0 18px 28px;display:flex;flex-direction:column;justify-content:center;align-items:center}
.board{display:block;max-width:100%;max-height:360px;margin:auto 0}
.cap{margin:12px 0 0;align-self:flex-start}.cap b{color:#131413;font-weight:600}
.foot{display:flex;justify-content:space-between;align-items:center;padding:16px 0 24px}
.foot{font-size:15px;color:#5c5a53}.foot .tech{font-weight:500}
.foot b{color:#00704a;font-weight:600}
</style></head><body>
<div class="strip label"><span>Karta katalogowa<i>/</i>Datasheet</span><span>AD5941 + RP2040<i>/</i>USB-C</span></div>
<div class="main">
  <div class="l">
    <h1>Tani potencjostat z&nbsp;EIS. <em>Mierzy w&nbsp;przeglądarce.</em><span>Low-cost potentiostat with EIS to 200&#8239;kHz</span></h1>
    <div><p class="p">${price}${planned ? `<small>${planned}</small>` : ''}</p><p class="n">${note}</p></div>
  </div>
  <div class="r"><img class="board" src="data:image/png;base64,${board.toString('base64')}" alt=""><p class="cap label"><b>Płytka rev A</b>&nbsp; render z KiCada / KiCad render</p></div>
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
