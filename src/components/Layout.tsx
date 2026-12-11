import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { SITE, MAILTO } from '../data/site';
import { useMotion } from '../motion/useMotion';
import { Cursor, RouteCurtain, useReveal } from './Motion';
import { ViewerProvider } from './Viewer';

/** Hover roll: the label slides up and an identical copy rolls in. */
function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll-a">{children}</span>
      <span className="roll-b" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const location = useLocation();
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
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

  const links = (
    <>
      <li>
        <NavLink to="/work" aria-label="Work">
          <Roll>Work</Roll>
        </NavLink>
      </li>
      <li>
        <NavLink to="/experience" aria-label="Experience">
          <Roll>Experience</Roll>
        </NavLink>
      </li>
      <li>
        <NavLink to="/about" aria-label="About">
          <Roll>About</Roll>
        </NavLink>
      </li>
      <li>
        <a className="nav-resume" href={SITE.resume} target="_blank" rel="noopener" data-magnetic aria-label="View résumé (PDF, opens in a new tab)">
          <Roll>View résumé</Roll>
          <span className="sr-only"> (PDF, opens in a new tab)</span>
        </a>
      </li>
    </>
  );

  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link to="/" className="brand" aria-label={`${SITE.name}, home`}>
          <Roll>{SITE.name}</Roll>
        </Link>
        <nav aria-label="Main" className="nav-desktop">
          <ul>{links}</ul>
        </nav>
        <button
          ref={button}
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
        >
          <span aria-hidden="true" className={`menu-icon${open ? ' is-open' : ''}`} />
          Menu
        </button>
      </div>
      <nav id={menuId} aria-label="Main" className="nav-mobile" hidden={!open}>
        <ul className="wrap">{links}</ul>
      </nav>
    </header>
  );
}

export function ContactBlock({ id }: { id?: string }) {
  return (
    <section className="contact" id={id} aria-labelledby="contact-heading">
      <div className="wrap">
        <p className="mono contact-kicker">(✦) — Interviews &amp; portfolio reviews</p>
        <h2 id="contact-heading" className="contact-title" data-split>
          Let’s talk about <em>a design role</em>
        </h2>
        <div className="contact-row">
          <p className="contact-text">I’d be happy to walk your team through a project and the decisions behind it.</p>
          <a className="contact-email" href={MAILTO} data-cursor="Say hello">
            <span className="sr-only">Email Bala: </span>
            {SITE.email}
          </a>
        </div>
        <ul className="contact-actions">
          <li>
            <a className="btn btn-primary" href={MAILTO} data-magnetic>
              Email Bala <span className="btn-arrow" aria-hidden="true">→</span>
            </a>
          </li>
          <li>
            <a className="btn" href={SITE.linkedin} target="_blank" rel="noopener" data-magnetic>
              LinkedIn<span className="sr-only"> (opens in a new tab)</span> <span className="btn-arrow" aria-hidden="true">↗</span>
            </a>
          </li>
          <li>
            <a className="btn" href={SITE.resume} download="Balasekaran-K-Resume.pdf" data-magnetic>
              Download résumé<span className="btn-meta"> ({SITE.resumeSize})</span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <ContactBlock />
      <div className="wrap footer-bar">
        <p>
          © 2026 {SITE.name} · {SITE.role} · Chennai, India
        </p>
        <ul>
          <li>
            <Link to="/work">Work</Link>
          </li>
          <li>
            <Link to="/experience">Experience</Link>
          </li>
          <li>
            <Link to="/about">About</Link>
          </li>
          <li>
            <a href={SITE.behance} target="_blank" rel="noopener">
              Behance<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

/** After client-side navigation, move focus to the new page's heading so
 *  keyboard and screen-reader users start at the top of the new content. */
function useRouteFocus() {
  const { pathname } = useLocation();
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
  useRouteFocus();
  useReveal();
  useMotion();
  return (
    <ViewerProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <RouteCurtain />
      <Cursor />
      <ScrollRestoration getKey={(loc) => (loc.pathname === '/work' ? '/work' : loc.key === 'default' ? loc.pathname : loc.key)} />
    </ViewerProvider>
  );
}
