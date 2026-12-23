// Przygotowanie modelu płytki dla strony: eksport z KiCada → public/models/board.glb.
//
//   node scripts/prepare-glb.mjs [wejście.glb]
//
// Bez argumentu bierze najnowszy assets-src/kicad/**/board.glb (eksport ze
// scripts/export-kicad.ps1). Limit wyniku: 2 MB.
//
// Eksport z KiCada (9+) to jeden węzeł z elementami nazwanymi oznaczeniami (C1, U1,
// J2…) i warstwami płytki bez nazw: laminat, miedź, pady, maska, sitodruk. Każdy pad,
// przelotka i fragment ścieżki to osobny kawałek siatki, razem kilkanaście tysięcy
// wywołań rysowania. Skrypt:
// 1. Ustawia płytkę tak jak strona: milimetry, Y w górę, środek płytki w (0, 0, 0),
//    krawędź ze złączem DE-9 od przodu (+z). Ten układ opisuje src/data/shots.ts.
// 2. Składa węzły:
//    - PCB: warstwy płytki;
//    - elementy z src/data/board.ts, każdy osobno (widok rozstrzelony i numery);
//    - Parts: reszta elementów, unosi się razem.
//    W każdym węźle siatki są scalone po materiale.
// 3. Pomija spód płytki (miedź, maskę i sitodruk od spodu), bo strona go nie pokazuje,
//    i elementy nieobsadzane fabrycznie (NOT_FITTED).
// 4. Nadaje materiałom nazwy, po których src/scripts/stage-gl.ts dobiera materiały
//    studyjne: soldermask, copper, pad, silkscreen, substrate, body, metal, gold,
//    ceramic. KiCad zapisuje każdy materiał jako metal o szorstkości 1, więc rodzaj
//    rozpoznajemy po kolorze, a na płytce po kolorze warstwy.
// 5. Wypisuje wymiary płytki i położenie elementów (pola BOARD i PARTS w board.ts),
//    potem kompresuje siatki (meshopt + kwantyzacja).

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, weld, getBounds, joinPrimitives, transformMesh, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { BOARD, PARTS } from '../src/data/board.ts';

const LIMIT = 2 * 1024 * 1024;
const OUT = 'public/models/board.glb';
/** Elementy, których fabrycznie nie ma na płytce (ad5940_firmware, docs/HARDWARE.md): J4 – złącze SWD 1×3. */
const NOT_FITTED = new Set(['J4']);

function newest(dir) {
  if (!existsSync(dir)) return null;
  let best = null;
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      const s = statSync(p);
      if (s.isDirectory()) walk(p);
      else if (/^board\.glb$/i.test(f) && (!best || s.mtimeMs > best.t)) best = { p, t: s.mtimeMs };
    }
  };
  walk(dir);
  return best?.p ?? null;
}

// ── macierze 4×4 kolumnami, jak w glTF ──
const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};
const scaling = (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const translation = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const rotationY = (deg) => {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
};
const union = (bs) => ({
  min: [0, 1, 2].map((i) => Math.min(...bs.map((b) => b.min[i]))),
  max: [0, 1, 2].map((i) => Math.max(...bs.map((b) => b.max[i]))),
});
const mid = (b, i) => (b.min[i] + b.max[i]) / 2;
const r1 = (v) => Math.round(v * 10) / 10;

// ── rodzaj materiału po kolorze (kolory bazowe glTF są liniowe) ──
function kindOf(mat, onBoard) {
  const [r, g, b] = mat.getBaseColorFactor();
  const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max > 0 ? (max - min) / max : 0;
  if (onBoard) {
    if (g > r * 1.3 && g > b) return 'soldermask';
    if (min > 0.8) return 'silkscreen';
    if (r > 0.5 && b < 0.2) return 'pad'; // odsłonięta miedź z wykończeniem
    if (sat < 0.15 && max > 0.3) return 'copper'; // ścieżki i strefy pod maską
    return 'substrate';
  }
  if (max < 0.15) return r > 1.6 * g && r > 2 * b ? 'ceramic' : 'body'; // ciemnobrązowy = kondensator
  if (r > 0.5 && g / r > 0.6 && g / r < 0.95 && b < 0.5 * g) return 'gold';
  if (sat < 0.35 && max >= 0.35) return 'metal';
  return null; // inny kolor (dioda, nasadka przycisku): zostaje, bez „metalu”
}
// kolory w samym pliku (podgląd w innych programach); stronie wystarcza nazwa
const LOOK = {
  soldermask: { color: [0.02, 0.13, 0.07, 0.88], metal: 0, rough: 0.5 },
  copper: { color: [0.7, 0.42, 0.25, 1], metal: 1, rough: 0.35 },
  pad: { color: [0.8, 0.6, 0.28, 1], metal: 1, rough: 0.3 },
  silkscreen: { color: [0.9, 0.9, 0.88, 1], metal: 0, rough: 0.85 },
  substrate: { color: [0.3, 0.29, 0.18, 1], metal: 0, rough: 0.8 },
  body: { color: [0.015, 0.015, 0.016, 1], metal: 0, rough: 0.55 },
  metal: { color: [0.7, 0.7, 0.68, 1], metal: 1, rough: 0.3 },
  gold: { color: [0.8, 0.6, 0.28, 1], metal: 1, rough: 0.3 },
  ceramic: { color: [0.45, 0.33, 0.2, 1], metal: 0, rough: 0.6 },
};

const input = process.argv[2] ?? newest('assets-src/kicad');
if (!input) {
  console.error('Brak modelu: skopiuj eksport z KiCada do assets-src/kicad/<płytka>/board.glb (README: „Model 3D płytki”).');
  process.exit(1);
}
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});
const doc = await io.read(input);
const root = doc.getRoot();
const scene = root.getDefaultScene() ?? root.listScenes()[0];
console.log(`Wejście: ${input} (${(statSync(input).size / 1024).toFixed(0)} KB)`);

// ── 1. elementy i warstwy płytki ──
let asm = null, items = scene.listChildren();
if (items.length === 1 && !items[0].getMesh() && items[0].listChildren().length) { asm = items[0]; items = asm.listChildren(); }
const REF = /^[A-Z]{1,4}\d+[A-Z]?$/;
const comps = items.filter((n) => REF.test(n.getName()) && !NOT_FITTED.has(n.getName()));
const layers = items.filter((n) => !REF.test(n.getName()) && (n.getMesh() || n.listChildren().length));
if (!comps.length || !layers.length) {
  console.error('To nie wygląda na eksport z KiCada (elementy nazwane oznaczeniami + warstwy płytki).');
  console.error('Eksportuj GLB skryptem scripts/export-kicad.ps1 (z elementami, bez --board-only).');
  process.exit(1);
}
const byName = (name) => comps.find((n) => n.getName() === name) ?? null;
const keyNodes = new Map();
for (const p of PARTS) {
  const n = byName(p.node ?? p.ref);
  if (n) keyNodes.set(p.ref, n);
  else console.warn(`Uwaga: brak elementu ${p.node ?? p.ref} (${p.key}). Popraw ref albo node w src/data/board.ts.`);
}

// ── 2. ustawienie: mm, środek płytki w (0, 0, 0), DE-9 od przodu (+z) ──
const pcb = union(layers.map((n) => getBounds(n)));
const size = [0, 1, 2].map((i) => pcb.max[i] - pcb.min[i]);
const k = Math.max(...size) < 1 ? 1000 : 1; // metry → mm
const de9 = keyNodes.get(PARTS.find((p) => p.key === 'de9').ref);
let yaw = 0;
if (de9) {
  const b = getBounds(de9), dx = mid(b, 0) - mid(pcb, 0), dz = mid(b, 2) - mid(pcb, 2);
  yaw = Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 0 : 180) : dx > 0 ? -90 : 90;
}
const N = mul(rotationY(yaw), mul(scaling(k), translation(-mid(pcb, 0), -mid(pcb, 1), -mid(pcb, 2))));
const yCut = (pcb.min[1] - mid(pcb, 1)) * k + 0.06; // wszystko niżej to spód płytki

// ── 3. węzły scalone po materiale ──
const kinds = new Map(), kept = new Map();
const materialFor = (src, onBoard) => {
  const kind = kindOf(src, onBoard);
  if (!kind) {
    if (!kept.has(src)) kept.set(src, src.clone().setName('color').setMetallicFactor(0).setRoughnessFactor(0.6));
    return kept.get(src);
  }
  if (!kinds.has(kind)) {
    const l = LOOK[kind];
    const m = doc.createMaterial(kind).setBaseColorFactor(l.color).setMetallicFactor(l.metal).setRoughnessFactor(l.rough);
    if (l.color[3] < 1) m.setAlphaMode('BLEND');
    kinds.set(kind, m);
  }
  return kinds.get(kind);
};
/** Zostawia trójkąty, których choć jeden wierzchołek leży nad yCut; false = nic nie zostało. */
const dropBottom = (prim) => {
  const pos = prim.getAttribute('POSITION').getArray();
  const idx = prim.getIndices().getArray();
  const keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    if (Math.max(pos[idx[i] * 3 + 1], pos[idx[i + 1] * 3 + 1], pos[idx[i + 2] * 3 + 1]) > yCut) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  if (!keep.length) return false;
  if (keep.length < idx.length) {
    prim.getIndices().setArray(new Uint32Array(keep));
    compactPrimitive(prim);
  }
  return true;
};
const groups = [['PCB', layers], ...[...keyNodes].map(([ref, n]) => [ref, [n]]), ['Parts', comps.filter((n) => ![...keyNodes.values()].includes(n))]];
let calls = 0, tris = 0;
const out = [];
for (const [name, nodes] of groups) {
  const onBoard = name === 'PCB';
  const byMat = new Map();
  for (const top of nodes) {
    top.traverse((n) => {
      const mesh = n.getMesh();
      if (!mesh) return;
      const copy = mesh.clone();
      transformMesh(copy, mul(N, n.getWorldMatrix()));
      for (const prim of copy.listPrimitives()) {
        if (onBoard && !dropBottom(prim)) continue;
        const mat = materialFor(prim.getMaterial(), onBoard);
        prim.setMaterial(mat);
        if (!byMat.has(mat)) byMat.set(mat, []);
        byMat.get(mat).push(prim);
      }
    });
  }
  const mesh = doc.createMesh(name);
  for (const prims of byMat.values()) {
    const p = prims.length > 1 ? joinPrimitives(prims) : prims[0];
    mesh.addPrimitive(p);
    calls++;
    tris += p.getIndices().getCount() / 3;
  }
  out.push(doc.createNode(name).setMesh(mesh));
}
for (const n of items) n.dispose();
if (asm) asm.dispose();
for (const n of out) scene.addChild(n);
console.log(`Układ: ${k === 1000 ? 'metry → mm, ' : ''}obrót ${yaw}°, ${out.length} węzłów (${out.map((n) => n.getName()).join(', ')}), ${calls} wywołań rysowania, ${Math.round(tris / 1000)} tys. trójkątów`);
console.log(`Materiały: ${[...kinds.keys()].join(', ')}${kept.size ? ` + ${kept.size} w kolorach z KiCada` : ''}`);

// ── 4. wymiary do src/data/board.ts ──
const pb = getBounds(out[0]);
const W = r1(pb.max[0] - pb.min[0]), H = r1(pb.max[2] - pb.min[2]);
const topY = pb.max[1];
console.log(`\nPłytka ${W} × ${H} mm (board.ts: ${BOARD.w} × ${BOARD.h}). Elementy (x, y od lewego górnego rogu w widoku z góry; w, d, h w mm):`);
for (const p of PARTS) {
  const node = out.find((n) => n.getName() === p.ref);
  if (!node) continue;
  const b = getBounds(node);
  const v = { x: r1(mid(b, 0) + W / 2), y: r1(mid(b, 2) + H / 2), w: r1(b.max[0] - b.min[0]), d: r1(b.max[2] - b.min[2]), h: r1(b.max[1] - topY) };
  const off = Math.hypot(v.x - p.x, v.y - p.y);
  console.log(`  ${p.ref.padEnd(3)} ${p.key.padEnd(5)} x: ${v.x}, y: ${v.y}, w: ${v.w}, d: ${v.d}, h: ${v.h}${off > 1 ? `   ← w board.ts: x ${p.x}, y ${p.y}` : ''}`);
}

// ── 5. kompresja ──
await doc.transform(prune(), dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
mkdirSync('public/models', { recursive: true });
await io.write(OUT, doc);
const bytes = statSync(OUT).size;
console.log(`\nWyjście: ${OUT} (${(bytes / 1024).toFixed(0)} KB)`);
if (bytes > LIMIT) {
  console.error(`Za duży: limit to ${LIMIT / 1024 / 1024} MB. Uprość model w KiCadzie (np. bez modeli 3D śrub i elementów THT) albo zmniejsz jakość.`);
  process.exit(1);
}
