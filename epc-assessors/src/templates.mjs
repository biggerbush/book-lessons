import { SERVICES, OFFERED, SCHEMES, slugify, escapeHtml as h } from './shared.js';
import { icon, epcBands } from './ui.js';

export const SITE = 'https://epcassessors.com';
const each = (list, fn) => list.map(fn).join('');
const qs = (o) => h('?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v)));

export const CATEGORIES = [
  { service: 'domestic', path: '/domestic-epc-assessors', title: 'Domestic EPC assessors', summary: 'EPCs for houses, flats and bungalows being sold or let.', introduction: 'Find a domestic energy assessor for your house, flat or bungalow. Browse assessors who provide EPCs for homes being sold or rented.', metaTitle: 'Domestic EPC Assessors | Find a Home Energy Assessor', metaDescription: 'Find domestic EPC assessors for houses, flats and bungalows. Browse accredited energy assessors and search by town or postcode.' },
  { service: 'commercial', path: '/commercial-epc-assessors', title: 'Commercial EPC assessors', summary: 'Non-domestic EPCs for shops, offices, industrial units and other business premises.', introduction: 'Find a commercial energy assessor for your shop, office, industrial unit or other business premises. Browse assessors who provide non-domestic EPCs for sales and lettings.', metaTitle: 'Commercial EPC Assessors | Non-Domestic EPC Directory', metaDescription: 'Find commercial EPC assessors for shops, offices, industrial units and other business premises. Search accredited non-domestic energy assessors by area.' },
  { service: 'retrofit', path: '/retrofit-assessors', title: 'Retrofit assessors', summary: 'Whole-house assessments to plan insulation, heating and other energy improvements.', introduction: 'Find a retrofit assessor to carry out a whole-house assessment and plan energy improvements such as insulation, heating upgrades and other efficiency measures.', metaTitle: 'Retrofit Assessors | Whole-House Energy Assessments', metaDescription: 'Find retrofit assessors for whole-house energy assessments and improvement plans covering insulation, heating and other energy-efficiency measures.' },
];
const POPULAR = ['Essex', 'Greater London', 'Greater Manchester', 'Hampshire', 'Hertfordshire', 'Kent', 'Lancashire', 'Surrey', 'West Midlands', 'West Yorkshire'];
const MAJOR = [['Greater London', 'Croydon'], ['West Midlands', 'Birmingham'], ['Greater Manchester', 'Manchester'], ['West Yorkshire', 'Leeds'], ['South Yorkshire', 'Sheffield'], ['Merseyside', 'Liverpool'], ['Bristol', 'Clifton'], ['Tyne and Wear', 'Newcastle upon Tyne'], ['Nottinghamshire', 'Nottingham'], ['Leicestershire', 'Leicester'], ['South Glamorgan', 'Cardiff'], ['Glasgow and Clyde', 'Glasgow'], ['Edinburgh and the Lothians', 'Edinburgh'], ['North Yorkshire', 'York']];
const NAV = [['/epc-assessors', 'Find an approved assessor'], ['/about-epcs', 'About EPCs'], ['/for-assessors', 'For assessors']];

const faqs = (place) => {
  const t = place ? ` in ${place}` : '';
  return [
    [`What is an EPC${place ? ` and do I need one${t}` : ''}?`, 'An Energy Performance Certificate (EPC) rates how energy efficient a building is, from A (most efficient) to G (least efficient), and lists recommended improvements. You need a valid EPC whenever a property is built, sold or rented.'],
    ['How long is an EPC valid for?', 'An EPC is valid for 10 years from the date it is lodged. You can use the same certificate for more than one sale or tenancy during that time.'],
    [`Who can carry out an EPC${t}?`, 'Only an accredited energy assessor can produce an EPC. A domestic energy assessor covers homes, a non-domestic (commercial) energy assessor covers business premises, and a retrofit assessor carries out whole-house assessments for planned energy improvements.'],
    ['What does the assessor look at during the visit?', 'The assessor records the size and construction of the property, insulation in the loft and walls, windows, the heating system and controls, hot water and lighting. The survey is non-invasive, so nothing is drilled or lifted.'],
    ['What EPC rating do landlords need?', 'In England and Wales, privately rented homes normally need a rating of E or better before they can be let, unless a valid exemption has been registered.'],
    [`How much does an EPC cost${t}?`, 'The price depends on the type and size of the property and where it is. Use the Instant Quote tool to tell us about your property and request a price.'],
  ];
};
const faqList = (list) => `<dl class="divide-y divide-border border-y border-border">${each(list, ([q, a]) => `<div class="py-5"><dt class="text-lg font-semibold">${h(q)}</dt><dd class="mt-2 leading-relaxed text-muted-foreground">${h(a)}</dd></div>`)}</dl>`;
const faqLd = (list) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbLd = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) });
const crumbs = (items, current) => `<nav aria-label="Breadcrumb" class="text-sm text-muted-foreground">${each(items, ([n, p]) => `<a href="${p || '/'}" class="hover:text-foreground">${h(n)}</a> / `)}<span aria-current="page">${h(current)}</span></nav>`;

function layout({ title, description, path, noindex, ld = [], scripts = [], preload = '', body }) {
  const cur = (p) => (p === path ? ' aria-current="page"' : '');
  const active = (p) => (p === path || path.startsWith(p + '/') ? ' text-primary' : '');
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title)}</title>
<meta name="description" content="${h(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${SITE}${path}">
<meta property="og:site_name" content="EPC Assessors">
<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${path}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="preload" href="/fonts/archivo-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/source-sans-3-400.woff2" as="font" type="font/woff2" crossorigin>
${preload}<link rel="stylesheet" href="/assets/styles.css">
${each(ld, (x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>\n`)}${each(['menu', ...scripts], (s) => `<script type="module" src="/assets/client/${s}.js"></script>\n`)}</head>
<body>
<a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
<header class="sticky top-0 z-40">
<div class="bg-ink text-ink-foreground"><div class="container-page flex h-8 items-center justify-between gap-4"><p class="eyebrow truncate text-[0.6875rem]">The UK directory of EPC assessors</p><a class="hidden shrink-0 text-xs font-semibold hover:underline sm:block" href="/for-assessors">Assessors: get listed</a></div></div>
<div class="epc-line"></div>
<div class="border-b border-border bg-background"><div class="container-page flex h-[4.5rem] items-center justify-between gap-4">
<a class="min-w-0" aria-label="EPC Assessors home" href="/"><img src="/images/logo.png" alt="EPC Assessors — accredited energy assessors" width="1456" height="214" class="h-8 w-auto max-w-full object-contain sm:h-9"></a>
<nav aria-label="Main" class="hidden items-center gap-6 lg:flex">${each(NAV, ([p, l]) => `<a class="text-[0.95rem] font-semibold transition-colors hover:text-primary${active(p)}" href="${p}"${cur(p)}>${l}</a>`)}<a class="btn-outline h-11 border-primary/40 text-sm" href="/instant-quote">Check your EPC</a><a class="btn h-11 px-4 text-sm" href="/instant-quote">Get instant quote ${icon('arrowUpRight')}</a></nav>
<button type="button" data-menu-open class="inline-flex size-11 items-center justify-center rounded-md hover:bg-secondary lg:hidden" aria-label="Open menu" aria-haspopup="dialog">${icon('menu', 'size-6')}</button>
</div></div>
</header>
<dialog id="menu" aria-label="Menu" class="m-0 ml-auto h-dvh max-h-none w-72 bg-background p-0 text-foreground shadow-card backdrop:bg-ink/70">
<div class="flex items-center justify-between px-6 pt-5"><p class="font-display font-semibold">Menu</p><button type="button" data-menu-close class="-mr-2 inline-flex size-11 items-center justify-center rounded-md hover:bg-secondary" aria-label="Close menu">${icon('close', 'size-5')}</button></div>
<nav aria-label="Mobile" class="flex flex-col px-6">${each([['/', 'Home'], ...NAV, ['/instant-quote', 'Instant quote']], ([p, l]) => `<a href="${p}"${cur(p)} class="border-b border-border py-3.5 font-semibold${p === path ? ' text-primary' : ''}">${l}</a>`)}</nav>
</dialog>
<main id="main">
${body}
</main>
<footer class="mt-20 bg-ink text-ink-foreground">
<div class="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
<div><p class="font-display text-lg font-extrabold">EPC Assessors</p><p class="mt-4 max-w-sm text-sm leading-relaxed opacity-75">Find a local, accredited energy assessor for a domestic EPC, commercial EPC or retrofit assessment anywhere in England, Wales and Scotland.</p></div>
<div><h2 class="eyebrow opacity-60">Site</h2><ul class="mt-4 space-y-2.5 text-sm">${each([['/instant-quote', 'Instant quote'], ['/epc-assessors', 'Find an assessor by area'], ['/about-epcs', 'About EPCs'], ['/for-assessors', 'Assessors: get listed']], ([p, l]) => `<li><a href="${p}" class="hover:underline">${l}</a></li>`)}</ul></div>
<div><h2 class="eyebrow opacity-60">Popular counties</h2><ul class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">${each(POPULAR, (c) => `<li><a href="/epc-assessors/${slugify(c)}" class="hover:underline">${c}</a></li>`)}</ul></div>
</div>
<div class="border-t border-ink-foreground/15"><p class="container-page py-5 text-xs opacity-60">© ${new Date().getFullYear()} EPC Assessors · epcassessors.com</p></div>
</footer>
</body>
</html>
`;
}

const accordion = (counties) => `<div class="border-t border-border">${each(counties, (c) => `<details class="group border-b border-border"><summary class="grid list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 transition-colors hover:text-primary group-open:text-primary"><span class="flex min-w-0 items-baseline gap-3"><span class="truncate text-lg font-medium">${h(c.name)}</span><span class="text-sm text-muted-foreground">${c.towns.length}</span></span>${icon('chevron', 'size-5 transition-transform group-open:rotate-180')}</summary><div class="pb-6"><ul class="flex flex-wrap gap-2">${each(c.towns, (t) => `<li><a class="chip" href="/epc-assessors/${c.slug}/${t.slug}">${h(t.name)}</a></li>`)}</ul><a href="/epc-assessors/${c.slug}" class="link mt-4 inline-block text-sm">All EPC assessors in ${h(c.name)} →</a></div></details>`)}</div>`;

const stars = (a) => `<p class="flex items-center gap-1.5"><span class="sr-only">Rated ${a.rating.toFixed(1)} out of 5 from ${a.reviews} reviews</span><span class="flex" aria-hidden="true">${each([1, 2, 3, 4, 5], (n) => icon('star', n <= Math.round(a.rating) ? 'size-4 fill-gold text-gold' : 'size-4 text-border'))}</span><span class="font-semibold" aria-hidden="true">${a.rating.toFixed(1)}</span><span class="text-muted-foreground" aria-hidden="true">(${a.reviews})</span></p>`;
const serviceTags = (a) => `<ul class="flex flex-wrap gap-1.5">${each(a.services, (s) => `<li class="rounded-full bg-secondary px-2.5 py-0.5 text-sm font-semibold text-secondary-foreground">${SERVICES[s]}</li>`)}</ul>`;
const contactUrl = (a) => `/instant-quote${qs({ town: a.town, county: a.county, assessor: a.slug })}`;
const card = (a) => `<li data-assessor="${h(JSON.stringify({ town: a.town, county: a.county, district: a.district, services: a.services }))}" class="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-xl border border-border bg-card p-4 sm:gap-5 sm:p-5"><img src="${a.photo}" alt="${h(a.name)}" width="160" height="160" loading="lazy" class="size-20 rounded-lg border border-border object-cover sm:size-24"><div class="min-w-0 space-y-2"><div><h3 class="truncate text-xl font-bold">${h(a.name)}</h3><p class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground"><span class="flex items-center gap-1">${icon('pin')} ${h(a.town)}</span>${a.featured ? `<span class="flex items-center gap-1 font-semibold text-primary">${icon('shield')} Featured</span>` : ''}</p></div>${stars(a)}${serviceTags(a)}<p class="line-clamp-2 text-muted-foreground">${h(a.summary)}</p>${a.example ? '<p class="eyebrow text-[0.6875rem] text-muted-foreground">Example listing</p>' : ''}<div class="flex flex-wrap gap-2 pt-1"><a href="${contactUrl(a)}" class="btn h-11 px-4">${icon('message')} Contact me</a><a href="/assessors/${a.slug}" class="btn-outline h-11">View profile</a></div></div></li>`;
const found = (n) => `${n} ${n === 1 ? 'assessor' : 'assessors'} found`;

const quoteWidget = ({ town = '', county = '' } = {}) => `<div data-quote data-town="${h(town)}" data-county="${h(county)}" class="min-h-[25rem] rounded-xl border border-border bg-card shadow-card"><noscript><p class="p-7">Please turn on JavaScript to use the instant quote tool.</p></noscript></div>`;

export function home({ counties }) {
  const kinds = [['domestic', 'Domestic', 'House or flat'], ['commercial', 'Commercial', 'Office or shop']];
  return layout({
    title: 'EPC Assessors | Instant EPC quote & local energy assessors',
    description: 'Check your current EPC rating and get an instant quote, or find an accredited EPC assessor in your town. Domestic EPCs, commercial EPCs and retrofit assessments.',
    path: '/', scripts: ['town-search'], preload: '<link rel="preload" as="image" href="/images/hero.webp" fetchpriority="high">\n',
    ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'EPC Assessors', url: SITE }],
    body: `<section class="relative isolate overflow-hidden bg-ink text-ink-foreground">
<img src="/images/hero.webp" alt="A street of British terraced houses at dusk" width="1600" height="900" fetchpriority="high" class="absolute inset-0 -z-20 size-full object-cover">
<div class="absolute inset-0 -z-10 bg-ink/70"></div>
<div class="container-page grid gap-10 py-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-20">
<div><h1 class="text-[2.75rem] font-extrabold leading-[1.02] sm:text-6xl">Find Approved <span class="text-lime">EPC Assessors</span></h1>
<p class="mt-5 max-w-lg text-lg leading-relaxed opacity-90">Check the EPC your property has today, see a price for a new one, or find an accredited energy assessor in your town.</p>
<div class="mt-8 flex flex-col gap-3 sm:flex-row"><a href="/instant-quote" class="inline-flex h-14 items-center justify-center gap-2 rounded-md bg-gold px-6 text-base font-bold text-gold-foreground transition-colors hover:bg-lime">Get an Instant Quote ${icon('arrowRight')}</a><a href="/epc-assessors" class="inline-flex h-14 items-center justify-center gap-2 rounded-md border-2 border-ink-foreground/70 px-6 text-base font-bold transition-colors hover:bg-ink-foreground hover:text-ink">Find an Approved Assessor ${icon('search')}</a></div>
<ul class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] font-semibold">${each(['Domestic & commercial', 'Accredited assessors only'], (x) => `<li class="flex items-center gap-1.5">${icon('check', 'size-4 text-lime')} ${h(x)}</li>`)}</ul></div>
<div class="rounded-xl rounded-br-[2.5rem] bg-background p-6 text-foreground shadow-card sm:p-8"><p class="eyebrow text-muted-foreground">Your property. Your starting point.</p><h2 class="mt-2 text-2xl font-bold sm:text-3xl">What's your EPC rating?</h2>
<div class="mt-6 grid gap-6 sm:grid-cols-2 sm:items-center">${epcBands()}<div><p class="font-display text-lg font-bold leading-snug">Check it free by postcode.</p><p class="mt-2 text-muted-foreground">See the current rating and when the certificate expires. Choose your property type to start.</p></div></div>
<div class="mt-6 grid grid-cols-2 gap-3">${each(kinds, ([k, l, t]) => `<a href="/instant-quote?type=${k}" class="group flex flex-col items-center rounded-xl border-2 border-border bg-card px-3 py-5 text-center transition-colors hover:border-primary hover:bg-secondary"><span class="flex size-12 items-center justify-center rounded-full bg-muted text-primary group-hover:bg-card">${icon(k, 'size-6')}</span><span class="mt-3 font-display text-lg font-bold">${l}</span><span class="text-sm text-muted-foreground">${t}</span></a>`)}</div></div>
</div></section>
<section class="border-b border-border bg-card"><div class="container-page grid gap-10 py-14 lg:grid-cols-[1fr_1.15fr] lg:items-start">
<div><p class="eyebrow flex items-center gap-2 text-primary">${icon('shield')} Accredited assessors</p><h2 class="mt-2 text-3xl font-bold sm:text-4xl">Why use an accredited <em class="font-semibold text-primary">EPC assessor?</em></h2>
<p class="mt-4 text-lg leading-relaxed text-muted-foreground">By law, an EPC can only be produced by an energy assessor who belongs to a government-approved accreditation scheme, such as Elmhurst Energy, Stroma, Quidos or ECMK. The scheme checks the assessor's qualifications and audits their certificates.</p>
<p class="mt-4 leading-relaxed text-muted-foreground">A certificate from anyone else cannot be lodged on the official register, so it cannot be used to sell or let a property.</p>
<a href="/epc-assessors" class="btn mt-6">Find an approved assessor ${icon('arrowRight')}</a></div>
<ul class="grid gap-3 sm:grid-cols-2">${each(['Only accredited energy assessors can be listed', 'Accreditation scheme and membership number required to apply', 'Every EPC lodged on the official government register', 'Certificates valid for both sales and lettings', 'Domestic, commercial and retrofit assessors', 'Local assessors covering your own town'], (x) => `<li class="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-md border border-border bg-background p-4 font-semibold">${icon('check', 'mt-0.5 size-5 text-primary')}${x}</li>`)}</ul>
</div></section>
<section class="container-page py-14"><p class="eyebrow text-primary">Three kinds of assessor</p><h2 class="mt-2 text-3xl font-bold sm:text-4xl">Browse by service</h2>
<div class="mt-6 grid gap-4 md:grid-cols-3">${each(CATEGORIES, (c) => `<a href="${c.path}" class="group rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary hover:bg-secondary">${icon(c.service, 'size-7 text-primary')}<h3 class="mt-4 text-lg font-bold">${c.title}</h3><p class="mt-2 text-sm leading-relaxed text-muted-foreground">${c.summary}</p><span class="mt-5 inline-flex items-center gap-2 font-semibold text-primary">View assessors ${icon('arrowRight', 'size-4 transition-transform group-hover:translate-x-1')}</span></a>`)}</div></section>
<section class="bg-ink text-ink-foreground"><div class="container-page grid gap-8 py-14 md:grid-cols-3">${each([['01', 'Check your EPC', "Enter your postcode to see your property's current rating and when it expires."], ['02', 'See your price', 'Answer a few quick questions about the property to get an estimated price.'], ['03', 'Request your assessor', 'Send your details and we pass your request to an accredited assessor covering your area.']], ([n, t, p]) => `<div><p class="font-display text-3xl font-extrabold text-lime">${n}</p><h3 class="mt-2 text-xl font-bold">${t}</h3><p class="mt-2 text-sm leading-relaxed opacity-75">${p}</p></div>`)}</div></section>
<section class="container-page grid gap-10 py-14 md:grid-cols-2">
<div><h2 class="text-2xl font-bold sm:text-3xl">What is an EPC?</h2><p class="mt-4 leading-relaxed text-muted-foreground">An Energy Performance Certificate rates how energy efficient a building is, from A to G, and lists recommended improvements such as insulation, heating upgrades and solar panels. You need an EPC whenever a property is built, sold or rented, and each certificate is valid for 10 years.</p><a href="/about-epcs" class="link mt-4 inline-block">Read the full guide to EPCs →</a></div>
<div><h2 class="text-2xl font-bold sm:text-3xl">EPC assessors in major towns and cities</h2><ul class="mt-5 flex flex-wrap gap-2">${each(MAJOR, ([c, t]) => `<li><a class="chip" href="/epc-assessors/${slugify(c)}/${slugify(t)}">EPC ${t}</a></li>`)}</ul></div>
</section>
<section class="container-page pb-6"><div class="grid gap-8 md:grid-cols-[1fr_1.4fr]">
<div><p class="eyebrow text-primary">By county and town</p><h2 class="mt-2 text-3xl font-bold sm:text-4xl">Find an EPC assessor <em class="font-semibold text-primary">by area.</em></h2><p class="mt-3 text-muted-foreground">Choose your county to see every town we cover, or search for your town.</p>
<div class="mt-6" data-town-search><label for="town-search" class="mb-2 block text-sm font-semibold">Search for your town</label><div class="relative">${icon('search', 'pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground')}<input id="town-search" type="search" placeholder="e.g. Watford" autocomplete="off" class="field h-12 pl-11 text-base"></div><div aria-live="polite" data-results></div></div>
<a href="/epc-assessors" class="link mt-6 inline-block">See all areas, including Wales and Scotland →</a></div>
${accordion(counties.filter((c) => c.nation === 'England'))}</div></section>
<section class="container-page pt-14"><div class="grid gap-6 rounded-xl border border-border bg-secondary p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"><div><h2 class="text-2xl font-bold">Are you an energy assessor?</h2><p class="mt-2 text-secondary-foreground">Apply to be listed on EPC Assessors and receive quote requests from your area.</p></div><a href="/for-assessors" class="btn">Get listed</a></div></section>`,
  });
}

export const quote = () => layout({
  title: 'Instant EPC Quote | Check Your EPC Rating by Postcode',
  description: "Enter your postcode to check your property's current EPC rating and expiry date, then get an instant estimated price for a new EPC from a local assessor.",
  path: '/instant-quote', scripts: ['quote'],
  body: `<div class="container-page grid gap-6 py-8 md:grid-cols-[1fr_1.1fr] md:items-start md:py-10"><h1 class="text-4xl font-extrabold leading-[1.1] sm:text-5xl">Free EPC checker <em class="font-semibold text-primary">and instant quote.</em></h1>${quoteWidget()}</div>`,
});

export const directory = ({ counties, assessors }) => layout({
  title: 'Find an Approved EPC Assessor Near You | EPC Assessors',
  description: 'Search accredited domestic, commercial and retrofit energy assessors by town or postcode, or browse every county in England, Wales and Scotland.',
  path: '/epc-assessors', scripts: ['directory'],
  body: `<div class="container-page py-8 md:py-12"><div class="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
<form data-directory action="/epc-assessors" class="space-y-4 rounded-xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-32">
<div><label for="fa-service" class="mb-1.5 block font-semibold">Service</label><select id="fa-service" name="service" class="field h-12 text-base"><option value="">All assessors</option>${each(Object.entries(SERVICES), ([v, l]) => `<option value="${v}">${l}</option>`)}</select></div>
<div><label for="fa-place" class="mb-1.5 block font-semibold">Town or postcode</label><div class="relative">${icon('pin', 'pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground')}<input id="fa-place" name="place" maxlength="80" placeholder="e.g. Watford or WD17" class="field h-12 pl-11 text-base"></div></div>
<button class="btn w-full">${icon('search')} Find assessors</button></form>
<section aria-labelledby="results-heading"><h1 id="results-heading" class="text-3xl font-bold">Energy assessors</h1><p class="mt-1 text-muted-foreground" role="status" data-count>${found(assessors.length)}</p>
<p data-empty class="mt-5 rounded-xl border border-border bg-card p-6"${assessors.length ? ' hidden' : ''}>No assessors match that search yet. Try a nearby town, or browse by county below.</p>
<ul class="mt-5 space-y-4">${each(assessors, card)}</ul></section></div>
<section class="mt-16"><p class="eyebrow text-primary">By county and town</p><h2 class="mt-2 text-3xl font-bold">Browse EPC assessors by area</h2>${each(['England', 'Wales', 'Scotland'], (n) => `<div class="mt-8"><h3 class="mb-3 text-xl font-bold">EPC assessors in ${n}</h3>${accordion(counties.filter((c) => c.nation === n))}</div>`)}</section></div>`,
});

export function category(c, { assessors }) {
  const list = assessors.filter((a) => a.services.includes(c.service));
  return layout({
    title: c.metaTitle, description: c.metaDescription, path: c.path,
    body: `<div class="container-page py-8 md:py-12">${crumbs([['Home', ''], ['EPC assessors', '/epc-assessors']], c.title)}
<section class="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center"><div>${icon(c.service, 'size-9 text-primary')}<h1 class="mt-4 text-4xl font-extrabold leading-[1.1] sm:text-5xl">${c.title}</h1><p class="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">${c.introduction}</p></div>
<div class="rounded-xl border border-border bg-secondary p-6"><h2 class="text-xl font-bold">Looking for someone near you?</h2><p class="mt-2 text-sm leading-relaxed text-secondary-foreground">Search this category by your town or postcode to narrow down the listings.</p><a href="/epc-assessors?service=${c.service}" class="btn mt-5 w-full px-5">${icon('search')} Search by area</a></div></section>
<section aria-labelledby="category-results" class="mt-12"><div class="flex flex-wrap items-end justify-between gap-2"><h2 id="category-results" class="text-2xl font-bold">${c.title} directory</h2><p class="text-muted-foreground">${found(list.length)}</p></div>${list.length ? `<ul class="mt-5 grid gap-4 xl:grid-cols-2">${each(list, card)}</ul>` : '<p class="mt-5 rounded-xl border border-border bg-card p-6">No assessors are listed here yet. Get an instant quote and we\'ll pass your request on.</p>'}</section>
<section class="mt-12 border-t border-border pt-8"><h2 class="text-xl font-bold">Browse another service</h2><ul class="mt-4 flex flex-wrap gap-2">${each(CATEGORIES.filter((x) => x !== c), (x) => `<li><a href="${x.path}" class="chip group gap-2">${x.title} ${icon('arrowRight', 'size-3.5 transition-transform group-hover:translate-x-0.5')}</a></li>`)}</ul></section></div>`,
  });
}

export function county(c) {
  const path = `/epc-assessors/${c.slug}`, more = c.towns.length - 4;
  return layout({
    title: `EPC Assessors in ${c.name} | Local Energy Assessors`, path,
    description: `Find a local EPC assessor in ${c.name}. Domestic EPCs, commercial EPCs and retrofit assessments in ${c.towns.slice(0, 4).map((t) => t.name).join(', ')} and ${more > 0 ? `${more} more ${more === 1 ? 'town' : 'towns'}` : 'nearby'}.`,
    ld: [crumbLd([['Home', ''], ['EPC assessors', '/epc-assessors'], [c.name, path]])],
    body: `<div class="container-page py-8 md:py-12">${crumbs([['Home', ''], ['EPC assessors', '/epc-assessors']], c.name)}
<h1 class="mt-4 text-4xl font-extrabold sm:text-5xl">EPC Assessors in ${h(c.name)}</h1><p class="mt-4 max-w-2xl text-lg text-muted-foreground">Find a local energy assessor in ${h(c.name)} for a domestic EPC, commercial EPC or retrofit assessment. Choose your town below, or check your EPC and get a price straight away.</p>
<a href="/instant-quote${qs({ county: c.name })}" class="btn mt-6">Get an instant quote in ${h(c.name)}</a>
<section class="mt-12"><h2 class="flex items-baseline gap-3 text-2xl font-bold">Towns in ${h(c.name)} <span class="text-sm font-normal text-muted-foreground">${c.towns.length}</span></h2><ul class="mt-5 flex flex-wrap gap-2">${each(c.towns, (t) => `<li><a class="chip" href="${path}/${t.slug}">EPC assessors in ${h(t.name)}</a></li>`)}</ul></section>
<section class="mt-14 max-w-3xl"><h2 class="mb-5 text-2xl font-bold">EPCs in ${h(c.name)}: common questions</h2>${faqList(faqs(c.name))}</section></div>`,
  });
}

export function town(c, t) {
  const base = `/epc-assessors/${c.slug}`, path = `${base}/${t.slug}`, T = h(t.name), C = h(c.name), qa = faqs(t.name), near = c.towns.filter((x) => x !== t);
  const service = (title, p) => `<section><h2 class="text-xl font-bold">${title} in ${T}</h2><p class="mt-2 leading-relaxed text-muted-foreground">${p}</p></section>`;
  return layout({
    title: `EPC Assessors in ${t.name}, ${c.name} | Instant EPC Quote`, path, scripts: ['quote'],
    description: `Need an EPC in ${t.name}? Check your current EPC rating and get an instant quote from a local, accredited energy assessor covering ${t.name}, ${c.name}.`,
    ld: [crumbLd([['Home', ''], ['EPC assessors', '/epc-assessors'], [c.name, base], [t.name, path]]), faqLd(qa)],
    body: `<div class="container-page py-8 md:py-12">${crumbs([['Home', ''], ['EPC assessors', '/epc-assessors'], [c.name, base]], t.name)}
<div class="mt-4 grid gap-10 md:grid-cols-[1.1fr_1fr] md:items-start"><div><h1 class="text-4xl font-extrabold leading-[1.1] sm:text-5xl">EPC Assessors in ${T}, ${C}</h1><p class="mt-4 text-lg leading-relaxed text-muted-foreground">Need an Energy Performance Certificate in ${T}? Check your property's current EPC rating, see an estimated price and request a local, accredited energy assessor covering ${T} and the rest of ${C}.</p>
<div class="mt-8 space-y-6">${service('Domestic EPCs', `A domestic energy assessor visits your house, flat or bungalow in ${T}, records how it is built, insulated and heated, and lodges your EPC on the official register. You need one before you sell or let a home.`)}${service('Commercial EPCs', `Shops, offices, industrial units and other business premises in ${T} need a non-domestic EPC from a commercial energy assessor when they are sold or let.`)}${service('Retrofit assessments', 'A retrofit assessor carries out a whole-house assessment to plan energy improvements such as insulation and heating upgrades, which is often needed for funded energy-efficiency schemes.')}</div></div>
<div class="md:sticky md:top-32">${quoteWidget({ town: t.name, county: c.name })}</div></div>
<section class="mt-14 rounded-xl border border-border bg-secondary p-6"><h2 class="text-xl font-bold">Are you an EPC assessor covering ${T}?</h2><p class="mt-2 text-secondary-foreground">We are building our list of accredited assessors in ${C}. Apply to be listed and receive quote requests from ${T}.</p><a href="/for-assessors" class="link mt-3 inline-block">Apply to be listed →</a></section>
<section class="mt-14 max-w-3xl"><h2 class="mb-5 text-2xl font-bold">EPCs in ${T}: common questions</h2>${faqList(qa)}</section>
${near.length ? `<section class="mt-14"><h2 class="text-2xl font-bold">EPC assessors near ${T}</h2><ul class="mt-5 flex flex-wrap gap-2">${each(near, (x) => `<li><a class="chip" href="${base}/${x.slug}">${h(x.name)}</a></li>`)}</ul></section>` : ''}</div>`,
  });
}

export const profile = (a) => layout({
  title: `${a.name} | EPC Assessor in ${a.town}`, path: `/assessors/${a.slug}`, noindex: a.example,
  description: a.example ? `Example listing on EPC Assessors: ${a.town}, ${a.county}.` : `${a.name} is an accredited energy assessor in ${a.town}, ${a.county}. ${a.summary}`,
  body: `<div class="container-page max-w-3xl py-8 md:py-12"><a href="/epc-assessors" class="inline-flex items-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground">${icon('arrowLeft')} All assessors</a>
<div class="mt-5 rounded-xl border border-border bg-card p-5 shadow-card sm:p-8"><div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5"><img src="${a.photo}" alt="${h(a.name)}" width="320" height="320" class="size-24 rounded-lg border border-border object-cover sm:size-32"><div class="min-w-0 space-y-2"><h1 class="text-3xl font-extrabold sm:text-4xl">${h(a.name)}</h1><p class="flex items-center gap-1 text-muted-foreground">${icon('pin')} ${h(a.town)}, ${h(a.county)}</p>${stars(a)}</div></div>${a.example ? '<p class="eyebrow mt-5 text-[0.6875rem] text-muted-foreground">Example listing</p>' : ''}
<dl class="mt-5 grid gap-5 border-t border-border pt-5 sm:grid-cols-2"><div><dt class="eyebrow text-muted-foreground">Services</dt><dd class="mt-2">${serviceTags(a)}</dd></div><div><dt class="eyebrow text-muted-foreground">Accreditation scheme</dt><dd class="mt-2 flex items-center gap-1.5 font-semibold">${icon('shield', 'size-4 text-primary')} ${h(a.scheme)}</dd></div></dl>
<h2 class="mt-6 text-xl font-bold">About</h2><p class="mt-2 leading-relaxed text-muted-foreground">${h(a.summary)}</p><a href="${contactUrl(a)}" class="btn mt-6">${icon('message')} Contact ${h(a.name.split(' ')[0])}</a></div></div>`,
});

export function about() {
  const qa = faqs(), p = 'mt-3 leading-relaxed text-muted-foreground';
  return layout({
    title: 'What Is an EPC? Energy Performance Certificates Explained', path: '/about-epcs', ld: [faqLd(qa)],
    description: 'A plain guide to Energy Performance Certificates: what an EPC is, when you need one, how long it lasts, what the A to G ratings mean and who can produce one.',
    body: `<div class="container-page py-10 md:py-14"><div class="grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-start"><div><h1 class="text-4xl font-extrabold sm:text-5xl">About EPCs</h1><p class="mt-4 text-lg leading-relaxed text-muted-foreground">An Energy Performance Certificate (EPC) rates how energy efficient a building is, from A (most efficient) to G (least efficient), and lists recommended improvements such as insulation, heating upgrades and solar panels.</p>
<h2 class="mt-10 text-2xl font-bold">When you need an EPC</h2><p class="${p}">You need a valid EPC whenever a property is built, sold or rented. Each certificate is valid for 10 years. Landlords in England and Wales normally need a rating of E or better before letting a home.</p>
<h2 class="mt-10 text-2xl font-bold">Domestic, commercial and retrofit assessors</h2><p class="${p}">Domestic energy assessors produce EPCs for houses, flats and bungalows. Commercial energy assessors produce non-domestic EPCs for shops, offices, industrial units and other business premises. Retrofit assessors carry out whole-house assessments to plan energy improvements, which are often needed for funded energy-efficiency schemes.</p>
<div class="mt-8 flex flex-wrap gap-3"><a href="/instant-quote" class="btn">Check my EPC and get a quote</a><a href="/epc-assessors" class="inline-flex h-12 items-center rounded-md border border-foreground px-6 font-semibold hover:bg-secondary">Find an assessor</a></div></div>
<div class="rounded-xl border border-border bg-card p-6 shadow-card"><p class="mb-4 text-sm font-semibold">Energy efficiency rating</p>${epcBands()}</div></div>
<section class="mt-14 max-w-3xl"><h2 class="mb-5 text-2xl font-bold">Common questions</h2>${faqList(qa)}</section></div>`,
  });
}

export function forAssessors({ counties }) {
  const towns = counties.reduce((n, c) => n + c.towns.length, 0);
  const opt = ' <span class="font-normal text-muted-foreground">(optional)</span>';
  const wrap = (name, label, control) => `<div><label for="af-${name}" class="mb-1.5 block text-sm font-semibold">${label}</label>${control}<p class="error" id="af-${name}-error" data-error="${name}" hidden></p></div>`;
  const input = (name, label, attrs = '') => wrap(name, label, `<input id="af-${name}" name="${name}" ${attrs} aria-describedby="af-${name}-error" class="field h-11">`);
  const area = (name, label, attrs) => wrap(name, label, `<textarea id="af-${name}" name="${name}" ${attrs} aria-describedby="af-${name}-error" class="field py-2"></textarea>`);
  return layout({
    title: 'Energy Assessors: Get Listed on EPC Assessors', path: '/for-assessors', scripts: ['apply'],
    description: 'Accredited domestic, commercial and retrofit energy assessors can apply to be listed on EPC Assessors and receive quote requests from their local area.',
    body: `<div class="container-page grid gap-10 py-10 md:grid-cols-[1fr_1.2fr] md:items-start md:py-14"><div><h1 class="text-4xl font-extrabold leading-[1.1] sm:text-5xl">Get listed as an EPC assessor</h1><p class="mt-4 text-lg leading-relaxed text-muted-foreground">EPC Assessors has a page for every one of ${towns} towns across ${counties.length} counties. Tell us where you work and which assessments you carry out, and we'll be in touch about listing you in your area.</p>
<ul class="mt-8 space-y-3 text-muted-foreground">${each(['For accredited domestic, commercial and retrofit assessors.', 'Choose the towns and postcodes you want to cover.', 'Have your accreditation scheme and number to hand.'], (x) => `<li class="border-l-2 border-primary pl-4">${x}</li>`)}</ul></div>
<form data-apply method="post" novalidate class="space-y-4 rounded-xl border border-border bg-card p-5 shadow-card sm:p-7"><h2 class="text-xl font-bold">Apply to be listed</h2>
<div class="grid gap-4 sm:grid-cols-2">${input('fullName', 'Full name', 'autocomplete="name" maxlength="100"')}${input('businessName', 'Business name' + opt, 'autocomplete="organization" maxlength="120"')}${input('email', 'Email', 'type="email" autocomplete="email" maxlength="200"')}${input('phone', 'Phone', 'type="tel" autocomplete="tel" maxlength="30"')}${wrap('accreditationScheme', 'Accreditation scheme', `<select id="af-accreditationScheme" name="accreditationScheme" aria-describedby="af-accreditationScheme-error" class="field h-11"><option value="">Choose a scheme</option>${each(SCHEMES, (s) => `<option>${s}</option>`)}</select>`)}${input('accreditationNumber', 'Accreditation number', 'maxlength="40"')}</div>
<fieldset><legend class="mb-2 text-sm font-semibold">Services you offer</legend><div class="flex flex-wrap gap-2">${each(OFFERED, (s) => `<button type="button" class="choice text-sm" aria-pressed="false" data-service="${s}">${s}</button>`)}</div><p class="error" data-error="services" hidden></p></fieldset>
${area('areasCovered', 'Towns or postcodes you cover', 'rows="2" maxlength="500" placeholder="e.g. Watford, St Albans, WD and AL postcodes"')}${area('message', 'Anything else?' + opt, 'rows="3" maxlength="1000"')}
<div class="hidden" aria-hidden="true"><label>Company website <input name="trap" tabindex="-1" autocomplete="off"></label></div>
<p class="error" data-error="form" role="alert" hidden></p><button class="btn w-full" disabled>Send application</button><noscript><p>Please turn on JavaScript to send this form.</p></noscript></form></div>`,
  });
}

export const notFound = () => layout({
  title: 'Page not found | EPC Assessors', description: 'This page could not be found.', path: '/404', noindex: true,
  body: `<div class="container-page py-24 text-center"><h1 class="text-7xl font-bold">404</h1><h2 class="mt-4 text-xl font-semibold">Page not found</h2><p class="mt-2 text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p><div class="mt-6 flex flex-wrap justify-center gap-3"><a href="/" class="btn">Go home</a><a href="/epc-assessors" class="btn-outline h-12 px-6">Browse all areas</a></div></div>`,
});
