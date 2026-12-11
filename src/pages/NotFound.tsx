import { Link } from 'react-router-dom';
import { SITE } from '../data/site';
import { useMeta } from '../lib/useMeta';

export function NotFound() {
  useMeta(`Page not found · ${SITE.name}`, 'This page could not be found.');
  return (
    <div className="wrap page">
      <h1 className="display-sm" tabIndex={-1}>
        This page could not be found
      </h1>
      <p className="lede">The link may be out of date.</p>
      <p>
        <Link className="btn btn-primary" to="/work">
          See all projects
        </Link>{' '}
        <Link className="btn" to="/">
          Go to the homepage
        </Link>
      </p>
    </div>
  );
}
