import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MAILTO, SITE } from '../data/site';
import { finePointer, reducedMotion } from '../motion/engine';
import { goTo, SECTIONS } from '../lib/sections';
import { CAM } from '../stage/plan';
import { setWipeEl } from '../lib/wipe';
import { sound, type SoundState } from '../lib/sound';

/** Bala's mark: a portal inside a portal, with the blue guide light. */
export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="27" height="27" rx="9" stroke="currentColor" strokeWidth="2.6" />
      <rect x="9.5" y="9" width="13" height="16.5" rx="5" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="16" cy="19.5" r="2.3" fill="#587bff" />
    </svg>
  );
}

const isHome = (path: string) => ['/', '/work', '/about', '/experience'].includes(path);

/** Section links: smooth-scroll on the home page, otherwise go home first. */
function useSectionLink() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (id: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (isHome(pathname)) goTo(id);
    else navigate('/', { state: { section: id } });
  };
}

function useActiveSection() {
  const [active, setActive] = useState<string>('home');
  const { pathname } = useLocation();
  useEffect(() => {
    if (!isHome(pathname)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    const t = setTimeout(() => SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }), 50);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [pathname]);
  return active;
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const location = useLocation();
  const link = useSectionLink();
  const active = useActiveSection();
  const button = useRef<HTMLButtonElement>(null);
  const home = isHome(location.pathname);

  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // The progress bar: its own property, on its own element (one set on <html>
  // restyles the whole page), with the scroll range measured on resize only.
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    let max = 0;
    let shown = -1;
    const measure = () => {
      max = root.scrollHeight - window.innerHeight;
      onScroll();
    };
    const onScroll = () => {
      const y = window.scrollY;
      const p = Math.round((max > 0 ? y / max : 0) * 1000);
      if (p !== shown) {
        shown = p;
        bar.current?.style.setProperty('--progress', String(p / 1000));
      }
      // Without the 3D stage there is no door to walk through, so use scroll instead.
      if (root.classList.contains('no-webgl')) {
        const inside = home && y > window.innerHeight * 0.6;
        if (inside !== root.hasAttribute('data-inside')) root.toggleAttribute('data-inside', inside);
      }
    };
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    // A phone's URL bar changes the window, not the page (heights are in svh).
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
    };
  }, [home]);

  return (
    <>
      <header className="nav">
        <div className="nav__progress" ref={bar} aria-hidden="true" />
        <Link to="/" className="nav__brand" onClick={home ? link('home') : undefined} aria-label={`${SITE.name}, home`}>
          <Mark />
          <span>{SITE.name}</span>
        </Link>
        <nav className="nav__bar" aria-label="Sections">
          <ol className="nav__list">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`/#${s.id}`} onClick={link(s.id)} aria-current={home && active === s.id ? 'true' : undefined}>
                  <span className="nav__num">0{i + 1}</span> {s.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="nav__side">
          <SoundToggle />
          <a className="nav__status" href={MAILTO}>
            <i aria-hidden="true" />
            Open to AI-focused roles
          </a>
          <button
            ref={button}
            type="button"
            className="nav__toggle"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="nav__toggle-label">{open ? 'Close' : 'Menu'}</span>
            <span className={`nav__toggle-icon${open ? ' is-open' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className={`menu${open ? ' is-open' : ''}`} id={menuId} hidden={!open}>
        <ol className="menu__list">
          {SECTIONS.map((s, i) => (
            <li key={s.id} style={{ '--i': i } as CSSProperties}>
              <a
                href={`/#${s.id}`}
                onClick={(e) => {
                  setOpen(false);
                  link(s.id)(e);
                }}
              >
                <span className="mono">0{i + 1}</span>
                {s.label}
              </a>
            </li>
          ))}
        </ol>
        <div className="menu__foot">
          <a className="link" href={MAILTO}>
            {SITE.email}
          </a>
          <span className="mono">Chennai, India · IST</span>
        </div>
      </div>
    </>
  );
}

/** Where you are along the walk, on the right edge. */
export function Wayfinder({ show }: { show: boolean }) {
  return (
    <div className="wayfinder" data-ready={show} aria-hidden="true">
      <span className="wayfinder__rail">
        <i />
      </span>
      <span className="wayfinder__text mono">
        <span data-place>Entrance</span>
        <span className="wayfinder__metres">
          <span data-metres>000</span> / {CAM.hero - CAM.contact} m
        </span>
      </span>
    </div>
  );
}

/** A small dot that grows over links and shows a label over project links. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!finePointer() || reducedMotion()) return;
    const el = ref.current!;
    document.documentElement.classList.add('has-cursor');
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;
    // Runs only while the dot is catching up with the pointer, then sleeps.
    const tick = () => {
      cx += (x - cx) * 0.28;
      cy += (y - cy) * 0.28;
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      // The cards' parallax, set on the cards themselves (not <html>, which
      // would restyle the whole page) and once a frame at most.
      // Only from a real pointer position; a card that mounted since gets it too.
      if (moved) {
        const px = ((x / window.innerWidth) * 2 - 1).toFixed(3);
        const py = ((y / window.innerHeight) * 2 - 1).toFixed(3);
        for (const c of document.querySelectorAll<HTMLElement>('.card')) {
          if (c.style.getPropertyValue('--px') !== px) c.style.setProperty('--px', px);
          if (c.style.getPropertyValue('--py') !== py) c.style.setProperty('--py', py);
        }
      }
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    let moved = false;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      moved = true;
      el.classList.add('is-visible');
      const t = e.target as HTMLElement;
      const labelled = t.closest<HTMLElement>('[data-cursor]');
      const link = t.closest('a, button, [role="tab"], label');
      if (labelled) {
        el.dataset.state = 'label';
        label.current!.textContent = labelled.dataset.cursor ?? '';
      } else if (!link && document.documentElement.hasAttribute('data-nib-hover')) {
        el.dataset.state = 'label';
        label.current!.textContent = 'Say hi';
      } else el.dataset.state = link ? 'link' : '';
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const down = () => el.classList.add('is-down');
    const up = () => el.classList.remove('is-down');
    const leave = () => el.classList.remove('is-visible');
    window.addEventListener('pointermove', move, { passive: true });
    // New page content (a route, a tab's panel): one tick gives its cards the
    // current parallax, which they no longer inherit from <html>.
    const mo = new MutationObserver(() => {
      if (moved && !raf) raf = requestAnimationFrame(tick);
    });
    const main = document.getElementById('main');
    if (main) mo.observe(main, { childList: true, subtree: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.documentElement.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.documentElement.removeEventListener('pointerleave', leave);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);
  return (
    <div className="cursor" ref={ref} aria-hidden="true">
      <span className="cursor__shape" />
      <span className="cursor__label" ref={label} />
    </div>
  );
}

export function Wipe() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setWipeEl(ref.current);
    return () => setWipeEl(null);
  }, []);
  return (
    <div className="wipe" ref={ref} aria-hidden="true">
      <div className="wipe__panel wipe__panel--left" />
      <div className="wipe__panel wipe__panel--right" />
    </div>
  );
}

const STATUS = ['Laying the floor', 'Raising the arches', 'Hanging the work', 'Opening the doors'];

/** Counts up while the pavilion loads, then splits open. */
/** Sound on/off, with bars that dance while it plays. */
function SoundToggle() {
  const [state, setState] = useState<SoundState>(sound.state);
  useEffect(() => sound.subscribe(setState), []);
  const label = state === 'on' ? 'Sound on' : state === 'waiting' ? 'Click for sound' : 'Sound off';
  return (
    <button
      type="button"
      className="nav__sound"
      data-state={state}
      data-declines-sound
      aria-pressed={state === 'on'}
      aria-label={label}
      onClick={() => {
        if (state === 'on') sound.setEnabled(false);
        else {
          sound.unlock();
          window.setTimeout(() => sound.play('chime', { level: 0.7 }), 200);
        }
      }}
    >
      <span className="nav__sound-bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="nav__sound-label" aria-hidden="true">
        {label}
      </span>
    </button>
  );
}

export function Preloader({ progress, onOpen, onDone }: { progress: number; onOpen: () => void; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [ask, setAsk] = useState(false);
  const target = useRef(progress);
  const done = useRef(onDone);
  const opened = useRef(onOpen);
  useEffect(() => {
    target.current = progress;
    done.current = onDone;
    opened.current = onOpen;
  });

  useEffect(() => {
    const start = performance.now();
    let last = start;
    let value = 0;
    let raf = 0;
    let finished = false;
    let shownRef = 0;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      // Eased by time, not by frame: slow loading frames must not slow the count.
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      // Never faster than ~1.3 s, never stuck: after 9 s it finishes anyway.
      const cap = Math.min(1, elapsed / 1300);
      const goal = elapsed > 9000 ? 1 : Math.min(target.current, cap);
      value += (goal - value) * (1 - Math.exp(-dt * 6)) + (goal > value ? dt * 0.12 : 0);
      value = Math.min(value, goal);
      // Re-render only when the shown percentage changes.
      if (Math.round(value * 100) !== Math.round(shownRef * 100)) {
        shownRef = value;
        setShown(value);
      }
      if (value >= 0.999 && !finished) {
        finished = true;
        setShown(1);
        // First visit: let the visitor choose sound before walking in.
        if (sound.undecided) setAsk(true);
        else open();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function open() {
    setTimeout(() => {
      setLeaving(true);
      sound.play('whoosh', { level: 0.7 });
      // The page unlocks and starts its entrance as the doors part, not after.
      opened.current();
    }, 180);
    setTimeout(() => done.current(), 1250);
  }

  const enter = (withSound: boolean) => {
    if (withSound) sound.unlock();
    else sound.setEnabled(false);
    setAsk(false);
    open();
  };

  const pct = Math.round(shown * 100);
  return (
    <div className={`preloader${leaving ? ' is-leaving' : ''}`} style={{ '--loaded': shown } as CSSProperties} role="status" aria-live="polite">
      <div className="preloader__half preloader__half--left" />
      <div className="preloader__half preloader__half--right" />
      <div className="preloader__core">
        <Mark className="preloader__mark" />
        <p className="preloader__count" aria-hidden="true">
          {String(pct).padStart(3, '0')}
        </p>
        <span className="preloader__bar" aria-hidden="true" />
        <p className="preloader__status mono">
          <span className="sr-only">Loading {pct}%. </span>
          {ask ? 'Best with sound on' : STATUS[Math.min(3, Math.floor(shown * 4))]}
        </p>
        {ask && (
          <div className="preloader__enter">
            <button type="button" className="pill pill--solid" autoFocus onClick={() => enter(true)}>
              Enter with sound
            </button>
            <button type="button" className="preloader__quiet" data-declines-sound onClick={() => enter(false)}>
              Enter quietly
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
