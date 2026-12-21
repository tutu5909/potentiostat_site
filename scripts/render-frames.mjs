// Renderuje sekwencję klatek WebP z tego samego GLB i tych samych ujęć co scena
// WebGL. Klatki zastępują WebGL na słabszych urządzeniach (przewijane scrollem),
// a klatki kluczowe służą jako statyczne rendery (bez JS, „ogranicz ruch”).
//
//   node scripts/render-frames.mjs
//
// Wymaga Chromium z Playwright (w CI: npx playwright install chromium).
// Wynik: public/frames/f-00.webp … oraz public/frames/anchors.json
// (położenie złącza DE-9 i elementów na każdej klatce: linia sygnału i podpisy).
// Uruchom ponownie po każdej zmianie modelu (public/models/board.glb) lub ujęć.

import { createServer } from 'vite';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH ?? ''] }))); }

const root = fileURLToPath(new URL('./frames/', import.meta.url));
const server = await createServer({
  root,
  publicDir: fileURLToPath(new URL('../public/', import.meta.url)),
  server: { port: 5299, strictPort: true, fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
  logLevel: 'warn',
});
await server.listen();

const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({
  ...(exe ? { executablePath: exe } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto('http://localhost:5299/');
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
const { FRAME_COUNT, FRAMES_PER_SEGMENT, FRAME_PX, SHOTS } = await page.evaluate(() => window.meta);

const out = 'public/frames';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const anchors = [];
let bytes = 0;
for (let i = 0; i < FRAME_COUNT; i++) {
  const t = i / FRAMES_PER_SEGMENT;
  const r = await page.evaluate((t) => window.renderFrame(t), t);
  const buf = Buffer.from(r.url.split(',')[1], 'base64');
  bytes += buf.length;
  writeFileSync(`${out}/f-${String(i).padStart(2, '0')}.webp`, buf);
  anchors.push(r.anchors);
}
writeFileSync(`${out}/anchors.json`, JSON.stringify({ px: FRAME_PX, perSegment: FRAMES_PER_SEGMENT, shots: SHOTS.map((s) => s.id), anchors }));
console.log(`${FRAME_COUNT} klatek, razem ${(bytes / 1024).toFixed(0)} KB → ${out}/`);
await browser.close();
await server.close();
