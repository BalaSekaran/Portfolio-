import { Link, useSearchParams } from 'react-router-dom';
import { Img } from '../components/Img';
import { CATEGORY_LABEL, PROJECTS, type Category, type Project } from '../data/projects';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';

const FILTERS: { id: 'all' | Category; label: string }[] = [
  { id: 'all', label: 'All work' },
  { id: 'product', label: CATEGORY_LABEL.product },
  { id: 'web', label: CATEGORY_LABEL.web },
  { id: 'ux', label: CATEGORY_LABEL.ux },
];

// Reading order for the index: featured product studies first, then the rest.
const ORDER = [
  'investment-advisor-workspace',
  'retail-promotion-builder',
  'course-management-analytics',
  'emc-learner-reviews',
  'quest-stock-research',
  'employee-self-service',
  'engagement-letter-workspace',
  'saree-storefront',
  'emc-main-website',
  'lecture-head-waitlist',
  'agnel-john-landing',
  'emc-earlier-landing-review',
  'stupidpreneur-motion-concept',
  'changepond-team-page',
  'thanima-kitchen',
  'hiscox-ux-analysis',
];
const ORDERED = ORDER.map((s) => PROJECTS.find((p) => p.slug === s)!);

function Tile({ p, n }: { p: Project; n: number }) {
  return (
    <li className="tile">
      <div className="tile-thumb" data-cursor="View project">
        <Img k={`${p.slug}/thumb`} alt={p.thumbAlt} sizes="(min-width: 1100px) 400px, (min-width: 700px) 46vw, 92vw" />
      </div>
      <div className="tile-body">
        <p className="tile-tags mono">
          <span className="tile-num">{String(n).padStart(2, '0')}</span>
          {p.categories.map((c) => CATEGORY_LABEL[c]).join(' · ')}
          {p.aiBuild && <span className="tag">AI-assisted build</span>}
          {p.earlier && <span className="tag tag-muted">Earlier design</span>}
        </p>
        <h2 className="tile-title">
          <Link to={`/work/${p.slug}`} state={{ fromWork: true }} className="stretched">
            {p.title}
          </Link>
        </h2>
        <p className="tile-text">{p.tile}</p>
      </div>
    </li>
  );
}

export function Work() {
  useMeta(
    `Selected projects · ${SITE.name}`,
    'Sixteen interfaces, websites and UX studies by Balasekaran K, from retail promotion setup to course discovery.',
  );
  const [params, setParams] = useSearchParams();
  const raw = params.get('filter');
  const active: 'all' | Category = raw === 'product' || raw === 'web' || raw === 'ux' ? raw : 'all';
  const list = active === 'all' ? ORDERED : ORDERED.filter((p) => p.categories.includes(active));
  const live = PROJECTS.find((p) => p.slug === 'emc-learner-reviews')!;

  return (
    <div className="wrap page">
      <header className="page-head">
        <p className="mono">(Index) — 16 projects</p>
        <h1 className="display-sm" tabIndex={-1} data-split="now">
          Selected <em>projects</em>
        </h1>
        <p className="lede">
          Explore the interfaces, websites and UX studies behind my work. Each project follows a specific task, from creating a retail promotion to
          finding the right course.
        </p>
      </header>

      <section className="live-example" aria-labelledby="live-heading">
        <div className="live-thumb">
          <Img k="emc-learner-reviews/emc-reviews-desktop-phone" alt="EMC reviews page on desktop and phone." sizes="(min-width: 900px) 520px, 92vw" eager />
        </div>
        <div className="live-text">
          <p className="eyebrow">Live example · Design to development</p>
          <h2 id="live-heading" data-split>{live.title}</h2>
          <p>
            I designed the reviews page and carried it into the live website using Claude for AI-assisted development. Visitors choose between
            reading reviews and watching video stories from the first screen.
          </p>
          <p className="live-links">
            <Link className="btn btn-primary" to="/work/emc-learner-reviews" state={{ fromWork: true }}>
              Read about the project
            </Link>
            <a className="btn" href={live.live!.href} target="_blank" rel="noopener">
              Open the live review page<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">↗</span>
            </a>
          </p>
        </div>
      </section>

      <div className="filters" role="group" aria-label="Filter projects">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={active === f.id}
            onClick={() => setParams(f.id === 'all' ? {} : { filter: f.id }, { replace: true, preventScrollReset: true })}
          >
            {f.label}
          </button>
        ))}
      </div>
      <p className="filter-count" aria-live="polite">
        Showing {list.length} of {ORDERED.length} projects
      </p>

      <ul className="tiles">
        {list.map((p) => (
          <Tile key={p.slug} p={p} n={ORDERED.indexOf(p) + 1} />
        ))}
      </ul>
    </div>
  );
}
