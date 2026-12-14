import { Link, useParams } from 'react-router-dom';
import { ShotFigure } from '../components/Shot';
import { CATEGORY_LABEL, PROJECTS, projectBySlug, type Artifact, type CaseStudy, type Note, type Project as P } from '../data/projects';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';
import { splitTitle, useWipeLink } from '../lib/useWipeLink';
import { NotFound } from './NotFound';

const ext = (label: string) => (
  <>
    {label}
    <span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">↗</span>
  </>
);

function StudyBar({ p }: { p: P }) {
  const go = useWipeLink();
  const n = PROJECTS.findIndex((x) => x.slug === p.slug);
  const prev = PROJECTS[(n - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(n + 1) % PROJECTS.length];
  return (
    <nav className="study-bar" aria-label="Case study">
      <Link className="pill pill--solid study-bar__close" to="/" state={{ section: 'work' }} onClick={go('/', { section: 'work' })}>
        <span aria-hidden="true">✕</span> Close<span className="sr-only"> and return to selected work</span>
      </Link>
      <div className="study-bar__nav">
        <span className="mono">
          {String(n + 1).padStart(2, '0')} / {PROJECTS.length}
        </span>
        <Link className="round" to={`/work/${prev.slug}`} onClick={go(`/work/${prev.slug}`)} aria-label={`Previous project: ${prev.title}`}>
          ←
        </Link>
        <Link className="round" to={`/work/${next.slug}`} onClick={go(`/work/${next.slug}`)} aria-label={`Next project: ${next.title}`}>
          →
        </Link>
      </div>
    </nav>
  );
}

function Facts({ facts }: { facts: { label: string; value: string }[] }) {
  return (
    <dl className="facts">
      {facts.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Outbound({ p }: { p: P }) {
  return (
    <ul className="outbound">
      {p.live && (
        <li>
          <a className="btn btn-primary" href={p.live.href} target="_blank" rel="noopener">
            {ext(p.live.label)}
          </a>
        </li>
      )}
      {p.kind === 'artifact' && (
        <li>
          <a className="btn btn-primary" href={p.artifact.href} target="_blank" rel="noopener">
            {ext(p.artifact.label)}
          </a>
        </li>
      )}
      <li>
        <a className="btn" href={p.behance} target="_blank" rel="noopener">
          {ext('View original on Behance')}
        </a>
      </li>
    </ul>
  );
}

function NextProject({ slug }: { slug: string }) {
  const go = useWipeLink();
  const next = projectBySlug(slug)!;
  const [a, b] = splitTitle(next.title);
  return (
    <nav className="next" aria-label="Next project">
      <p className="mono">Next project</p>
      <Link to={`/work/${next.slug}`} className="next-link" onClick={go(`/work/${next.slug}`)} data-cursor="Open">
        {a} <span className="tone">{b}</span> <span aria-hidden="true">→</span>
      </Link>
      <p className="next-text">{next.tile}</p>
    </nav>
  );
}

function Head({ p }: { p: P }) {
  const [a, b] = splitTitle(p.title);
  return (
    <header className="project-head">
      <StudyBar p={p} />
      <p className="eyebrow mono">
        {p.discipline.split(' · ').join(' / ')}
        {p.aiBuild && <span className="tag">AI-assisted build</span>}
        {p.earlier && <span className="tag tag-muted">Earlier design</span>}
      </p>
      <h1 className="study-title" tabIndex={-1}>
        {a} <span className="tone">{b}</span>
      </h1>
    </header>
  );
}

function CaseStudyView({ p }: { p: CaseStudy }) {
  return (
    <article className="wrap page case">
      <Head p={p} />
      <div className="case-summary">
        <div className="prose">
          <p className="lede">{p.decisionLine}</p>
          {p.intro.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {p.dataNote && <p className="data-note">{p.dataNote}</p>}
        </div>
        <Facts facts={p.facts} />
      </div>

      <ShotFigure shot={p.hero} eager className="hero-shot" sizes="(min-width: 1200px) 1100px, 100vw" />
      <ShotFigure shot={p.heroDetail} className="hero-detail" sizes="(min-width: 700px) 640px, 100vw" />

      {p.decisions.map((d, i) => (
        <section key={d.heading} className="decision reveal" aria-labelledby={`d${i}`}>
          <div className="decision-text prose">
            <p className="decision-num">Decision {i + 1}</p>
            <h2 id={`d${i}`}>
              {d.heading}
            </h2>
            <p className="question">
              <span className="label">The question</span> {d.question}
            </p>
            <p className="label">The response</p>
            {d.response.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
          <div className={`decision-shots n${d.shots.length}`}>
            {d.shots.map((s) => (
              <ShotFigure key={s.key} shot={s} sizes="(min-width: 1024px) 760px, 100vw" />
            ))}
          </div>
        </section>
      ))}

      <section className="enables reveal" aria-labelledby="enables-heading">
        <h2 id="enables-heading">
          What the design enables
        </h2>
        <ul>
          {p.enables.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <Outbound p={p} />
      <NextProject slug={p.next} />
    </article>
  );
}

function NoteView({ p }: { p: Note }) {
  return (
    <article className="wrap page note">
      <Head p={p} />
      <div className="case-summary">
        <div className="prose">
          {p.intro.map((t) => (
            <p key={t} className="lede-sm">
              {t}
            </p>
          ))}
        </div>
        <Facts facts={p.facts} />
      </div>
      <ShotFigure shot={p.shots[0]} eager className="hero-shot" sizes="(min-width: 1200px) 1100px, 100vw" />
      <section className="decision reveal" aria-labelledby="choice-heading">
        <div className="decision-text prose">
          <p className="decision-num">Design choice</p>
          <h2 id="choice-heading">
            {p.choiceHeading}
          </h2>
          {p.choice.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {p.related && (
            <p className="related">
              {p.related.text}{' '}
              <Link to={p.related.to}>
                {p.related.label} <span aria-hidden="true">→</span>
              </Link>
            </p>
          )}
        </div>
        {p.shots.length > 1 && (
          <div className={`decision-shots n${p.shots.length - 1}`}>
            {p.shots.slice(1).map((s) => (
              <ShotFigure key={s.key} shot={s} sizes="(min-width: 1024px) 760px, 100vw" />
            ))}
          </div>
        )}
      </section>
      <Outbound p={p} />
      <NextProject slug={p.next} />
    </article>
  );
}

function ArtifactView({ p }: { p: Artifact }) {
  return (
    <article className="wrap page note">
      <Head p={p} />
      <div className="prose">
        {p.intro.map((t) => (
          <p key={t} className="lede-sm">
            {t}
          </p>
        ))}
      </div>
      <ShotFigure shot={p.shots[0]} eager className="artifact-shot" sizes="(min-width: 700px) 640px, 100vw" />
      <Outbound p={p} />
      <NextProject slug={p.next} />
    </article>
  );
}

export function Project() {
  const { slug } = useParams();
  const p = projectBySlug(slug);
  useMeta(
    p ? `${p.title} · ${p.kind === 'case' ? 'Case study' : 'Project'} · ${SITE.name}` : `Project not found · ${SITE.name}`,
    p ? p.description : 'This project could not be found.',
    p ? `/og/${p.slug}.jpg` : undefined,
  );
  if (!p) return <NotFound />;
  const label = p.categories.map((c) => CATEGORY_LABEL[c]).join(', ');
  return (
    <div data-category={label} key={p.slug}>
      {p.kind === 'case' ? <CaseStudyView p={p} /> : p.kind === 'note' ? <NoteView p={p} /> : <ArtifactView p={p} />}
    </div>
  );
}
