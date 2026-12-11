// Post-build: writes dist/<route>/index.html for every route with its own
// <title>, description and social preview tags, so shared links unfurl with
// the project's artwork and deep links work on any static host.
// Set SITE_URL (e.g. https://example.com) to emit absolute og:image URLs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECTS } from '../src/data/projects.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const origin = (process.env.SITE_URL || '').replace(/\/$/, '');
const NAME = 'Balasekaran K';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function page(route, title, description, image) {
  const img = `${origin}${image}`;
  let html = base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(description)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(description)}`)
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${esc(img)}`);
  if (origin) {
    html = html.replace('</head>', `    <meta property="og:url" content="${esc(origin + route)}" />\n    <link rel="canonical" href="${esc(origin + route)}" />\n  </head>`);
  }
  const out = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

const home = '/og/investment-advisor-workspace.jpg';
page('/', `${NAME} · Senior UI/UX & Product Designer`, 'Balasekaran K (Bala) is a Chennai-based Senior UI/UX & Product Designer with 6+ years of experience, currently leading design at Error Makes Clever.', home);
page('/work', `Selected projects · ${NAME}`, 'Sixteen interfaces, websites and UX studies by Balasekaran K, from retail promotion setup to course discovery.', home);
page('/experience', `Experience · ${NAME}`, 'Senior UI/UX Designer at Error Makes Clever, and UI/UX roles at Changepond Technologies, Richken Media and Five Two Supports.', home);
page('/about', `About · ${NAME}`, 'About Balasekaran K (Bala), a Chennai-based Senior UI/UX & Product Designer.', home);
for (const p of PROJECTS) {
  page(`/work/${p.slug}`, `${p.title} · ${p.kind === 'case' ? 'Case study' : 'Project'} · ${NAME}`, p.description, `/og/${p.slug}.jpg`);
}
// Static hosts that support it serve this for unknown paths.
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));
console.log(`Prerendered ${4 + PROJECTS.length} routes${origin ? ` for ${origin}` : ' (relative og:image; set SITE_URL for absolute URLs)'}`);
