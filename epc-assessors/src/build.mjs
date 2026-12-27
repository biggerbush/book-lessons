// Writes every page of the site into dist/. Run with: npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify } from './shared.js';
import * as t from './templates.mjs';

// Set to false to remove the made-up example assessors once real ones have applied.
const SHOW_EXAMPLE_ASSESSORS = true;

const src = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(src), dist = path.join(root, 'dist');
const json = (f) => JSON.parse(fs.readFileSync(path.join(src, 'data', f), 'utf8'));

const counties = json('areas.json').map((c) => ({ ...c, slug: slugify(c.name), towns: c.towns.map((name) => ({ name, slug: slugify(name) })) }));
const assessors = json('assessors.json')
  .filter((a) => SHOW_EXAMPLE_ASSESSORS || !a.example)
  .map((a) => ({ ...a, slug: slugify(a.name) }))
  .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
const data = { counties, assessors };

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
const written = new Set();
function write(file, content) {
  if (written.has(file)) throw new Error(`Two pages have the same address: ${file}`);
  written.add(file);
  const out = path.join(dist, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, content);
}

const urls = [];
const page = (url, html, listed = true) => { write(url === '/' ? 'index.html' : `${url.slice(1)}.html`, html); if (listed) urls.push(url); };
page('/', t.home(data));
page('/instant-quote', t.quote());
page('/epc-assessors', t.directory(data));
page('/about-epcs', t.about());
page('/for-assessors', t.forAssessors(data));
for (const c of t.CATEGORIES) page(c.path, t.category(c, data));
for (const c of counties) {
  page(`/epc-assessors/${c.slug}`, t.county(c));
  for (const town of c.towns) page(`/epc-assessors/${c.slug}/${town.slug}`, t.town(c, town));
}
for (const a of assessors) page(`/assessors/${a.slug}`, t.profile(a), !a.example);
page('/404', t.notFound(), false);

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${t.SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${t.SITE}/sitemap.xml\n`);
write('assets/towns.json', JSON.stringify(counties.map((c) => [c.name, c.slug, c.towns.map((x) => [x.name, x.slug])])));
write('_headers', `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/images/*
  Cache-Control: public, max-age=86400
`);

const copy = (from, to) => { fs.mkdirSync(path.dirname(path.join(dist, to)), { recursive: true }); fs.copyFileSync(from, path.join(dist, to)); };
for (const f of fs.readdirSync(path.join(src, 'client'))) copy(path.join(src, 'client', f), `assets/client/${f}`);
for (const f of ['shared.js', 'ui.js']) copy(path.join(src, f), `assets/${f}`);
for (const [font, weights] of [['archivo', [600, 700, 800]], ['source-sans-3', [400, 600, 700]]])
  for (const w of weights) copy(path.join(root, 'node_modules/@fontsource', font, `files/${font}-latin-${w}-normal.woff2`), `fonts/${font}-${w}.woff2`);

console.log(`Built ${urls.length} listed pages (${counties.length} counties, ${counties.reduce((n, c) => n + c.towns.length, 0)} towns, ${assessors.length} assessors)`);
