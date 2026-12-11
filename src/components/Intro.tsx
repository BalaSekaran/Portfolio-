import { useEffect, useRef, useState } from 'react';
import { jumpTo, pauseScroll, resumeScroll } from '../motion/engine';

const KEY = 'bk-intro-seen';
const COUNT_MS = 900; // counter 00 → 100
const EXIT_MS = 650; // curtain lifts

let decided: boolean | undefined; // decided once per page load

function shouldPlay() {
  if (decided !== undefined) return decided;
  decided = decide();
  return decided;
}

function decide() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, '1');
  } catch {
    /* storage blocked: still play once for this page view */
  }
  return true;
}

/**
 * A short intro for the homepage: a counter and the name rise, then a curtain
 * lifts onto the hero. Plays once per browser session, lasts about 1.5 s,
 * and any click, key, scroll or touch skips it. It is hidden from assistive
 * technology, and never plays for people who prefer reduced motion.
 */
export function Intro() {
  const [phase, setPhase] = useState<'off' | 'count' | 'exit'>(() => (shouldPlay() ? 'count' : 'off'));
  const [n, setN] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (phase === 'off') return;
    const root = document.documentElement;
    root.classList.add('has-intro');
    if (phase === 'exit') root.classList.add('intro-done');

    const finish = () => {
      timers.current.forEach(clearTimeout);
      jumpTo(0);
      root.style.overflow = '';
      resumeScroll();
      setPhase('exit');
      setN(100);
      timers.current.push(
        window.setTimeout(() => {
          decided = false; // returning to Home in this visit skips it
          setPhase('off');
        }, EXIT_MS),
      );
    };

    let frame = 0;
    if (phase === 'count') {
      jumpTo(0); // the curtain always lifts onto the hero
      root.style.overflow = 'hidden'; // nothing scrolls behind the curtain
      pauseScroll();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / COUNT_MS);
        setN(Math.round((1 - Math.pow(1 - p, 3)) * 100));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      timers.current.push(window.setTimeout(finish, COUNT_MS + 150));
    }

    const skip = (e: Event) => {
      if (phase !== 'count') return;
      if (e.type === 'keydown') e.preventDefault(); // Space/arrows must not scroll
      finish();
    };
    const opts = { once: true, passive: true } as const;
    window.addEventListener('pointerdown', skip, opts);
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('wheel', skip, opts);
    window.addEventListener('touchmove', skip, opts);
    return () => {
      cancelAnimationFrame(frame);
      if (phase === 'count') root.style.overflow = '';
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchmove', skip);
    };
  }, [phase]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (phase === 'off') return null;
  return (
    <div className={`intro${phase === 'exit' ? ' is-leaving' : ''}`} aria-hidden="true">
      <div className="intro-top mono">
        <span>Portfolio · 2026</span>
        <span>Chennai, India</span>
      </div>
      <p className="intro-name">
        <span className="intro-word">Balasekaran</span> <span className="intro-word intro-k">K</span>
      </p>
      <p className="intro-role">
        <span>Senior UI/UX &amp; Product Designer</span>
      </p>
      <div className="intro-bottom">
        <span className="intro-count">{String(n).padStart(2, '0')}</span>
        <span className="mono intro-hint">Click or press any key to skip</span>
      </div>
      <div className="intro-bar">
        <span style={{ transform: `scaleX(${n / 100})` }} />
      </div>
    </div>
  );
}
