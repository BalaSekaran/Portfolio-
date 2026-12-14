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
  // The loading screen stays up a moment longer than the page is locked: it
  // slides away while the page already comes in.
  const [veil, setVeil] = useState(home);
  // The 3D pavilion: at once on a home route. A visit that starts on a project
  // page builds it hidden once that page is idle, so the page comes first and
  // going home still finds it ready. Once built, it stays.
  const [wantStage, setWantStage] = useState(home);
  useEffect(() => {
    if (home) return;
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 2000));
    const id = idle(() => void import('../stage/Stage').then(() => setWantStage(true), () => {}), { timeout: 5000 });
    return () => (window.cancelIdleCallback ?? clearTimeout)(id);
    // Once, on the page the visit started on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (home && !wantStage) setWantStage(true);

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
      {wantStage && <StageCanvas active={home} onProgress={setProgress} />}
      {veil && <Preloader progress={progress} onOpen={() => setLoaded(true)} onDone={() => setVeil(false)} />}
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
