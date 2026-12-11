// Crops the downloaded Behance artwork into individual screens and details,
// writes responsive WebP sizes to public/projects/<slug>/, social previews to
// public/og/, and an image manifest to src/data/images.json.
// Usage: node tools/crops.mjs <rawDir>
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const raw = process.argv[2];
if (!raw) throw new Error('Pass the raw artwork directory');
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const WIDTHS = [480, 960, 1600, 2400];

// [slug, rawFile, name, left, top, width, height, sourceNote]
const SPEC = [
  // Investment Advisor Workspace
  ['investment-advisor-workspace', 'investment-advisor-workspace.webp', 'advisor-dashboard', 1137, 307, 790, 505, 'Dashboard shown on the laptop in the case-study cover'],
  ['investment-advisor-workspace', 'investment-advisor-workspace.webp', 'advisor-benchmark-chart', 1548, 432, 372, 203, 'Benchmarking Performance chart from the cover dashboard'],
  ['investment-advisor-workspace', 'investment-advisor-workspace.webp', 'advisor-dashboard-figures', 1172, 374, 742, 68, 'Detail of the cover dashboard: headline figures'],
  ['investment-advisor-workspace', 'investment-advisor-workspace.webp', 'advisor-dashboard-tables', 1172, 630, 742, 178, 'Detail of the cover dashboard: Families and Top 10 Funds tables'],
  ['investment-advisor-workspace', 'investment-advisor-workspace.webp', 'advisor-navigation-map', 70, 9720, 1960, 1660, 'Information Architecture section'],
  ['investment-advisor-workspace', 'investment-advisor-workspace.webp', 'advisor-tablet-screens', 0, 13330, 2062, 3053, 'New Gen Mockups section'],
  // A&P Retail Promotion Builder
  ['retail-promotion-builder', 'retail-promotion-builder.webp', 'promotion-configuration', 0, 6535, 1550, 1175, 'Create Promotion section, Promotion Configuration step'],
  ['retail-promotion-builder', 'retail-promotion-builder.webp', 'promotion-items-bulk', 1356, 4612, 1540, 1190, 'Project Overview section, Items step'],
  ['retail-promotion-builder', 'retail-promotion-builder.webp', 'promotion-items-options', 1700, 5010, 920, 430, 'Detail of the Items step: Add Items and Bulk Add'],
  ['retail-promotion-builder', 'retail-promotion-builder.webp', 'promotion-progress-configuration', 0, 6625, 1550, 130, 'Progress indicator detail, Promotion Configuration step'],
  ['retail-promotion-builder', 'retail-promotion-builder.webp', 'promotion-progress-items', 1356, 4728, 1540, 130, 'Progress indicator detail, Items step'],
  // Course Management & Analytics
  ['course-management-analytics', 'course-management-analytics.webp', 'course-library', 1000, 1080, 1560, 1120, 'Cover: course library on tablet'],
  ['course-management-analytics', 'course-management-analytics.webp', 'course-lesson-player', 1170, 4070, 1390, 1070, 'Project Overview section: lesson player and outline'],
  ['course-management-analytics', 'course-management-analytics.webp', 'course-lesson-outline', 2090, 4235, 470, 525, 'Detail of the lesson outline'],
  ['course-management-analytics', 'course-management-analytics.webp', 'course-learners', 0, 5778, 1355, 1030, 'Learners section'],
  // Saree Storefront
  ['saree-storefront', 'saree-storefront.webp', 'saree-desktop-hero', 0, 90, 1985, 1140, 'Desktop homepage hero'],
  ['saree-storefront', 'saree-storefront.webp', 'saree-category-strip', 0, 1290, 1985, 530, 'Desktop Shop by Category row'],
  ['saree-storefront', 'saree-storefront.webp', 'saree-mobile-new-arrivals', 2079, 760, 540, 1140, 'Mobile layout: category row and New Arrivals'],
  // Employee Self Service
  ['employee-self-service', 'employee-self-service.webp', 'ess-dashboard', 0, 5775, 1355, 1040, 'Dashboard section'],
  ['employee-self-service', 'employee-self-service.webp', 'ess-leave-details', 1176, 4100, 1384, 1090, 'Project Overview section: Employee Leave Details'],
  // Quest
  ['quest-stock-research', 'quest-stock-research.webp', 'quest-company-summary', 2600, 11965, 1200, 835, 'New Screens: company summary'],
  ['quest-stock-research', 'quest-stock-research.webp', 'quest-company-compare', 1758, 6205, 2082, 1585, 'Project Overview section: company header and Compare'],
  // Engagement Letter Workspace
  ['engagement-letter-workspace', 'engagement-letter-workspace.webp', 'letters-dashboard', 0, 5775, 1355, 1040, 'Dashboard section'],
  ['engagement-letter-workspace', 'engagement-letter-workspace.webp', 'letters-manage-client', 1185, 7275, 1375, 1045, 'Manage Client section'],
  // EMC Main Website
  ['emc-main-website', 'emc-main-cover.png', 'emc-home-desktop-phone', 0, 0, 2336, 1752, 'Project cover: desktop and phone homepage'],
  ['emc-main-website', 'emc-main-cover.png', 'emc-home-phone', 1712, 740, 433, 875, 'Phone homepage from the project cover'],
  // EMC Learner Reviews
  ['emc-learner-reviews', 'emc-reviews-cover.png', 'emc-reviews-desktop-phone', 0, 0, 2336, 1752, 'Project cover: desktop and phone reviews hero'],
  ['emc-learner-reviews', 'emc-reviews-cover.png', 'emc-reviews-actions', 820, 970, 600, 160, 'Detail: Read the Reviews and Watch video stories'],
  ['emc-learner-reviews', 'emc-reviews-cover.png', 'emc-reviews-phone', 1712, 740, 433, 875, 'Phone reviews hero from the project cover'],
  // Lecture Head
  ['lecture-head-waitlist', 'lecture-head-waitlist.webp', 'lecturehead-hero-dashboard', 0, 0, 2160, 1980, 'Landing page hero with dashboard preview'],
  // Agnel John
  ['agnel-john-landing', 'agnel-john-landing.webp', 'agnel-hero', 0, 0, 2303, 1170, 'Landing page hero, name through Enroll Now'],
  // EMC earlier
  ['emc-earlier-landing-review', 'emc-earlier-2.webp', 'emc-earlier-homepage', 0, 0, 2684, 2800, 'Earlier blue-accented homepage'],
  ['emc-earlier-landing-review', 'emc-earlier-1.webp', 'emc-earlier-laptop', 0, 0, 3840, 4224, 'Laptop presentation of the earlier homepage'],
  // Stupidpreneur
  ['stupidpreneur-motion-concept', 'stupidpreneur-2.webp', 'stupidpreneur-hero', 0, 0, 3840, 1700, 'Homepage hero'],
  ['stupidpreneur-motion-concept', 'stupidpreneur-1.webp', 'stupidpreneur-laptop', 0, 0, 3840, 2688, 'Concept visual on laptop'],
  // Changepond
  ['changepond-team-page', 'changepond-team-page.webp', 'changepond-hero-about', 0, 0, 3840, 2620, 'Hero and About Our Team panel'],
  // Thanima
  ['thanima-kitchen', 'thanima-kitchen.webp', 'thanima-hero-menu', 0, 0, 1920, 1850, 'Hero and start of the menu'],
  // Hiscox
  ['hiscox-ux-analysis', 'hiscox-ux-analysis.webp', 'hiscox-cover', 0, 0, 1440, 840, 'Analysis cover'],
];

// Thumbnails for the work grid: [slug, imageName, position]
const THUMBS = {
  'investment-advisor-workspace': ['advisor-dashboard', 'top'],
  'retail-promotion-builder': ['promotion-configuration', 'top'],
  'emc-learner-reviews': ['emc-reviews-desktop-phone', 'centre'],
  'saree-storefront': ['saree-desktop-hero', 'centre'],
  'employee-self-service': ['ess-dashboard', 'top'],
  'course-management-analytics': ['course-lesson-player', 'top'],
  'quest-stock-research': ['quest-company-compare', 'top'],
  'engagement-letter-workspace': ['letters-dashboard', 'top'],
  'emc-main-website': ['emc-home-desktop-phone', 'centre'],
  'lecture-head-waitlist': ['lecturehead-hero-dashboard', 'top'],
  'agnel-john-landing': ['agnel-hero', 'centre'],
  'emc-earlier-landing-review': ['emc-earlier-homepage', 'top'],
  'stupidpreneur-motion-concept': ['stupidpreneur-hero', 'top'],
  'changepond-team-page': ['changepond-hero-about', 'top'],
  'thanima-kitchen': ['thanima-hero-menu', 'top'],
  'hiscox-ux-analysis': ['hiscox-cover', 'centre'],
};

const manifest = {};
const log = [];
for (const [slug, file, name, left, top, width, height, note] of SPEC) {
  const dir = path.join(pub, 'projects', slug);
  fs.mkdirSync(dir, { recursive: true });
  const src = path.join(raw, file);
  const meta = await sharp(src).metadata();
  const w = Math.min(width, meta.width - left);
  const h = Math.min(height, meta.height - top);
  const base = sharp(src).extract({ left, top, width: w, height: h });
  const buf = await base.png().toBuffer();
  const sizes = WIDTHS.filter((x) => x < w);
  sizes.push(Math.min(w, 2400));
  const out = [];
  for (const sw of [...new Set(sizes)]) {
    const fn = `${name}-${sw}.webp`;
    await sharp(buf).resize({ width: sw }).webp({ quality: 82, effort: 5 }).toFile(path.join(dir, fn));
    out.push({ w: sw, src: `/projects/${slug}/${fn}` });
  }
  const largest = out[out.length - 1].w;
  manifest[`${slug}/${name}`] = { width: largest, height: Math.round((h * largest) / w), srcset: out };
  log.push(`| ${slug} | ${file} | ${note} | public/projects/${slug}/${name}-*.webp | ${w}×${h} |`);
}

// Thumbnails (16:10) and social previews (1200×630)
fs.mkdirSync(path.join(pub, 'og'), { recursive: true });
for (const [slug, [name, pos]] of Object.entries(THUMBS)) {
  const entry = manifest[`${slug}/${name}`];
  const big = path.join(pub, entry.srcset[entry.srcset.length - 1].src);
  const position = pos === 'top' ? 'top' : 'centre';
  const dir = path.join(pub, 'projects', slug);
  for (const tw of [640, 1200]) {
    await sharp(big).resize({ width: tw, height: Math.round(tw * 0.625), fit: 'cover', position }).webp({ quality: 80 }).toFile(path.join(dir, `thumb-${tw}.webp`));
  }
  manifest[`${slug}/thumb`] = { width: 1200, height: 750, srcset: [640, 1200].map((tw) => ({ w: tw, src: `/projects/${slug}/thumb-${tw}.webp` })) };
  await sharp(big).resize({ width: 1200, height: 630, fit: 'cover', position }).jpeg({ quality: 82 }).toFile(path.join(pub, 'og', `${slug}.jpg`));
}

fs.writeFileSync(path.join(root, 'src', 'data', 'images.json'), JSON.stringify(manifest, null, 2));
fs.writeFileSync(
  path.join(root, 'docs', 'asset-crops.generated.md'),
  ['| Slug | Downloaded file | Captured screen | Local path | Crop size |', '|---|---|---|---|---|', ...log].join('\n') + '\n',
);
console.log(`Wrote ${Object.keys(manifest).length} manifest entries`);
