// Scena „Budowa”: decyduje, czy uruchomić 3D (leniwie, dynamic import three.js),
// a w wersji statycznej podświetla elementy na ilustracji przy hoverze/fokusie podpisu.

function capable(): boolean {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if ((navigator.hardwareConcurrency || 4) < 4) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

export function initBuild() {
  const sec = document.querySelector<HTMLElement>('[data-build]');
  if (!sec) return;
  const items = [...sec.querySelectorAll<HTMLButtonElement>('.build-item')];
  const svgParts = [...sec.querySelectorAll<SVGGElement>('.build-static .b-part')];

  // statycznie: podpis ↔ element na ilustracji
  const mark = (key: string | null) => {
    items.forEach((b) => b.classList.toggle('is-hot', b.dataset.part === key));
    svgParts.forEach((g) => g.classList.toggle('is-hot', g.dataset.part === key));
  };
  for (const b of items) {
    b.addEventListener('pointerenter', () => mark(b.dataset.part!));
    b.addEventListener('pointerleave', () => mark(null));
    b.addEventListener('focus', () => mark(b.dataset.part!));
    b.addEventListener('blur', () => mark(null));
  }

  if (!capable()) return;
  sec.classList.add('scene-on');
  const io = new IntersectionObserver(async (es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    try {
      const { mountScene } = await import('./build-scene');
      mountScene(sec);
    } catch (err) {
      sec.classList.remove('scene-on');
      console.warn('Scena 3D niedostępna, zostaje ilustracja', err);
    }
  }, { rootMargin: '100% 0px' });
  io.observe(sec);
}
