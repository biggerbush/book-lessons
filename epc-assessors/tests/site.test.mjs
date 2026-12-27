import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { toRecords } from '../src/worker.js';
import { normalisePostcode, matchesPlace, validateQuote, validateApplication, estimate } from '../src/shared.js';

const quote = { fullName: 'Test Person', email: 'test@example.com', phone: '01234 567890', postcode: 'wd171ab', service: 'domestic', propertyType: 'Bungalow', bedrooms: '3', reason: 'Selling' };
const post = (path, body, env = {}) => worker.fetch(new Request(`https://x.test${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env);

test('postcodes', () => {
  assert.equal(normalisePostcode(' wd171ab '), 'WD17 1AB');
  assert.equal(normalisePostcode('M1 1AE'), 'M1 1AE');
  assert.equal(normalisePostcode('EC1A 1BB'), 'EC1A 1BB');
  for (const bad of ['', 'WD17', 'hello', '12345', null]) assert.equal(normalisePostcode(bad), null);
});
test('place search does not confuse B1 with B13', () => {
  const a = { town: 'Birmingham', county: 'West Midlands', district: 'B1' };
  assert.ok(matchesPlace(a, 'b1') && matchesPlace(a, 'B1 1AA') && matchesPlace(a, 'birm') && matchesPlace(a, ''));
  assert.ok(!matchesPlace(a, 'B13 8AA') && !matchesPlace(a, 'Leeds'));
});
test('estimates match the original site', () => {
  assert.equal(estimate('domestic', '2'), 'around £65');
  assert.equal(estimate('domestic', '5+'), 'around £100');
  assert.equal(estimate('commercial'), 'from £150');
});
test('quote validation', () => {
  assert.ok(validateQuote(quote).ok);
  assert.ok(validateQuote({ ...quote, service: 'commercial', propertyType: 'Shop', bedrooms: '' }).ok);
  assert.deepEqual(Object.keys(validateQuote({}).errors).sort(), ['email', 'fullName', 'phone', 'postcode', 'reason', 'service']);
  assert.ok(validateQuote({ ...quote, service: 'toString' }).errors.service);
  assert.ok(validateQuote({ ...quote, message: 'x'.repeat(1001) }).errors.message);
});
test('application validation', () => {
  const a = { ...quote, accreditationScheme: 'Quidos', accreditationNumber: 'QU1234', services: ['Domestic EPCs'], areasCovered: 'WD' };
  assert.ok(validateApplication(a).ok);
  assert.ok(validateApplication({ ...a, services: ['nonsense'] }).errors.services);
});
test('api refuses bad input and hides bot submissions', async () => {
  assert.equal((await post('/api/quote', {})).status, 422);
  assert.equal((await post('/api/quote', null)).status, 400);
  assert.equal((await post('/api/quote', { ...quote, trap: 'x' })).status, 200); // never reaches the database
  assert.equal((await post('/api/nope', {})).status, 404);
  const form = await worker.fetch(new Request('https://x.test/api/quote', { method: 'POST', body: 'a=b' }), {});
  assert.equal(form.status, 415);
  assert.equal((await post('/api/quote', quote)).status, 500); // no database: must not claim success
});
test('EPC rows become one current record per address', () => {
  const row = (addressLine1, registrationDate, currentEnergyEfficiencyBand) => ({ addressLine1, postTown: 'WATFORD', registrationDate, currentEnergyEfficiencyBand });
  const out = toRecords([row('10 High St', '2020-05-01', 'C'), row('2 High St', '2012-01-01', 'E'), row('10 High St', '2010-05-01', 'F'), row('', '2020-01-01', 'A'), {}], '2026-01-01');
  assert.deepEqual(out, [
    { address: '2 High St, WATFORD', rating: 'E', expiresOn: '2022-01-01', expired: true },
    { address: '10 High St, WATFORD', rating: 'C', expiresOn: '2030-05-01', expired: false },
  ]);
});
test('EPC lookup without a token, or in Scotland, is "unavailable"', async () => {
  const get = async (pc, env) => (await worker.fetch(new Request(`https://x.test/api/epc?kind=domestic&postcode=${pc}`), env)).json();
  assert.equal((await get('WD171AB', {})).status, 'unavailable');
  assert.equal((await get('EH11AA', { EPC_API_TOKEN: 'x' })).status, 'unavailable');
});
