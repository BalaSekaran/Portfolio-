# Balasekaran K · Portfolio

React + TypeScript + Vite. Static output, no server needed.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173 while editing
npm run build      # type-check, build to dist/, write per-route HTML
npm run preview    # serve the production build at http://localhost:4173
```

Set `SITE_URL` before `npm run build` once you know the domain, so social previews use absolute image URLs:

```powershell
$env:SITE_URL = "https://your-domain.example"; npm run build
```

## Deploying

`dist/` is a static site. Every route has its own `index.html` (with its own title, description and `og:image`), so deep links and refresh work on Netlify, Vercel, Cloudflare Pages or GitHub Pages without rewrite rules. `dist/404.html` is a SPA fallback for hosts that use it.

## Where things live

| What | Where |
|---|---|
| Project text, captions, alt text | `src/data/projects.ts` |
| Roles, domains, tools (from the résumé) | `src/data/career.ts` |
| Email, LinkedIn, résumé path | `src/data/site.ts` |
| Artwork (WebP, several widths) | `public/projects/<slug>/` |
| Social preview images | `public/og/<slug>.jpg` |
| Résumé | `public/Balasekaran-K-Senior-UI-UX-Product-Designer-Resume.pdf` |
| Artwork sources and crop record | `docs/ASSETS.md` |

To re-cut images, put the downloaded Behance files in a folder and run `node tools/crops.mjs <folder>`; crop rectangles are listed at the top of that script.
