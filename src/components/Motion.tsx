import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { finePointer, gsap, reducedMotion } from '../motion/engine';
import { PROJECTS } from '../data/projects';

/** Fades `.reveal` elements up as they enter the viewport. */
export function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (reducedMotion() || !('IntersectionObserver' in window)) {
      document.documentElement.classList.remove('motion');
      return;
    }
    document.documentElement.classList.add('motion');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    const frame = requestAnimationFrame(() => {
      document.querySelectorAll('.reveal:not(.is-in)').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) el.classList.add('is-in');
        else io.observe(el);
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [pathname]);
}

/**
 * Pointer follower: a small dot that trails the system cursor (which stays
 * visible), grows into a ring over links and buttons, and into a labelled disc
 * over elements marked `data-cursor`. Fine pointers only.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = dot.current;
    if (!el || reducedMotion() || !finePointer()) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
    let mode = '';
    const set = (m: string, text = '') => {
      if (m === mode && (m !== 'label' || label.current?.textContent === text)) return;
      mode = m;
      el.dataset.mode = m;
      if (label.current) label.current.textContent = text;
    };
    const move = (e: PointerEvent) => {
      el.classList.add('is-visible');
      xTo(e.clientX);
      yTo(e.clientY);
      const t = e.target as Element | null;
      const labelled = t?.closest<HTMLElement>('[data-cursor]');
      if (labelled) set('label', labelled.dataset.cursor);
      else if (t?.closest('a, button, [role="button"]')) set('link');
      else set('');
    };
    const out = () => el.classList.remove('is-visible');
    const down = () => gsap.to(el, { scale: 0.8, duration: 0.15 });
    const up = () => gsap.to(el, { scale: 1, duration: 0.4, ease: 'elastic.out(1,0.5)' });
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', out);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', out);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, []);
  return (
    <div ref={dot} className="cursor" aria-hidden="true">
      <span ref={label} className="cursor-text" />
    </div>
  );
}

function routeName(pathname: string) {
  if (pathname === '/') return 'Home';
  if (pathname === '/work') return 'Selected work';
  if (pathname === '/experience') return 'Experience';
  if (pathname === '/about') return 'About';
  const slug = pathname.split('/')[2];
  return PROJECTS.find((p) => p.slug === slug)?.title ?? 'Balasekaran K';
}

/**
 * Between pages a cobalt curtain carrying the next page's name lifts away to
 * reveal it. Skipped on first load (the intro covers that) and with reduced
 * motion. Hidden from assistive technology; focus moves to the new heading.
 */
export function RouteCurtain() {
  const { pathname } = useLocation();
  const first = useRef(true);
  const panel = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = panel.current;
    if (!el || reducedMotion()) return;
    setName(routeName(pathname));
    const tl = gsap.timeline();
    tl.set(el, { display: 'flex', clipPath: 'inset(0% 0% 0% 0%)' })
      .fromTo(el.querySelector('.curtain-name'), { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: 'expo.out' })
      .to(el.querySelector('.curtain-name'), { yPercent: -100, duration: 0.45, ease: 'expo.in' }, '+=0.12')
      .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut' }, '-=0.25')
      .set(el, { display: 'none' });
    return () => {
      tl.kill();
      gsap.set(el, { display: 'none' });
    };
  }, [pathname]);

  return (
    <div ref={panel} className="curtain" aria-hidden="true">
      <p className="curtain-mask">
        <span className="curtain-name">{name}</span>
      </p>
    </div>
  );
}
