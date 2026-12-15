import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROLES } from '../data/career';
import { PRACTICES } from '../data/expertise';
import { CATEGORY_LABEL, PROJECTS, projectBySlug, type Project } from '../data/projects';
import { MAILTO, SITE } from '../data/site';
import { goTo } from '../lib/sections';
import { sound } from '../lib/sound';
import { useMeta } from '../lib/useMeta';
import { splitTitle, useWipeLink } from '../lib/useWipeLink';
import { onReady, setFocus } from '../stage/bridge';
import { CAM, DARK, FEATURED, LOOK, workLook } from '../stage/plan';

const i = (n: number) => ({ '--i': n }) as CSSProperties;
const Ext = () => (
  <>
    <span className="sr-only"> (opens in a new tab)</span>
    <span aria-hidden="true"> ↗</span>
  </>
);

const META: Record<string, { title: string; description: string; section?: string }> = {
  '/': {
    title: `${SITE.name} · ${SITE.role}`,
    description:
      'Balasekaran K (Bala) is an AI-focused Senior UI/UX Designer in Chennai: 6+ years, 40+ products, leading design at Error Makes Clever and taking designs to live sites with Claude.',
  },
  '/work': {
    title: `Selected projects · ${SITE.name}`,
    description: 'Selected work by Balasekaran K: Employee Self Service, Course Management & Analytics and the EMC website built with Claude, plus 13 more projects.',
    section: 'work',
  },
  '/experience': {
    title: `Experience · ${SITE.name}`,
    description: 'Senior UI/UX Designer at Error Makes Clever, and UI/UX roles at Changepond Technologies, Richken Media and Five Two Supports.',
    section: 'experience',
  },
  '/about': {
    title: `About · ${SITE.name}`,
    description: 'About Balasekaran K (Bala), an AI-focused Senior UI/UX Designer in Chennai.',
    section: 'about',
  },
};

function Hero() {
  return (
    <section id="home" className="hero" tabIndex={-1} aria-labelledby="hero-title" data-z={CAM.hero} data-dark={DARK.hero} data-name="Entrance">
      <div className="hero__inner wrap">
        <div className="hero__lead">
          <h1 id="hero-title" className="hero__title">
            <span className="line">
              <span style={i(0)}>Balasekaran K —</span>
            </span>{' '}
            <span className="line tone">
              <span style={i(1)}>AI-focused UI/UX design</span>
            </span>{' '}
            <span className="line tone">
              <span style={i(2)}>for the tools people work in.</span>
            </span>
          </h1>
          <p className="hero__sub fade" style={i(3)}>
            Senior UI/UX designer in Chennai, leading design at Error Makes Clever. I use Claude, ChatGPT and Gemini to research faster,
            explore more and take designs to live code.
          </p>
        </div>
        <aside className="hero__card fade" style={i(4)} aria-label="At a glance">
          <svg className="hero__card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M12 2.5l2.6 6.2 6.7.6-5.1 4.4 1.6 6.6L12 16.8 6.2 20.3l1.6-6.6-5.1-4.4 6.7-.6z" />
          </svg>
          <p className="hero__card-title">
            6+ years<span className="tone">in UI/UX &amp; product</span>
          </p>
          <p className="hero__card-note">40+ products across 6 domains. Two live sites designed and built with Claude.</p>
        </aside>
        <div className="hero__foot fade" style={i(5)}>
          <ul className="hero__skills">
            <li>AI-assisted design</li>
            <li>Product design</li>
            <li>Design systems</li>
            <li>UX research</li>
          </ul>
          <a
            className="hero__scroll mono"
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              goTo('about');
            }}
          >
            Scroll
          </a>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" tabIndex={-1} aria-labelledby="about-title">
      <div className="beat beat--right" data-z={CAM.about} data-dark={DARK.about} data-name="About">
        <div className="card">
          <h2 id="about-title" className="card__title">
            From first flow —<span className="tone">to shipped screen.</span>
          </h2>
          <p className="card__lede">
            I’m Bala, a designer in Chennai working across web apps, websites and mobile. At Error Makes Clever I take products from early flows
            to high-fidelity Figma prototypes, own the design system, and use AI to carry designs into working code.
          </p>
          <dl className="stats">
            <div>
              <dd>6+</dd>
              <dt>Years in UI/UX</dt>
            </div>
            <div>
              <dd>40+</dd>
              <dt>Products designed</dt>
            </div>
            <div>
              <dd>6</dd>
              <dt>Industry domains</dt>
            </div>
            <div>
              <dd>{PROJECTS.length}</dd>
              <dt>Projects here</dt>
            </div>
          </dl>
          <p className="card__label mono">Teams</p>
          <p className="card__list">Error Makes Clever, Changepond Technologies, Richken Media, Five Two Supports</p>
          <p className="card__label mono">Education</p>
          <p className="card__list">MCA, St. Xavier’s College, Tirunelveli · Google UX Design coursework, Coursera</p>
          <ul className="pills">
            <li>
              <a className="pill" href={SITE.resume} target="_blank" rel="noopener">
                View résumé
                <Ext />
              </a>
            </li>
            <li>
              <a className="pill" href={SITE.behance} target="_blank" rel="noopener">
                Behance
                <Ext />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Expertise() {
  const [sel, setSel] = useState(0);
  const go = useWipeLink();
  const p = PRACTICES[sel];

  useEffect(() => {
    const apply = () => setFocus(PRACTICES[sel].skills);
    apply();
    return onReady(apply);
  }, [sel]);

  const pick = (n: number) => {
    if (n !== sel) sound.play('tick', { pitch: 1 + n * 0.09 });
    setSel(n);
  };

  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (sel + d + PRACTICES.length) % PRACTICES.length;
    setSel(n);
    document.getElementById(`tab-${n}`)?.focus();
  };

  return (
    <section
      id="expertise"
      className="expertise"
      tabIndex={-1}
      aria-labelledby="expertise-title"
      data-z={CAM.expertise}
      data-dark={DARK.expertise}
      data-name="Expertise"
    >
      <div className="expertise__stage">
        <header className="expertise__head card">
          <h2 id="expertise-title" className="card__title">
            How I design,<span className="tone">with AI built in.</span>
          </h2>
          <div className="tabs" role="tablist" aria-label="Practices" onKeyDown={onKey}>
            {PRACTICES.map((pr, n) => (
              <button
                key={pr.name}
                id={`tab-${n}`}
                role="tab"
                type="button"
                aria-selected={n === sel}
                aria-controls="practice-panel"
                tabIndex={n === sel ? 0 : -1}
                className="tab"
                onClick={() => pick(n)}
              >
                {pr.name}
              </button>
            ))}
          </div>
        </header>
        <aside className="expertise__panel card" id="practice-panel" role="tabpanel" aria-labelledby={`tab-${sel}`} key={p.name}>
          <p className="mono">
            {p.skills.length} skills · {p.projects.length} projects
          </p>
          <h3 className="panel__title">{p.name}</h3>
          <p className="panel__text">{p.summary}</p>
          <ul className="tagrow" aria-label="Skills and tools">
            {p.skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="card__label mono">Shipped in</p>
          <ul className="shipped">
            {p.projects.map((slug) => {
              const pr = projectBySlug(slug)!;
              return (
                <li key={slug}>
                  <Link to={`/work/${slug}`} onClick={go(`/work/${slug}`)}>
                    {pr.title} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </section>
  );
}

function Experience() {
  const [now, ...before] = ROLES;
  const go = useWipeLink();
  return (
    <section id="experience" tabIndex={-1} aria-labelledby="experience-title">
      <h2 id="experience-title" className="sr-only">
        Experience
      </h2>
      <div className="beat beat--left" data-z={CAM.now} data-dark={DARK.now} data-look={LOOK.now} data-name="Experience · Now">
        <div className="card">
          <p className="card__big" aria-hidden="true">
            Now
          </p>
          <article className="role">
            <p className="mono">{now.period} · Chennai</p>
            <h3 className="role__company">Error Makes Clever</h3>
            <p className="role__title">{now.title}</p>
            {now.points.map((t) => (
              <p key={t} className="role__text">
                {t}
              </p>
            ))}
            {now.related && (
              <ul className="pills">
                {now.related.map((r) => (
                  <li key={r.to}>
                    <Link className="pill" to={r.to} onClick={go(r.to)}>
                      {r.label} <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>
      <div className="beat beat--right" data-z={CAM.before} data-dark={DARK.before} data-look={LOOK.before} data-name="Experience · Before">
        <div className="card">
          <p className="card__big" aria-hidden="true">
            Before
          </p>
          {before.map((r) => (
            <article className="role" key={r.company}>
              <p className="mono">{r.period}</p>
              <h3 className="role__company role__company--sm">{r.company}</h3>
              <p className="role__title">{r.title}</p>
              <p className="role__text">{r.points[0]}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const roleOf = (p: Project) => (p.kind === 'case' ? p.skill : p.discipline.split(' · ')[0]);
const tagsOf = (p: Project) => [...p.discipline.split(' · ').slice(1), ...(p.aiBuild ? ['AI-assisted build'] : [])];

function Work() {
  const go = useWipeLink();
  const rest = PROJECTS.filter((p) => !(FEATURED as readonly string[]).includes(p.slug));
  return (
    <section id="work" tabIndex={-1} aria-labelledby="work-title">
      {FEATURED.map((slug, n) => {
        const p = projectBySlug(slug)!;
        const [a, b] = splitTitle(p.title);
        return (
          <div
            key={slug}
            className={`beat beat--${n % 2 === 0 ? 'left' : 'right'}`}
            data-z={CAM.work[n]}
            data-dark={DARK.work}
            data-look={workLook(n)}
            data-name={`Selected work · 0${n + 1}`}
          >
            <article className="card work-card">
              {n === 0 && (
                <h2 id="work-title" className="card__big card__big--two">
                  Selected<span className="tone">work.</span>
                </h2>
              )}
              <p className="mono">
                0{n + 1} / 0{FEATURED.length} · {p.categories.map((c) => CATEGORY_LABEL[c]).join(', ')}
              </p>
              <h3 className="work-card__title">
                {a} <span className="tone">{b}</span>
              </h3>
              <p className="work-card__role">{roleOf(p)}</p>
              <p className="work-card__text">{p.tile}</p>
              <ul className="mono-tags">
                {tagsOf(p).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <Link className="pill pill--solid" to={`/work/${slug}`} onClick={go(`/work/${slug}`)} data-cursor="Open">
                {p.kind === 'case' ? 'Open case study' : 'View project'}
                <span className="sr-only">: {p.title}</span>
                <span aria-hidden="true"> ↗</span>
              </Link>
            </article>
          </div>
        );
      })}
      <div className="beat beat--center" data-z={CAM.more} data-dark={DARK.more} data-name="Selected work · More">
        <div className="card card--wide">
          <h3 className="more__title">
            More projects <span className="tone">({rest.length})</span>
          </h3>
          <ul className="more">
            {rest.map((p) => (
              <li key={p.slug}>
                <Link to={`/work/${p.slug}`} onClick={go(`/work/${p.slug}`)} data-cursor="Open">
                  <span className="more__name">{p.title}</span>
                  <span className="more__kind mono">{p.discipline.split(' · ').slice(0, 2).join(' / ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);
  const [user, domain] = SITE.email.split('@');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE.email);
      setCopied(true);
      sound.play('chime', { level: 0.6, pitch: 1.5 });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = MAILTO;
    }
  };
  return (
    <section id="contact" className="contact" tabIndex={-1} aria-labelledby="contact-title" data-z={CAM.contact} data-dark={DARK.contact} data-name="Contact">
      <div className="wrap contact__inner">
        <h2 id="contact-title" className="contact__title">
          Let’s talk about<span className="tone">a design role.</span>
        </h2>
        <p className="contact__body reveal">I’ll walk your team through a project, the decisions behind it, and where AI fits in.</p>
        <div className="contact__mail reveal">
          <a className="contact__email" href={MAILTO}>
            <span className="sr-only">Email Bala: </span>
            {user}
            <span className="at">@</span>
            {domain}
          </a>
          <button type="button" className="pill" onClick={copy} aria-live="polite">
            {copied ? 'Copied' : 'Copy email'}
          </button>
        </div>
        <ul className="contact__links reveal">
          <li>
            <a className="pill" href={SITE.linkedin} target="_blank" rel="noopener">
              LinkedIn
              <Ext />
            </a>
          </li>
          <li>
            <a className="pill" href={SITE.behance} target="_blank" rel="noopener">
              Behance
              <Ext />
            </a>
          </li>
          <li>
            <a className="pill" href={SITE.resume} target="_blank" rel="noopener">
              Résumé
              <Ext />
            </a>
          </li>
          <li>
            <a className="pill" href={SITE.resume} download="Balasekaran-K-Resume.pdf">
              Save résumé <span className="pill__meta">({SITE.resumeSize})</span>
            </a>
          </li>
        </ul>
      </div>
      <footer className="footer wrap">
        <p>© 2026 {SITE.name}</p>
        <p>{SITE.role} · Chennai, India</p>
        <a
          className="footer__top mono"
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            goTo('home');
          }}
        >
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </section>
  );
}

export function Home() {
  const { pathname, state, hash } = useLocation();
  const meta = META[pathname] ?? META['/'];
  useMeta(meta.title, meta.description);

  // Deep links (/work, /about, /experience, #contact, or coming back from a case study).
  useEffect(() => {
    const target = (state as { section?: string } | null)?.section ?? meta.section ?? (hash ? hash.slice(1) : undefined);
    if (!target) return;
    return onReady(() => requestAnimationFrame(() => requestAnimationFrame(() => goTo(target, true))));
  }, [pathname, state, hash, meta.section]);

  return (
    <>
      <Hero />
      <About />
      <Expertise />
      <Experience />
      <Work />
      <Contact />
    </>
  );
}
