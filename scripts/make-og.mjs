// Generuje public/og.png (1200×630): obrazek podglądu linku (Open Graph).
// Uruchom po zmianie ceny albo nagłówka:
//   npm run build && NODE_PATH=$(npm root -g) node scripts/make-og.mjs
// Potrzebny Playwright z przeglądarką Chromium (npm i -g playwright).
// Bierze wykres i cenę z gotowej strony dist/index.html, więc wartości są
// zawsze takie jak w src/config.ts.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = new URL('..', import.meta.url);
const html = readFileSync(new URL('dist/index.html', root), 'utf8');
const svg = html.match(/<svg viewBox="0 0 520 290"[\s\S]*?<\/svg>/)?.[0];
const price = html.match(/<p class="price-amount">([^<]+)<\/p>/)?.[1];
if (!svg || !price) throw new Error('Brak wykresu albo ceny w dist/index.html: najpierw npm run build');

const page = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:1200px;height:630px;background:#f4f5f2;color:#1d2320;font-family:system-ui,'Segoe UI',Roboto,sans-serif;display:flex;align-items:center;gap:40px;padding:56px 64px;box-sizing:border-box}
.l{flex:1 1 0}
.e{font:600 20px ui-monospace,monospace;color:#0b6e4f;letter-spacing:.04em;margin:0 0 20px}
h1{font-size:44px;line-height:1.12;margin:0 0 28px;letter-spacing:-.01em;white-space:nowrap}
.p{font-size:34px;font-weight:700;margin:0}
.p span{font-size:22px;font-weight:500;color:#5c655f}
.r{flex:0 0 440px;background:#fff;border:1px solid #d9ddd8;border-radius:12px;padding:20px}
.plot-grid line{stroke:#d9ddd8}.plot-axis text{fill:#5c655f;font:12px ui-monospace,monospace}
.plot-label{fill:#1d2320;font:12px ui-monospace,monospace}.plot-line{fill:none;stroke:#0b6e4f;stroke-width:2.5}.plot-dot{fill:#0b6e4f}
svg{width:100%;height:auto;display:block}
</style></head><body>
<div class="l"><p class="e">AD5941 · USB-C · EIS 0.1 Hz – 200 kHz</p>
<h1>Tani potencjostat z EIS<br>Low-cost potentiostat</h1>
<p class="p">${price} <span>· potentiostat.wavecross.eu</span></p></div>
<div class="r">${svg}</div></body></html>`;

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.setContent(page);
await p.screenshot({ path: fileURLToPath(new URL('public/og.png', root)) });
await browser.close();
console.log('public/og.png zapisany');
