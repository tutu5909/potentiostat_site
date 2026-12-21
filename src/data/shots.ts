// Ujęcia kamery dla każdej sekcji (choreografia modelu).
// Scroll przechodzi płynnie między kolejnymi ujęciami (src/scripts/stage.ts).
//
// Układ modelu (po normalizacji w stage-gl.ts): mm, płytka w XZ, Y w górę,
// środek płytki w (0, 0, 0); +z to krawędź ze złączami DE-9 / DE-15,
// −z to krawędź z USB-C. az: azymut kamery w stopniach (0 = od przodu, +z),
// el: wysokość nad płaszczyzną płytki. size: ile mm ma się zmieścić w ramce.
//
// slot: miejsce na stronie, w którym model jest rysowany (prostokąt elementu
// z DOM, mierzony w każdej klatce – nie ułamki okna):
//   hero  – duże miejsce w prawej części hero (.hero-model),
//   dock  – scena boczna: górna część <aside> nad kartą produktu (komputer ≥ 1200 px),
//   price – finał w sekcji Cena (.price-model).
// Tekst nigdy nie leży na modelu: model rysuje się tylko w swoim miejscu.

import { BOARD, PARTS } from './board';

export type Slot = 'hero' | 'dock' | 'price';
export interface Box { x: number; y: number; w: number; h: number }
export interface Shot {
  id: string;
  slot: Slot;
  target: [number, number, number];
  az: number;
  el: number;
  size: number;
  explode: number;
  /** wychylenie powolnego obrotu w stopniach (0 = bez ruchu) */
  sway: number;
}

const part = (k: string) => PARTS.find((p) => p.key === k)!;
const at = (k: string, y: number, dz = 0): [number, number, number] => {
  const p = part(k);
  return [p.x - BOARD.w / 2, y, p.y - BOARD.h / 2 + dz];
};

export const SHOTS: Shot[] = [
  // Hero: izometria, złącza skierowane w lewo (do wykresu), powolny obrót
  { id: 'hero', slot: 'hero', target: [0, 3, 0], az: 44, el: 30, size: 100, explode: 0, sway: 9 },
  // Co to jest: zbliżenie na DE-9 – tu podłącza się elektrody
  { id: 'about', slot: 'dock', target: at('de9', 6, 6), az: 30, el: 16, size: 56, explode: 0, sway: 0 },
  // Budowa: widok rozstrzelony z góry pod kątem, zsynchronizowany z listą części
  { id: 'build', slot: 'dock', target: [0, 12, 0], az: 30, el: 50, size: 118, explode: 1, sway: 0 },
  // Trzy kroki: obrót złączem USB-C do widza
  { id: 'steps', slot: 'dock', target: at('usb', 2, -4), az: -152, el: 20, size: 70, explode: 0, sway: 0 },
  // Techniki: najazd na AD5941, potem ekran oscyloskopu (src/scripts/tech.ts)
  { id: 'tech', slot: 'dock', target: at('afe', 1), az: -146, el: 50, size: 40, explode: 0, sway: 0 },
  // Specyfikacja: obrót do złączy (DE-9 i DE-15 HD od przodu)
  { id: 'numbers', slot: 'dock', target: [0, 5, BOARD.h / 2 - 4], az: 12, el: 14, size: 90, explode: 0, sway: 0 },
  // Porównanie: spokojna izometria całej płytki
  { id: 'compare', slot: 'dock', target: [0, 3, 0], az: 40, el: 30, size: 108, explode: 0, sway: 0 },
  // Cena: płytka złożona, najmocniejsze ujęcie strony (osobne miejsce w finale)
  { id: 'price', slot: 'price', target: [0, 4, 4], az: 28, el: 17, size: 94, explode: 0, sway: 6 },
];

export const shotIndex = (id: string) => SHOTS.findIndex((s) => s.id === id);

/** Klatki sekwencji WebP na każde przejście między ujęciami (fallback). */
export const FRAMES_PER_SEGMENT = 6;
export const FRAME_COUNT = (SHOTS.length - 1) * FRAMES_PER_SEGMENT + 1;
/** Rozmiar klatki w px (kwadrat; model wpisany w `size`). */
export const FRAME_PX = 720;
/** Klatka kluczowa ujęcia (statyczny render w miejscu modelu). */
export const keyFrame = (id: string) => shotIndex(id) * FRAMES_PER_SEGMENT;
export const frameUrl = (i: number) => `/frames/f-${String(i).padStart(2, '0')}.webp`;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Azymut idzie najkrótszą drogą. */
const lerpAngle = (a: number, b: number, t: number) => {
  const d = ((b - a + 540) % 360) - 180;
  return a + d * t;
};
export const smooth = (t: number) => t * t * (3 - 2 * t);

export interface View { target: [number, number, number]; az: number; el: number; size: number; explode: number; sway: number }

/** Stan kamery dla t ∈ [0, SHOTS.length − 1] (część ułamkowa = przejście). */
export function viewAt(t: number): View {
  const n = SHOTS.length - 1;
  const c = Math.min(n, Math.max(0, t));
  const i = Math.min(n - 1, Math.floor(c));
  const f = c - i;
  const a = SHOTS[i], b = SHOTS[i + 1];
  return {
    target: [0, 1, 2].map((k) => lerp(a.target[k], b.target[k], f)) as [number, number, number],
    az: lerpAngle(a.az, b.az, f),
    el: lerp(a.el, b.el, f),
    size: lerp(a.size, b.size, f),
    explode: lerp(a.explode, b.explode, f),
    sway: lerp(a.sway, b.sway, f),
  };
}
