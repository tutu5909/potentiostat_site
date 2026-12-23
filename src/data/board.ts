// Płytka potencjostatu rev A: wymiary i elementy opisane na stronie (lista w Budowie,
// numery na modelu, ujęcia kamery w src/data/shots.ts). Model 3D to eksport z KiCada
// (assets-src/kicad/), przygotowany przez scripts/prepare-glb.mjs; ten skrypt wypisuje
// wymiary i położenie elementów, gdy model się zmieni.
// Jednostki: mm. Układ: x w prawo, y w dół (widok z góry: USB-C u góry, DE-9 i DE-15 HD
// na dolnej krawędzi), h = wysokość elementu nad płytką.

export const BOARD = { w: 74, h: 79, t: 1.6 } as const;

export type PartKey = 'afe' | 'mcu' | 'flash' | 'usb' | 'de9' | 'de15';

export interface Part {
  key: PartKey;
  ref: string; // oznaczenie na schemacie
  x: number; // środek
  y: number;
  w: number;
  d: number;
  h: number;
  kind: 'chip' | 'conn';
  /** wysokość w widoku rozstrzelonym, mm nad płytką */
  lift: number;
  /** nazwa węzła w GLB, jeśli inna niż oznaczenie (np. nazwa footprintu z KiCada) */
  node?: string;
}

/** Model 3D płytki z KiCada po scripts/prepare-glb.mjs. */
export const MODEL_URL = '/models/board.glb';

export const PARTS: Part[] = [
  { key: 'afe', ref: 'U1', x: 12.4, y: 53.9, w: 7, d: 7, h: 0.8, kind: 'chip', lift: 22 },
  { key: 'mcu', ref: 'U2', x: 38.1, y: 26.1, w: 7, d: 7, h: 0.9, kind: 'chip', lift: 18 },
  { key: 'flash', ref: 'U6', x: 51.5, y: 24.4, w: 5.3, d: 7.8, h: 2.2, kind: 'chip', lift: 14 },
  { key: 'usb', ref: 'J1', x: 37, y: 2.6, w: 8.9, d: 7.9, h: 3.3, kind: 'conn', lift: 12 },
  { key: 'de9', ref: 'J2', x: 18.5, y: 74.9, w: 30.8, d: 20.9, h: 12.5, kind: 'conn', lift: 10 },
  { key: 'de15', ref: 'J3', x: 55.9, y: 74.6, w: 30.8, d: 21.6, h: 12.5, kind: 'conn', lift: 10 },
];
