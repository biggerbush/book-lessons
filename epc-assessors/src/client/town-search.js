import { escapeHtml as h } from '../shared.js';
const root = document.querySelector('[data-town-search]');
const input = root.querySelector('input'), results = root.querySelector('[data-results]');
let towns;
const load = () => (towns ??= fetch('/assets/towns.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((cs) => cs.flatMap(([county, cs, ts]) => ts.map(([town, slug]) => ({ county, town, url: `/epc-assessors/${cs}/${slug}` }))))
  .catch((e) => { towns = undefined; throw e; }));
input.addEventListener('focus', () => load().catch(() => {}));
input.addEventListener('input', async () => {
  const q = input.value.trim().toLowerCase();
  if (q.length < 2) { results.innerHTML = ''; return; }
  let all;
  try { all = await load(); } catch { return; }
  if (q !== input.value.trim().toLowerCase()) return; // typed on since
  const starts = all.filter((t) => t.town.toLowerCase().startsWith(q));
  const contains = all.filter((t) => t.town.toLowerCase().includes(q) && !starts.includes(t));
  const list = [...starts, ...contains].slice(0, 8);
  results.innerHTML = `<ul class="mt-2 divide-y divide-border rounded-xl border border-border bg-card" aria-label="Matching towns">${
    list.map((t) => `<li><a href="${t.url}" class="flex items-baseline justify-between gap-3 px-4 py-3 hover:bg-secondary"><span class="font-medium">EPC assessors in ${h(t.town)}</span><span class="shrink-0 text-sm text-muted-foreground">${h(t.county)}</span></a></li>`).join('')
    || '<li class="px-4 py-3 text-sm text-muted-foreground">No town found. Try a nearby town or browse the counties below.</li>'}</ul>`;
});
