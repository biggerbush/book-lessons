// Handles /api/*. Every other address is a ready-made page from dist/.
import { validateQuote, validateApplication, normalisePostcode, estimate } from './shared.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (pathname === '/api/epc' && request.method === 'GET') return json(await lookup(searchParams, env));
      if (pathname === '/api/quote' && request.method === 'POST') return await save(request, env, validateQuote, insertQuote);
      if (pathname === '/api/apply' && request.method === 'POST') return await save(request, env, validateApplication, insertApplication);
      return json({ ok: false }, 404);
    } catch (e) {
      console.error(pathname, e);
      return json({ ok: false }, 500);
    }
  },
};

// ---------- Forms ----------
const TABLES = [
  `CREATE TABLE IF NOT EXISTS quote_requests (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, full_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
    postcode TEXT NOT NULL, service TEXT NOT NULL, property_type TEXT NOT NULL, bedrooms TEXT, reason TEXT NOT NULL, estimate TEXT, town TEXT, county TEXT, assessor TEXT, address TEXT, current_rating TEXT, message TEXT, source_path TEXT)`,
  `CREATE TABLE IF NOT EXISTS assessor_applications (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, full_name TEXT NOT NULL, business_name TEXT, email TEXT NOT NULL, phone TEXT NOT NULL,
    accreditation_scheme TEXT NOT NULL, accreditation_number TEXT NOT NULL, services TEXT NOT NULL, areas_covered TEXT NOT NULL, message TEXT)`,
];
let tablesReady = false;

async function save(request, env, validate, insert) {
  // Requiring JSON also stops other websites from posting to us from a visitor's browser.
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ ok: false }, 415);
  const raw = await request.text();
  if (raw.length > 10_000) return json({ ok: false }, 413);
  let input;
  try { input = JSON.parse(raw); } catch { input = null; }
  if (!input || typeof input !== 'object') return json({ ok: false }, 400);
  if (input.trap) return json({ ok: true }); // hidden field that only bots fill in
  const { ok, errors, data } = validate(input);
  if (!ok) return json({ ok: false, errors }, 422);
  if (!tablesReady) { await env.DB.batch(TABLES.map((t) => env.DB.prepare(t))); tablesReady = true; }
  await insert(env.DB, data);
  return json({ ok: true });
}
const insertRow = (db, table, row) => {
  const keys = Object.keys(row);
  return db.prepare(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`).bind(...Object.values(row)).run();
};
const insertQuote = (db, d) => insertRow(db, 'quote_requests', {
  full_name: d.fullName, email: d.email, phone: d.phone, postcode: d.postcode, service: d.service, property_type: d.propertyType, bedrooms: d.bedrooms, reason: d.reason,
  estimate: estimate(d.service, d.bedrooms), town: d.town, county: d.county, assessor: d.assessor, address: d.address, current_rating: d.currentRating, message: d.message, source_path: d.sourcePath,
});
const insertApplication = (db, d) => insertRow(db, 'assessor_applications', {
  full_name: d.fullName, business_name: d.businessName, email: d.email, phone: d.phone, accreditation_scheme: d.accreditationScheme, accreditation_number: d.accreditationNumber,
  services: d.services.join(', '), areas_covered: d.areasCovered, message: d.message,
});

// ---------- EPC register ----------
// Needs the secret EPC_API_TOKEN. Without it, or if anything goes wrong, the quote tool carries on without a rating.
// TODO: the address and field names below have not been checked against the live government service. Check them once there is a token.
const EPC_API = 'https://api.get-energy-performance-data.communities.gov.uk/api';
// Scottish certificates are kept on a separate register, so "not found" here would be misleading.
const SCOTLAND = /^(AB|DD|DG|EH|FK|G|HS|IV|KA|KW|KY|ML|PA|PH|TD|ZE)\d/;

async function lookup(params, env) {
  const postcode = normalisePostcode(params.get('postcode'));
  const kind = params.get('kind') === 'commercial' ? 'non-domestic' : 'domestic';
  if (!postcode || !env.EPC_API_TOKEN || SCOTLAND.test(postcode)) return { status: 'unavailable' };
  try {
    const r = await fetch(`${env.EPC_API_URL ?? EPC_API}/${kind}/search?${new URLSearchParams({ postcode })}`, {
      headers: { Authorization: `Bearer ${env.EPC_API_TOKEN}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000),
    });
    const isJson = r.headers.get('Content-Type')?.includes('json');
    if (r.status === 404 && isJson) return { status: 'none' };
    if (!r.ok || !isJson) throw new Error(`EPC register answered ${r.status}`);
    const body = await r.json();
    if (!Array.isArray(body.data)) throw new Error('EPC register answer was not in the expected shape');
    const records = toRecords(body.data);
    if (body.data.length && !records.length) throw new Error('EPC register rows were not in the expected shape');
    return records.length ? { status: 'found', records } : { status: 'none' };
  } catch (e) {
    console.error('EPC lookup failed:', e);
    return { status: 'unavailable' };
  }
}

/** Keep only the newest certificate for each address, sorted by address. */
export function toRecords(rows, today = new Date().toISOString().slice(0, 10)) {
  const newest = new Map();
  for (const r of rows) {
    const address = [r.addressLine1, r.addressLine2, r.addressLine3, r.addressLine4, r.postTown].filter(Boolean).join(', ');
    const registered = String(r.registrationDate ?? '').slice(0, 10);
    const rating = String(r.currentEnergyEfficiencyBand ?? '').toUpperCase();
    if (!r.addressLine1 || !/^\d{4}-\d\d-\d\d$/.test(registered) || !/^[A-G]/.test(rating)) continue;
    const key = address.toLowerCase();
    if (newest.has(key) && newest.get(key).registered >= registered) continue;
    const expiresOn = `${Number(registered.slice(0, 4)) + 10}${registered.slice(4)}`; // valid for 10 years
    newest.set(key, { address, rating: rating[0], registered, expiresOn, expired: expiresOn < today });
  }
  return [...newest.values()].map(({ registered, ...r }) => r).sort((a, b) => a.address.localeCompare(b.address, 'en', { numeric: true }));
}
