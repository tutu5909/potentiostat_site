// Dopasowanie kadrów modelu: dla każdego ujęcia z src/data/shots.ts (poza zbliżeniami)
// liczy cel kamery i size tak, żeby cała płytka – razem z rozstrzeleniem i powolnym
// obrotem – stała w środku kwadratu, w którym strona rysuje model, z marginesem.
// Wypisuje wartości do wklejenia w shots.ts. Uruchom po zmianie modelu albo kątów kamery:
//
//   node scripts/fit-shots.mjs
//
// Ta sama scena co klatki (scripts/frames/), więc wymaga Chromium z Playwright.
// Test „płytka nie jest ucięta” (tests/browser.test.mjs) sprawdza wynik na stronie.

import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

/** Ujęcia ze zbliżeniem: kadr celowo ucina płytkę. */
const CLOSE_UPS = new Set(['tech']);
/** Ile kwadratu zajmuje dłuższy bok obrysu modelu (reszta to margines po obu stronach). */
const FILL = 0.86;

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH ?? ''] }))); }

const server = await createServer({
  root: fileURLToPath(new URL('./frames/', import.meta.url)),
  publicDir: fileURLToPath(new URL('../public/', import.meta.url)),
  server: { port: 5297, strictPort: true, fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
  logLevel: 'warn',
});
await server.listen();
const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto('http://localhost:5297/');
await page.waitForFunction(() => window.ready === true, null, { timeout: 90000 });
const { SHOTS } = await page.evaluate(() => window.meta);
const f = (v) => +v.toFixed(1);
for (const s of SHOTS) {
  if (CLOSE_UPS.has(s.id)) { console.log(`  ${s.id}: zbliżenie – bez zmian`); continue; }
  const { view, extent } = await page.evaluate(([s, fill]) => window.fitView(s, fill), [s, FILL]);
  const m = extent ? Math.min(extent.l, extent.t, 1 - extent.r, 1 - extent.b) : 0;
  console.log(`  ${s.id}: target: [${view.target.map(f).join(', ')}], size: ${Math.round(view.size)}   (było [${s.target.map(f).join(', ')}], ${s.size}; margines ${(m * 100).toFixed(1)}%)`);
}
await browser.close();
await server.close();
