import type { Stage } from './Stage';

// The one live scene, so components can talk to it without prop drilling.
let current: Stage | null = null;
let ready = false;
const readyListeners = new Set<() => void>();

export const setStage = (s: Stage | null) => {
  current = s;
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
