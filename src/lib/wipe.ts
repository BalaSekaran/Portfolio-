import { reducedMotion } from '../motion/engine';
import { sound } from './sound';

let wipeEl: HTMLDivElement | null = null;

export const setWipeEl = (el: HTMLDivElement | null) => {
  wipeEl = el;
};

/** Close two panels over the page, run `go`, then open them again. */
export function wipe(go: () => void) {
  if (!wipeEl || reducedMotion()) return go();
  const el = wipeEl;
  el.classList.remove('is-opening');
  el.classList.add('is-closing');
  sound.play('whoosh');
  setTimeout(() => {
    go();
    requestAnimationFrame(() => {
      el.classList.remove('is-closing');
      el.classList.add('is-opening');
      setTimeout(() => el.classList.remove('is-opening'), 800);
    });
  }, 520);
}
