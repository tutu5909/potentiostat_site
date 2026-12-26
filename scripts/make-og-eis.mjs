// Generuje public/og-eis-pl.png i og-eis-en.png (1200×630): obrazek podglądu linku do artykułu o EIS.
// Uruchom po zmianie nagłówka artykułu albo wykresu: npm run build && node scripts/make-og-eis.mjs
// Nagłówek, wykres (Nyquist sztucznej celki) i style bierze z gotowych stron w dist/. Bez ceny.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('..', import.meta.url);
const font = (f) => `data:font/woff2;base64,${readFileSync(new URL(`public/fonts/${f}`, root)).toString('base64')}`;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
for (const [lang, file] of [['pl', 'co-to-jest-eis'], ['en', 'en/what-is-eis']]) {
  const html = readFileSync(new URL(`dist/${file}/index.html`, root), 'utf8');
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
    .replace(/\/fonts\/(fala-[a-z]+\.woff2)/g, (_, f) => font(f));
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  const plot = html.match(/<figure class="fig art-fig">[\s\S]*?(<svg[\s\S]*?<\/svg>)/)?.[1];
  if (!h1 || !plot) throw new Error(`Brak nagłówka albo wykresu w dist/${file}: najpierw npm run build`);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html lang="${lang}" data-theme="light"><head><meta charset="utf-8"><style>${css}
    body{width:1200px;height:630px;padding:52px 56px 40px;display:grid;grid-template-columns:480px 1fr;grid-template-rows:1fr auto;gap:0 40px;align-items:center}
    h1{font-size:62px;line-height:1.02} .nyq{width:100%} footer{grid-column:1/-1;font-size:18px;font-weight:600;color:var(--accent)}
  </style></head><body><h1>${h1}</h1>${plot}<footer>potentiostat.wavecross.eu</footer></body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(`public/og-eis-${lang}.png`, root)) });
  await page.close();
}
await browser.close();
console.log('public/og-eis-pl.png i public/og-eis-en.png zapisane');
