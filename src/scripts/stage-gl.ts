// Scena WebGL z modelem płytki (three.js, ładowana leniwie).
// Model: /models/board.glb – eksport z KiCada po scripts/prepare-glb.mjs (mm, środek
// płytki w (0, 0, 0), złącza DE-9 i DE-15 HD od przodu). Normalizacja przy wczytaniu
// (jednostki, oś w górę, środek), materiały studyjne i wyszukiwanie elementów po
// oznaczeniach (U1, J2…) działają też dla innego pliku GLB.
//
// Ten moduł tylko rysuje zadany stan (View + ramka na ekranie). Oś czasu,
// wygładzanie i reakcję na scroll prowadzi src/scripts/stage.ts; ten sam moduł
// renderuje sekwencję klatek WebP (scripts/render-frames.mjs).

import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Box3, Vector3, Color, Mesh, Object3D,
  MeshPhysicalMaterial, MeshStandardMaterial, PMREMGenerator, AgXToneMapping, SRGBColorSpace,
  DirectionalLight, HemisphereLight, Material,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BOARD, PARTS, MODEL_URL, type PartKey } from '../data/board';
import type { View, Box } from '../data/shots';

export type Anchor = 'de9' | PartKey;
export interface Stage {
  /** Rysuje ujęcie w ramce `box` (px CSS). Z `scissor` – tylko w tym prostokącie (telefon). */
  draw(view: View, box: Box, opts?: { scissor?: Box | null; swayDeg?: number; hot?: PartKey | null }): void;
  /** Czyści całe płótno (przed kilkoma rysowaniami z `scissor`). */
  clear(): void;
  project(a: Anchor): [number, number] | null;
  resize(w: number, h: number, dpr: number): void;
  dispose(): void;
  canvas: HTMLCanvasElement;
}

const FOV = 22;
const BLACK = new Color(0);

// ── materiały studyjne ──
// Nazwy materiałów nadaje scripts/prepare-glb.mjs (rodzaj warstwy albo elementu). Dla innych
// plików zostaje rozpoznanie po słowach w nazwie, a gdy ich brak – po kolorze.
type Kind = 'mask' | 'copper' | 'enig' | 'silk' | 'substrate' | 'ic' | 'shell' | 'pin' | 'plastic' | 'ceramic' | 'other';
const NAMED: Record<string, Kind> = {
  soldermask: 'mask', copper: 'copper', pad: 'enig', gold: 'enig', silkscreen: 'silk',
  substrate: 'substrate', body: 'ic', metal: 'pin', ceramic: 'ceramic',
};
function kindOf(m: MeshStandardMaterial): Kind {
  const n = (m.name || '').toLowerCase();
  if (NAMED[n]) return NAMED[n];
  if (/mask/.test(n)) return 'mask';
  if (/\b(enig|gold|pad)/.test(n)) return 'enig';
  if (/copper/.test(n)) return 'copper';
  if (/silk/.test(n)) return 'silk';
  if (/\b(ic|chip|body|package|epoxy)\b/.test(n)) return 'ic';
  if (/shell|shield|nickel|steel/.test(n)) return 'shell';
  if (/\b(metal|pin|lead|tin)/.test(n)) return 'pin';
  if (/plastic|housing|insulator/.test(n)) return 'plastic';
  if (/ceramic|capacitor/.test(n)) return 'ceramic';
  const c = m.color;
  const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b);
  if (c.g > c.r * 1.3 && c.g > c.b) return 'mask';
  if (c.r > 0.5 && c.g > 0.35 && c.b < c.g * 0.6) return 'enig';
  if (min > 0.8) return 'silk';
  if (max < 0.15) return 'ic';
  if (max - min < 0.08 && m.metalness > 0.5) return 'shell';
  return 'other';
}
function studioMaterial(src: MeshStandardMaterial): Material {
  const k = kindOf(src);
  const P = (o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => new MeshPhysicalMaterial({ name: src.name, ...o });
  switch (k) {
    // Kolory płytki: AgX (tone mapping niżej) z założenia tłumi nasycenie, więc barwy bazowe są o 15–20 % bardziej
    // nasycone (chroma OKLCH, ten sam odcień), a maska ma mniej białego połysku, który robił z zieleni szarość.
    // Na renderze chroma maski ok. 0,05 przy niezmienionej jasności płytki; przycisk strony (#00704a) ma 0,107,
    // więc płytka zostaje spokojniejsza od akcentu. Po zmianie: node scripts/render-frames.mjs (klatki, og.png).
    // satynowa soldermaska; lekko przejrzysta, więc miedź pod nią (ścieżki, strefy) jaśnieje jak na płytce
    case 'mask': return P({ color: 0x04311b, roughness: 0.52, specularIntensity: 0.36, clearcoat: 0.15, clearcoatRoughness: 0.45, envMapIntensity: 0.42, transparent: true, opacity: 0.82 });
    case 'copper': return P({ color: 0xe1914c, metalness: 1, roughness: 0.38 });
    case 'substrate': return P({ color: 0x0e1d12, roughness: 0.8 }); // laminat FR-4 pod maską i na krawędzi
    case 'enig': return P({ color: 0xdfb043, metalness: 1, roughness: 0.26 }); // złoto ENIG
    case 'silk': return P({ color: 0xf0eee6, roughness: 0.85 });
    case 'ic': return P({ color: 0x141516, roughness: 0.55, clearcoat: 0.15 });
    case 'shell': return P({ color: 0xb5b5b0, metalness: 1, roughness: 0.38 });
    case 'pin': return P({ color: 0xd6d5cf, metalness: 1, roughness: 0.24 });
    case 'plastic': return P({ color: 0x1d1e1d, roughness: 0.62 }); // tworzywo złącz
    case 'ceramic': return P({ color: 0x9f7847, roughness: 0.6 }); // kondensatory MLCC
    default: return P({ color: src.color, metalness: src.metalness, roughness: Math.max(0.25, src.roughness) });
  }
}

/** Znajdź węzeł elementu po oznaczeniu: „U1”, „U1_…”, „… (U1)” albo pole `node` z board.ts. */
function findPart(root: Object3D, ref: string, alt?: string): Object3D | null {
  let hit: Object3D | null = null;
  root.traverse((o) => {
    if (hit || !o.name) return;
    const n = o.name;
    if (n === ref || n.startsWith(`${ref}_`) || n.startsWith(`${ref} `) || n.includes(`(${ref})`) || (alt && n === alt)) hit = o;
  });
  return hit;
}

export async function createStage(canvas: HTMLCanvasElement, accentCss = '#3ee08f'): Promise<Stage> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; // studyjne światło bez pliku HDRI
  scene.environmentIntensity = 0.7;
  pmrem.dispose();
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(-80, 140, 90);
  scene.add(key);
  const rim = new DirectionalLight(0xffffff, 0.8);
  rim.position.set(90, 60, -120);
  scene.add(rim);
  scene.add(new HemisphereLight(0xffffff, 0x2a2a28, 0.35));

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(MODEL_URL);
  const model = gltf.scene;

  // normalizacja: mm, płytka w XZ, środek płytki w (0, 0, 0)
  const pcbNode = findPart(model, 'PCB') ?? model;
  let bb = new Box3().setFromObject(pcbNode);
  let size = bb.getSize(new Vector3());
  const scale = Math.max(size.x, size.y, size.z) < 1 ? 1000 : 1; // metry → mm
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  bb = new Box3().setFromObject(pcbNode); size = bb.getSize(new Vector3());
  if (size.z < size.y && size.z < size.x) { model.rotation.x = -Math.PI / 2; model.updateMatrixWorld(true); bb = new Box3().setFromObject(pcbNode); }
  const center = bb.getCenter(new Vector3());
  const holder = new Group();
  model.position.sub(center);
  holder.add(model);
  scene.add(holder);

  // materiały studyjne + osobne kopie dla elementów (podświetlenie)
  const cache = new Map<Material, Material>();
  model.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const swap = (src: Material) => {
      if (!cache.has(src)) cache.set(src, studioMaterial(src as MeshStandardMaterial));
      return cache.get(src)!;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });

  // elementy do rozstrzelenia i podpisów
  model.updateMatrixWorld(true);
  const accent = new Color(accentCss);
  interface PartRef { key: PartKey | null; node: Object3D; base: Vector3; up: Vector3; lift: number; top: Vector3; mats: MeshPhysicalMaterial[] }
  /** +1 mm w górę świata w układzie rodzica węzła */
  const upOf = (node: Object3D) => {
    const par = node.parent!;
    const a = par.worldToLocal(new Vector3(0, 0, 0));
    return par.worldToLocal(new Vector3(0, 1, 0)).sub(a);
  };
  const parts: PartRef[] = [];
  const known = new Set<Object3D>();
  for (const p of PARTS) {
    const node = findPart(model, p.ref, p.node);
    if (!node) continue;
    known.add(node);
    const b = new Box3().setFromObject(node);
    const top = new Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2);
    const mats: MeshPhysicalMaterial[] = [];
    node.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const own = (x: Material) => { const c = (x as MeshPhysicalMaterial).clone(); mats.push(c); return c; };
      m.material = Array.isArray(m.material) ? m.material.map(own) : own(m.material);
    });
    parts.push({ key: p.key, node, base: node.position.clone(), up: upOf(node), lift: p.lift, top, mats });
  }
  // pozostałe elementy (bierne itp.) unoszą się trochę
  for (const c of pcbNode === model ? [] : [...(pcbNode.parent?.children ?? [])]) {
    if (c === pcbNode || known.has(c)) continue;
    parts.push({ key: null, node: c, base: c.position.clone(), up: upOf(c), lift: 4, top: new Vector3(), mats: [] });
  }
  // DE-9: środek przedniej ściany złącza (metalowe „D”, do 2 mm od czoła) – stąd wychodzi sygnał.
  // Obrys całego elementu obejmuje też piny pod płytką, więc liczymy tylko wierzchołki z przodu.
  const de9Node = parts.find((p) => p.key === 'de9')?.node;
  const de9 = new Vector3();
  if (de9Node) {
    const b = new Box3().setFromObject(de9Node);
    const face = new Box3();
    const v = new Vector3();
    de9Node.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const pos = m.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        if (v.z > b.max.z - 2) face.expandByPoint(v);
      }
    });
    if (face.isEmpty()) face.copy(b);
    de9.set((face.min.x + face.max.x) / 2, (face.min.y + face.max.y) / 2, b.max.z);
  }
  else { const p = PARTS.find((q) => q.key === 'de9')!; de9.set(p.x - BOARD.w / 2, 6, BOARD.h / 2 + 6); }
  const fallbackTop = (k: PartKey) => { const p = PARTS.find((q) => q.key === k)!; return new Vector3(p.x - BOARD.w / 2, BOARD.t / 2 + p.h, p.y - BOARD.h / 2); };

  const cam = new PerspectiveCamera(FOV, 1, 1, 5000);
  let W = 1, H = 1, explode = 0;
  const tmp = new Vector3();

  const stage: Stage = {
    canvas,
    resize(w, h, dpr) {
      W = w; H = h;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    },
    draw(view, box, opts = {}) {
      explode = view.explode;
      const az = ((view.az + (opts.swayDeg ?? 0)) * Math.PI) / 180;
      const el = (view.el * Math.PI) / 180;
      const fit = Math.max(1, Math.min(box.w, box.h));
      const visH = (view.size * H) / fit;
      const dist = visH / 2 / Math.tan((FOV * Math.PI) / 360);
      const [tx, ty, tz] = view.target;
      cam.position.set(tx + dist * Math.cos(el) * Math.sin(az), ty + dist * Math.sin(el), tz + dist * Math.cos(el) * Math.cos(az));
      cam.up.set(0, 1, 0);
      cam.lookAt(tx, ty, tz);
      // ciasny zakres głębi: warstwy płytki (miedź, maska, sitodruk) leżą 0,01–0,03 mm od siebie
      cam.near = Math.max(1, dist - 180); cam.far = dist + 180;
      cam.aspect = W / H;
      cam.setViewOffset(W, H, W / 2 - box.x, H / 2 - box.y, W, H);
      cam.updateProjectionMatrix();

      const e = explode;
      for (const p of parts) {
        p.node.position.copy(p.base).addScaledVector(p.up, p.lift * e);
        const hot = !!p.key && p.key === opts.hot;
        for (const m of p.mats) { m.emissive.copy(hot ? accent : BLACK); m.emissiveIntensity = hot ? 0.45 : 0; }
      }
      if (opts.scissor) {
        const s = opts.scissor;
        renderer.setScissor(s.x - s.w / 2, H - (s.y + s.h / 2), s.w, s.h);
        renderer.setScissorTest(true);
      } else {
        renderer.setScissorTest(false);
      }
      renderer.render(scene, cam);
    },
    clear() {
      renderer.setScissorTest(false);
      renderer.clear();
    },
    project(a) {
      if (a === 'de9') tmp.copy(de9);
      else {
        const p = parts.find((q) => q.key === a);
        tmp.copy(p ? p.top : fallbackTop(a));
        if (p) tmp.y += p.lift * explode; // mm
      }
      holder.localToWorld(tmp);
      tmp.project(cam);
      if (tmp.z > 1) return null;
      return [((tmp.x + 1) / 2) * W, ((1 - tmp.y) / 2) * H];
    },
    dispose() { renderer.dispose(); },
  };
  return stage;
}
