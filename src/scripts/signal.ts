// Linia sygnału: jedyny element czysto dekoracyjny.
//
// Główna linia (pień) wychodzi ze złącza DE-9 na płytce w hero, schodzi po
// dolnej krawędzi hero do lewego marginesu strony i biegnie nim pionowo aż do
// przycisku „Wypróbuj demo” w sekcji zestawu, który podkreśla.
// Przy numerze każdej sekcji od pnia odchodzi poziome odgałęzienie do małego
// „ekranu” (.scope) z przebiegiem pasującym do treści sekcji. Ekran leży
// w kolumnie marginesu, więc linia nigdy nie wchodzi na treść.
//
// Rysowanie: scroll natywny, bez wygładzania. Końcówka pnia jest na 72 %
// wysokości okna; ekran rysuje się, gdy jego linia bazowa mija tę wysokość
// (odgałęzienie, potem przebieg od lewej do prawej, na ~220 px przewinięcia).
// Animowane tylko stroke-dashoffset, transform i clip-path.
// Przy „ogranicz ruch” wszystko jest od razu narysowane.

import { scopeU, SCOPE, type ScopeShape } from '../data/waves';

type Pt = [number, number];

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const TIP = 0.72;
const SWEEP = 220;

interface Scope {
  el: HTMLElement;
  shape: ScopeShape;
  wave: SVGSVGElement;
  tap: HTMLElement;
  dot: HTMLElement;
  cap: HTMLElement | null;
  dx: number;
  w: number;
  h: number;
  last: number;
}

export function initSignal() {
  const svg = document.querySelector<SVGSVGElement>('[data-signal-svg]');
  const path = svg?.querySelector<SVGPathElement>('[data-signal-path]');
  const dark = svg?.querySelector<SVGPathElement>('[data-signal-dark]');
  const clip = svg?.querySelector<SVGClipPathElement>('[data-signal-clip]');
  const head = svg?.querySelector<SVGCircleElement>('[data-signal-head]');
  const start = svg?.querySelector<SVGTextElement>('[data-signal-start]');
  const host = svg?.parentElement;
  if (!svg || !path || !dark || !clip || !head || !start || !host) return;

  const scopes: Scope[] = [...document.querySelectorAll<HTMLElement>('[data-scope]')].map((el) => ({
    el,
    shape: el.dataset.scope as ScopeShape,
    wave: el.querySelector('svg')!,
    tap: el.querySelector<HTMLElement>('.scope-tap')!,
    dot: el.querySelector<HTMLElement>('.scope-dot')!,
    cap: el.querySelector<HTMLElement>('.scope-cap'),
    dx: 0, w: 0, h: 0, last: -1,
  }));

  let total = 0;
  let ys = new Float32Array(0); // najniższe y osiągnięte do danej długości
  let xs = new Float32Array(0);
  let yv = new Float32Array(0);
  const STEP = 6;

  function build() {
    const hr = host!.getBoundingClientRect();
    const ox = hr.left, oy = hr.top;
    const pad = parseFloat(getComputedStyle(host!).paddingLeft) || 16;
    const wide = innerWidth > 860;
    const X0 = wide ? pad - 14 : Math.max(5, pad - 10);
    const H = host!.scrollHeight;
    svg!.setAttribute('width', String(hr.width));
    svg!.setAttribute('height', String(H));
    svg!.setAttribute('viewBox', `0 0 ${hr.width} ${H}`);

    // pień
    const pts: Pt[] = [];
    const origin = document.querySelector('[data-signal-origin]');
    const hero = document.querySelector('.hero');
    if (origin && hero) {
      const o = origin.getBoundingClientRect();
      const hb = hero.getBoundingClientRect().bottom - oy - 0.5;
      const sx = o.left + o.width / 2 - ox, sy = o.top + o.height / 2 - oy;
      pts.push([sx, sy], [sx, hb], [X0, hb]);
      // podpis startu: obok pionowego odcinka, pod złączem
      start!.setAttribute('x', (sx + 8).toFixed(1));
      start!.setAttribute('y', Math.min(hb - 8, sy + 18).toFixed(1));
    } else {
      pts.push([X0, 0]);
    }
    const end = document.querySelector('[data-signal-end]');
    if (end) {
      const b = end.getBoundingClientRect();
      const by = b.bottom - oy + 7;
      pts.push([X0, by], [b.left - ox, by], [b.right - ox, by]);
    } else {
      pts.push([X0, H]);
    }
    const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');
    path!.setAttribute('d', d);
    dark!.setAttribute('d', d);

    // w ciemnych sekcjach ta sama linia w kolorze akcentu ciemnego motywu
    clip!.innerHTML = [...document.querySelectorAll('.sec-dark')].map((s) => {
      const r = s.getBoundingClientRect();
      return `<rect x="-50" y="${(r.top - oy).toFixed(1)}" width="${hr.width + 100}" height="${r.height.toFixed(1)}"/>`;
    }).join('');

    total = path!.getTotalLength();
    const n = Math.ceil(total / STEP) + 1;
    ys = new Float32Array(n); xs = new Float32Array(n); yv = new Float32Array(n);
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const p = path!.getPointAtLength(Math.min(total, i * STEP));
      maxY = Math.max(maxY, p.y);
      ys[i] = maxY; xs[i] = p.x; yv[i] = p.y;
    }
    path!.style.strokeDasharray = dark!.style.strokeDasharray = `${total} ${total}`;

    // odgałęzienia: od pnia (X0) do lewej krawędzi ekranu
    for (const s of scopes) {
      const r = s.wave.getBoundingClientRect();
      s.dx = Math.max(0, r.left - (ox + X0));
      s.w = r.width; s.h = r.height;
      s.el.style.setProperty('--dx', `${s.dx.toFixed(1)}px`);
      s.last = -1;
    }
    svg!.classList.add('is-built');
    draw();
  }

  let raf = 0;
  function draw() {
    raf = 0;
    if (!total) return;
    const still = reduced();
    const tipY = innerHeight * TIP;

    // pień
    let len = total;
    if (!still) {
      const target = tipY - host!.getBoundingClientRect().top;
      let lo = 0, hi = ys.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] >= target) hi = m; else lo = m + 1; }
      len = Math.min(total, lo * STEP);
      head!.setAttribute('cx', xs[lo].toFixed(1));
      head!.setAttribute('cy', yv[lo].toFixed(1));
    }
    path!.style.strokeDashoffset = dark!.style.strokeDashoffset = String(total - len);
    head!.style.opacity = !still && len > 1 && len < total - 1 ? '1' : '0';

    // ekrany: najpierw odczyty, potem zapisy
    const ps = scopes.map((s) => (still ? 1 : clamp((tipY - (s.wave.getBoundingClientRect().top + s.h)) / SWEEP)));
    scopes.forEach((s, i) => {
      const p = ps[i];
      if (p === s.last) return;
      s.last = p;
      const all = s.dx + s.w || 1;
      const a = s.dx ? clamp((p * all) / s.dx) : 1; // odgałęzienie
      const b = clamp((p * all - s.dx) / (s.w || 1)); // przebieg
      s.tap.style.transform = `scaleX(${a.toFixed(4)})`;
      s.wave.style.clipPath = `inset(-4px ${((1 - b) * 100).toFixed(2)}% -4px -4px)`;
      const amp = s.h * (1 - SCOPE.top / SCOPE.h);
      const u = scopeU(s.shape, b);
      s.dot.style.transform = `translate(${(b * s.w).toFixed(1)}px, ${(-u * amp).toFixed(1)}px)`;
      s.dot.style.opacity = b > 0 && b < 1 ? '1' : '0';
      s.cap?.classList.toggle('is-on', b >= 1);
    });
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };

  let t: number | undefined;
  const rebuild = () => { clearTimeout(t); t = window.setTimeout(build, 120); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(host);
  document.fonts?.ready.then(build);
  setTimeout(build, 900); // po wjeździe płytki w hero
  build();
}
