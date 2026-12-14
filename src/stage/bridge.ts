import type { Stage } from './Stage';

// The one live scene, so components can talk to it without prop drilling.
let current: Stage | null = null;
// The Expertise skills to light up, kept for a stage built later.
let focus: string[] | null = null;
let ready = false;
const readyListeners = new Set<() => void>();

export const setStage = (s: Stage | null) => {
  current = s;
  if (s && focus) s.setFocus(focus);
};
export const setFocus = (skills: string[]) => {
  focus = skills;
  current?.setFocus(skills);
};
export const getStage = () => current;

export const markReady = () => {
  if (ready) return;
  ready = true;
  readyListeners.forEach((f) => f());
};
export const isReady = () => ready;
export const onReady = (f: () => void) => {
  if (ready) f();
  else readyListeners.add(f);
  return () => {
    readyListeners.delete(f);
  };
};
