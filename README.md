# Balasekaran K · Portfolio

React + TypeScript + Vite, with a Three.js scene: the home page is a scroll-driven 3D pavilion (Nib the pencil guide, and Bala as a 3D relief of his own photo that waves from his own video). Static output, no server needed.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173 while editing
npm run build      # type-check, build to dist/, write per-route HTML
npm run preview    # serve the production build at http://localhost:4173
npm run lint       # oxlint
```

Set `SITE_URL` before `npm run build` once you know the domain, so social previews use absolute image URLs:

```powershell
$env:SITE_URL = "https://your-domain.example"; npm run build
```

## Deploying

Vercel deploys every push to `main` (settings in `vercel.json`: build `npm run build`, output `dist`, long caching for hashed assets, images and the host clip). `SITE_URL` is set in the Vercel project.

`dist/` is a static site. Every route has its own `index.html` (with its own title, description and `og:image`), so deep links and refresh work on Netlify, Vercel, Cloudflare Pages or GitHub Pages without rewrite rules. `dist/404.html` is a SPA fallback for hosts that use it.

## Where things live

| What | Where |
|---|---|
| Project text, captions, alt text | `src/data/projects.ts` |
| Roles (from the résumé) | `src/data/career.ts` |
| Expertise practices and skills | `src/data/expertise.ts` |
| 3D pavilion: camera plan, scene, Nib, Bala | `src/stage/` (`plan.ts` holds the camera stops) |
| Bala's photo, depth map and wave clip | `public/host/` |
| Email, LinkedIn, résumé path | `src/data/site.ts` |
| Artwork (WebP, several widths) | `public/projects/<slug>/` |
| Social preview images | `public/og/<slug>.jpg` |
| Résumé | `public/Balasekaran-K-Senior-UI-UX-Product-Designer-Resume.pdf` |
| Artwork sources and crop record | `docs/ASSETS.md` |

To re-cut images, put the downloaded Behance files in a folder and run `node tools/crops.mjs <folder>`; crop rectangles are listed at the top of that script.
