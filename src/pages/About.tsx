import { Link } from 'react-router-dom';
import { TOOLS } from '../data/career';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';

export function About() {
  useMeta(
    `About · ${SITE.name}`,
    'About Balasekaran K (Bala), a Chennai-based Senior UI/UX & Product Designer working across websites, web applications and mobile experiences.',
  );
  return (
    <div className="wrap page">
      <header className="page-head">
        <p className="mono">(About) — Chennai, India</p>
        <h1 className="display-sm" tabIndex={-1} data-split="now">
          About <em>Bala</em>
        </h1>
      </header>
      <div className="about-grid">
        <div className="prose">
          <p className="lede-sm">
            I’m Balasekaran, usually called Bala. I’m based in Chennai and work across websites, web applications and mobile experiences. At Error
            Makes Clever, I take projects from early flows to high-fidelity Figma prototypes and maintain the design system that connects them.
          </p>
          <p>
            One part of design I particularly enjoy is deciding what belongs on the first screen. An employee opening an HR portal may just need
            their leave balance. An investment advisor may need an overview of hundreds of accounts before opening one. Those are very different
            starting points, even when both screens are called a dashboard.
          </p>
          <p>
            You can see both in my work: the <Link to="/work/employee-self-service">Employee Self Service</Link> dashboard and the{' '}
            <Link to="/work/investment-advisor-workspace">Investment Advisor Workspace</Link>.
          </p>
        </div>
        <div className="about-side">
          <section aria-labelledby="edu-heading">
            <h2 id="edu-heading">Education</h2>
            <p>
              <strong>Master of Computer Applications (MCA)</strong>
              <br />
              St. Xavier’s College, Tirunelveli · 2021–2023
            </p>
          </section>
          <section aria-labelledby="learn-heading">
            <h2 id="learn-heading">Learning</h2>
            <p>
              Google UX Design coursework through Coursera, including <em>Foundations of User Experience (UX) Design</em> and{' '}
              <em>Build Wireframes and Low-Fidelity Prototypes</em>.
            </p>
          </section>
          <section aria-labelledby="practice-heading">
            <h2 id="practice-heading">What I do</h2>
            <p>Product design · Responsive web design · Interaction design · Figma prototyping · Design systems · AI-assisted web development</p>
          </section>
          <section aria-labelledby="tools-heading">
            <h2 id="tools-heading">Tools, by the work they support</h2>
            <dl className="tools">
              {TOOLS.map((t) => (
                <div key={t.use}>
                  <dt>{t.use}</dt>
                  <dd>{t.items}</dd>
                </div>
              ))}
            </dl>
            <p className="muted">
              The <Link to="/work/emc-learner-reviews">EMC Learner Reviews</Link> and <Link to="/work/emc-main-website">EMC Main Website</Link> were
              built with Claude. The advisor workspace was designed in Figma and Miro.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
