import { useEffect, useRef, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { pauseScroll, resumeScroll } from '../motion/engine';
import { markReady } from '../stage/bridge';
import { sound } from '../lib/sound';
import { Cursor, Nav, Preloader, Wayfinder, Wipe } from './Chrome';
import { StageCanvas } from './StageCanvas';
import { ViewerProvider } from './Viewer';

const HOME_ROUTES = ['/', '/work', '/about', '/experience'];

/** Adds .is-in to cards and .reveal blocks as they come into view. */
function useReveal(key: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.classList.toggle('is-in', e.isIntersecting);
      },
      { rootMargin: '-12% 0px -12% 0px' },
    );
    const t = setTimeout(() => document.querySelectorAll('#main .card, #main .reveal').forEach((el) => io.observe(el)), 30);
    return () => {
      clearTimeout(t);
      io.disconnect();
    };
  }, [key, enabled]);
}

/** After client-side navigation, move focus to the new page's heading. */
function useRouteFocus(pathname: string) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [pathname]);
}

export function Layout() {
  const { pathname } = useLocation();
  const home = HOME_ROUTES.includes(pathname);
  const [progress, setProgress] = useState(0);
  // The preloader only plays when the visit starts in the pavilion.
  const [loaded, setLoaded] = useState(() => !home);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.page = home ? 'home' : 'study';
    if (!home) root.dataset.tone = 'dark';
  }, [home]);

  useEffect(() => sound.install(), []);

  useEffect(() => {
    if (!loaded) {
      pauseScroll();
      return;
    }
    resumeScroll();
    document.documentElement.classList.add('is-loaded');
    markReady();
  }, [loaded]);

  useReveal(pathname, loaded);
  useRouteFocus(pathname);

  return (
    <ViewerProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <StageCanvas active={home} onProgress={setProgress} />
      {!loaded && <Preloader progress={progress} onDone={() => setLoaded(true)} />}
      <div id="page">
        <Nav />
        <Wayfinder show={home && loaded} />
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <Wipe />
      <Cursor />
      <ScrollRestoration getKey={(loc) => (HOME_ROUTES.includes(loc.pathname) ? '/' : loc.key)} />
    </ViewerProvider>
  );
}
