/** Send a form as JSON. Resolves to {ok, errors?}; never throws. */
export async function post(url, body) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const out = await r.json();
    return { ok: r.ok && out.ok === true, errors: out.errors };
  } catch { return { ok: false }; }
}
