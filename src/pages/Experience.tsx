import { Link } from 'react-router-dom';
import { DOMAINS, ROLES } from '../data/career';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';

export function Experience() {
  useMeta(
    `Experience · ${SITE.name}`,
    'Balasekaran K’s design experience: Senior UI/UX Designer at Error Makes Clever, and UI/UX roles at Changepond Technologies, Richken Media and Five Two Supports.',
  );
  return (
    <div className="wrap page">
      <header className="page-head">
        <p className="mono">(Career) — 2021 to now</p>
        <h1 className="display-sm" tabIndex={-1} data-split="now">
          Experience
        </h1>
        <p className="lede">6+ years in UI/UX · 40+ digital products designed · 6 industry domains</p>
        <p>
          <a className="text-link" href={SITE.resume} target="_blank" rel="noopener">
            View the full résumé<span className="sr-only"> (PDF, opens in a new tab)</span> <span aria-hidden="true">↗</span>
          </a>
        </p>
      </header>

      <ol className="role-list" data-stagger>
        {ROLES.map((r) => (
          <li key={r.company}>
            <p className="role-period">
              <time dateTime={r.start}>{r.period}</time>
            </p>
            <div>
              <h2 className="role-title">
                {r.title}, <span>{r.company}</span>
              </h2>
              <ul className="role-points">
                {r.points.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {r.related && (
                <p className="role-related">
                  Related work:{' '}
                  {r.related.map((l, i) => (
                    <span key={l.to}>
                      {i > 0 && ' · '}
                      <Link to={l.to}>{l.label}</Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <section className="domains" aria-labelledby="domains-heading">
        <h2 id="domains-heading">Products and domains</h2>
        <p className="muted">Products listed on my résumé, grouped by industry.</p>
        <dl>
          {DOMAINS.map((d) => (
            <div key={d.name}>
              <dt>{d.name}</dt>
              <dd>{d.items.join(' · ')}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
