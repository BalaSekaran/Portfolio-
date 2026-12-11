import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
// Animations follow real time even when the browser throttles frames, so
// text and images can never be left part-way through an entrance.
gsap.ticker.lagSmoothing(0);

export { gsap, ScrollTrigger, SplitText };

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | null = null;

/** Inertial smooth scrolling for mouse and trackpad users who have not asked
 *  for reduced motion. Touch devices keep their native scrolling. */
export function startSmoothScroll() {
  if (lenis || reducedMotion() || !finePointer()) return lenis;
  lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1,
    anchors: { offset: -88 },
    // Let the image viewer and anything marked data-lenis-prevent scroll natively.
    prevent: (node) => !!node.closest('dialog, [data-lenis-prevent]'),
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  return lenis;
}

export const getLenis = () => lenis;

export function pauseScroll() {
  lenis?.stop();
}

export function resumeScroll() {
  lenis?.start();
}

export function jumpTo(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}
