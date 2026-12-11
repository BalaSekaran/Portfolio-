import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { finePointer, gsap, reducedMotion, ScrollTrigger, SplitText } from './engine';

const EXPO = 'expo.out';

function splitReveal(el: HTMLElement, delay = 0, immediate = false) {
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    onSplit(self) {
      el.classList.add('is-split');
      return gsap.from(self.lines, {
        yPercent: 115,
        rotate: 2,
        duration: 1.15,
        ease: EXPO,
        stagger: 0.09,
        delay,
        scrollTrigger: immediate ? undefined : { trigger: el, start: 'top 90%', once: true },
      });
    },
  });
}

function charsReveal(el: HTMLElement) {
  SplitText.create(el, {
    type: 'chars',
    mask: 'chars',
    autoSplit: true,
    onSplit(self) {
      el.classList.add('is-split');
      return gsap.from(self.chars, {
        yPercent: 105,
        duration: 1.2,
        ease: EXPO,
        stagger: 0.035,
        scrollTrigger: { trigger: el, start: 'top 95%', once: true },
      });
    },
  });
}

/**
 * Page-level motion. Runs after each route renders, inside a gsap.context that
 * is reverted on the next route, so nothing leaks between pages. With reduced
 * motion nothing here runs and every element stays in its natural state.
 */
export function useMotion() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (reducedMotion()) {
      document.querySelectorAll('[data-split]').forEach((el) => el.classList.add('is-split'));
      return;
    }
    const main = document.getElementById('main');
    if (!main) return;
    let ctx: gsap.Context | null = null;
    let cancelled = false;
    const cleanups: (() => void)[] = [];

    const run = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        // Headings: masked line reveals. Page titles play straight away
        // (after the route curtain), the rest as they scroll into view.
        document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
          const now = el.dataset.split === 'now';
          splitReveal(el, now ? 0.35 : 0, now);
        });
        main.querySelectorAll<HTMLElement>('[data-split-chars]').forEach(charsReveal);

        // Images wipe in from below.
        main.querySelectorAll<HTMLElement>('.tile-thumb, .live-thumb').forEach((el) => {
          const img = el.querySelector('img');
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
          tl.from(el, { clipPath: 'inset(100% 0% 0% 0% round 16px)', duration: 1.3, ease: 'expo.inOut' });
          if (img) tl.from(img, { scale: 1.35, duration: 1.6, ease: EXPO }, '<0.15');
        });

        // Case-study screens settle from a slight zoom as they reach the reader.
        main.querySelectorAll<HTMLElement>('.shot-frame').forEach((frame) => {
          const img = frame.querySelector('img');
          if (!img) return;
          gsap.fromTo(
            img,
            { scale: 1.08, yPercent: 4 },
            { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'top 35%', scrub: 0.6 } },
          );
        });

        // Generic parallax: data-speed="0.15" drifts against the scroll.
        main.querySelectorAll<HTMLElement>('[data-speed]').forEach((el) => {
          const s = parseFloat(el.dataset.speed || '0.1');
          gsap.fromTo(
            el,
            { yPercent: s * 100 },
            { yPercent: -s * 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
          );
        });

        // Wordmark slides sideways as the hero leaves.
        const wm = main.querySelector<HTMLElement>('.wordmark');
        if (wm) {
          gsap.to(wm, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: wm, start: 'top bottom', end: 'bottom top', scrub: true } });
        }

        // Hero object drifts up and the copy eases back as you scroll away.
        const stack = main.querySelector<HTMLElement>('.hero .stack');
        if (stack) {
          gsap.to(stack, { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        }

        // Stacking cards: each card recedes as the next one slides over it.
        const mm = gsap.matchMedia();
        mm.add('(min-width: 1024px) and (min-height: 760px)', () => {
          const cards = gsap.utils.toArray<HTMLElement>('.feature', main);
          cards.forEach((card, i) => {
            const next = cards[i + 1];
            if (!next) return;
            gsap.to(card, {
              scale: 0.9,
              filter: 'brightness(0.45)',
              transformOrigin: '50% 0%',
              ease: 'none',
              scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 30%', scrub: true },
            });
          });
          // Inner screens drift inside each card.
          cards.forEach((card) => {
            const fv = card.querySelector('.fv');
            if (fv) gsap.fromTo(fv, { yPercent: 8 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 20%', scrub: true } });
          });
        });

        // Marquee speeds up with scroll velocity and follows scroll direction.
        main.querySelectorAll<HTMLElement>('.marquee').forEach((mq) => {
          const track = mq.querySelector<HTMLElement>('.marquee-track');
          if (!track) return;
          mq.classList.add('is-js');
          const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
          let dir = 1;
          ScrollTrigger.create({
            trigger: mq,
            start: 'top bottom',
            end: 'bottom top',
            onUpdate(self) {
              const v = self.getVelocity();
              dir = self.direction;
              const boost = Math.min(6, 1 + Math.abs(v) / 300);
              gsap.to(loop, { timeScale: dir * boost, duration: 0.25, overwrite: true });
              gsap.to(loop, { timeScale: dir, duration: 1.2, delay: 0.25 });
              gsap.to(track, { skewX: gsap.utils.clamp(-8, 8, -v / 250), duration: 0.3, overwrite: 'auto' });
              gsap.to(track, { skewX: 0, duration: 0.9, delay: 0.3 });
            },
          });
          const pause = () => gsap.to(loop, { timeScale: 0, duration: 0.6 });
          const play = () => gsap.to(loop, { timeScale: dir, duration: 0.6 });
          mq.addEventListener('mouseenter', pause);
          mq.addEventListener('mouseleave', play);
          cleanups.push(() => {
            mq.removeEventListener('mouseenter', pause);
            mq.removeEventListener('mouseleave', play);
            mq.classList.remove('is-js');
          });
        });

        // Counters count up when they appear.
        main.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
          const end = parseInt(el.dataset.count || '0', 10);
          const suffix = el.dataset.suffix || '';
          const o = { v: 0 };
          gsap.to(o, {
            v: end,
            duration: 1.6,
            ease: 'power3.out',
            delay: document.documentElement.matches('.has-intro:not(.intro-done)') ? 1.3 : 0.4,
            scrollTrigger: { trigger: el, start: 'top 95%', once: true },
            onUpdate: () => {
              el.textContent = `${Math.round(o.v)}${suffix}`;
            },
          });
        });

        // Role rows and enable-lists slide in one after another.
        document.querySelectorAll<HTMLElement>('[data-stagger]').forEach((list) => {
          gsap.from(list.children, {
            y: 40,
            opacity: 0,
            duration: 1,
            ease: EXPO,
            stagger: 0.08,
            scrollTrigger: { trigger: list, start: 'top 88%', once: true },
          });
        });
      }, main);

      // Pointer-only flourishes.
      if (finePointer()) {
        // Magnetic buttons.
        document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
          const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
          const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
            yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
          };
          const leave = () => {
            gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
          };
          el.addEventListener('pointermove', move);
          el.addEventListener('pointerleave', leave);
          cleanups.push(() => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerleave', leave);
            gsap.set(el, { clearProps: 'transform' });
          });
        });

        // Hero glow follows the pointer.
        const hero = main.querySelector<HTMLElement>('.hero');
        if (hero) {
          const move = (e: PointerEvent) => {
            const r = hero.getBoundingClientRect();
            hero.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
            hero.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
          };
          hero.addEventListener('pointermove', move);
          cleanups.push(() => hero.removeEventListener('pointermove', move));
        }
      }

      requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    // Split text measures lines, so wait for the web fonts.
    const ready = document.fonts?.ready ?? Promise.resolve();
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      run();
    };
    ready.then(() => {
      requestAnimationFrame(go);
      setTimeout(go, 60); // background tabs pause animation frames
    });

    return () => {
      cancelled = true;
      cleanups.forEach((f) => f());
      ctx?.revert();
    };
  }, [pathname, search]);
}
