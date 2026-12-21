// Ujęcia kamery dla każdej sekcji (choreografia modelu w tle).
// Scroll przechodzi płynnie między kolejnymi ujęciami (src/scripts/stage.ts).
//
// Układ modelu (po normalizacji w stage-gl.ts): mm, płytka w XZ, Y w górę,
// środek płytki w (0, 0, 0); +z to krawędź ze złączami DE-9 / DE-15,
// −z to krawędź z USB-C. az: azymut kamery w stopniach (0 = od przodu, +z),
// el: wysokość nad płaszczyzną płytki. size: ile mm ma się zmieścić w ramce.
// place: ramka na ekranie (środek x, y i rozmiar w, h jako ułamek okna) –
// zawsze w prawej połowie, bo tekst i przyciski są po lewej (strefa bezpieczna);
// na komputerze płótno jest dodatkowo przycięte do tej strefy (stage.ts, SAFE).

import { BOARD, PARTS } from './board';

export interface Box { x: number; y: number; w: number; h: number }
export interface Shot {
  id: string;
  target: [number, number, number];
  az: number;
  el: number;
  size: number;
  explode: number;
  /** wychylenie powolnego obrotu w stopniach (tylko hero; 0 = bez ruchu) */
  sway: number;
  /** przygaszenie 0…1 */
  dim: number;
  place: Box;
}

const part = (k: string) => PARTS.find((p) => p.key === k)!;
const at = (k: string, y: number, dz = 0): [number, number, number] => {
  const p = part(k);
  return [p.x - BOARD.w / 2, y, p.y - BOARD.h / 2 + dz];
};

export const SHOTS: Shot[] = [
  // 01 Hero: izometria, złącza skierowane w lewo (do nagłówka), model wystaje poza dół
  { id: 'hero', target: [0, 3, 0], az: 44, el: 30, size: 100, explode: 0, sway: 9, dim: 0, place: { x: 0.79, y: 0.82, w: 0.5, h: 1.1 } },
  // 02 Co to jest: zbliżenie na DE-9 – z niego wychodzi sygnał do wykresu
  { id: 'about', target: at('de9', 6, 6), az: 30, el: 16, size: 52, explode: 0, sway: 0, dim: 0, place: { x: 0.75, y: 0.5, w: 0.44, h: 0.78 } },
  // 03 Budowa: widok rozstrzelony z góry pod kątem
  { id: 'build', target: [0, 12, 0], az: 30, el: 50, size: 122, explode: 1, sway: 0, dim: 0, place: { x: 0.74, y: 0.54, w: 0.48, h: 0.84 } },
  // 04 Trzy kroki: obrót złączem USB-C do widza
  { id: 'steps', target: at('usb', 2, -4), az: -152, el: 20, size: 70, explode: 0, sway: 0, dim: 0, place: { x: 0.75, y: 0.52, w: 0.44, h: 0.8 } },
  // 05 Techniki: najazd na AD5941 (tło ciemne – sekcja „oscyloskop”)
  { id: 'tech', target: at('afe', 1), az: -146, el: 50, size: 62, explode: 0, sway: 0, dim: 0, place: { x: 0.79, y: 0.52, w: 0.4, h: 0.8 } },
  // 06–07 Liczby i porównanie: model daleko, mały i przygaszony
  { id: 'numbers', target: [0, 3, 0], az: 40, el: 32, size: 116, explode: 0, sway: 0, dim: 0.4, place: { x: 0.9, y: 0.34, w: 0.17, h: 0.3 } },
  { id: 'compare', target: [0, 3, 0], az: 40, el: 32, size: 116, explode: 0, sway: 0, dim: 0.4, place: { x: 0.9, y: 0.34, w: 0.17, h: 0.3 } },
  // 08 Zestaw i cena: płytka złożona, najmocniejsze ujęcie strony
  { id: 'price', target: [0, 4, 4], az: 28, el: 17, size: 94, explode: 0, sway: 0, dim: 0, place: { x: 0.81, y: 0.52, w: 0.42, h: 0.9 } },
  // 09 Pytania: model wraca na bok i gaśnie
  { id: 'faq', target: [0, 3, 0], az: 40, el: 32, size: 116, explode: 0, sway: 0, dim: 0.75, place: { x: 0.9, y: 0.34, w: 0.17, h: 0.3 } },
];

/** Klatki sekwencji WebP na każde przejście między ujęciami (fallback). */
export const FRAMES_PER_SEGMENT = 6;
export const FRAME_COUNT = (SHOTS.length - 1) * FRAMES_PER_SEGMENT + 1;
/** Rozmiar klatki w px (kwadrat; model wpisany w `size`). */
export const FRAME_PX = 720;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Azymut idzie najkrótszą drogą. */
const lerpAngle = (a: number, b: number, t: number) => {
  let d = ((b - a + 540) % 360) - 180;
  return a + d * t;
};
export const smooth = (t: number) => t * t * (3 - 2 * t);

export interface View { target: [number, number, number]; az: number; el: number; size: number; explode: number; sway: number; dim: number; place: Box }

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
    dim: lerp(a.dim, b.dim, f),
    place: { x: lerp(a.place.x, b.place.x, f), y: lerp(a.place.y, b.place.y, f), w: lerp(a.place.w, b.place.w, f), h: lerp(a.place.h, b.place.h, f) },
  };
}
