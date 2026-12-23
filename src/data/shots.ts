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

// target i size (poza zbliżeniem w Technikach) liczy scripts/fit-shots.mjs: cała płytka – razem
// z rozstrzeleniem i powolnym obrotem – stoi w środku kwadratu ramki i zajmuje 86 % jego boku,
// więc krawędź płótna jej nie ucina (test w tests/browser.test.mjs: 1280, 1440 i 1920 px).
export const SHOTS: Shot[] = [
  // Hero: izometria, złącza skierowane w lewo (do wykresu), powolny obrót
  { id: 'hero', slot: 'hero', target: [1.8, -1.4, 1.8], az: 44, el: 30, size: 128, explode: 0, sway: 9 },
  // Co to jest: złącze DE-9 najbliżej widza – tu podłącza się elektrody
  { id: 'about', slot: 'dock', target: [-12.9, 11.5, 41.7], az: -22, el: 18, size: 97, explode: 0, sway: 0 },
  // Budowa: widok rozstrzelony z góry pod kątem, zsynchronizowany z listą części
  { id: 'build', slot: 'dock', target: [2.8, 4.5, 8.7], az: 30, el: 50, size: 118, explode: 1, sway: 0 },
  // Trzy kroki: obrót złączem USB-C do widza
  { id: 'steps', slot: 'dock', target: [-12.5, 13.7, -29.4], az: -152, el: 20, size: 106, explode: 0, sway: 0 },
  // Techniki: najazd na AD5941 (celowe zbliżenie), potem ekran oscyloskopu (src/scripts/tech.ts)
  { id: 'tech', slot: 'dock', target: at('afe', 1), az: -146, el: 50, size: 40, explode: 0, sway: 0 },
  // Specyfikacja: obrót do złączy (DE-9 i DE-15 HD od przodu)
  { id: 'numbers', slot: 'dock', target: [2.1, 8.8, 34.1], az: 12, el: 14, size: 90, explode: 0, sway: 0 },
  // Porównanie: spokojna izometria całej płytki
  { id: 'compare', slot: 'dock', target: [1, -1.7, 2.6], az: 40, el: 30, size: 125, explode: 0, sway: 0 },
  // Cena: płytka złożona, najmocniejsze ujęcie strony (osobne miejsce w finale)
  { id: 'price', slot: 'price', target: [0.8, 1, 4.6], az: 28, el: 17, size: 121, explode: 0, sway: 6 },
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
  // przy dużym obrocie kamera na chwilę się odsuwa: płytka bokiem i po przekątnej jest szersza
  // niż w ujęciach na końcach przejścia, więc bez tego krawędź kadru ucięłaby ją w połowie drogi
  const turn = Math.abs(((b.az - a.az + 540) % 360) - 180) / 180;
  return {
    target: [0, 1, 2].map((k) => lerp(a.target[k], b.target[k], f)) as [number, number, number],
    az: lerpAngle(a.az, b.az, f),
    el: lerp(a.el, b.el, f),
    size: lerp(a.size, b.size, f) * (1 + 0.3 * turn * Math.sin(Math.PI * f)),
    explode: lerp(a.explode, b.explode, f),
    sway: lerp(a.sway, b.sway, f),
  };
}
