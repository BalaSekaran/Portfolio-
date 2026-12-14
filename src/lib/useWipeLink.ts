import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { wipe } from './wipe';

/** Click handler for links that should close the curtains before navigating. */
export function useWipeLink() {
  const navigate = useNavigate();
  return (to: string, state?: unknown) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    wipe(() => navigate(to, { state }));
  };
}

export const splitTitle = (title: string) => {
  const words = title.split(' ');
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] as const;
};
