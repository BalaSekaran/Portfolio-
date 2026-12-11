import manifest from '../data/images.json';

export type ImageEntry = {
  width: number;
  height: number;
  srcset: { w: number; src: string }[];
};

const IMAGES = manifest as Record<string, ImageEntry>;

export function getImage(key: string): ImageEntry {
  const entry = IMAGES[key];
  if (!entry) throw new Error(`Unknown image: ${key}`);
  return entry;
}

export const srcSetOf = (e: ImageEntry) => e.srcset.map((s) => `${s.src} ${s.w}w`).join(', ');
export const largest = (e: ImageEntry) => e.srcset[e.srcset.length - 1].src;
export const smallestAtLeast = (e: ImageEntry, w: number) => (e.srcset.find((s) => s.w >= w) ?? e.srcset[e.srcset.length - 1]).src;
