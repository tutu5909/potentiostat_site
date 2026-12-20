// Scena 3D „Budowa” (three.js, ładowana leniwie). Model zastępczy z prostych brył
// (src/data/board.ts) do czasu eksportu GLB z KiCada.
// Scrub: postęp przewinięcia sekcji p ∈ [0, 1]
//   0.00–0.40  obrót z izometrii (58°) do widoku prawie z góry (28°)
//   0.15–0.45  elementy unoszą się (widok rozstrzelony)
//   0.45–1.00  kolejne podpisy z liniami odniesienia, licznik n/6
// Renderuje tylko, gdy coś się zmieni (bez pętli).

import {
  WebGLRenderer, Scene, OrthographicCamera, BoxGeometry, Mesh, MeshLambertMaterial,
  HemisphereLight, DirectionalLight, Group, Vector3, Raycaster, Vector2, Color,
} from 'three';
import { BOARD, PARTS, type PartKey } from '../data/board';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2); // ease-in-out
const span = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));

export function mountScene(sec: HTMLElement) {
  const view = sec.querySelector<HTMLElement>('[data-build-view]')!;
  const leaders = sec.querySelector<SVGSVGElement>('[data-build-leaders]')!;
  const counter = sec.querySelector<HTMLElement>('[data-build-n]');
  const items = [...sec.querySelectorAll<HTMLButtonElement>('.build-item')];
  const accent = () => new Color(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#00704a');

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.className = 'build-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  view.prepend(renderer.domElement);

  const scene = new Scene();
  scene.add(new HemisphereLight(0xffffff, 0x60605a, 2.2));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(-40, 120, 60);
  scene.add(sun);

  const model = new Group();
  scene.add(model);
  const pcb = new Mesh(new BoxGeometry(BOARD.w, BOARD.t, BOARD.h), new MeshLambertMaterial({ color: 0x1b3527 }));
  model.add(pcb);

  const mats = { chip: 0x1d1e1c, conn: 0xb7b5ac, usb: 0xc9c7be };
  const parts = new Map<PartKey, { mesh: Mesh; base: number; lift: number; mat: MeshLambertMaterial; color: Color }>();
  for (const p of PARTS) {
    const color = new Color(p.kind === 'chip' ? mats.chip : p.key === 'usb' ? mats.usb : mats.conn);
    const mat = new MeshLambertMaterial({ color });
    const mesh = new Mesh(new BoxGeometry(p.w, p.h, p.d), mat);
    const base = BOARD.t / 2 + p.h / 2;
    mesh.position.set(p.x - BOARD.w / 2, base, p.y - BOARD.h / 2);
    mesh.userData.key = p.key;
    model.add(mesh);
    parts.set(p.key, { mesh, base, lift: p.lift, mat, color });
  }

  const cam = new OrthographicCamera(-1, 1, 1, -1, 1, 1000);
  const target = new Vector3(0, 6, 0);
  let w = 1, h = 1, p = 0, hot: PartKey | null = null, shown = 0;
  const wide = () => innerWidth > 860;

  const size = () => {
    const r = view.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    leaders.setAttribute('viewBox', `0 0 ${w} ${h}`);
  };

  // Kadr: rzut prostopadły dopasowany co klatkę do obrysu płytki i elementów
  // w pełnym rozstrzeleniu (stała skala w trakcie unoszenia, więc bez „pompowania”),
  // z marginesem na znaczniki. Na wąskim ekranie płytka nie jest ucinana.
  const corners: Vector3[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    corners.push(new Vector3((sx * BOARD.w) / 2, (sy * BOARD.t) / 2, (sz * BOARD.h) / 2));
  }
  for (const q of PARTS) {
    const top = BOARD.t / 2 + q.h + q.lift;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      corners.push(new Vector3(q.x - BOARD.w / 2 + (sx * q.w) / 2, top, q.y - BOARD.h / 2 + (sz * q.d) / 2));
    }
  }
  const tmp = new Vector3();
  const fit = () => {
    cam.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of corners) {
      tmp.copy(c).applyMatrix4(cam.matrixWorldInverse);
      x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x);
      y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
    }
    const padPx = 18; // miejsce na kółka z numerami (r = 9 px)
    const a = w / h;
    let hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
    if (hw / hh > a) hh = hw / a; else hw = hh * a;
    const k = 1 / (1 - (2 * padPx) / Math.min(w, h));
    hw *= k; hh *= k;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    cam.left = cx - hw; cam.right = cx + hw; cam.top = cy + hh; cam.bottom = cy - hh;
    cam.updateProjectionMatrix();
  };

  const project = (v: Vector3) => {
    const q = v.clone().project(cam);
    return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h] as const;
  };

  const render = () => {
    // kamera: biegun 58° → 28°, azymut 38° → 0°
    const r = span(p, 0, 0.4);
    const polar = (58 - 30 * r) * (Math.PI / 180);
    const az = (38 - 38 * r) * (Math.PI / 180);
    const R = 300;
    cam.position.set(R * Math.sin(polar) * Math.sin(az), R * Math.cos(polar), R * Math.sin(polar) * Math.cos(az));
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    fit();

    const e = span(p, 0.15, 0.45);
    const order = PARTS.map((q) => q.key);
    shown = p < 0.45 ? 0 : Math.min(6, 1 + Math.floor(((p - 0.45) / 0.5) * 6));
    const active = hot ?? (shown ? order[shown - 1] : null);
    const ac = accent();
    for (const [key, q] of parts) {
      q.mesh.position.y = q.base + q.lift * e;
      q.mat.color.copy(key === active ? ac : q.color);
    }
    renderer.render(scene, cam);
    if (counter) counter.textContent = String(Math.max(shown, hot ? order.indexOf(hot) + 1 : 0) || (p > 0.45 ? 1 : 0));

    // znaczniki i linie odniesienia
    const vr = view.getBoundingClientRect();
    let svg = '';
    PARTS.forEach((q, i) => {
      if (i >= shown && q.key !== hot) return;
      const m = parts.get(q.key)!.mesh;
      const [x, y] = project(new Vector3(m.position.x, m.position.y + q.h / 2, m.position.z));
      const on = q.key === active;
      if (wide() && on) {
        const b = items[i].getBoundingClientRect();
        const lx = b.left - vr.left - 12, ly = b.top - vr.top + 14;
        svg += `<path class="ld${on ? ' on' : ''}" d="M${x.toFixed(1)} ${y.toFixed(1)} L${(lx - 24).toFixed(1)} ${ly.toFixed(1)} H${lx.toFixed(1)}"/>`;
      }
      svg += `<circle class="dot${on ? ' on' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/><text class="dn${on ? ' on' : ''}" x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}">${i + 1}</text>`;
    });
    leaders.innerHTML = svg;
    items.forEach((b, i) => b.classList.toggle('is-hot', PARTS[i].key === active));
  };

  let raf = 0;
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  const onScroll = () => {
    const r = sec.getBoundingClientRect();
    const np = clamp(-r.top / Math.max(1, r.height - innerHeight));
    if (np !== p) { p = np; schedule(); }
  };

  // hover/fokus podpisu ↔ element
  for (const b of items) {
    const k = b.dataset.part as PartKey;
    b.addEventListener('pointerenter', () => { hot = k; schedule(); });
    b.addEventListener('pointerleave', () => { hot = null; schedule(); });
    b.addEventListener('focus', () => { hot = k; schedule(); });
    b.addEventListener('blur', () => { hot = null; schedule(); });
  }
  const ray = new Raycaster();
  const ptr = new Vector2();
  renderer.domElement.addEventListener('pointermove', (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects([...parts.values()].map((q) => q.mesh))[0];
    const k = (hit?.object.userData.key as PartKey) ?? null;
    if (k !== hot) { hot = k; renderer.domElement.style.cursor = k ? 'pointer' : ''; schedule(); }
  });
  renderer.domElement.addEventListener('pointerleave', () => { hot = null; schedule(); });

  new ResizeObserver(() => { size(); schedule(); }).observe(view);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('scroll', onScroll, { passive: true });
  size();
  onScroll();
  render();
  sec.classList.add('scene-live');
}
