import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { HeroStack } from '../components/HeroStack';
import { Img } from '../components/Img';
import { Intro } from '../components/Intro';
import { Marquee } from '../components/Marquee';
import { ROLES } from '../data/career';
import { PROJECTS, type CaseStudy } from '../data/projects';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';

const byslug = (s: string) => PROJECTS.find((p) => p.slug === s) as CaseStudy;

// Card colours are taken from each project's own artwork.
const CARD: Record<string, { bg: string; fg: string; tone: 'dark' | 'light' }> = {
  'investment-advisor-workspace': { bg: '#1d3a57', fg: '#f2f1ea', tone: 'dark' },
  'retail-promotion-builder': { bg: '#ec8a3d', fg: '#141414', tone: 'light' },
  'course-management-analytics': { bg: '#f6b733', fg: '#141414', tone: 'light' },
};

function FeatureVisual({ slug }: { slug: string }) {
  if (slug === 'investment-advisor-workspace') {
    return (
      <div className="fv fv-advisor">
        <Img k="investment-advisor-workspace/advisor-dashboard" alt="Advisor dashboard: headline figures, benchmarking chart, and family and fund tables." sizes="(min-width: 1024px) 560px, 92vw" />
        <Img k="investment-advisor-workspace/advisor-navigation-map" alt="Navigation map branching into Asset, Portfolio, Investor, and Analytics & Reports." sizes="(min-width: 1024px) 300px, 50vw" />
      </div>
    );
  }
  if (slug === 'retail-promotion-builder') {
    return (
      <div className="fv fv-promo">
        <Img k="retail-promotion-builder/promotion-configuration" alt="Promotion setup at the Promotion Configuration step, 50% complete, with a named progress indicator." sizes="(min-width: 1024px) 620px, 92vw" />
        <div className="fv-reveal">
          <Img k="retail-promotion-builder/promotion-items-bulk" alt="Promotion setup at the Items step, with separate options to add individual items or a bulk list." sizes="(min-width: 1024px) 420px, 60vw" />
        </div>
      </div>
    );
  }
  return (
    <div className="fv fv-course">
      <Img k="course-management-analytics/course-library" alt="Course library with course cards marked Draft." sizes="(min-width: 1024px) 520px, 60vw" />
      <Img k="course-management-analytics/course-lesson-outline" alt="Lesson outline with sections, lecture counts and completion marks." sizes="(min-width: 1024px) 220px, 34vw" />
    </div>
  );
}

const DOMAINS = ['SaaS & enterprise', 'Education & learning', 'Healthcare & wellness', 'E-commerce & retail', 'Corporate & business', 'Agriculture & supply chain'];

export function Home() {
  useMeta(
    `${SITE.name} · ${SITE.role}`,
    'Balasekaran K (Bala) is a Chennai-based Senior UI/UX & Product Designer with 6+ years of experience, currently leading design at Error Makes Clever.',
  );
  const featured = ['investment-advisor-workspace', 'retail-promotion-builder', 'course-management-analytics'].map(byslug);

  return (
    <>
      <Intro />
      <section className="hero" aria-labelledby="hero-heading">
        <div className="wrap hero-meta mono" aria-hidden="true">
          <span>Chennai, India</span>
          <span>Senior UI/UX &amp; Product Designer</span>
          <span>Now at Error Makes Clever</span>
        </div>
        <div className="wrap hero-grid">
          <div className="hero-text">
            <p className="eyebrow">
              <span className="dot" aria-hidden="true" />
              <strong>{SITE.name}</strong> · {SITE.role}
            </p>
            <h1 id="hero-heading" className="display" tabIndex={-1}>
              <span className="line">I design products</span> <span className="line">for the <em>decisions</em></span>{' '}
              <span className="line">people make at work.</span>
            </h1>
            <p className="lede">
              I’m Bala, a Chennai-based designer with 6+ years of experience. At Error Makes Clever, I lead design for learning and business tools,
              from early workflows to the components developers build with.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#selected-work" data-magnetic>
                View selected work <span className="btn-arrow" aria-hidden="true">↓</span>
              </a>
              <a className="btn" href={SITE.resume} target="_blank" rel="noopener" data-magnetic>
                View résumé<span className="sr-only"> (PDF, opens in a new tab)</span> <span className="btn-arrow" aria-hidden="true">↗</span>
              </a>
            </div>
            <p className="sr-only">6+ years in UI/UX · 40+ digital products designed · 6 industry domains</p>
            <dl className="counters" aria-hidden="true">
              <div>
                <dt>Years in UI/UX</dt>
                <dd data-count="6" data-suffix="+">6+</dd>
              </div>
              <div>
                <dt>Digital products designed</dt>
                <dd data-count="40" data-suffix="+">40+</dd>
              </div>
              <div>
                <dt>Industry domains</dt>
                <dd data-count="6">6</dd>
              </div>
            </dl>
          </div>
          <HeroStack />
        </div>
        <p className="wordmark" aria-hidden="true" data-split-chars>
          Balasekaran<span>K</span>
        </p>
      </section>

      <Marquee items={DOMAINS} label="Industry domains" />

      <section id="selected-work" className="featured" aria-labelledby="featured-heading" tabIndex={-1}>
        <div className="wrap">
          <div className="section-head">
            <p className="mono">(01) — Selected work</p>
            <h2 id="featured-heading" className="section-title" data-split>
              Three decisions, <em>with the screens</em> behind them.
            </h2>
          </div>
          <ol className="feature-list">
            {featured.map((p, i) => {
              const c = CARD[p.slug];
              return (
                <li
                  key={p.slug}
                  className={`feature tone-${c.tone}`}
                  style={{ '--card-bg': c.bg, '--card-fg': c.fg, '--i': i } as CSSProperties}
                >
                  <div className="feature-text">
                    <p className="mono feature-index">
                      <span>0{i + 1} / 03</span>
                      <span>{p.skill}</span>
                    </p>
                    <h3 data-split>{p.title}</h3>
                    <p className="feature-decision">{p.decisionLine}</p>
                    <ul className="chips" aria-label="Project type">
                      {p.discipline.split(' · ').map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                    <Link className="btn btn-card" to={`/work/${p.slug}`} data-magnetic>
                      Read the case study<span className="sr-only">: {p.title}</span> <span className="btn-arrow" aria-hidden="true">→</span>
                    </Link>
                  </div>
                  <Link to={`/work/${p.slug}`} className="feature-visual" tabIndex={-1} aria-hidden="true" data-cursor="View case">
                    <FeatureVisual slug={p.slug} />
                  </Link>
                </li>
              );
            })}
          </ol>
          <p className="all-work reveal">
            <Link className="big-link" to="/work">
              Explore all 16 projects <span aria-hidden="true">→</span>
            </Link>
          </p>
        </div>
      </section>

      <section className="exp-preview wrap" aria-labelledby="exp-heading">
        <div className="section-head">
          <p className="mono">(02) — Experience</p>
          <h2 id="exp-heading" className="section-title" data-split>
            Six years, <em>four teams.</em>
          </h2>
        </div>
        <ol className="role-list compact" data-stagger>
          {ROLES.map((r) => (
            <li key={r.company}>
              <p className="role-period mono">{r.period}</p>
              <p className="role-title">
                {r.company} <span>{r.title}</span>
              </p>
              <p className="role-point">{r.points[0]}</p>
            </li>
          ))}
        </ol>
        <p className="reveal">
          <Link className="text-link" to="/experience">
            Full experience <span aria-hidden="true">→</span>
          </Link>
        </p>
      </section>
    </>
  );
}
