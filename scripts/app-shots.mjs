// Zrzuty aplikacji do sekcji „Start” („Pomiar w trzech krokach”), zrobione
// z trybu demo aplikacji ad5940_app: tryb prosty, bez przewodnika, PL i EN,
// jasny i ciemny motyw aplikacji (strona pokazuje ten, który pasuje do jej motywu).
//
//   (w repo ad5940_app)   npm ci && npm run build
//   (tutaj)               NODE_PATH=$(npm root -g) node scripts/app-shots.mjs --app ../ad5940_app/dist
//
// Krok 2 (setup):      wybrana technika EIS z gotowym ustawieniem „Test: celka Randlesa” i parametrami
//                      (sam panel techniki, na telefon).
// Krok 2 (setup-wide): to samo z wykresem obok, jeszcze przed pomiarem (na szersze ekrany). Okno 1181 px,
//                      najwęższe z układem trzech kolumn, więc panel z wykresem ma 835 px, prawie tyle,
//                      co kolumna tekstu strony (783 px przy 1440), i tekst aplikacji zostaje prawie w skali 1:1.
// Krok 3 (result):     gotowy wykres EIS (Nyquist i Bode) po pomiarze.
// Kadr to całe panele aplikacji z 16 px jej tła dookoła, więc nic nie jest ucięte
// w połowie. Okno 1440 × 900 (układ trzech kolumn z A8), zrzut w skali 2.
// Demo liczy w czasie rzeczywistym (ok. 2 min na pomiar), a zegar strony jest
// ustawiony na stałą datę, więc godzina w tytule wykresu się nie zmienia.
//
// Wynik: public/shots/{pl,en}-{setup,setup-wide,result}-{light,dark}-{1x,2x}.webp
// i src/data/app-shots.json (wymiary kadrów i wersja aplikacji, z której są).
// Potrzebny Playwright z Chromium (npm i -g playwright) i sharp (jest z Astro).

import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH ?? ''] }))); }
const sharp = require('sharp');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const dist = resolve(opt('--app', '../ad5940_app/dist'));
const out = resolve(opt('--out', 'public/shots'));
const langs = opt('--lang', 'pl,en').split(',');
if (!existsSync(join(dist, 'index.html'))) throw new Error(`Brak ${dist}/index.html: zbuduj aplikację (npm run build w ad5940_app) albo podaj --app`);
mkdirSync(out, { recursive: true });

const VIEW = { width: 1440, height: 900 };
const WIDE = { width: 1181, height: 900 }; // kadr setup-wide
const MARGIN = 16; // tło aplikacji wokół panelu (tyle, ile odstępu między panelami)
const LOCALE = { pl: 'pl-PL', en: 'en-GB' }; // jak dateLocale strony
const CLOCK = new Date('2026-12-14T10:24:00+01:00');
const PANELS = { setup: ['.tech-panel'], 'setup-wide': ['.tech-panel', '.plot-panel'], result: ['.plot-panel'] };

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const path = join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = path.endsWith('/') ? join(path, 'index.html') : path;
  if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?demo`;

const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const sizes = {};
let app = '';

async function shoot(page, lang, step, theme) {
  // bez fokusu i kursora nad wykresem: żadnych obwódek ani odczytu po najechaniu
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  const vp = page.viewportSize();
  await page.mouse.move(vp.width - 2, vp.height - 2);
  await page.waitForTimeout(300);
  const boxes = await Promise.all(PANELS[step].map((s) => page.locator(s).first().boundingBox()));
  const l = Math.min(...boxes.map((b) => b.x)), t = Math.min(...boxes.map((b) => b.y));
  const r = { x: l, y: t, width: Math.max(...boxes.map((b) => b.x + b.width)) - l, height: Math.max(...boxes.map((b) => b.y + b.height)) - t };
  const clip = { x: Math.max(0, r.x - MARGIN), y: r.y - MARGIN, width: r.width + 2 * MARGIN, height: r.height + 2 * MARGIN };
  for (const k of Object.keys(clip)) clip[k] = Math.round(clip[k]);
  const size = { w: clip.width, h: clip.height };
  if (sizes[step] && (sizes[step].w !== size.w || sizes[step].h !== size.h)) throw new Error(`Kadr ${step} ma inne wymiary w ${lang}/${theme}`);
  sizes[step] = size;
  const png = await page.screenshot({ clip });
  const base = `${out}/${lang}-${step}-${theme}`;
  await sharp(png).webp({ quality: 84, effort: 6 }).toFile(`${base}-2x.webp`);
  await sharp(png).resize({ width: size.w, kernel: 'lanczos3' }).webp({ quality: 86, effort: 6 }).toFile(`${base}-1x.webp`);
  console.log(`${lang}-${step}-${theme}  ${size.w}×${size.h}`);
}

async function setTheme(page, theme) {
  await page.click('#settings-btn');
  await page.click(`#theme-${theme}`);
  await page.keyboard.press('Escape');
  await page.waitForFunction((t) => document.documentElement.dataset.theme === t, theme);
}

async function run(lang) {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, locale: LOCALE[lang], timezoneId: 'Europe/Warsaw', colorScheme: 'light' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`[${lang}] pageerror`, e.message));
  await page.clock.install({ time: CLOCK });
  await page.clock.resume();
  // tylko przy pierwszym wczytaniu: tryb prosty, przewodnik już widziany
  await page.addInitScript((l) => {
    if (sessionStorage.getItem('shots')) return;
    sessionStorage.setItem('shots', '1');
    localStorage.clear();
    localStorage.setItem('ad5940app.lang', l);
    localStorage.setItem('ad5940app.theme', 'light');
    localStorage.setItem('ad5940app.mode', 'simple');
    localStorage.setItem('ad5940app.guideDone', '1');
  }, lang);
  await page.goto(url);
  await page.waitForSelector('.conn-connected', { timeout: 30000 });
  if (await page.isVisible('dialog#guide[open]')) throw new Error('Przewodnik jest otwarty');
  app ||= (await page.locator('.footer').first().innerText()).match(/\d+\.\d+\.\d+ \([0-9a-f]+\)/)?.[0] ?? '';

  // krok 2: technika i parametry
  await page.click('.tcard[data-tech="eis"]');
  await page.selectOption('#preset', 'test-randles');
  await page.waitForFunction(() => document.querySelector('#sim-cell')?.value === 'randles');
  await shoot(page, lang, 'setup', 'light');
  await page.setViewportSize(WIDE);
  await shoot(page, lang, 'setup-wide', 'light');
  await setTheme(page, 'dark');
  await shoot(page, lang, 'setup-wide', 'dark');
  await page.setViewportSize(VIEW);
  await shoot(page, lang, 'setup', 'dark');

  // krok 3: pomiar i gotowy wykres
  await page.click('#tech-start');
  await page.waitForSelector('.tech-foot .run-status.run-ok', { timeout: 300000 });
  await shoot(page, lang, 'result', 'dark');
  await setTheme(page, 'light');
  await shoot(page, lang, 'result', 'light');
  await ctx.close();
}

try {
  await Promise.all(langs.map(run));
  writeFileSync('src/data/app-shots.json', `${JSON.stringify({ app, view: `${VIEW.width}×${VIEW.height}`, viewWide: `${WIDE.width}×${WIDE.height}`, ...sizes }, null, 2)}\n`);
  console.log(`src/data/app-shots.json (${app})`);
} finally {
  await browser.close();
  server.close();
}
