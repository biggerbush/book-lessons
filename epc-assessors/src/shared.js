// Used by the page builder, the browser code and the Worker, so all three always agree.

export const SERVICES = { domestic: 'Domestic EPC', commercial: 'Commercial EPC', retrofit: 'Retrofit assessment' };
export const OFFERED = ['Domestic EPCs', 'Commercial EPCs', 'Retrofit assessments'];
export const SCHEMES = ['Elmhurst Energy', 'Stroma Certification', 'Quidos', 'ECMK', 'Sterling Accreditation', 'Other'];

// ---- Prices shown in the instant quote (pounds) ----
export const BEDROOM_PRICES = { Studio: 60, 1: 60, 2: 65, 3: 75, 4: 85, '5+': 100 };
export const COMMERCIAL_FROM = 150;

export const BEDROOMS = ['Studio', '1', '2', '3', '4', '5+'];
export const REASONS = ['Selling', 'Letting', 'Improving energy efficiency', 'Other'];
export const PROPERTY_TYPES = {
  domestic: ['Detached house', 'Semi-detached house', 'Terraced house', 'Flat or maisonette', 'Bungalow'],
  commercial: ['Shop', 'Office', 'Industrial unit', 'Restaurant, café or pub', 'Other premises'],
};

export const estimate = (kind, bedrooms) =>
  kind === 'commercial' ? `from £${COMMERCIAL_FROM}` : `around £${BEDROOM_PRICES[bedrooms] ?? BEDROOM_PRICES[3]}`;

export const slugify = (s) =>
  s.toLowerCase().replace(/['’]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/;
/** "wd171ab" -> "WD17 1AB", or null when it is not a full UK postcode. */
export function normalisePostcode(value) {
  const p = String(value ?? '').toUpperCase().replace(/\s+/g, '');
  return POSTCODE.test(p) ? `${p.slice(0, -3)} ${p.slice(-3)}` : null;
}
export const POSTCODE_ERROR = 'Enter a full UK postcode, such as WD17 1AB';

/** Does an assessor match a town, county or postcode search? */
export function matchesPlace(assessor, place) {
  const q = String(place ?? '').trim().toLowerCase();
  if (!q) return true;
  const compact = q.replace(/\s+/g, '').toUpperCase();
  const full = normalisePostcode(q);
  const outward = full ? full.split(' ')[0] : compact;
  return assessor.town.toLowerCase().includes(q) || assessor.county.toLowerCase().includes(q) || outward === assessor.district;
}

const text = (v) => (typeof v === 'string' ? v.trim() : '');
function checker(input) {
  const errors = {}, data = {};
  return {
    errors, data,
    need(key, min, max, message) {
      const v = text(input[key]);
      if (v.length < min) errors[key] = message;
      else if (v.length > max) errors[key] = `Use ${max} characters or fewer`;
      data[key] = v;
    },
    optional(key, max) {
      const v = text(input[key]);
      if (v.length > max) errors[key] = `Use ${max} characters or fewer`;
      data[key] = v || null;
    },
  };
}
function contact(c) {
  c.need('fullName', 2, 100, 'Enter your name');
  c.need('email', 1, 200, 'Enter a valid email address');
  if (!c.errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(c.data.email)) c.errors.email = 'Enter a valid email address';
  c.need('phone', 7, 30, 'Enter a phone number');
  if (!c.errors.phone && !/^[0-9+() -]+$/.test(c.data.phone)) c.errors.phone = 'Enter a valid phone number';
}

export function validateQuote(input) {
  const c = checker(input);
  contact(c);
  const { errors, data } = c;
  data.postcode = normalisePostcode(input.postcode);
  if (!data.postcode) errors.postcode = POSTCODE_ERROR;
  data.service = input.service;
  if (!Object.hasOwn(PROPERTY_TYPES, String(input.service))) errors.service = 'Choose a property type';
  else {
    data.propertyType = input.propertyType;
    if (!PROPERTY_TYPES[input.service].includes(input.propertyType)) errors.propertyType = 'Choose a property type';
  }
  data.bedrooms = null;
  if (input.service === 'domestic') {
    if (BEDROOMS.includes(input.bedrooms)) data.bedrooms = input.bedrooms;
    else errors.bedrooms = 'Choose the number of bedrooms';
  }
  data.reason = input.reason;
  if (!REASONS.includes(input.reason)) errors.reason = 'Choose a reason';
  c.optional('town', 80); c.optional('county', 80); c.optional('assessor', 80);
  c.optional('address', 300); c.optional('currentRating', 2); c.optional('message', 1000); c.optional('sourcePath', 300);
  return { ok: !Object.keys(errors).length, errors, data };
}

export function validateApplication(input) {
  const c = checker(input);
  contact(c);
  c.optional('businessName', 120);
  c.need('accreditationScheme', 2, 80, 'Choose your accreditation scheme');
  c.need('accreditationNumber', 3, 40, 'Enter your accreditation number');
  const services = Array.isArray(input.services) ? OFFERED.filter((s) => input.services.includes(s)) : [];
  if (!services.length) c.errors.services = 'Choose at least one service';
  c.data.services = services;
  c.need('areasCovered', 2, 500, 'Tell us the towns or postcodes you cover');
  c.optional('message', 1000);
  return { ok: !Object.keys(c.errors).length, errors: c.errors, data: c.data };
}
