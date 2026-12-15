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

// Home routes open in the 3D pavilion behind a loading screen. That screen is
// written into the HTML (the same markup React renders first), so it paints
// at once instead of after the JS has run; and the pavilion's code and the
// two text fonts are fetched alongside the main chunk, not after it.
const HOME = new Set(['/', '/work', '/experience', '/about']);
const assets = fs.readdirSync(path.join(dist, 'assets'));
const asset = (re) => {
  const f = assets.find((a) => re.test(a));
  if (!f) throw new Error(`prerender: no asset matches ${re}`);
  return `/assets/${f}`;
};
const HINTS = [
  `<link rel="modulepreload" href="${asset(/^Stage-.*\.js$/)}" />`,
  `<link rel="preload" as="font" type="font/woff2" crossorigin href="${asset(/^bricolage-grotesque-latin-opsz-normal-.*\.woff2$/)}" />`,
  `<link rel="preload" as="font" type="font/woff2" crossorigin href="${asset(/^dm-mono-latin-400-normal-.*\.woff2$/)}" />`,
]
  .map((l) => `    ${l}`)
  .join('\n');
const SHELL =
  '<div class="preloader" style="--loaded:0" role="status" aria-live="polite">' +
  '<div class="preloader__half preloader__half--left"></div><div class="preloader__half preloader__half--right"></div>' +
  '<div class="preloader__core">' +
  '<svg class="preloader__mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">' +
  '<rect x="2.5" y="2.5" width="27" height="27" rx="9" stroke="currentColor" stroke-width="2.6"></rect>' +
  '<rect x="9.5" y="9" width="13" height="16.5" rx="5" stroke="currentColor" stroke-width="2.2"></rect>' +
  '<circle cx="16" cy="19.5" r="2.3" fill="#587bff"></circle></svg>' +
  '<p class="preloader__count" aria-hidden="true">000</p><span class="preloader__bar" aria-hidden="true"></span>' +
  '<p class="preloader__status mono"><span class="sr-only">Loading 0%. </span>Laying the floor</p>' +
  '</div></div>';
if (!base.includes('<div id="root"></div>')) throw new Error('prerender: empty #root not found in index.html');
// The app's entry runs only once the loading screen has painted (fetched
// meanwhile through modulepreload): run straight away, its ~0.2-1 s of
// script would hold back that first paint. A tab opened in the background
// gets no animation frames, hence the timer as well.
const ENTRY = base.match(/<script type="module" crossorigin src="(\/assets\/index-[^"]+\.js)"><\/script>/);
if (!ENTRY) throw new Error('prerender: entry script not found in index.html');
const LATE_ENTRY =
  `<script type="module">let s=0;const go=()=>s||(s=1,import(${JSON.stringify(ENTRY[1])}));requestAnimationFrame(()=>setTimeout(go));setTimeout(go,500)</script>`;
const HOME_HEAD = [
  `<link rel="modulepreload" crossorigin href="${ENTRY[1]}" />`,
  ...HINTS.split('\n').map((l) => l.trim()),
  // Without JS the loading screen would never lift: show the noscript note instead.
  '<noscript><style>.preloader{display:none}</style></noscript>',
]
  .map((l) => `    ${l}`)
  .join('\n');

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
  if (HOME.has(route)) {
    html = html
      .replace(ENTRY[0], LATE_ENTRY)
      .replace('</head>', `${HOME_HEAD}\n  </head>`)
      .replace('<div id="root"></div>', `<div id="root">${SHELL}</div>`);
  }
  const out = route === '/' ? path.join(dist, 'index.html') : path.join(dist, route, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

const home = '/og/employee-self-service.jpg';
page('/', `${NAME} · AI-Focused Senior UI/UX Designer`, 'Balasekaran K (Bala) is an AI-focused Senior UI/UX Designer in Chennai: 6+ years, 40+ products, leading design at Error Makes Clever and taking designs to live sites with Claude.', home);
page('/work', `Selected projects · ${NAME}`, 'Selected work by Balasekaran K: Employee Self Service, Course Management & Analytics and the EMC website built with Claude, plus 13 more projects.', home);
page('/experience', `Experience · ${NAME}`, 'Senior UI/UX Designer at Error Makes Clever, and UI/UX roles at Changepond Technologies, Richken Media and Five Two Supports.', home);
page('/about', `About · ${NAME}`, 'About Balasekaran K (Bala), an AI-focused Senior UI/UX Designer in Chennai.', home);
for (const p of PROJECTS) {
  page(`/work/${p.slug}`, `${p.title} · ${p.kind === 'case' ? 'Case study' : 'Project'} · ${NAME}`, p.description, `/og/${p.slug}.jpg`);
}
// Static hosts that support it serve this for unknown paths: the bare page,
// without the home loading screen.
fs.writeFileSync(path.join(dist, '404.html'), base);
console.log(`Prerendered ${4 + PROJECTS.length} routes${origin ? ` for ${origin}` : ' (relative og:image; set SITE_URL for absolute URLs)'}`);
