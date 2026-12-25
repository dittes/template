// Keeps what people type in their own browser, never anywhere else. By default for this tab only (sessionStorage, survives a reload),
// after ticking the box on this device (localStorage). The privacy page describes exactly this, change both together.
const KEEP = 'tc:keep'; const ME = 'tc:me';
const area = (k) => { try { return k ? window.localStorage : window.sessionStorage; } catch { return null; } };
const get = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } }; const set = (s, k, v) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* storage is full or switched off */ } };
const keys = (s) => { try { return Object.keys(s).filter((k) => k.startsWith('tc:')); } catch { return []; } };
export const kept = () => get(area(true), KEEP) === true;
export function keep(on) { const a = area(!on); const b = area(on); for (const k of keys(a)) { if (k !== KEEP) { const v = get(a, k); if (v) set(b, k, v); } try { a.removeItem(k); } catch { /* nothing to remove */ } } if (on) set(b, KEEP, true); }
export function wipe() { for (const s of [area(true), area(false)]) for (const k of keys(s)) try { s.removeItem(k); } catch { /* nothing to remove */ } }

// Company details that business forms share. Private letters neither read nor write them.
const SAME = { company: ['Your company', 'Deine Firma'], street: ['Your street', 'Deine Straße'], city: ['Your city', 'Dein Ort'], address: ['Your address', 'Deine Adresse', 'Deine Anschrift'], email: ['Your email', 'Deine E-Mail'], reach: ['Your phone or email', 'Telefon oder E-Mail'], tax: ['Tax number', 'Steuernummer'], holder: ['Account holder', 'Kontoinhaber'], iban: ['IBAN'], bic: ['BIC'], contact: ['Ansprechpartner'], phone: ['Telefon'] };
const keyOf = (label) => Object.keys(SAME).find((k) => SAME[k].includes(label));
const business = (labels) => SAME.company.some((l) => labels.includes(l));
export const load = (id) => get(area(kept()), `tc:${id}`);
export function save(id, state, labels) {
  const s = area(kept()); set(s, `tc:${id}`, state); if (!business(labels)) return; const me = get(s, ME) || {};
  for (const l of labels) { const k = keyOf(l); const v = state.v[l]?.trim(); if (k && v) me[k] = v; } set(s, ME, me);
}
export function company(labels) {
  const me = business(labels) ? get(area(kept()), ME) : null; if (!me) return {}; const out = {}; if (me.street && me.city) me.address = `${me.street}, ${me.city}`; me.reach ||= me.email;
  for (const l of labels) { const k = keyOf(l); if (k && me[k]) out[l] = me[k]; } return out;
}
