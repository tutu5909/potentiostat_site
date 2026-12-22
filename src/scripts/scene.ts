// Scena boczna (komputer ≥ 1200 px): karta produktu i stan, z którego korzysta
// płótno modelu (src/scripts/stage.ts). Działa też przy „ogranicz ruch”.
//
//  • linia w karcie zmienia się z sekcją (przenikanie, stała wysokość karty);
//    w Budowie pokazuje aktywną część,
//  • aktywna część w Budowie: ta z listy, która stoi na środku ekranu, albo ta pod
//    kursorem / z fokusem – na liście albo na numerze przy modelu (synchronizacja
//    w obie strony: lista → model, model → lista, scroll → oba),
//  • nad ciemną sekcją Techniki karta bierze ciemne tokeny,
//  • scena znika, gdy na ekranie jest szeroki blok (otwarta tabela) albo sekcja Cena
//    – cena nie może być widoczna dwa razy,
//  • „ogranicz ruch” (tryb static): obrazek w scenie to statyczny render ujęcia sekcji.

import { PARTS, type PartKey } from '../data/board';
import { keyFrame, frameUrl } from '../data/shots';

const SECTIONS = ['about', 'build', 'steps', 'tech', 'numbers', 'compare'] as const;
type Sec = (typeof SECTIONS)[number];

export function initScene() {
  const root = document.documentElement;
  const scene = document.querySelector<HTMLElement>('[data-scene]');
  const secs = SECTIONS.map((id) => document.getElementById(id));
  const parts = [...document.querySelectorAll<HTMLButtonElement>('[data-part]')];
  const price = document.getElementById('price');
  const tech = document.getElementById('tech');
  const lines = scene ? [...scene.querySelectorAll<HTMLElement>('[data-line]')] : [];
  const card = scene?.querySelector<HTMLElement>('.scene-card') ?? null;
  const img = scene?.querySelector<HTMLImageElement>('[data-stage-img]') ?? null;

  let userHot: PartKey | null = null;
  let raf = 0;
  const wide = new Set<Element>();
  let shownLine = '', shownHot: PartKey | null | undefined, shownStatic = '';

  /** Sekcja przecinająca linię na połowie wysokości okna (nad „Co to jest” – about, za Porównaniem – compare). */
  const current = (): Sec => {
    const y = innerHeight * 0.5;
    let cur: Sec = 'about';
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= y) cur = SECTIONS[i]; });
    return cur;
  };

  /** Część z listy najbliżej środka ekranu (gdy Budowa jest bieżącą sekcją). */
  const hotFromScroll = (): PartKey => {
    const y = innerHeight * 0.5;
    let best = PARTS[0].key, d = Infinity;
    for (const b of parts) {
      const r = b.getBoundingClientRect();
      const dd = Math.abs(r.top + r.height / 2 - y);
      if (dd < d) { d = dd; best = b.dataset.part as PartKey; }
    }
    return best;
  };

  const update = () => {
    raf = 0;
    const sec = current();
    const hot: PartKey | null = userHot ?? (sec === 'build' ? hotFromScroll() : null);
    if (hot !== shownHot) {
      shownHot = hot;
      parts.forEach((b) => b.classList.toggle('is-hot', b.dataset.part === hot));
      if (scene) { if (hot) scene.dataset.hot = hot; else delete scene.dataset.hot; }
    }
    if (!scene) return;
    const key = sec === 'build' ? `build-${hot ?? PARTS[0].key}` : sec;
    if (key !== shownLine) {
      shownLine = key;
      for (const l of lines) l.classList.toggle('is-on', l.dataset.line === key);
    }
    // ciemna karta: środek karty leży na sekcji Techniki
    if (card && tech) {
      const c = card.getBoundingClientRect(), t = tech.getBoundingClientRect();
      const mid = c.top + c.height / 2;
      scene.classList.toggle('is-dark', t.top <= mid && t.bottom >= mid);
    }
    // cena raz: od wejścia sekcji Cena scena gaśnie (karta ma cenę), tak samo przy szerokich tabelach
    const priceIn = !!price && price.getBoundingClientRect().top < innerHeight - 1;
    scene.classList.toggle('is-off', wide.size > 0 || priceIn);
    // „ogranicz ruch”: statyczny render ujęcia bieżącej sekcji
    if (img && root.dataset.stageMode === 'static' && sec !== shownStatic) {
      shownStatic = sec;
      img.src = frameUrl(keyFrame(sec));
      scene.dataset.static = sec;
    }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(update); };

  // model → lista: najechanie na numer części na modelu (nakładka w stage.ts)
  document.addEventListener('part-hot', (e) => { userHot = (e as CustomEvent<PartKey | null>).detail; kick(); });
  for (const b of parts) {
    const on = () => { userHot = b.dataset.part as PartKey; kick(); };
    const off = () => { userHot = null; kick(); };
    b.addEventListener('pointerenter', on);
    b.addEventListener('focus', on);
    b.addEventListener('pointerleave', off);
    b.addEventListener('blur', off);
    b.addEventListener('click', on);
  }

  if (scene) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) e.isIntersecting ? wide.add(e.target) : wide.delete(e.target);
      kick();
    });
    document.querySelectorAll('[data-wide]').forEach((el) => io.observe(el));
  }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  // akordeon z tabelą otwiera się bez scrolla – szerokość bloku i scena zmieniają się od razu
  document.addEventListener('toggle', kick, true);
  update();
}
