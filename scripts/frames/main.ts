// Strona pomocnicza dla scripts/render-frames.mjs: ta sama scena co na stronie,
// renderowana do kwadratowej klatki. Nie trafia do builda strony.
import { createStage, type Anchor } from '../../src/scripts/stage-gl';
import { viewAt, FRAME_PX, FRAME_COUNT, FRAMES_PER_SEGMENT, SHOTS } from '../../src/data/shots';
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
(window as any).meta = { FRAME_COUNT, FRAMES_PER_SEGMENT, FRAME_PX, SHOTS };
(window as any).ready = true;
