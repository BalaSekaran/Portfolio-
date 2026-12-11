import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Img } from './Img';

/** Decide once whether the composition may move: fine pointer, no reduced
 *  motion preference and a device that is not obviously low-powered. */
function canAnimate() {
  if (typeof window === 'undefined') return false;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowPower = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2;
  return fine && !reduced && !lowPower;
}

/**
 * Three real layers from the same finance project: the navigation map behind
 * the dashboard, with the benchmark chart in front. Settles once on load and
 * allows up to three degrees of tilt on a fine pointer.
 */
export function HeroStack() {
  const stage = useRef<HTMLDivElement>(null);
  const [live] = useState(canAnimate);

  useEffect(() => {
    const el = stage.current;
    if (!live || !el) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--tilt-y', `${(x * 3).toFixed(2)}deg`);
        el.style.setProperty('--tilt-x', `${(-y * 3).toFixed(2)}deg`);
      });
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--tilt-y', '0deg');
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', reset);
    };
  }, [live]);

  return (
    <div className="hero-visual">
      <div ref={stage} className={`stack${live ? ' is-live' : ''}`}>
        <div className="stack-scene">
          <div className="layer layer-back">
            <Img
              k="investment-advisor-workspace/advisor-navigation-map"
              alt="Navigation map of the advisor workspace: Asset, Portfolio, Investor, and Analytics & Reports."
              sizes="(min-width: 1024px) 360px, 60vw"
              eager
            />
          </div>
          <div className="layer layer-mid">
            <Img
              k="investment-advisor-workspace/advisor-dashboard"
              alt="Advisor dashboard with headline figures, a benchmarking chart and tables of families and funds."
              sizes="(min-width: 1024px) 560px, 90vw"
              eager
            />
          </div>
          <div className="layer layer-front">
            <Img
              k="investment-advisor-workspace/advisor-benchmark-chart"
              alt="Benchmarking performance chart comparing a composite with the S&P 500 and a sector index."
              sizes="(min-width: 1024px) 280px, 45vw"
              eager
            />
          </div>
        </div>
      </div>
      <p className="hero-visual-link">
        <Link to="/work/investment-advisor-workspace">
          Explore the advisor workspace <span aria-hidden="true">→</span>
        </Link>
        <span className="hero-visual-note">Navigation map, dashboard and benchmark chart from one project.</span>
      </p>
    </div>
  );
}
