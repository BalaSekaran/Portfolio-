import { Link } from 'react-router-dom';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';

export function NotFound() {
  useMeta(`Page not found · ${SITE.name}`, 'This page could not be found.');
  return (
    <div className="wrap study notfound">
      <p className="mono">404 · Off the map</p>
      <h1 className="study-title" tabIndex={-1}>
        This room <span className="tone">doesn’t exist.</span>
      </h1>
      <p className="lede">The link may be out of date.</p>
      <ul className="pills">
        <li>
          <Link className="pill pill--solid" to="/">
            Back to the entrance
          </Link>
        </li>
        <li>
          <Link className="pill" to="/" state={{ section: 'work' }}>
            See selected work
          </Link>
        </li>
      </ul>
    </div>
  );
}
