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

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty('--progress', String(max > 0 ? window.scrollY / max : 0));
      // Without the 3D stage there is no door to walk through, so use scroll instead.
      if (document.documentElement.classList.contains('no-webgl'))
        document.documentElement.toggleAttribute('data-inside', home && window.scrollY > window.innerHeight * 0.6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [home]);

  return (
    <>
      <header className="nav">
        <div className="nav__progress" aria-hidden="true" />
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
            Open to design roles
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
    const tick = () => {
      cx += (x - cx) * 0.28;
      cy += (y - cy) * 0.28;
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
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
      document.documentElement.style.setProperty('--px', ((x / window.innerWidth) * 2 - 1).toFixed(3));
      document.documentElement.style.setProperty('--py', ((y / window.innerHeight) * 2 - 1).toFixed(3));
    };
    const down = () => el.classList.add('is-down');
    const up = () => el.classList.remove('is-down');
    const leave = () => el.classList.remove('is-visible');
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.documentElement.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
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

export function Preloader({ progress, onDone }: { progress: number; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [ask, setAsk] = useState(false);
  const target = useRef(progress);
  const done = useRef(onDone);
  useEffect(() => {
    target.current = progress;
    done.current = onDone;
  });

  useEffect(() => {
    const start = performance.now();
    let value = 0;
    let raf = 0;
    let finished = false;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      // Never faster than ~1.3 s, never stuck: after 9 s it finishes anyway.
      const cap = Math.min(1, elapsed / 1300);
      const goal = elapsed > 9000 ? 1 : Math.min(target.current, cap);
      value += (goal - value) * 0.09 + (goal > value ? 0.002 : 0);
      value = Math.min(value, goal);
      setShown(value);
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
