import Lenis from 'lenis';

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | null = null;

// One frame loop for the whole site: smooth scroll first, then whatever reads
// it (the 3D stage), so the camera always follows this frame's scroll.
type Frame = (time: number) => void;
const frames = new Set<Frame>();
let raf = 0;
const tick = (time: number) => {
  raf = requestAnimationFrame(tick);
  lenis?.raf(time);
  for (const f of frames) f(time);
};
const run = () => {
  if (!raf) raf = requestAnimationFrame(tick);
};

/** Calls `f` once a frame, after the smooth scroll has moved. Returns the stop. */
export function onFrame(f: Frame) {
  frames.add(f);
  run();
  return () => {
    frames.delete(f);
    if (!frames.size && !lenis) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

/** Inertial smooth scrolling for mouse and trackpad users who have not asked
 *  for reduced motion. Touch devices keep their native scrolling. */
export function startSmoothScroll() {
  if (lenis || reducedMotion() || !finePointer()) return lenis;
  lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1,
    // Let the image viewer and anything marked data-lenis-prevent scroll natively.
    prevent: (node) => !!node.closest('dialog, [data-lenis-prevent]'),
  });
  run();
  return lenis;
}

export const getLenis = () => lenis;

export function pauseScroll() {
  lenis?.stop();
}

export function resumeScroll() {
  lenis?.start();
}
