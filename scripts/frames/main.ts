// Strona pomocnicza dla scripts/render-frames.mjs: ta sama scena co na stronie,
// renderowana do kwadratowej klatki. Nie trafia do builda strony.
import { createStage, type Anchor } from '../../src/scripts/stage-gl';
import { viewAt, FRAME_PX, FRAME_COUNT, FRAMES_PER_SEGMENT, SHOTS, type View } from '../../src/data/shots';
import { PARTS } from '../../src/data/board';

const canvas = document.getElementById('c') as HTMLCanvasElement;
canvas.width = canvas.height = FRAME_PX;
canvas.style.width = canvas.style.height = `${FRAME_PX}px`;
const stage = await createStage(canvas, '#00704a');
stage.resize(FRAME_PX, FRAME_PX, 1);
const anchors: Anchor[] = ['de9', ...PARTS.map((p) => p.key)];

(window as any).renderFrame = (t: number, hot: string | null = null) => {
  const v = viewAt(t);
  const half = FRAME_PX / 2;
  stage.draw(v, { x: half, y: half, w: FRAME_PX, h: FRAME_PX }, { hot: hot as any });
  const pts: Record<string, [number, number] | null> = {};
  for (const a of anchors) {
    const p = stage.project(a);
    pts[a] = p ? [+(p[0] / FRAME_PX).toFixed(4), +(p[1] / FRAME_PX).toFixed(4)] : null;
  }
  return { url: canvas.toDataURL('image/webp', 0.82), anchors: pts };
};

// ── dopasowanie kadrów (scripts/fit-shots.mjs) ──
const off = document.createElement('canvas');
off.width = off.height = FRAME_PX;
const octx = off.getContext('2d', { willReadFrequently: true })!;
type Rect = { l: number; t: number; r: number; b: number };
/** Prostokąt, który model zajmuje w klatce (ułamki boku kwadratu), albo null. */
function bboxOf(v: View): Rect | null {
  const half = FRAME_PX / 2;
  stage.draw(v, { x: half, y: half, w: FRAME_PX, h: FRAME_PX });
  octx.clearRect(0, 0, FRAME_PX, FRAME_PX);
  octx.drawImage(canvas, 0, 0);
  const d = octx.getImageData(0, 0, FRAME_PX, FRAME_PX).data;
  let l = FRAME_PX, t = FRAME_PX, r = -1, b = -1;
  for (let y = 0; y < FRAME_PX; y++) {
    for (let x = 0; x < FRAME_PX; x++) {
      if (d[(y * FRAME_PX + x) * 4 + 3] <= 8) continue;
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < t) t = y;
      if (y > b) b = y;
    }
  }
  return r < 0 ? null : { l: l / FRAME_PX, t: t / FRAME_PX, r: (r + 1) / FRAME_PX, b: (b + 1) / FRAME_PX };
}
/** Prostokąt modelu w ujęciu, z wychyleniem powolnego obrotu (±sway). */
const extent = (v: View): Rect | null => {
  const bs = (v.sway ? [-v.sway, -v.sway / 2, 0, v.sway / 2, v.sway] : [0]).map((s) => bboxOf({ ...v, az: v.az + s }));
  if (bs.some((b) => !b)) return null;
  const ok = bs as Rect[];
  return { l: Math.min(...ok.map((b) => b.l)), t: Math.min(...ok.map((b) => b.t)), r: Math.max(...ok.map((b) => b.r)), b: Math.max(...ok.map((b) => b.b)) };
};
/**
 * Ujęcie z całym modelem w środku kwadratu: cel kamery przesunięty na środek obrysu,
 * size tak, żeby dłuższy bok obrysu zajmował `fill` kwadratu (reszta to margines).
 */
const fitView = (v: View, fill: number) => {
  const cur: View = { ...v, target: [...v.target] as View['target'], size: v.size * 2.5 };
  for (let i = 0; i < 6; i++) {
    const e = extent(cur);
    if (!e) break;
    const az = (cur.az * Math.PI) / 180, el = (cur.el * Math.PI) / 180;
    const right = [Math.cos(az), 0, -Math.sin(az)];
    const up = [-Math.sin(el) * Math.sin(az), Math.cos(el), -Math.sin(el) * Math.cos(az)];
    const dx = ((e.l + e.r) / 2 - 0.5) * cur.size, dy = (0.5 - (e.t + e.b) / 2) * cur.size; // mm w prawo i w górę
    for (let k = 0; k < 3; k++) cur.target[k] += dx * right[k] + dy * up[k];
    cur.size = (Math.max(e.r - e.l, e.b - e.t) * cur.size) / fill;
  }
  return { view: cur, extent: extent(cur) };
};
(window as any).fitView = fitView;
(window as any).extentOf = extent;
(window as any).meta = { FRAME_COUNT, FRAMES_PER_SEGMENT, FRAME_PX, SHOTS };
(window as any).ready = true;
