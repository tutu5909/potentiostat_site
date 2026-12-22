// 05 Techniki – „oscyloskop”. Sekcja jest przypięta, a scroll przechodzi
// kolejno przez siedem technik: przebieg morfuje do następnego, poprzedni
// zostaje na chwilę jako poświata luminoforu. Zakładki przewijają do techniki.
// Na EIS uchwyt w szczycie półokręgu zmienia R_ct (←/→) i C_dl (↑/↓).
// Komputer (≥ 1200 px): ekran z przebiegami stoi w miejscu modelu sceny bocznej.
// Model kończy najazd na AD5941, zanim sekcja się przypnie (stage.ts); po przypięciu
// chwilę stoi, potem przenika w ekran (--scope-vis, czyta je stage.ts), a pod koniec
// sekcji ekran gaśnie i model wraca.
// Oś czasu przypiętej sekcji: każda technika ma odcinek, w którym jej wykres stoi
// w pełni widoczny; EIS 1,5 raza dłużej niż pozostałe, OCP na końcu nie krócej.
// Odcinki są w sec.techTimeline (czyta je test w tests/browser.test.mjs).
// Bez JS albo przy „ogranicz ruch” zostaje statyczna siatka wszystkich technik.

import { nyquist, resample, type Pt } from '../data/techniques';

interface Item { code: string; name: string; params: string; exc: number[]; resp: number[] }
interface Data { P: { x: number; y: number; w: number; h: number }; eis: { re: number; im: number }; items: Item[]; axes: Record<string, { exc: [string, string]; resp: [string, string] }> }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const N = '\u202f';

export function initTech() {
  const sec = document.querySelector<HTMLElement>('[data-tech]');
  const raw = document.getElementById('tech-data');
  if (!sec || !raw) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const D = JSON.parse(raw.textContent!) as Data;
  const live = sec.querySelector<HTMLElement>('[data-tech-live]')!;
  const grid = sec.querySelector<HTMLElement>('[data-tech-grid]')!;
  const tabs = [...sec.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  const panel = sec.querySelector<HTMLElement>('[role=tabpanel]')!;
  const nameEl = sec.querySelector<HTMLElement>('[data-tech-name]')!;
  const paramsEl = sec.querySelector<HTMLElement>('[data-tech-params]')!;
  const ro = sec.querySelector<HTMLElement>('[data-tech-ro]')!;
  const handle = sec.querySelector<HTMLButtonElement>('[data-handle]')!;
  const plots = (['exc', 'resp'] as const).map((k) => {
    const el = sec.querySelector<HTMLElement>(`.scope-${k}`)!;
    return {
      k,
      trace: el.querySelector<SVGPathElement>('[data-trace]')!,
      glow: el.querySelector<SVGPathElement>('[data-glow]')!,
      ghost: el.querySelector<SVGPathElement>('[data-ghost]')!,
      ax: [el.querySelector<SVGTextElement>(`[data-ax="${k}-x"]`)!, el.querySelector<SVGTextElement>(`[data-ax="${k}-y"]`)!],
    };
  });

  // Niskie okno poniżej 1200 px (telefon w poziomie): przypięty ekran się nie mieści
  // (nagłówek i dolny pasek zabierają połowę wysokości), więc zostaje statyczna siatka
  // wszystkich technik, jak bez JS. Obrót telefonu przełącza tryb w locie.
  const shortMq = matchMedia('(max-width: 1199px) and (max-height: 599px)');
  const pinned = () => !shortMq.matches;
  const setMode = () => {
    live.hidden = !pinned();
    grid.hidden = pinned();
    sec.classList.toggle('tech-on', pinned());
  };
  setMode();

  const { P } = D;
  const pts = (flat: number[]): Pt[] => { const o: Pt[] = []; for (let i = 0; i < flat.length; i += 2) o.push([flat[i], flat[i + 1]]); return o; };
  const shapes = D.items.map((it) => ({ exc: pts(it.exc), resp: pts(it.resp) }));
  const path = (a: Pt[]) => 'M' + a.map(([x, y]) => `${(P.x + x * P.w).toFixed(1)} ${(P.y + (1 - y) * P.h).toFixed(1)}`).join(' L');
  const mix = (a: Pt[], b: Pt[], f: number): Pt[] => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * f, p[1] + (b[i][1] - p[1]) * f]);

  // ── EIS: R_ct i C_dl ──
  let rct = 10_000, cdl = 100e-9;
  const n = shapes[0].resp.length;
  const eisShape = () => resample(nyquist(rct, cdl), n);
  const fmt = (v: number, d = 0) => new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: d }).format(v);
  const cdlTxt = () => (cdl >= 1e-6 ? `${fmt(cdl * 1e6, 2)}${N}µF` : `${fmt(cdl * 1e9, 0)}${N}nF`);
  const updateEis = () => {
    shapes[0].resp = eisShape();
    const f = 1 / (2 * Math.PI * rct * cdl);
    ro.innerHTML = `R<sub>ct</sub> ${fmt(rct / 1000, 1)}${N}kΩ · C<sub>dl</sub> ${cdlTxt()} · f<sub>max</sub> ${f >= 1000 ? `${fmt(f / 1000, 2)}${N}kHz` : `${fmt(f, f < 10 ? 2 : 0)}${N}Hz`}`;
    handle.setAttribute('aria-valuenow', String(rct));
    handle.setAttribute('aria-valuetext', `R_ct ${fmt(rct / 1000, 1)} kΩ, C_dl ${cdlTxt()}`);
    const x = 0.06 + ((100 + rct / 2) / D.eis.re) * 0.88, y = 0.06 + (rct / 2 / D.eis.im) * 0.88;
    handle.style.left = `${((P.x + x * P.w) / 320) * 100}%`;
    handle.style.top = `${((P.y + (1 - y) * P.h) / 200) * 100}%`;
    draw(true);
  };
  handle.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight') rct = clamp(rct + (k === 'ArrowRight' ? 1000 : -1000), 2000, 20_000);
    else if (k === 'ArrowUp' || k === 'ArrowDown') cdl = clamp(cdl * 10 ** (k === 'ArrowUp' ? 0.25 : -0.25), 10e-9, 1e-6);
    else if (k === 'Home') rct = 2000;
    else if (k === 'End') rct = 20_000;
    else return;
    e.preventDefault();
    updateEis();
  });
  handle.addEventListener('pointerdown', (e) => {
    handle.setPointerCapture(e.pointerId);
    const box = handle.parentElement!.getBoundingClientRect();
    const y0 = e.clientY, c0 = cdl;
    const move = (ev: PointerEvent) => {
      const xv = ((ev.clientX - box.left) / box.width) * 320;
      const xn = (xv - P.x) / P.w;
      rct = clamp(Math.round(((((xn - 0.06) / 0.88) * D.eis.re - 100) * 2) / 100) * 100, 2000, 20_000);
      cdl = clamp(c0 * 10 ** ((y0 - ev.clientY) / 80), 10e-9, 1e-6);
      updateEis();
    };
    const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  });

  // ── oś czasu ──
  // Przypięty zakres [s0, s1] (od przyklejenia do odklejenia) dzielony według wag.
  // Komputer: zbliżenie AD5941 (sam model) → przenikanie w ekran → EIS → przejście → CV → … → OCP
  // → przenikanie z powrotem w model. Telefon i tablet: bez przenikania (ekran jest w treści).
  const W = { close: 0.45, fade: 0.9, eis: 1.5, hold: 1, ocp: 1.25, morph: 0.75 };
  const wideMq = matchMedia('(min-width: 1200px)');
  const pin = sec.querySelector<HTMLElement>('.tech-pin')!;
  const last = D.items.length - 1;
  type Span = [number, number];
  const tl = { s0: 0, s1: 1, fadeIn: [0, 0] as Span, holds: [] as Span[], morphs: [] as Span[], fadeOut: [0, 0] as Span };
  (sec as HTMLElement & { techTimeline?: typeof tl }).techTimeline = tl;
  let cur = -1, raf = 0, k = -1;
  const measure = () => {
    const r = sec.getBoundingClientRect();
    const top = r.top + scrollY;
    const wide = wideMq.matches;
    tl.s0 = top - (parseFloat(getComputedStyle(pin).top) || 0);
    tl.s1 = Math.max(tl.s0 + 1, top + r.height - innerHeight);
    const fade = wide ? W.fade : 0;
    const total = (wide ? W.close : 0) + 2 * fade + W.eis + W.hold * (last - 1) + W.ocp + W.morph * last;
    const u = (tl.s1 - tl.s0) / total;
    let x = tl.s0 + (wide ? W.close : 0) * u;
    const span = (w: number): Span => [x, (x += w * u)];
    tl.fadeIn = span(fade);
    tl.holds = []; tl.morphs = [];
    for (let i = 0; i <= last; i++) {
      if (i > 0) tl.morphs.push(span(W.morph));
      tl.holds.push(span(i === 0 ? W.eis : i === last ? W.ocp : W.hold));
    }
    tl.fadeOut = span(fade);
  };
  /** technika i postęp przejścia do następnej (0 = stoi w pełni) dla pozycji scrolla */
  const stateAt = (s: number): [number, number] => {
    if (s < tl.holds[0][1]) return [0, 0];
    for (let q = 0; q < last; q++) {
      const [a, b] = tl.morphs[q];
      if (s < b) return [q, ease(clamp((s - a) / Math.max(1, b - a)))];
      if (s < tl.holds[q + 1][1]) return [q + 1, 0];
    }
    return [last, 0];
  };
  const posOf = (i: number) => (tl.holds[i][0] + tl.holds[i][1]) / 2;

  const select = (i: number) => {
    if (i === cur) return;
    cur = i;
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
    panel.setAttribute('aria-labelledby', tabs[i].id);
    nameEl.textContent = D.items[i].name;
    paramsEl.textContent = D.items[i].params;
    sec.dataset.code = D.items[i].code;
  };

  function draw(force = false) {
    const [i, m] = stateAt(scrollY);
    if (!force && Math.abs(i + m - k) < 1e-4 && cur >= 0) return;
    k = i + m;
    const j = Math.min(last, i + 1);
    for (const pl of plots) {
      const a = shapes[i][pl.k], b = shapes[j][pl.k];
      const d = path(m > 0 ? mix(a, b, m) : a);
      pl.trace.setAttribute('d', d);
      pl.glow.setAttribute('d', d);
      pl.ghost.setAttribute('d', path(a));
      pl.ghost.style.opacity = String(m > 0 ? 0.45 * (1 - m) : 0);
      const lbl = D.axes[D.items[m > 0.5 ? j : i].code][pl.k];
      pl.ax.forEach((t, q) => { if (t.textContent !== lbl[q]) t.textContent = lbl[q]; t.style.opacity = String(m > 0 ? Math.abs(m - 0.5) * 2 : 1); });
    }
    select(m > 0.5 ? j : i);
    const onEis = i === 0 && m < 0.05;
    handle.hidden = !onEis;
    ro.style.visibility = onEis ? 'visible' : 'hidden';
  }
  // przenikanie model ↔ ekran oscyloskopu (tylko komputer; na telefonie ekran jest w treści)
  let shownVis = -1;
  const ramp = (s: number, [a, b]: Span) => clamp((s - a) / Math.max(1, b - a));
  const scope = () => {
    const s = scrollY;
    const vis = wideMq.matches ? ramp(s, tl.fadeIn) * (1 - ramp(s, tl.fadeOut)) : 1;
    const v = Math.round(vis * 1000) / 1000;
    if (v === shownVis) return;
    shownVis = v;
    sec.style.setProperty('--scope-vis', String(v));
    sec.classList.toggle('scope-on', v > 0.01);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); scope(); }); };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => scrollTo({ top: posOf(i), behavior: 'smooth' }));
    t.addEventListener('keydown', (e) => {
      let to = -1;
      if (e.key === 'ArrowRight') to = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') to = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = tabs.length - 1;
      if (to < 0) return;
      e.preventDefault();
      tabs[to].focus();
      scrollTo({ top: posOf(to), behavior: 'smooth' });
    });
  });

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { measure(); draw(true); scope(); });
  wideMq.addEventListener('change', () => { measure(); draw(true); scope(); });
  shortMq.addEventListener('change', () => { setMode(); measure(); draw(true); scope(); });
  new ResizeObserver(() => { measure(); draw(true); scope(); }).observe(document.body);
  measure();
  updateEis();
  scope();
}
