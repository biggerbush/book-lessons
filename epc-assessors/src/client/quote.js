// The five-step instant quote: type -> find -> certificate -> details -> done.
import { PROPERTY_TYPES, BEDROOMS, REASONS, POSTCODE_ERROR, estimate, normalisePostcode, validateQuote, escapeHtml as h } from '../shared.js';
import { icon, epcBands, ratingBadge } from '../ui.js';
import { post } from './post.js';

const STEPS = [['type', 'Property type'], ['find', 'Find property'], ['certificate', 'Certificate'], ['details', 'Your details'], ['done', 'Confirmation']];
const BACK = { find: 'type', certificate: 'find', details: 'certificate' };
const KINDS = [['domestic', 'Domestic', 'House, flat, bungalow, maisonette'], ['commercial', 'Commercial', 'Office, shop, pub, warehouse']];
const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function mount(root) {
  const q = new URLSearchParams(location.search);
  const kind = KINDS.some(([k]) => k === q.get('type')) ? q.get('type') : null;
  const s = {
    step: kind ? 'find' : 'type', kind, postcode: '', records: [], record: null, lookup: null, busy: false, errors: {},
    town: root.dataset.town || (q.get('town') ?? '').slice(0, 80), county: root.dataset.county || (q.get('county') ?? '').slice(0, 80), assessor: (q.get('assessor') ?? '').slice(0, 80),
    propertyType: '', bedrooms: '', reason: '', fullName: '', email: '', phone: '', message: '', trap: '',
  };
  const err = (k) => (s.errors[k] ? `<p class="error" id="iq-${k}-error">${h(s.errors[k])}</p>` : '');
  const invalid = (k) => (s.errors[k] ? ` aria-invalid="true" aria-describedby="iq-${k}-error"` : '');
  const title = (t) => `<h2 class="text-2xl font-bold" tabindex="-1" data-title>${t}</h2>`;
  const choices = (key, label, list) => `<fieldset><legend class="mb-2 font-semibold">${label}</legend><div class="flex flex-wrap gap-2">${list.map((v) => `<button type="button" class="choice${key === 'bedrooms' ? ' min-w-12 text-center' : ''}" data-set="${key}" data-value="${h(v)}" aria-pressed="${s[key] === v}">${h(v)}</button>`).join('')}</div>${err(key)}</fieldset>`;
  const input = (key, label, attrs) => `<div><label for="iq-${key}" class="mb-1.5 block font-semibold">${label}</label><input id="iq-${key}" name="${key}" value="${h(s[key])}" ${attrs}${invalid(key)} class="field h-12 text-base">${err(key)}</div>`;

  const views = {
    type: () => `${title('What type of property?')}<p class="mt-1 text-muted-foreground">Select the type of property${s.town ? ` in ${h(s.town)}` : ''} you need an EPC for.</p><div class="mt-5 grid gap-3 sm:grid-cols-2">${KINDS.map(([k, l, t]) => `<button type="button" data-kind="${k}" aria-pressed="${s.kind === k}" class="group flex flex-col items-center rounded-xl border-2 px-4 py-7 text-center transition-colors hover:border-primary hover:bg-secondary ${s.kind === k ? 'border-primary bg-secondary' : 'border-border'}"><span class="flex size-14 items-center justify-center rounded-full bg-muted text-primary group-hover:bg-card">${icon(k, 'size-7')}</span><span class="mt-4 font-display text-lg font-bold">${l}</span><span class="mt-1 text-sm text-muted-foreground">${t}</span></button>`).join('')}</div>`,

    find: () => `<form data-form="find" novalidate>${title('Find your property')}<p class="mt-1 text-muted-foreground">Enter the postcode and we'll look for its current EPC.</p><label for="iq-postcode" class="mb-2 mt-5 block font-semibold">Property postcode</label><div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"><input id="iq-postcode" name="postcode" value="${h(s.postcode)}" placeholder="e.g. WD17 1AB" autocomplete="postal-code" maxlength="10"${invalid('postcode')} class="field h-12 text-base uppercase placeholder:normal-case"><button class="btn px-5"${s.busy ? ' disabled' : ''}>${s.busy ? `${icon('loader', 'size-4 animate-spin')} Searching…` : `${icon('search')} Find property`}</button></div>${err('postcode')}</form>${s.records.length ? `<div class="mt-5"><p class="mb-2 font-semibold" tabindex="-1" data-list>Select your address</p><ul class="max-h-72 space-y-2 overflow-y-auto p-0.5">${s.records.map((r, i) => `<li><button type="button" data-record="${i}" class="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-input p-3 text-left transition-colors hover:border-primary hover:bg-secondary">${ratingBadge(r.rating)}<span class="min-w-0 font-semibold">${h(r.address)}</span>${icon('arrowRight', 'size-4 text-muted-foreground')}</button></li>`).join('')}</ul><button type="button" data-unlisted class="link mt-3">My property isn't listed</button></div>` : ''}`,

    certificate: () => {
      const r = s.record;
      const top = r
        ? `<div class="grid gap-5 rounded-lg bg-secondary p-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">${epcBands(r.rating, 'hidden sm:block')}<div><p class="eyebrow text-muted-foreground">Current EPC rating</p><div class="mt-2 flex items-center gap-3">${ratingBadge(r.rating, 'size-12 text-2xl')}<p class="min-w-0 font-semibold">${h(r.address)}</p></div>${r.expiresOn ? `<p class="mt-3${r.expired ? ' font-semibold text-destructive' : ''}">${r.expired ? `This certificate expired on ${longDate(r.expiresOn)}. You need a new EPC to sell or let.` : `Valid until ${longDate(r.expiresOn)}.`}</p>` : ''}</div></div>`
        : `<p class="rounded-lg bg-secondary p-4">${s.lookup === 'unavailable' ? "We couldn't check the EPC register just now." : s.lookup === 'unlisted' ? "No problem if your property isn't on the list." : `We couldn't find an EPC on the register for ${h(s.postcode)}.`} Tell us about the property and we'll price a new one.</p>`;
      return `<form data-form="certificate" novalidate class="space-y-5">${top}${title('About the property')}${choices('propertyType', 'Property type', PROPERTY_TYPES[s.kind])}${s.kind === 'domestic' ? choices('bedrooms', 'Bedrooms', BEDROOMS) : ''}${choices('reason', 'Why do you need it?', REASONS)}<button class="btn w-full">See my quote ${icon('arrowRight')}</button></form>`;
    },

    details: () => `<form data-form="details" novalidate class="space-y-4"><div class="rounded-lg bg-gold p-5 text-gold-foreground"><p class="eyebrow">Your estimated price</p><p class="mt-1 font-display text-4xl font-extrabold" data-estimate>${estimate(s.kind, s.bedrooms)}</p><p class="mt-1">An estimate for a ${s.kind} EPC in ${h(s.postcode)}. The assessor confirms the final price.</p></div>${title('Your details')}${input('fullName', 'Full name', 'autocomplete="name" maxlength="100"')}<div class="grid gap-4 sm:grid-cols-2">${input('email', 'Email', 'type="email" autocomplete="email" maxlength="200"')}${input('phone', 'Phone', 'type="tel" autocomplete="tel" maxlength="30"')}</div><div><label for="iq-message" class="mb-1.5 block font-semibold">Anything the assessor should know? <span class="font-normal text-muted-foreground">(optional)</span></label><textarea id="iq-message" name="message" rows="3" maxlength="1000" class="field py-2 text-base">${h(s.message)}</textarea></div><div class="hidden" aria-hidden="true"><label>Company website <input name="trap" tabindex="-1" autocomplete="off" value="${h(s.trap)}"></label></div><div role="alert">${err('form')}</div><button class="btn w-full"${s.busy ? ' disabled' : ''}>${s.busy ? `${icon('loader', 'size-4 animate-spin')} Sending…` : 'Request this quote'}</button></form>`,

    done: () => `<div class="py-6 text-center">${icon('circleCheck', 'mx-auto size-12 text-primary')}<h2 class="mt-4 text-2xl font-bold" tabindex="-1" data-title>Quote request received</h2><p class="mx-auto mt-2 max-w-sm text-muted-foreground">Thanks, ${h(s.fullName.trim().split(' ')[0])}. We have your details for ${h(s.postcode)} and your estimate of ${estimate(s.kind, s.bedrooms)}.</p></div>`,
  };

  const progress = () => {
    const at = STEPS.findIndex(([id]) => id === s.step);
    return `<ol class="flex items-start justify-between gap-1 rounded-t-xl bg-ink px-4 py-5 text-ink-foreground sm:px-7" aria-label="Progress">${STEPS.map(([, label], i) => `<li${i === at ? ' aria-current="step"' : ''} class="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center"><span class="flex size-8 items-center justify-center rounded-full border text-sm font-bold ${i < at ? 'border-lime bg-lime text-ink' : i === at ? 'border-gold bg-gold text-gold-foreground' : 'border-ink-foreground/35 opacity-70'}">${i < at ? icon('check') : i + 1}</span><span class="text-xs leading-tight ${i === at ? 'font-semibold' : 'hidden opacity-70 sm:block'}">${label}</span></li>`).join('')}</ol>`;
  };
  /** focus: a selector to move to after drawing, so keyboard and screen-reader users keep their place. */
  function draw(focus) {
    root.innerHTML = `${progress()}<div class="p-5 sm:p-7">${views[s.step]()}${BACK[s.step] ? `<button type="button" data-back class="mt-6 inline-flex items-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground">${icon('arrowLeft')} Back</button>` : ''}</div>`;
    if (focus) root.querySelector(focus)?.focus({ preventScroll: focus !== '[data-title]' });
  }
  const go = (step) => { s.step = step; s.errors = {}; draw('[data-title]'); };
  function fail(errors) {
    s.errors = errors;
    const key = Object.keys(errors)[0];
    draw(`[name="${key}"], [data-set="${key}"]`);
  }

  root.addEventListener('input', (e) => {
    const k = e.target.name;
    if (!k) return;
    s[k] = e.target.value;
    if (k === 'postcode') s.record = null;
    if (s.errors[k]) { // being corrected, so stop showing the error
      delete s.errors[k];
      e.target.removeAttribute('aria-invalid');
      root.querySelector(`#iq-${k}-error`)?.remove();
    }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.kind) {
      if (d.kind !== s.kind) Object.assign(s, { kind: d.kind, propertyType: '', bedrooms: '', records: [], record: null });
      go('find');
    } else if (d.set) {
      s[d.set] = d.value;
      delete s.errors[d.set];
      draw(`[data-set="${d.set}"][aria-pressed="true"]`);
    } else if (d.record) { s.record = s.records[d.record]; go('certificate'); }
    else if ('unlisted' in d) { s.record = null; s.lookup = 'unlisted'; go('certificate'); }
    else if ('back' in d) go(BACK[s.step]);
  });

  const submit = {
    async find() {
      const postcode = normalisePostcode(s.postcode);
      if (!postcode) return fail({ postcode: POSTCODE_ERROR });
      Object.assign(s, { postcode, record: null, records: [], errors: {}, busy: true });
      draw();
      let result;
      try {
        const r = await fetch(`/api/epc?${new URLSearchParams({ postcode, kind: s.kind })}`);
        result = r.ok ? await r.json() : { status: 'unavailable' };
      } catch { result = { status: 'unavailable' }; }
      s.busy = false;
      if (s.step !== 'find') return; // went back while it was searching
      s.lookup = result.status;
      if (result.status === 'found') { s.records = result.records; draw('[data-list]'); } else go('certificate');
    },
    certificate() {
      const errors = {};
      if (!s.propertyType) errors.propertyType = 'Choose a property type';
      if (s.kind === 'domestic' && !s.bedrooms) errors.bedrooms = 'Choose the number of bedrooms';
      if (!s.reason) errors.reason = 'Choose a reason';
      if (Object.keys(errors).length) fail(errors); else go('details');
    },
    async details() {
      const body = {
        fullName: s.fullName, email: s.email, phone: s.phone, message: s.message, trap: s.trap, postcode: s.postcode, service: s.kind, propertyType: s.propertyType,
        bedrooms: s.bedrooms, reason: s.reason, town: s.town, county: s.county, assessor: s.assessor, address: s.record?.address, currentRating: s.record?.rating,
        sourcePath: (location.pathname + location.search).slice(0, 300),
      };
      const check = validateQuote(body);
      if (!check.ok) return fail(check.errors);
      s.errors = {}; s.busy = true; draw();
      const r = await post('/api/quote', body);
      s.busy = false;
      if (r.ok) go('done');
      else fail(r.errors ?? { form: "We couldn't send your request. Please try again." });
    },
  };
  root.addEventListener('submit', (e) => { e.preventDefault(); if (!s.busy) submit[e.target.dataset.form]?.(); });
  draw();
}
document.querySelectorAll('[data-quote]').forEach(mount);
