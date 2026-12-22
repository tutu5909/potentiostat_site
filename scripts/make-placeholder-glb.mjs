// Zastępczy model płytki (GLB) do czasu eksportu z KiCada.
// Uruchom: node scripts/make-placeholder-glb.mjs  →  assets-src/placeholder/board.glb
// Potem:   node scripts/prepare-glb.mjs           →  public/models/board.glb (kompresja)
//
// Układ jak w eksporcie z KiCada (po normalizacji w przeglądarce):
// jednostki mm, płytka w płaszczyźnie XZ, Y w górę, środek płytki w (0, 0, 0).
// Węzły nazwane oznaczeniami ze schematu (PCB, U1, U2, U5, J1, J2, J3, C1…),
// materiały nazwane tak, żeby mapowanie w src/scripts/stage-gl.ts je rozpoznało.
// Wymiary są ZASTĘPCZE (src/data/board.ts).

import { Document, NodeIO } from '@gltf-transform/core';
import { mkdirSync } from 'node:fs';
import { BOARD, PARTS } from '../src/data/board.ts';

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('board');
const root = doc.createNode('board');
scene.addChild(root);

const MAT = {};
const mat = (name, rgb, metal = 0, rough = 0.6) => {
  if (!MAT[name]) {
    MAT[name] = doc.createMaterial(name).setBaseColorFactor([...rgb, 1]).setMetallicFactor(metal).setRoughnessFactor(rough);
  }
  return MAT[name];
};
const M = {
  mask: () => mat('soldermask', [0.08, 0.22, 0.14], 0, 0.45),
  trace: () => mat('soldermask_copper', [0.12, 0.3, 0.19], 0, 0.42),
  enig: () => mat('copper_enig', [0.85, 0.66, 0.3], 1, 0.28),
  silk: () => mat('silkscreen', [0.93, 0.92, 0.88], 0, 0.8),
  ic: () => mat('ic_body', [0.07, 0.075, 0.08], 0, 0.55),
  shell: () => mat('metal_shell', [0.8, 0.8, 0.78], 1, 0.32),
  pin: () => mat('pin_metal', [0.86, 0.86, 0.84], 1, 0.25),
  plastic: () => mat('connector_plastic', [0.11, 0.11, 0.115], 0, 0.6),
  ceramic: () => mat('ceramic', [0.72, 0.64, 0.48], 0, 0.6),
  hole: () => mat('drill', [0.02, 0.02, 0.02], 0, 0.9),
};

/** Zbiera prostopadłościany (i walce) w jedną siatkę na materiał. */
class Builder {
  constructor() { this.groups = new Map(); }
  _g(m) { if (!this.groups.has(m)) this.groups.set(m, { p: [], n: [], i: [] }); return this.groups.get(m); }
  box(m, cx, cy, cz, sx, sy, sz) {
    const g = this._g(m);
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const faces = [
      [[1, 0, 0], [[hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz]]],
      [[-1, 0, 0], [[-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], [-hx, -hy, -hz]]],
      [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]]],
      [[0, -1, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]]],
      [[0, 0, 1], [[hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], [-hx, -hy, hz]]],
      [[0, 0, -1], [[-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], [hx, -hy, -hz]]],
    ];
    for (const [n, vs] of faces) {
      const b = g.p.length / 3;
      for (const v of vs) { g.p.push(cx + v[0], cy + v[1], cz + v[2]); g.n.push(...n); }
      g.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  cyl(m, cx, cy, cz, r, h, seg = 28) {
    const g = this._g(m);
    const y0 = cy - h / 2, y1 = cy + h / 2;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      const [c0, s0, c1, s1] = [Math.cos(a0), Math.sin(a0), Math.cos(a1), Math.sin(a1)];
      // ścianka
      let b = g.p.length / 3;
      g.p.push(cx + r * c0, y0, cz + r * s0, cx + r * c1, y0, cz + r * s1, cx + r * c1, y1, cz + r * s1, cx + r * c0, y1, cz + r * s0);
      g.n.push(c0, 0, s0, c1, 0, s1, c1, 0, s1, c0, 0, s0);
      g.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
      // góra
      b = g.p.length / 3;
      g.p.push(cx, y1, cz, cx + r * c0, y1, cz + r * s0, cx + r * c1, y1, cz + r * s1);
      g.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      g.i.push(b, b + 2, b + 1);
    }
  }
  /** Ścieżka z odcinków poziomych/pionowych (widok z góry), szerokość w. */
  trace(m, pts, w = 0.3, y = BOARD.t / 2 + 0.02) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, z0] = pts[k], [x1, z1] = pts[k + 1];
      const sx = Math.abs(x1 - x0) + w, sz = Math.abs(z1 - z0) + w;
      this.box(m, (x0 + x1) / 2, y, (z0 + z1) / 2, sx, 0.04, sz);
    }
  }
  mesh(name) {
    const mesh = doc.createMesh(name);
    for (const [m, g] of this.groups) {
      const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.p)).setBuffer(buffer);
      const nor = doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.n)).setBuffer(buffer);
      const idx = doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.i)).setBuffer(buffer);
      mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', pos).setAttribute('NORMAL', nor).setIndices(idx).setMaterial(m()));
    }
    return mesh;
  }
}

const T = BOARD.t / 2; // wierzch płytki
const X = (x) => x - BOARD.w / 2; // widok z góry (mm od lewego górnego rogu) → model
const Z = (y) => y - BOARD.h / 2;
const P = Object.fromEntries(PARTS.map((p) => [p.key, p]));

// ── płytka: laminat, ścieżki, pola, opisy, otwory ──
{
  const b = new Builder();
  b.box(M.mask, 0, 0, 0, BOARD.w, BOARD.t, BOARD.h);
  // otwory montażowe: złoty pierścień + czarny otwór
  for (const [hx, hz] of [[4, 4], [76, 4], [4, 56], [76, 56]]) {
    b.cyl(M.enig, X(hx), T + 0.02, Z(hz), 2.6, 0.05);
    b.cyl(M.hole, X(hx), T + 0.05, Z(hz), 1.6, 0.06);
  }
  // pola pod układami (ENIG) i obrysy (sitodruk)
  const pads = (cx, cz, w, d, n, pitch = 0.5, len = 0.8) => {
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * pitch;
      b.box(M.enig, cx + o, T + 0.02, cz - d / 2 - len / 2 - 0.1, 0.25, 0.04, len);
      b.box(M.enig, cx + o, T + 0.02, cz + d / 2 + len / 2 + 0.1, 0.25, 0.04, len);
      b.box(M.enig, cx - w / 2 - len / 2 - 0.1, T + 0.02, cz + o, len, 0.04, 0.25);
      b.box(M.enig, cx + w / 2 + len / 2 + 0.1, T + 0.02, cz + o, len, 0.04, 0.25);
    }
  };
  const outline = (cx, cz, w, d, m = 1.6) => {
    const W = w + 2 * m, D = d + 2 * m, s = 0.15;
    b.box(M.silk, cx, T + 0.03, cz - D / 2, W, 0.03, s);
    b.box(M.silk, cx, T + 0.03, cz + D / 2, W, 0.03, s);
    b.box(M.silk, cx - W / 2, T + 0.03, cz, s, 0.03, D);
    b.box(M.silk, cx + W / 2, T + 0.03, cz, s, 0.03, D);
  };
  for (const k of ['afe', 'mcu']) {
    const p = P[k];
    pads(X(p.x), Z(p.y), p.w, p.d, k === 'afe' ? 10 : 12, p.w / (k === 'afe' ? 11 : 13));
    outline(X(p.x), Z(p.y), p.w, p.d);
  }
  outline(X(P.flash.x), Z(P.flash.y), P.flash.w, P.flash.d, 1.2);
  // ścieżki między układami (pod soldermaską: jaśniejsza zieleń)
  const tr = [
    [[X(31.5), Z(25)], [X(44), Z(25)], [X(44), Z(27)], [X(51), Z(27)]],
    [[X(31.5), Z(23)], [X(46), Z(23)], [X(46), Z(25)], [X(51), Z(25)]],
    [[X(28), Z(21.5)], [X(28), Z(12)], [X(22), Z(12)], [X(22), Z(8)]],
    [[X(26), Z(21.5)], [X(26), Z(14)], [X(20), Z(14)], [X(20), Z(8)]],
    [[X(24.5), Z(26)], [X(18), Z(26)], [X(18), Z(31)], [X(16.7), Z(31)]],
    [[X(24.5), Z(28)], [X(19), Z(28)], [X(19), Z(33)], [X(16.7), Z(33)]],
    [[X(54), Z(30)], [X(54), Z(40)], [X(30), Z(40)], [X(30), Z(47)]],
    [[X(52), Z(30)], [X(52), Z(38)], [X(24), Z(38)], [X(24), Z(47)]],
    [[X(56), Z(30)], [X(56), Z(42)], [X(60), Z(42)], [X(60), Z(47)]],
    [[X(57), Z(24)], [X(68), Z(24)], [X(68), Z(44)], [X(66), Z(44)], [X(66), Z(47)]],
  ];
  for (const t of tr) b.trace(M.trace, t);
  // pas pod złączami
  b.box(M.silk, X(40), T + 0.03, Z(46.5), 70, 0.03, 0.15);
  root.addChild(doc.createNode('PCB').setMesh(b.mesh('PCB')));
}

// ── układy scalone ──
const chip = (key, ref, leads) => {
  const p = P[key];
  const b = new Builder();
  b.box(M.ic, 0, p.h / 2, 0, p.w, p.h, p.d);
  b.cyl(M.silk, -p.w / 2 + 0.9, p.h + 0.005, -p.d / 2 + 0.9, 0.35, 0.01, 16); // kropka pinu 1
  if (leads) {
    for (let k = 0; k < 4; k++) {
      const o = (k - 1.5) * 1.27;
      for (const s of [-1, 1]) b.box(M.pin, s * (p.w / 2 + 0.45), 0.25, o, 0.9, 0.2, 0.42);
    }
  }
  const n = doc.createNode(ref).setMesh(b.mesh(ref)).setTranslation([X(p.x), T, Z(p.y)]);
  root.addChild(n);
};
chip('afe', 'U1');
chip('mcu', 'U2');
chip('flash', 'U5', true);

// ── USB-C (tylna krawędź, otwór do tyłu) ──
{
  const p = P.usb;
  const b = new Builder();
  b.box(M.shell, 0, p.h / 2, 0, p.w, p.h, p.d);
  b.box(M.plastic, 0, p.h / 2, -p.d / 2 - 0.01, p.w - 1.4, p.h - 1.2, 0.04);
  b.box(M.pin, 0, p.h / 2, -p.d / 2 + 0.2, p.w - 3.4, 0.7, 0.4);
  const n = doc.createNode('J1').setMesh(b.mesh('J1')).setTranslation([X(p.x), T, -BOARD.h / 2 + p.d / 2 - 1]);
  root.addChild(n);
}

// ── D-sub na przedniej krawędzi: obudowa z tworzywa na płytce, kołnierz, osłona ──
const dsub = (key, ref, rows) => {
  const p = P[key];
  const b = new Builder();
  const fh = p.h, fw = p.w;
  // korpus z tworzywa za kołnierzem
  b.box(M.plastic, 0, 5, -4.6, fw - 6, 10, 9);
  // kołnierz (metal) na krawędzi płytki, pionowo
  b.box(M.shell, 0, fh / 2, 0, fw, fh, 0.8);
  // śruby / tulejki
  for (const s of [-1, 1]) b.cyl(M.pin, s * 12.5, fh / 2, 0.8, 1.6, 0.01, 20);
  for (const s of [-1, 1]) { b.box(M.pin, s * 12.5, fh / 2, 1.6, 3.2, 3.2, 1.6); }
  // osłona D (metal) i wkład (tworzywo) z pinami
  b.box(M.shell, 0, fh / 2, 3.4, 17, 8.6, 6);
  b.box(M.plastic, 0, fh / 2, 6.41, 15.4, 7, 0.02);
  const pitch = rows === 3 ? 2.29 : 2.77;
  const rowsDef = rows === 3 ? [5, 5, 5] : [5, 4];
  rowsDef.forEach((count, r) => {
    const y = fh / 2 + (r - (rowsDef.length - 1) / 2) * (rows === 3 ? 1.98 : 2.84);
    for (let k = 0; k < count; k++) {
      const x = (k - (count - 1) / 2) * pitch + (rows === 3 && r === 1 ? -pitch / 2 : 0);
      b.cyl(M.pin, x, y, 6.43, 0.5, 0.02, 12);
    }
  });
  // kołnierz stoi na krawędzi (z = +BOARD.h/2), wkład skierowany na zewnątrz (+z)
  const n = doc.createNode(ref).setMesh(b.mesh(ref)).setTranslation([X(p.x), T, BOARD.h / 2]);
  root.addChild(n);
};
dsub('de9', 'J2', 2);
dsub('de15', 'J3', 3);

// ── elementy bierne 0603 (kondensatory, rezystory) ──
{
  const spots = [
    [48, 22, 0], [48, 32, 0], [60, 21, 1], [61, 33, 1], [34, 20, 0], [34, 30, 0], [23, 19, 1],
    [10, 25, 0], [10, 37, 0], [30, 8, 1], [36, 12, 0], [70, 30, 1], [70, 14, 0], [44, 44, 1], [16, 44, 1],
  ];
  spots.forEach(([x, y, rot], k) => {
    const ref = (k % 3 === 2 ? 'R' : 'C') + (k + 1);
    const b = new Builder();
    const [w, d] = rot ? [0.8, 1.6] : [1.6, 0.8];
    b.box(M.ceramic, 0, 0.4, 0, w, 0.8, d);
    if (rot) { b.box(M.pin, 0, 0.41, -0.65, 0.82, 0.82, 0.3); b.box(M.pin, 0, 0.41, 0.65, 0.82, 0.82, 0.3); }
    else { b.box(M.pin, -0.65, 0.41, 0, 0.3, 0.82, 0.82); b.box(M.pin, 0.65, 0.41, 0, 0.3, 0.82, 0.82); }
    root.addChild(doc.createNode(ref).setMesh(b.mesh(ref)).setTranslation([X(x), T, Z(y)]));
  });
}

mkdirSync('assets-src/placeholder', { recursive: true });
await new NodeIO().write('assets-src/placeholder/board.glb', doc);
console.log('assets-src/placeholder/board.glb');
