import { getLenis, reducedMotion } from '../motion/engine';

export const SECTIONS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'expertise', label: 'Expertise' },
  { id: 'experience', label: 'Experience' },
  { id: 'work', label: 'Selected work' },
  { id: 'contact', label: 'Contact' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

/** Scroll position that puts a section's first camera stop mid-screen. */
export function sectionY(id: string) {
  if (id === 'home') return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  const stop = el.matches('[data-z]') ? el : el.querySelector<HTMLElement>('[data-z]') ?? el;
  const r = stop.getBoundingClientRect();
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return Math.min(max, Math.max(0, r.top + window.scrollY + r.height / 2 - window.innerHeight / 2));
}

export function goTo(id: string, immediate = false) {
  const y = sectionY(id);
  if (y == null) return;
  const lenis = getLenis();
  const instant = immediate || reducedMotion();
  lenis?.resize();
  if (lenis) lenis.scrollTo(y, { immediate: instant, force: true, duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: y, behavior: instant ? 'auto' : 'smooth' });
  const target = document.getElementById(id);
  target?.focus({ preventScroll: true });
}
