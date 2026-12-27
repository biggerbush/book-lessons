import { validateApplication, escapeHtml as h } from '../shared.js';
import { icon } from '../ui.js';
import { post } from './post.js';
const form = document.querySelector('[data-apply]'), send = form.querySelector('button:not([type])');
send.disabled = false;
const chips = [...form.querySelectorAll('[data-service]')];
for (const b of chips) b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')));

function show(errors) {
  let first;
  for (const p of form.querySelectorAll('[data-error]')) {
    const key = p.dataset.error, msg = errors[key];
    p.textContent = msg ?? ''; p.hidden = !msg;
    const field = form.elements[key];
    field?.setAttribute('aria-invalid', String(!!msg));
    if (msg) first ??= field ?? (key === 'services' ? chips[0] : undefined);
  }
  first?.focus();
}
function clear(key) {
  const p = form.querySelector(`[data-error="${key}"]`);
  if (p) p.hidden = true;
  form.elements[key]?.removeAttribute('aria-invalid');
}
form.addEventListener('input', (e) => clear(e.target.name));
for (const b of chips) b.addEventListener('click', () => clear('services'));
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = { ...Object.fromEntries(new FormData(form)), services: chips.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.service) };
  const check = validateApplication(input);
  show(check.errors);
  if (!check.ok) return;
  send.disabled = true; send.textContent = 'Sending…';
  const r = await post('/api/apply', input);
  if (r.ok) {
    form.outerHTML = `<div class="rounded-xl border border-border bg-card p-8 text-center shadow-card" role="status" tabindex="-1" id="applied">${icon('circleCheck', 'mx-auto size-12 text-primary')}<h2 class="mt-4 text-2xl font-bold">Application received</h2><p class="mt-2 text-muted-foreground">Thanks, ${h(input.fullName.trim().split(' ')[0])}. We have your details.</p></div>`;
    document.getElementById('applied').focus();
    return;
  }
  send.disabled = false; send.textContent = 'Send application';
  show(r.errors ?? { form: "We couldn't send your application. Please try again." });
});
