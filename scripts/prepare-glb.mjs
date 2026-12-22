// Przygotowanie modelu płytki dla strony: sprawdzenie i kompresja GLB.
//
//   node scripts/prepare-glb.mjs [wejście.glb]
//
// Bez argumentu bierze najnowszy assets-src/kicad/**/board.glb (eksport ze
// scripts/export-kicad.ps1), a gdy go nie ma, model zastępczy
// assets-src/placeholder/board.glb. Wynik: public/models/board.glb.
//
// Co robi:
// 1. Wypisuje drzewo węzłów i materiały, sprawdza, czy elementy z
//    src/data/board.ts (U1, U2, U5, J1, J2, J3) są osobnymi węzłami:
//    od tego zależy widok rozstrzelony i podpisy. Jeśli nie są, pisze co zrobić.
// 2. Usuwa nieużywane dane, scala duplikaty, kompresuje siatki (meshopt +
//    kwantyzacja). Limit: 2 MB.

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, weld, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PARTS } from '../src/data/board.ts';

const LIMIT = 2 * 1024 * 1024;
const OUT = 'public/models/board.glb';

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

const input = process.argv[2] ?? newest('assets-src/kicad') ?? 'assets-src/placeholder/board.glb';
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});
const doc = await io.read(input);
const root = doc.getRoot();

console.log(`Wejście: ${input} (${(statSync(input).size / 1024).toFixed(0)} KB)\n`);
console.log('Węzły (nazwa · rozmiar obrysu):');
const names = [];
const show = (node, depth) => {
  const b = node.getMesh() || node.listChildren().length ? getBounds(node) : null;
  const size = b ? b.max.map((v, i) => (v - b.min[i]).toFixed(3)).join(' × ') : '';
  names.push(node.getName());
  if (depth < 4) console.log(`${'  '.repeat(depth)}${node.getName() || '(bez nazwy)'}  ${size}`);
  for (const c of node.listChildren()) show(c, depth + 1);
};
for (const s of root.listScenes()) for (const n of s.listChildren()) show(n, 1);

console.log('\nMateriały:');
for (const m of root.listMaterials()) {
  const c = m.getBaseColorFactor().slice(0, 3).map((v) => v.toFixed(2)).join(', ');
  console.log(`  ${m.getName() || '(bez nazwy)'}  kolor ${c}  metal ${m.getMetallicFactor()}  szorstkość ${m.getRoughnessFactor()}`);
}
if (root.listTextures().length) console.log(`\nUwaga: ${root.listTextures().length} tekstur – rozważ textureCompress (WebP).`);

const missing = PARTS.filter((p) => !names.some((n) => n === p.ref || n.startsWith(`${p.ref} `) || n.startsWith(`${p.ref}_`) || n.includes(`(${p.ref})`)));
console.log('');
if (missing.length) {
  console.log(`Brak osobnych węzłów dla: ${missing.map((p) => p.ref).join(', ')}.`);
  console.log('Co zrobić: w KiCadzie eksportuj GLB bez --board-only, z komponentami (export-kicad.ps1 robi to');
  console.log('domyślnie). Jeśli węzły mają inne nazwy (np. nazwę footprintu), dopisz je w polu `node`');
  console.log('w src/data/board.ts. Do tego czasu scena rozkłada model według pozycji z board.ts.');
} else {
  console.log('Wszystkie elementy z board.ts są osobnymi węzłami: widok rozstrzelony zadziała.');
}

await doc.transform(prune(), dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
mkdirSync('public/models', { recursive: true });
await io.write(OUT, doc);
const size = statSync(OUT).size;
console.log(`\nWyjście: ${OUT} (${(size / 1024).toFixed(0)} KB)`);
if (size > LIMIT) {
  console.error(`Za duży: limit to ${LIMIT / 1024 / 1024} MB. Uprość model (np. bez elementów THT/śrub) albo zmniejsz jakość.`);
  process.exit(1);
}
