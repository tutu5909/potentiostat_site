// Model płytki sterowany scrollem: jedno płótno (position: fixed) pod treścią,
// które rysuje model tylko w jego miejscach na stronie (slotach z DOM).
//
// Tryby (atrybut data-stage-mode na <html>):
//   gl      – WebGL; three.js ładuje się dopiero po wczytaniu strony i w wolnej
//             chwili (LCP to nagłówek).
//   frames  – słabsze urządzenia, brak WebGL, oszczędzanie danych, programowy
//             renderer: sekwencja klatek WebP z tego samego GLB, przewijana scrollem.
//   static  – „ogranicz ruch” albo brak JS: statyczne rendery w miejscach modelu
//             (w scenie bocznej podmienia je src/scripts/scene.ts).
//
// Komputer (≥ 1200 px):
//   • hero: model stoi w .hero-model; przy pierwszym scrollu płynnie „dokuje” do
//     sceny bocznej (zmniejsza się i przesuwa w jej górną część nad kartą),
//   • scena: kolejne ujęcia sekcji „Co to jest” … „Porównanie” (src/data/shots.ts);
//     gdy sekcja zajmuje środek okna, ujęcie stoi, przy granicy przechodzi do
//     następnego (smoothstep), a obraz dogania stan docelowy z wygładzeniem ~120 ms,
//   • Techniki: najazd na AD5941 kończy się, zanim sekcja się przypnie (0,2 wysokości
//     okna wcześniej); potem model gaśnie, a w tym samym miejscu zapala się ekran
//     oscyloskopu (--scope-vis z tech.ts),
//   • scena gaśnie przy szerokich tabelach i od sekcji Cena (scene.ts: .is-off),
//   • Cena: osobne, największe ujęcie w .price-model.
// Model rysuje się tylko w prostokącie swojego miejsca (scissor), więc tekst nigdy
// na nim nie leży. Telefon i tablet (< 1200 px): model w hero i w pasie Budowy.
// Rysujemy tylko, gdy coś się zmienia; pauza, gdy karta przeglądarki jest ukryta.

import { SHOTS, viewAt, smooth, shotIndex, keyFrame, frameUrl, FRAMES_PER_SEGMENT, FRAME_COUNT, type Box, type View } from '../data/shots';
import { PARTS, type PartKey } from '../data/board';
import type { Stage as GlStage, Anchor } from './stage-gl';

type Mode = 'gl' | 'frames' | 'static';
interface AnchorsFile { px: number; anchors: Record<string, [number, number] | null>[] }
/** Prostokąt przycięcia w px okna: lewo, góra, prawo, dół. */
interface Clip { l: number; t: number; r: number; b: number }
type Pt = [number, number];

const SVG = 'http://www.w3.org/2000/svg';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = 120; // ms – wygładzanie scrollu
const SWAY_PERIOD = 24_000; // ms – bardzo powolny obrót w hero i w finale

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
  // telefon i tablet (ekran dotykowy): klatki. Model z KiCada to 217 tys. trójkątów (1,4 MB), a w hero
  // obraca się bez przerwy, więc słaba karta graficzna telefonu rysowałaby go co klatkę. Przed pobraniem
  // modelu nie da się sprawdzić, czy telefon da radę; klatki przy CPU zwolnionym 4× trzymają 60 fps.
  if (matchMedia('(pointer: coarse)').matches) return 'frames';
  return gpuOk() ? 'gl' : 'frames';
}

const boxOf = (r: DOMRect): Box => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
const lerpBox = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const lerpClip = (a: Clip, b: Clip, t: number): Clip => ({ l: lerp(a.l, b.l, t), t: lerp(a.t, b.t, t), r: lerp(a.r, b.r, t), b: lerp(a.b, b.b, t) });
/** Kwadrat, w który wpisany jest model (jak object-fit: contain klatki). */
const square = (b: Box) => { const s = Math.min(b.w, b.h); return { x: b.x - s / 2, y: b.y - s / 2, s }; };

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
  const headBg = document.querySelector<HTMLElement>('.masthead-bg');
  const scene = document.querySelector<HTMLElement>('[data-scene]');
  const slot = (name: string) => document.querySelector<HTMLElement>(`.stage-${name}`);
  const heroEl = slot('hero'), dockEl = slot('dock'), priceEl = slot('price'), stripEl = slot('strip');
  const imgOf = (el: HTMLElement | null) => el?.querySelector<HTMLImageElement>('[data-stage-img]') ?? null;
  const heroImg = imgOf(heroEl), stripImg = imgOf(stripEl);
  const heroText = document.querySelector<HTMLElement>('.hero-text');
  const priceSec = document.getElementById('price');
  const priceText = priceSec?.querySelector<HTMLElement>('.sec-text') ?? null;
  // podpis pod płytką w Cenie („Render płytki bez obudowy”): model rysuje się tylko nad nim
  const priceCap = priceSec?.querySelector<HTMLElement>('.price-cap') ?? null;
  const tech = document.getElementById('tech');
  const screenPlot = document.querySelector<HTMLElement>('[data-signal-to] .fig-plot');
  const screenFig = document.querySelector<HTMLElement>('[data-signal-to]');
  const endBtn = document.querySelector<HTMLElement>('[data-signal-end]');
  const parts = [...document.querySelectorAll<HTMLButtonElement>('[data-part]')];
  const wideMq = matchMedia('(min-width: 1200px)');
  // prostokąty (px okna), w których ostatnia klatka narysowała model; czyta je test
  // „treść nie nachodzi na model” (tests/browser.test.mjs), bez zapisu do DOM
  const drawn: Clip[] = [];
  (fx as HTMLElement & { stageClips?: Clip[] }).stageClips = drawn;
  const iAbout = shotIndex('about'), iBuild = shotIndex('build'), iTech = shotIndex('tech'), iCompare = shotIndex('compare'), iPrice = shotIndex('price');
  const dockIds = SHOTS.slice(0, iCompare + 1).map((s) => s.id);
  const secs = dockIds.map((id) => document.querySelector<HTMLElement>(`[data-shot="${id}"]`));
  const sigLabel = root.lang === 'pl' ? 'sygnał → WE' : 'signal → WE';

  // ── nakładka: sygnał z DE-9, numery części, linia odniesienia ──
  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, cls: string, parent: Element = overlay) => {
    const e = document.createElementNS(SVG, tag);
    e.setAttribute('class', cls);
    parent.appendChild(e);
    return e;
  };
  // 0: hero (z podpisem „sygnał → WE”), 1: Cena (sama linia do „Wypróbuj demo”)
  const sigs = [0, 1].map((k) => {
    const g = mk('g', 'ov-sig');
    const path = mk('path', 'ov-path', g);
    path.setAttribute('pathLength', '1');
    const dot = mk('circle', 'ov-src', g);
    dot.setAttribute('r', '3.5');
    const txt = k === 0 ? mk('text', 'ov-cap', g) : null;
    if (txt) txt.textContent = sigLabel;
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
    // synchronizacja model → lista (lista → model robi scene.ts): najechanie podświetla pozycję,
    // kliknięcie przewija listę do niej; z klawiatury to samo dają przyciski na liście
    const hot = (key: PartKey | null) => document.dispatchEvent(new CustomEvent('part-hot', { detail: key }));
    g.addEventListener('pointerenter', () => hot(p.key));
    g.addEventListener('pointerleave', () => hot(null));
    g.addEventListener('click', () => {
      const btn = parts.find((b) => b.dataset.part === p.key);
      btn?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    return { key: p.key, g };
  });

  // ── pomiary układu ──
  let vw = 0, vh = 0, wide = true, gut = 24, stickyTop = 72, techPinTop = 0;
  let tops: number[] = [], bots: number[] = [];
  /** miejsce modelu w hero w chwili, gdy strona jest na samej górze (model nie odjeżdża z hero, tylko dokuje) */
  let heroHome: Box | null = null;
  const measure = () => {
    vw = fx.clientWidth || innerWidth;
    vh = fx.clientHeight || innerHeight;
    wide = wideMq.matches;
    const cs = getComputedStyle(root);
    gut = parseFloat(cs.getPropertyValue('--gut')) || 24;
    stickyTop = scene ? parseFloat(getComputedStyle(scene).top) || 72 : 72;
    const pin = tech?.querySelector<HTMLElement>('.tech-pin');
    techPinTop = pin ? parseFloat(getComputedStyle(pin).top) || 0 : 0;
    const y = scrollY;
    tops = secs.map((el) => (el ? el.getBoundingClientRect().top + y : 0));
    bots = secs.map((el) => (el ? el.getBoundingClientRect().bottom + y : 0));
    if (heroEl) { const r = heroEl.getBoundingClientRect(); heroHome = { x: r.left + r.width / 2, y: r.top + y + r.height / 2, w: r.width, h: r.height }; }
    overlay.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    gl?.resize(vw, vh, Math.min(devicePixelRatio || 1, wide ? 2 : 1.5));
  };
  const headBottom = () => (headBg ? Math.max(0, headBg.getBoundingClientRect().bottom) : 0);

  /** Docelowe t sceny (indeks ujęcia z częścią ułamkową, 0 … iCompare). */
  const timeline = () => {
    const s = scrollY;
    // hero → „Co to jest”: dokowanie przy pierwszym scrollu (60 % wysokości okna)
    const D = vh * 0.6;
    if (s < D) return smooth(clamp(s / D));
    const a = s + vh * 0.5;
    const m = (i: number) => Math.min(0.35 * vh, 0.3 * (bots[i] - tops[i]));
    // Techniki: kamera jest na AD5941 już 0,2 okna przed przypięciem sekcji (top − techPinTop)
    const hs = (i: number) => (i === iAbout ? -Infinity : i === iTech ? tops[i] - techPinTop + 0.3 * vh : tops[i] + m(i));
    const he = (i: number) => (i === iCompare ? Infinity : bots[i] - m(i));
    for (let i = iAbout; i <= iCompare; i++) {
      if (a < hs(i)) {
        const e = he(i - 1), st = hs(i);
        return i - 1 + smooth(clamp((a - e) / Math.max(1, st - e)));
      }
      if (a <= he(i)) return i;
    }
    return iCompare;
  };

  // ── stan ──
  let gl: GlStage | null = null;
  let ts = 0, last = 0, raf = 0, frameIdx = -1, alpha = 1;
  let anchors: AnchorsFile | null = null;

  /** Punkt kotwicy w klatce WebP → ekran. */
  const fromFrame = (fi: number, a: Anchor, sq: { x: number; y: number; s: number }): Pt | null => {
    const p = anchors?.anchors[fi]?.[a];
    return p ? [sq.x + p[0] * sq.s, sq.y + p[1] * sq.s] : null;
  };

  /** Ścieżka ortogonalna przez wolny pas między kolumnami. */
  const route = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
  // Podpis „sygnał → WE” stoi na pustym tle obok linii, nigdy na złączu: przy ostatnim pionowym
  // odcinku, po jego prawej stronie (po lewej jest tekst albo rycina), tuż nad zakrętem do celu,
  // czyli najdalej od płytki. Pojawia się, gdy rysowana linia go minie; przy krótkim odcinku
  // (przejścia przy przewijaniu) podpisu nie ma. Wymiary dla kroju 11 px.
  const CAP = { gap: 8, asc: 9, desc: 3, min: 72 };
  let capW = 0; // szerokość podpisu: mierzona raz i jeszcze raz po wczytaniu fontów
  document.fonts?.ready.then(() => (capW = 0));
  const setSig = (k: number, src: Pt | null, pts: Pt[] | null, reveal: number) => {
    const s = sigs[k];
    if (!src || !pts || reveal <= 0.01) { s.g.style.opacity = '0'; return; }
    s.g.style.opacity = '1';
    const all = [src, ...pts];
    s.path.setAttribute('d', route(all));
    s.path.style.strokeDashoffset = String(1 - reveal);
    s.dot.setAttribute('cx', src[0].toFixed(1));
    s.dot.setAttribute('cy', src[1].toFixed(1));
    const txt = s.txt;
    if (!txt) return;
    // x, linia bazowa, droga od złącza do miejsca, w którym linia dochodzi do podpisu
    let total = 0, cap: [number, number, number] | null = null;
    for (let i = 1; i < all.length; i++) {
      const [x0, y0] = all[i - 1], [x1, y1] = all[i];
      const dy = y1 - y0;
      if (Math.abs(x1 - x0) < 0.5 && Math.abs(dy) >= CAP.min) {
        const base = dy > 0 ? y1 - CAP.gap - CAP.desc : y1 + CAP.gap + CAP.asc;
        cap = [x1 + CAP.gap, base, total + (dy > 0 ? base - CAP.asc - y0 : y0 - base - CAP.desc)];
      }
      total += Math.abs(x1 - x0) + Math.abs(dy);
    }
    if (!cap) { txt.style.opacity = '0'; return; }
    if (!capW) capW = txt.getComputedTextLength() || 82;
    // przy prawej krawędzi okna podpis przechodzi na lewą stronę linii
    const x = cap[0] + capW + 6 > vw ? cap[0] - 2 * CAP.gap - capW : cap[0];
    txt.setAttribute('x', x.toFixed(1));
    txt.setAttribute('y', cap[1].toFixed(1));
    txt.style.opacity = clamp((reveal * total - cap[2]) / 16).toFixed(3);
  };

  const showDots = (project: (a: Anchor) => Pt | null, a: number, hot: PartKey | null, top: number) => {
    let hp: Pt | null = null;
    for (const d of dots) {
      const p = a > 0.01 ? project(d.key) : null;
      if (!p || p[1] - 16 < top + 12) { d.g.style.opacity = '0'; d.g.style.pointerEvents = 'none'; continue; }
      d.g.style.opacity = String(a);
      d.g.style.pointerEvents = a > 0.5 ? 'auto' : 'none';
      d.g.setAttribute('transform', `translate(${p[0].toFixed(1)} ${(p[1] - 16).toFixed(1)})`);
      d.g.classList.toggle('on', d.key === hot);
      if (d.key === hot) hp = [p[0], p[1] - 16];
    }
    const btn = hot && parts.find((b) => b.dataset.part === hot);
    if (wide && hp && btn && a > 0.5) {
      const r = btn.getBoundingClientRect();
      const y0 = r.top + r.height / 2;
      if (y0 > top && y0 < vh) {
        const gx = Math.min(hp[0] - 24, r.right + gut);
        leader.setAttribute('d', route([[r.right + 6, y0], [gx, y0], [gx, hp[1]], [hp[0] - 12, hp[1]]]));
        leader.style.opacity = String(a);
        return;
      }
    }
    leader.style.opacity = '0';
  };

  /** Rysuje ujęcie w ramce `box`, przycięte do `clip`; zwraca rzutowanie kotwic. */
  const drawAt = (v: View, t: number, box: Box, clip: Clip, sway: number, hot: PartKey | null, img: HTMLImageElement | null) => {
    drawn.push({ ...clip });
    if (mode === 'gl' && gl) {
      const w = Math.max(0, clip.r - clip.l), h = Math.max(0, clip.b - clip.t);
      if (w < 1 || h < 1) return () => null;
      gl.draw(v, box, { swayDeg: sway, hot, scissor: { x: clip.l + w / 2, y: clip.t + h / 2, w, h } });
      return (a: Anchor) => gl!.project(a);
    }
    const fi = Math.round(clamp(t, 0, SHOTS.length - 1) * FRAMES_PER_SEGMENT);
    const sq = square(box);
    if (img) {
      // telefon: klatka w obrazku miejsca modelu
      const src = frameUrl(fi);
      if (!img.src.endsWith(src)) img.src = src;
    } else {
      // komputer: jedna klatka na płótnie, przycięta jak scissor
      if (fi !== frameIdx) { frameIdx = fi; frameImg.src = frameUrl(fi); }
      const k = sq.s / 720;
      frameImg.style.transform = `translate(${sq.x.toFixed(1)}px, ${sq.y.toFixed(1)}px) scale(${k.toFixed(4)})`;
      const ins = [(clip.t - sq.y) / k, (sq.x + sq.s - clip.r) / k, (sq.y + sq.s - clip.b) / k, (clip.l - sq.x) / k].map((v) => `${Math.max(0, v).toFixed(1)}px`);
      frameImg.style.clipPath = `inset(${ins.join(' ')})`;
    }
    return (a: Anchor) => fromFrame(fi, a, sq);
  };

  const hotNow = (): PartKey | null => (scene?.dataset.hot as PartKey | undefined) ?? null;
  const scopeVis = () => (tech ? parseFloat(tech.style.getPropertyValue('--scope-vis')) || 0 : 0);

  // przejrzystość sceny: gaśnie przy szerokich tabelach i od Ceny; w Technikach przenika w oscyloskop
  const alphaGoal = () => (scene?.classList.contains('is-off') ? 0 : 1) * (1 - clamp(scopeVis()));

  // ── komputer: scena (hero → dok) i finał w Cenie ──
  const renderWide = (now: number, dt: number) => {
    const head = headBottom();
    let animating = false;
    if (mode === 'gl' && gl) gl.clear();

    const target = alphaGoal();
    alpha += (target - alpha) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(target - alpha) < 0.01) alpha = target;
    else animating = true;

    // finał w Cenie
    const pr = priceEl?.getBoundingClientRect();
    const ps = priceSec?.getBoundingClientRect();
    const priceOn = !!pr && !!ps && pr.width > 0 && pr.bottom > head && pr.top < vh && alpha < 0.05;

    // ── scena: hero → dok → … → Porównanie ──
    if (alpha > 0.01 && heroHome && dockEl) {
      const v = viewAt(ts);
      const dr = dockEl.getBoundingClientRect();
      // miejsce w scenie: jak po przyklejeniu (model czeka, aż karta dojedzie), a pod koniec odjeżdża z nią
      const dTop = Math.min(dr.top, stickyTop);
      const dock: Box = { x: dr.left + dr.width / 2, y: dTop + dr.height / 2, w: dr.width, h: dr.height };
      const dockClip: Clip = { l: dr.left - gut / 2, t: Math.max(head, dTop), r: vw, b: dTop + dr.height + 8 };
      const k = clamp(ts);
      let box = dock, clip = dockClip;
      if (k < 1) {
        const ht = heroText?.getBoundingClientRect();
        const heroClip: Clip = { l: (ht ? ht.right : dr.left) + gut / 2, t: head, r: vw, b: vh };
        box = lerpBox(heroHome, dock, k);
        clip = lerpClip(heroClip, dockClip, k);
      }
      const swing = v.sway > 0.01 ? v.sway * Math.sin((now / SWAY_PERIOD) * Math.PI * 2) : 0;
      if (swing) animating = true;
      const hot = Math.abs(ts - iBuild) < 0.5 ? hotNow() : null;
      const project = drawAt(v, ts, box, clip, swing, hot, null);
      // sygnał DE-9 → ekran przyrządu w hero (gaśnie z początkiem dokowania)
      const ra = clamp(1 - k * 3);
      if (ra > 0 && screenPlot) {
        const src = project('de9');
        const r = screenPlot.getBoundingClientRect();
        const ty = clamp(r.top + r.height * 0.45, head + 8, vh - 8);
        const gx = src ? Math.max(r.right + 14, Math.min(src[0] - 20, clip.l - 4)) : 0;
        setSig(0, src && src[0] > r.right + 24 ? src : null, [[gx, src ? src[1] : 0], [gx, ty], [r.right + 4, ty]], ra);
      } else setSig(0, null, null, 0);
      // numery części w Budowie
      showDots(project, alpha * clamp(1.4 - Math.abs(ts - iBuild) * 2.4), hot, Math.max(head, dTop));
    } else {
      setSig(0, null, null, 0);
      showDots(() => null, 0, null, 0);
      if (mode === 'frames') frameImg.style.clipPath = 'inset(50%)';
    }

    if (priceOn && pr && ps) {
      const v = viewAt(iPrice);
      const box = boxOf(pr);
      const tx = priceText?.getBoundingClientRect();
      const cap = priceCap?.getBoundingClientRect();
      const capTop = cap && cap.height > 0 ? cap.top - 2 : Infinity;
      const clip: Clip = { l: Math.max(tx ? tx.right + gut / 2 : 0, pr.left - gut / 2), t: Math.max(head, ps.top), r: vw, b: Math.min(vh, ps.bottom, capTop) };
      const swing = SHOTS[iPrice].sway * Math.sin((now / SWAY_PERIOD) * Math.PI * 2);
      animating = true;
      let project: (a: Anchor) => Pt | null;
      if (mode === 'gl' && gl) project = drawAt(v, iPrice, box, clip, swing, null, null);
      else { const sq = square(box); project = (a) => fromFrame(keyFrame('price'), a, sq); } // klatki: finał to obrazek w miejscu
      // sygnał DE-9 → „Wypróbuj demo”: wchodzi w prawą krawędź przycisku na wysokości jego środka
      // (koniec 1 px pod przyciskiem, który leży nad nakładką). Drugi przycisk stoi na komputerze
      // pod tym (site.css, .cta-final), więc linia nie przechodzi pod żadnym przyciskiem.
      if (endBtn) {
        const src = project('de9');
        const r = endBtn.getBoundingClientRect();
        const reveal = clamp((vh - ps.top) / (vh * 0.6));
        const gx = src ? Math.max(r.right + 24, Math.min(src[0] - 24, clip.l)) : 0;
        const y = r.top + r.height / 2;
        setSig(1, src && src[0] > r.right + 40 && y > head && y < vh ? src : null, [[gx, src ? src[1] : 0], [gx, y], [r.right - 1, y]], reveal);
      }
    } else setSig(1, null, null, 0);

    const layer = mode === 'gl' ? canvas : frameImg;
    layer.style.opacity = priceOn ? '1' : alpha.toFixed(3);
    leader.style.visibility = priceOn ? 'hidden' : '';
    return animating;
  };

  // ── telefon i tablet: model w hero i w pasie Budowy ──
  const renderNarrow = () => {
    const head = headBottom();
    if (mode === 'gl' && gl) gl.clear();
    canvas.style.opacity = '1';
    leader.style.opacity = '0';
    setSig(1, null, null, 0);
    let animating = false, any = false;
    // hero: duży model wystaje poza dolną krawędź pierwszego ekranu (jak .stage-box w CSS)
    if (heroEl && heroImg) {
      const r = heroEl.getBoundingClientRect();
      const f = screenFig?.getBoundingClientRect();
      const bottom = Math.min(vh, f ? f.top : r.bottom + r.height * 0.45);
      if (r.top < vh && bottom > head) {
        any = true;
        const box = boxOf(heroImg.getBoundingClientRect());
        const clip: Clip = { l: r.left, t: Math.max(head, r.top), r: r.right, b: bottom };
        const sway = SHOTS[0].sway * Math.sin((performance.now() / SWAY_PERIOD) * Math.PI * 2);
        animating = mode === 'gl';
        const project = drawAt(viewAt(0), 0, box, clip, mode === 'gl' ? sway : 0, null, mode === 'gl' ? null : heroImg);
        // sygnał DE-9 → ekran przyrządu pod modelem
        const src = project('de9');
        if (src && f && f.top > src[1] + 20 && src[1] > head) {
          setSig(0, src, [[src[0], f.top - 4]], clamp((vh - f.top) / (vh * 0.4) + 0.4));
        } else setSig(0, null, null, 0);
      } else setSig(0, null, null, 0);
    }
    // Budowa: pas przypięty pod nagłówkiem; przy wjeździe płytka obraca się i rozkłada
    if (stripEl && stripImg) {
      const r = stripEl.getBoundingClientRect();
      if (r.bottom > head && r.top < vh && r.height > 0) {
        any = true;
        const p = clamp((vh - r.top) / Math.max(1, vh - head));
        const t = iBuild - 1 + smooth(p);
        const box = boxOf(stripImg.getBoundingClientRect());
        const clip: Clip = { l: r.left, t: Math.max(head, r.top), r: r.right, b: Math.min(vh, r.bottom) };
        const hot = hotNow();
        const project = drawAt(viewAt(t), t, box, clip, 0, hot, mode === 'gl' ? null : stripImg);
        showDots(project, clamp(p * 2 - 1), hot, clip.t);
      } else showDots(() => null, 0, null, 0);
    }
    if (!any) { setSig(0, null, null, 0); }
    return animating;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(100, now - last) : 16;
    last = now;
    const t = wide ? timeline() : 0;
    drawn.length = 0;
    ts += (t - ts) * (1 - Math.exp(-dt / TAU));
    if (Math.abs(t - ts) < 0.0005) ts = t;
    const animating = wide ? renderWide(now, dt) : renderNarrow();
    if (ts !== t || animating) kick();
    else last = 0;
  };
  const kick = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  };
  // dla testów: bieżące ujęcie (indeks z częścią ułamkową), przejrzystość modelu w scenie i czy scena
  // dogoniła scroll, czyli kamera i przenikanie stoją na celu liczonym teraz (obrót w hero i w Cenie
  // trwa dalej). Bez karty graficznej klatka trwa do kilkuset ms, więc testy czekają na to, nie na czas.
  (fx as HTMLElement & { stageNow?: () => { t: number; alpha: number; settled: boolean } }).stageNow = () => ({
    t: ts,
    alpha,
    settled: ts === (wide ? timeline() : 0) && (!wide || alpha === alphaGoal()),
  });

  // podmiana bez mrugnięcia: render statyczny i płótno mają ten sam kadr, więc zamiana jest
  // natychmiastowa, ale dopiero po narysowaniu pierwszej klatki (dwa rAF)
  const reveal = async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    root.classList.add('stage-live', 'stage-done');
  };

  // ── zdarzenia ──
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { measure(); kick(); });
  wideMq.addEventListener('change', () => { measure(); kick(); });
  new ResizeObserver(() => { measure(); kick(); }).observe(document.body);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else kick(); });
  // aktywna część (scene.ts) i stan sceny zmieniają się bez scrolla
  if (scene) new MutationObserver(kick).observe(scene, { attributes: true, attributeFilter: ['data-hot', 'class'] });
  if (tech) new MutationObserver(kick).observe(tech, { attributes: true, attributeFilter: ['style'] });

  measure();
  ts = wide ? timeline() : 0;

  // klatki: kotwice zawsze (do numerów i sygnału), sama sekwencja tylko w trybie frames
  const loadAnchors = fetch('/frames/anchors.json').then((r) => r.json() as Promise<AnchorsFile>).then((a) => { anchors = a; kick(); });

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
  sigs.forEach((s) => (s.g.style.opacity = '0'));
  dots.forEach((d) => (d.g.style.opacity = '0'));
  leader.style.opacity = '0';
}
