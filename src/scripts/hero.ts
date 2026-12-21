// Hero: lekki obrót płytki przy pierwszym przewinięciu. Tam, gdzie przeglądarka
// zna animation-timeline (CSS scroll-driven), robi to sam CSS; tu tylko fallback.
export function initHero() {
  if (CSS.supports('animation-timeline: scroll()')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.querySelector<HTMLElement>('.hero-board');
  if (!el) return;
  let raf = 0;
  const set = () => { raf = 0; el.style.setProperty('--tilt', String(Math.min(1, scrollY / 420))); };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(set); }, { passive: true });
  set();
}
