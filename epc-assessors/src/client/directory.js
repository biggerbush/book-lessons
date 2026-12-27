import { matchesPlace, SERVICES } from '../shared.js';
const form = document.querySelector('[data-directory]');
const cards = [...document.querySelectorAll('[data-assessor]')].map((el) => ({ el, a: JSON.parse(el.dataset.assessor) }));
function apply() {
  const q = new URLSearchParams(location.search);
  const service = Object.hasOwn(SERVICES, q.get('service') ?? '') ? q.get('service') : '';
  const place = (q.get('place') ?? '').trim().slice(0, 80);
  form.service.value = service;
  form.place.value = place;
  let n = 0;
  for (const { el, a } of cards) {
    const show = (!service || a.services.includes(service)) && matchesPlace(a, place);
    el.hidden = !show;
    n += show;
  }
  document.querySelector('[data-count]').textContent = `${n} ${n === 1 ? 'assessor' : 'assessors'} found`;
  document.querySelector('[data-empty]').hidden = n > 0;
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = new URLSearchParams();
  if (form.service.value) q.set('service', form.service.value);
  if (form.place.value.trim()) q.set('place', form.place.value.trim());
  history.pushState(null, '', location.pathname + (q.size ? `?${q}` : ''));
  apply();
});
addEventListener('popstate', apply);
apply();
