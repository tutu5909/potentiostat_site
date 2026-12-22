// Geometria płytki do ilustracji (hero) i modelu zastępczego 3D (scena „Budowa”).
//
// UWAGA: to wymiary ZASTĘPCZE. HARDWARE.md nie podaje wymiarów płytki ani pozycji
// złącz, więc są przyjęte rozsądnie: USB-C na górnej krawędzi, DE-9 i DE-15 HD na
// dolnej. Po eksporcie z KiCada (scripts/export-kicad.ps1) zastąpi je prawdziwy GLB.
// Jednostki: mm. Układ: x w prawo, y w dół (widok z góry), h = wysokość elementu.

export const BOARD = { w: 80, h: 60, t: 1.6 } as const;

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

/** Model 3D płytki: zastępczy albo z KiCada – patrz scripts/prepare-glb.mjs. */
export const MODEL_URL = '/models/board.glb';

export const PARTS: Part[] = [
  { key: 'afe', ref: 'U1', x: 54, y: 27, w: 6, d: 6, h: 0.9, kind: 'chip', lift: 22 },
  { key: 'mcu', ref: 'U2', x: 28, y: 25, w: 7, d: 7, h: 0.9, kind: 'chip', lift: 18 },
  { key: 'flash', ref: 'U5', x: 14, y: 31, w: 5.3, d: 5.3, h: 1.5, kind: 'chip', lift: 14 },
  { key: 'usb', ref: 'J1', x: 22, y: 4, w: 9, d: 7.5, h: 3.2, kind: 'conn', lift: 12 },
  { key: 'de9', ref: 'J2', x: 21, y: 54, w: 31, d: 12.5, h: 12.5, kind: 'conn', lift: 10 },
  { key: 'de15', ref: 'J3', x: 59, y: 54, w: 31, d: 12.5, h: 12.5, kind: 'conn', lift: 10 },
];
