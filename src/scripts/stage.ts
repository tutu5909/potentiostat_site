// Model płytki w tle całej strony, sterowany scrollem.
//
// Tryby (atrybut data-stage-mode na <html>):
//   gl      – jedno płótno WebGL (position: fixed) pod treścią; three.js ładuje
//             się dopiero po wczytaniu strony i w wolnej chwili (LCP to nagłówek).
//   frames  – słabsze urządzenia, brak WebGL, oszczędzanie danych, programowy
//             renderer: sekwencja klatek WebP z tego samego GLB, przewijana scrollem.
//   static  – „ogranicz ruch” albo brak JS: statyczne rendery w miejscach sekcji.
//
// Oś czasu: każda sekcja ma ujęcie (src/data/shots.ts). Gdy sekcja zajmuje
// środek okna, ujęcie stoi; przy granicy sekcji przechodzi do następnego
// (smoothstep), a wyświetlany stan dogania docelowy z wygładzeniem ~120 ms.
// Rysujemy tylko, gdy coś się zmienia; pauza, gdy karta jest niewidoczna.
//
// Komputer: model w prawej kolumnie (strefa bez tekstu), ramka z ujęcia.
// Telefon (≤ 860 px): model rysowany tylko w pasach .stage pod nagłówkami sekcji.

import { SHOTS, viewAt, smooth, FRAMES_PER_SEGMENT, FRAME_COUNT, type Box, type View } from '../data/shots';
import { PARTS, type PartKey } from '../data/board';
import type { Stage as GlStage, Anchor } from './stage-gl';

type Mode = 'gl' | 'frames' | 'static';
interface AnchorsFile { px: number; anchors: Record<string, [number, number] | null>[] }

const SVG = 'http://www.w3.org/2000/svg';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const TAU = 120; // ms – wygładzanie scrollu
const SWAY_PERIOD = 24_000; // ms – bardzo powolny obrót w hero
/** Lewa granica strefy modelu na komputerze (ułamek kolumny treści): model nigdy nie wchodzi pod tekst. */
const SAFE = 0.52;

function gpuOk(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
  } catch {
    return false;
  }
}

function pickMode(): Mode {
  // do testów: localStorage.stage = 'gl' | 'frames' | 'static' (parametr w adresie
  // przekierowałby do aplikacji – patrz app-redirect.js)
  let forced: string | null = null;
  try { forced = localStorage.getItem('stage'); } catch {}
  if (forced === 'gl' || forced === 'frames' || forced === 'static') return forced;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'static';
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return 'frames';
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return 'frames';
  return gpuOk() ? 'gl' : 'frames';
}

const frameUrl = (i: number) => `/frames/f-${String(i).padStart(2, '0')}.webp`;

export function initStage() {
  const root = document.documentElement;
  const fx = document.querySelector<HTMLElement>('[data-stage-fx]');
  if (!fx) return;
  const mode = pickMode();
  root.dataset.stageMode = mode;
  if (mode === 'static') return;

  const canvas = fx.querySelector<HTMLCanvasElement>('[data-stage-canvas]')!;
  const frameImg = fx.querySelector<HTMLImageElement>('[data-stage-frame]')!;
  const overlay = fx.querySelector<SVGSVGElement>('[data-stage-overlay]')!;
  const main = document.getElementById('main')!;
  const header = document.querySelector<HTMLElement>('.masthead');
  const secs = SHOTS.map((s) => document.querySelector<HTMLElement>(`[data-shot="${s.id}"]`));
  const slots = [...document.querySelectorAll<HTMLElement>('.stage:not(.desktop-only)')].map((el) => ({
    el,
    shot: SHOTS.findIndex((s) => s.id === el.dataset.stage),
    img: el.querySelector<HTMLImageElement>('.stage-img')!,
  }));
  const parts = [...document.querySelectorAll<HTMLButtonElement>('[data-part]')];
  const nyq = document.querySelector<HTMLElement>('[data-signal-to] .fig-plot');
  const endBtn = document.querySelector<HTMLElement>('[data-signal-end]');
  const phoneMq = matchMedia('(max-width: 860px)');
  const iBuild = SHOTS.findIndex((s) => s.id === 'build');
  const iAbout = SHOTS.findIndex((s) => s.id === 'about');
  const iPrice = SHOTS.findIndex((s) => s.id === 'price');
  const sigLabel = root.lang === 'pl' ? 'sygnał → WE' : 'signal → WE';

  // ── nakładka: sygnał z DE-9, numery części, linia odniesienia ──
  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, cls: string, parent: Element = overlay) => {
    const e = document.createElementNS(SVG, tag);
    e.setAttribute('class', cls);
    parent.appendChild(e);
    return e;
  };
  const sigs = [0, 1].map(() => {
    const g = mk('g', 'ov-sig');
    const path = mk('path', 'ov-path', g);
    path.setAttribute('pathLength', '1');
    const dot = mk('circle', 'ov-src', g);
    dot.setAttribute('r', '3.5');
    const txt = mk('text', 'ov-cap', g);
    txt.textContent = sigLabel;
    return { g, path, dot, txt };
  });
  const leader = mk('path', 'ov-leader');
  const dots = PARTS.map((p, i) => {
    const g = mk('g', 'ov-dot');
    const c = mk('circle', '', g);
    c.setAttribute('r', '11');
    const t = mk('text', '', g);
    t.textContent = String(i + 1);
    t.setAttribute('dy', '0.36em');
    return { key: p.key, g };
  });

  // ── pomiary układu ──
  let vw = 0, vh = 0, phone = false, headH = 0;
  let tops: number[] = [], bots: number[] = [];
  let col = { l: 0, w: 1 };
  const measure = () => {
    vw = fx.clientWidth || innerWidth;
    vh = fx.clientHeight || innerHeight;
    phone = phoneMq.matches;
    // nagłówek jest stały (fixed) i zasłania górny pas ekranu: 64 px na desktopie, 56 px poniżej 1200 px
    const hpos = header ? getComputedStyle(header).position : '';
    headH = header && (hpos === 'fixed' || hpos === 'sticky') ? header.getBoundingClientRect().height : 0;
    const y = scrollY;
    tops = secs.map((el) => (el ? el.getBoundingClientRect().top + y : 0));
    bots = secs.map((el) => (el ? el.getBoundingClientRect().bottom + y : 0));
    const r = main.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(main).paddingLeft) || 0;
    col = { l: r.left + pad, w: r.width - 2 * pad };
    overlay.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    gl?.resize(vw, vh, Math.min(devicePixelRatio || 1, phone ? 1.5 : 2));
  };

  /** Docelowe t (indeks ujęcia z częścią ułamkową) i postęp w bieżącej sekcji. */
  const timeline = () => {
    const a = scrollY + vh * 0.5;
    const n = SHOTS.length;
    const m = (i: number) => Math.min(0.35 * vh, 0.3 * (bots[i] - tops[i]));
    const hs = (i: number) => (i === 0 ? -Infinity : tops[i] + m(i));
    const he = (i: number) => (i === n - 1 ? Infinity : bots[i] - m(i));
    for (let i = 0; i < n; i++) {
      if (a < hs(i)) {
        const e = he(i - 1), s = hs(i);
        return { t: i - 1 + smooth(clamp((a - e) / Math.max(1, s - e))), local: 1 };
      }
      if (a <= he(i)) return { t: i, local: clamp((a - hs(i)) / Math.max(1, he(i) - hs(i))) };
    }
    return { t: n - 1, local: 1 };
  };

  // ── stan ──
  let gl: GlStage | null = null;
  let ts = 0, last = 0, raf = 0, userHot: PartKey | null = null, frameIdx = -1;
  let anchors: AnchorsFile | null = null;
  const reducedSway = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const placeBox = (p: Box): Box => ({ x: col.l + p.x * col.w, y: p.y * vh, w: p.w * col.w, h: p.h * vh });
  const square = (b: Box) => { const s = Math.min(b.w, b.h); return { x: b.x - s / 2, y: b.y - s / 2, s }; };
  /** Punkt kotwicy w klatce WebP → ekran. */
  const fromFrame = (fi: number, a: Anchor, sq: { x: number; y: number; s: number }): [number, number] | null => {
    const p = anchors?.anchors[fi]?.[a];
    return p ? [sq.x + p[0] * sq.s, sq.y + p[1] * sq.s] : null;
  };

  /** Ścieżka ortogonalna przez wolny pas między kolumnami. */
  const route = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  /** cap: miejsce podpisu (domyślnie tuż nad złączem; obwódka w kolorze tła trzyma czytelność na modelu) */
  const setSig = (k: number, src: [number, number] | null, pts: [number, number][] | null, reveal: number, cap?: [number, number]) => {
    const s = sigs[k];
    if (!src || !pts || reveal <= 0.01) { s.g.style.opacity = '0'; return; }
    s.g.style.opacity = '1';
    s.path.setAttribute('d', route([src, ...pts]));
    s.path.style.strokeDashoffset = String(1 - reveal);
    s.dot.setAttribute('cx', src[0].toFixed(1));
    s.dot.setAttribute('cy', src[1].toFixed(1));
    const c = cap ?? [src[0] + 10, src[1] - 10];
    s.txt.setAttribute('x', c[0].toFixed(1));
    s.txt.setAttribute('y', c[1].toFixed(1));
  };

  const hide = () => {
    sigs.forEach((s) => (s.g.style.opacity = '0'));
    dots.forEach((d) => (d.g.style.opacity = '0'));
    leader.style.opacity = '0';
  };

  const showDots = (project: (a: Anchor) => [number, number] | null, alpha: number, hot: PartKey | null) => {
    let hp: [number, number] | null = null;
    for (const d of dots) {
      const p = alpha > 0.01 ? project(d.key) : null;
      if (!p) { d.g.style.opacity = '0'; continue; }
      d.g.style.opacity = String(alpha);
      d.g.setAttribute('transform', `translate(${p[0].toFixed(1)} ${(p[1] - 16).toFixed(1)})`);
      d.g.classList.toggle('on', d.key === hot);
      if (d.key === hot) hp = [p[0], p[1] - 16];
    }
    const btn = hot && parts.find((b) => b.dataset.part === hot);
    if (!phone && hp && btn && alpha > 0.5) {
      const r = btn.getBoundingClientRect();
      const y0 = r.top + r.height / 2;
      if (y0 > headH && y0 < vh) {
        const gx = (r.right + hp[0]) / 2;
        leader.setAttribute('d', route([[r.right + 6, y0], [gx, y0], [gx, hp[1]], [hp[0] - 12, hp[1]]]));
        leader.style.opacity = String(alpha);
        return;
      }
    }
    leader.style.opacity = '0';
  };

  const hotPart = (t: number, local: number): PartKey | null => {
    if (userHot) return userHot;
    if (Math.abs(t - iBuild) > 0.5) return null;
    return PARTS[Math.min(PARTS.length - 1, Math.floor(local * PARTS.length))].key;
  };
  let shownHot: PartKey | null = null;
  const markButtons = (hot: PartKey | null) => {
    if (hot === shownHot) return;
    shownHot = hot;
    parts.forEach((b) => b.classList.toggle('is-hot', b.dataset.part === hot));
  };

  // ── komputer: jedno ujęcie w ramce ──
  const renderDesktop = (now: number, local: number) => {
    const v: View = viewAt(ts);
    const box = placeBox(v.place);
    const sway = !reducedSway && v.sway > 0.01 ? v.sway * Math.sin((now / SWAY_PERIOD) * Math.PI * 2) : 0;
    const hot = hotPart(ts, local);
    markButtons(hot);
    const layer = mode === 'gl' ? canvas : frameImg;
    layer.style.opacity = String(1 - 0.8 * v.dim);
    let project: (a: Anchor) => [number, number] | null;
    if (mode === 'gl' && gl) {
      const cut = col.l + col.w * SAFE;
      gl.clear();
      gl.draw(v, box, { swayDeg: sway, hot, scissor: { x: (cut + vw) / 2, y: vh / 2, w: vw - cut, h: vh } });
      project = (a) => gl!.project(a);
    } else {
      const fi = Math.round(clamp(ts, 0, SHOTS.length - 1) * FRAMES_PER_SEGMENT);
      const sq = square(box);
      if (fi !== frameIdx) { frameIdx = fi; frameImg.src = frameUrl(fi); }
      frameImg.style.transform = `translate(${sq.x.toFixed(1)}px, ${sq.y.toFixed(1)}px) scale(${(sq.s / 720).toFixed(4)})`;
      project = (a) => fromFrame(fi, a, sq);
    }
    // sygnał DE-9 → wykres Nyquista (sekcja 02)
    const ra = clamp(1.6 - Math.abs(ts - iAbout) * 2.2);
    if (ra > 0 && nyq) {
      const src = project('de9');
      const r = nyq.getBoundingClientRect();
      const left = box.x - Math.min(box.w, box.h) / 2;
      const gx = Math.min(src ? src[0] - 24 : 0, (r.right + Math.max(left, r.right + 40)) / 2);
      const ty = clamp(r.top + r.height * 0.5, headH + 8, vh - 8);
      setSig(0, src && src[0] > r.right + 30 ? src : null, [[gx, src ? src[1] : 0], [gx, ty], [r.right + 4, ty]], clamp(ra));
    } else setSig(0, null, null, 0);
    // sygnał DE-9 → przycisk w cenie (sekcja 08): kończy się podkreśleniem przycisku
    const rp = clamp(1.6 - Math.abs(ts - iPrice) * 2.2);
    if (rp > 0 && endBtn) {
      const src = project('de9');
      const r = endBtn.getBoundingClientRect();
      const gx = src ? Math.max(r.right + 24, Math.min(src[0] - 24, col.l + col.w * 0.5)) : 0;
      const y = r.bottom + 5;
      setSig(1, src && src[0] > r.right + 40 ? src : null, [[gx, src ? src[1] : 0], [gx, y], [r.left, y]], clamp(rp));
    } else setSig(1, null, null, 0);
    // numery części (sekcja 03)
    showDots(project, clamp(1.4 - Math.abs(ts - iBuild) * 2.4), hot);
    return sway !== 0;
  };

  // ── telefon: model tylko w widocznych pasach ──
  const renderPhone = (local: number) => {
    let any = false;
    const hot = hotPart(ts, local);
    markButtons(hot);
    if (mode === 'gl' && gl) gl.clear();
    sigs.forEach((s) => (s.g.style.opacity = '0'));
    dots.forEach((d) => (d.g.style.opacity = '0'));
    leader.style.opacity = '0';
    for (const s of slots) {
      const r = s.el.getBoundingClientRect();
      if (r.bottom + (s.shot === 0 ? r.height * 0.45 : 0) <= headH || r.top >= vh || r.height === 0) continue;
      any = true;
      const pin = headH;
      const p = s.shot <= 0 ? 1 : clamp((vh - r.top) / Math.max(1, vh - pin));
      const t = s.shot <= 0 ? 0 : s.shot - 1 + smooth(p);
      const v = viewAt(t);
      // hero: model większy i niżej (jak .stage-box w CSS), wystaje poza dolną krawędź ekranu
      const k = s.shot === 0 ? 1.3 : 1;
      const box: Box = s.shot === 0
        ? { x: r.left + r.width / 2, y: r.top + r.height * (0.14 + 0.5 * k), w: r.width * k, h: r.height * k }
        : { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
      let project: (a: Anchor) => [number, number] | null;
      if (mode === 'gl' && gl) {
        const top = Math.max(r.top, pin), bot = Math.min(s.shot === 0 ? r.top + r.height * 1.45 : r.bottom, vh);
        gl.draw(v, box, { scissor: { x: box.x, y: (top + bot) / 2, w: r.width, h: bot - top }, hot: s.shot === iBuild ? hot : null });
        project = (a) => gl!.project(a);
      } else {
        const fi = Math.round(clamp(t, 0, SHOTS.length - 1) * FRAMES_PER_SEGMENT);
        const src = frameUrl(fi);
        if (!s.img.src.endsWith(src)) s.img.src = src;
        const sq = square(box);
        project = (a) => fromFrame(fi, a, sq);
      }
      if (s.shot === iBuild) showDots((a) => { const q = project(a); return q && q[1] > pin + 12 ? q : null; }, clamp(p * 2 - 1), hot);
      if (s.shot === iAbout && nyq) {
        const src = project('de9');
        const f = nyq.getBoundingClientRect();
        setSig(0, src && f.top > r.bottom ? src : null, [[src ? src[0] : 0, f.top - 4]], clamp(p * 2 - 1));
      }
      if (s.shot === iPrice && endBtn) {
        const src = project('de9');
        const b = endBtn.getBoundingClientRect();
        const gx = 6, y = b.bottom + 5;
        setSig(1, src && b.top > r.bottom ? src : null, [[gx, src ? src[1] : 0], [gx, y], [b.right, y]], clamp(p * 2 - 1));
      }
    }
    return any;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(100, now - last) : 16;
    last = now;
    const { t, local } = timeline();
    ts += (t - ts) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(t - ts) < 0.0005) ts = t;
    let animating = false;
    if (phone) renderPhone(local);
    else animating = renderDesktop(now, local);
    if (ts !== t || animating) kick();
    else last = 0;
  };
  const kick = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  };

  // podmiana bez mrugnięcia: render statyczny i płótno mają ten sam kadr, więc zamiana jest
  // natychmiastowa, ale dopiero po narysowaniu pierwszej klatki (dwa rAF)
  const reveal = async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    root.classList.add('stage-live', 'stage-done');
  };

  // ── zdarzenia ──
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { measure(); kick(); });
  phoneMq.addEventListener('change', () => { measure(); kick(); });
  new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else kick(); });
  for (const b of parts) {
    const on = () => { userHot = b.dataset.part as PartKey; kick(); };
    const off = () => { userHot = null; kick(); };
    b.addEventListener('pointerenter', on);
    b.addEventListener('focus', on);
    b.addEventListener('pointerleave', off);
    b.addEventListener('blur', off);
    b.addEventListener('click', on);
  }

  measure();
  ts = timeline().t;

  // klatki: kotwice zawsze (do numerów i sygnału), sama sekwencja tylko w trybie frames
  const loadAnchors = fetch('/frames/anchors.json').then((r) => r.json() as Promise<AnchorsFile>).then((a) => { anchors = a; });

  const start = async () => {
    if (mode === 'frames') {
      await loadAnchors.catch(() => {});
      frameImg.hidden = false;
      kick();
      await reveal();
      // dociągnij całą sekwencję w tle (ok. 0,5 MB), żeby przewijanie nie czekało na sieć
      const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
      idle(() => { for (let i = 0; i < FRAME_COUNT; i++) { const im = new Image(); im.decoding = 'async'; im.src = frameUrl(i); } });
      return;
    }
    try {
      const { createStage } = await import('./stage-gl');
      const accent = getComputedStyle(root).getPropertyValue('--accent').trim() || '#00704a';
      gl = await createStage(canvas, accent);
      measure();
      kick();
      await reveal();
    } catch {
      // brak WebGL w praktyce albo błąd modelu: zostają statyczne rendery
      root.dataset.stageMode = 'static';
    }
  };
  const idleStart = () => {
    const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
    idle(start, { timeout: 2500 });
  };
  if (document.readyState === 'complete') idleStart();
  else addEventListener('load', idleStart, { once: true });
  hide();
}
