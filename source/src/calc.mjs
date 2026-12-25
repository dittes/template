// Arithmetic for forms with line items (invoice, quote, order ...). Works on the text markup of content/docs:
// it repeats or drops item rows and returns the document with matching sums. No DOM, so build/test-calc.mjs can check it.
const DE = { qty: 'Menge', price: 'Preis', amount: 'Betrag' }; const EN = { qty: 'Qty', price: 'Price', amount: 'Amount' };
const TAX_DE = { net: 'Netto', rate: 'Steuersatz', tax: 'Umsatzsteuer', total: 'Gesamtbetrag' }; const TAX_EN = { net: 'Subtotal', rate: 'Tax rate', tax: 'Tax amount', total: 'Total' };
export const CALC = {
  invoice: { en: { ...EN, ...TAX_EN, name: 'Item' }, de: { ...DE, ...TAX_DE, name: 'Position', exempt: true, einvoice: true } },
  'credit-note': { credit: true, en: { ...EN, ...TAX_EN, name: 'Item' }, de: { ...DE, ...TAX_DE, name: 'Position', exempt: true } },
  'small-invoice': { en: { qty: 'Qty', gross: 'Amount', total: 'Total', name: 'Item' }, de: { qty: 'Menge', gross: 'Betrag', total: 'Gesamtbetrag', name: 'Position' } },
  quote: { en: { ...EN, total: 'Total', name: 'Item' }, de: { ...DE, total: 'Gesamt', name: 'Position' } },
  'proforma-invoice': { en: { qty: 'Qty', price: 'Unit value', amount: 'Total', extra: 'Shipping', total: 'Total value', name: 'Item' }, de: { qty: 'Menge', price: 'Wert', amount: 'Gesamt', extra: 'Versandkosten', total: 'Gesamtwert', name: 'Ware' } },
  'purchase-order': { en: { ...EN, extra: 'Shipping', total: 'Total', name: 'Description' }, de: { ...DE, extra: 'Versandkosten', total: 'Gesamt', name: 'Bezeichnung' } },
};
export const calcOf = (id, lang) => { const c = CALC[id]; return c ? { ...c[lang], credit: !!c.credit, lang } : null; };
export const MAX_ROWS = 40;

// "1.200,50 €", "1,200.50", "$90", "2 h" -> { n, sym }. n is null when the text is not one clear number.
export function num(s, lang) {
  let x = String(s ?? '').trim(); if (!x) return { n: null, sym: '', empty: true };
  const sym = x.match(/[€$£¥]|\b(?:EUR|USD|GBP|CHF)\b/i)?.[0] || ''; x = x.replace(sym, '').trim().replace(/^[−–]/, '-');
  const m = x.match(/^(-?\s?(?:\d[\d.,'’\u00a0\u202f ]*|[.,]\d+))(.*)$/); if (!m || /\d/.test(m[2])) return { n: null, sym };
  const raw = m[1].trim(); if (/\d\s+\d/.test(raw) && !/^-?\s?\d{1,3}(?:\s\d{3})+(?:[.,]\d+)?$/.test(raw)) return { n: null, sym };
  let d = raw.replace(/['’\s]/g, '').replace(/[.,]$/, ''); const dec = lang === 'de' ? ',' : '.'; const th = dec === ',' ? '.' : ',';
  const li = Math.max(d.lastIndexOf('.'), d.lastIndexOf(',')); let c = dec;
  if (d.includes('.') && d.includes(',')) c = d[li];
  else if (d.includes(th)) c = new RegExp(`^-?\\d{1,3}(?:\\${th}\\d{3})+$`).test(d) ? dec : th;
  const o = c === ',' ? '.' : ','; const [int, fr, more] = d.split(c); if (more !== undefined || fr?.includes(o)) return { n: null, sym };
  if (int.includes(o) && !new RegExp(`^-?\\d{1,3}(?:\\${o}\\d{3})+$`).test(int)) return { n: null, sym };
  const n = Number(`${int.replaceAll(o, '') || '0'}.${fr || '0'}`); return { n: Number.isFinite(n) ? n : null, sym };
}
// Commercial rounding to cents, without binary surprises such as 1.005 * 100.
export const cents = (x) => { const v = Math.round(Number((Math.abs(x) * 100).toPrecision(13))) / 100; return x < 0 && v ? -v : v; };
export function money(n, sym, lang) {
  const max = Math.abs(n * 100 - Math.round(n * 100)) > 1e-7 ? 6 : 2; const s = new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: max }).format(n);
  if (lang === 'de') return `${s} ${sym || '€'}`; if (!sym) return s; if (/^[A-Za-z]/.test(sym)) return `${sym.toUpperCase()} ${s}`; return n < 0 ? `-${sym}${s.slice(1)}` : sym + s;
}
export const percent = (n, lang) => (lang === 'de' ? `${String(n).replace('.', ',')} %` : `${n}%`);

const F = /\[([^\]\s=][^\]=]*)(?:=([^\]]*))?\]/g; const ROW = / (\d+)$/;
export const itemLine = (doc, c) => doc.split('\n').findIndex((l) => l.startsWith('|') && l.includes(`[${c.name} 1`));
// The columns of an item row, e.g. ['Position', 'Menge', 'Preis', 'Betrag'].
export const itemCols = (doc, c) => [...doc.split('\n')[itemLine(doc, c)].matchAll(F)].map((m) => m[1].replace(ROW, ''));
export const sampleRows = (doc, c) => doc.split('\n').filter((l) => l.startsWith('|') && new RegExp(`\\[${c.name.replace('.', '\\.')} \\d+[=\\]]`).test(l)).length;

// rows: for each row on the form the number of the sample row it started as, 0 for an added one. values: label -> text.
export function calculate(doc, c, values = {}, rows = null, exempt = false) {
  const lines = doc.split('\n'); const at = itemLine(doc, c); const cols = itemCols(doc, c); const base = sampleRows(doc, c); rows ||= Array.from({ length: base }, (_, i) => i + 1);
  const val = (k) => (values[k] || '').trim(); const ex = {}; for (const m of doc.matchAll(F)) if (m[2] && !ex[m[1]]) ex[m[1]] = m[2];
  const own = cols.filter((k) => k !== c.amount); const typed = rows.map((_, i) => own.some((k) => val(`${k} ${i + 1}`))); const started = typed.some(Boolean);
  const out = {}; const items = []; const bad = []; let sample = false; let sym = '';
  rows.forEach((s, i) => {
    const n = i + 1; // The sample numbers of a row stop counting as soon as the visitor names an item of their own.
    const named = !!val(`${c.name} ${n}`); const E = (k) => (s && !named ? ex[`${k} ${s}`] || '' : ''); if (started ? !typed[i] : !own.some(E)) return;
    const pk = c.price || c.gross; const priceTyped = !!val(`${pk} ${n}`); const get = (k) => { const v = val(`${k} ${n}`); return v ? [v, true] : [k === c.qty && (priceTyped || !E(k)) ? '1' : E(k), k === c.qty && priceTyped]; };
    const [qs, qReal] = get(c.qty); const [ps, pReal] = get(pk); const q = num(qs, c.lang); const p = num(ps, c.lang); if (val(`${c.qty} ${n}`) && q.n === null) bad.push(`${c.qty} ${n}`); if (priceTyped && p.n === null) bad.push(`${pk} ${n}`);
    sym ||= p.sym; items.push({ n, s, q: q.n, p: p.n, qs, ps, qReal, real: qReal && pReal, pReal, name: val(`${c.name} ${n}`) });
  });
  const cell = {}; // label -> [text, is it the visitor's own?]
  let net = 0; let ok = items.length > 0;
  for (const r of items) {
    const pk = c.price || c.gross; if (r.qs) cell[`${c.qty} ${r.n}`] = [r.qs, r.qReal]; if (r.p !== null) cell[`${pk} ${r.n}`] = [money(r.p, r.p === null ? '' : sym, c.lang), r.pReal]; else if (r.ps) cell[`${pk} ${r.n}`] = [r.ps, r.pReal];
    let a = c.gross ? r.p : r.q === null || r.p === null ? null : cents(r.q * r.p); if (a !== null) { a = cents(a); if (c.credit && a) a = -Math.abs(a); }
    r.amount = a; if (!r.real && !(c.gross && r.pReal)) sample = true; if (a === null) { ok = false; continue; } net += a; if (c.amount) cell[`${c.amount} ${r.n}`] = [money(a, sym, c.lang), r.real];
  }
  net = cents(net); const sum = { net, sym }; let total = net; let showExtra = null;
  const set = (k, n, real) => { if (k) cell[k] = ok && n !== null ? [money(n, sym, c.lang), real] : ['', false]; };
  if (c.extra) { const t = val(c.extra); const e = num(t || (started ? '' : ex[c.extra]), c.lang); if (t && e.n === null) { bad.push(c.extra); ok = false; } if (e.n !== null) { total = cents(net + e.n); cell[c.extra] = [money(e.n, sym || e.sym, c.lang), !!t]; } else if (started && !t) showExtra = false; }
  if (c.rate) {
    const t = val(c.rate); const r = exempt ? { n: 0 } : num((t || ex[c.rate]).replace('%', ''), c.lang); if (r.n === null || r.n < 0 || r.n > 100) { bad.push(c.rate); set(c.tax, null); ok = false; } else { sum.rate = r.n; sum.tax = cents(net * r.n / 100); total = cents(net + sum.tax); cell[c.rate] = [percent(r.n, c.lang), !!t || !sample]; }
    set(c.net, net, !sample); if (r.n !== null) set(c.tax, sum.tax, !sample);
  }
  sum.total = total; set(c.total, total, !sample);
  // Rewrite the document. The visitor's own values go into `out`, everything else becomes the example text.
  const tpl = lines[at]; const body = items.map((r) => { const src = r.s === r.n && lines[at + r.n - 1]?.includes(`[${c.name} ${r.n}`) ? lines[at + r.n - 1] : tpl; return src.replace(F, (_, k) => { const l = k.replace(ROW, ` ${r.n}`); const e = r.s && !r.name ? ex[k.replace(ROW, ` ${r.s}`)] : ''; return e ? `[${l}=${e}]` : `[${l}]`; }); });
  if (!started) while (body.length < base && rows.length > body.length) { const i = body.length; if (!rows[i]) break; body.push(lines[at + i]); }
  lines.splice(at, base, ...body); let d = lines.join('\n');
  if (exempt) d = d.split('\n').filter((l) => !(l.startsWith('|') && (l.includes(`[${c.net}`) || l.includes(`[${c.tax}`)))).join('\n').replace(/(\n\|[^\n]*\[Gesamtbetrag[^\n]*\n)/, '$1\nGemäß § 19 UStG wird keine Umsatzsteuer berechnet.\n');
  if (showExtra === false) d = d.split('\n').filter((l) => !(l.startsWith('|') && l.includes(`[${c.extra}`))).join('\n');
  for (const [k, x] of Object.entries(values)) if (String(x).trim()) out[k] = x;
  const computed = new Set([c.amount && `${c.amount} `, c.net, c.tax, c.total].filter(Boolean)); for (const k of Object.keys(out)) if (computed.has(k) || computed.has(k.replace(/\d+$/, ''))) delete out[k];
  for (const [k, [x, real]] of Object.entries(cell)) { delete out[k]; if (real && x) out[k] = x; else d = d.replaceAll(new RegExp(`\\[${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:=[^\\]]*)?\\]`, 'g'), () => (x ? `[${k}=${x}]` : `[${k}]`)); }
  return { doc: d, values: out, items, sum, ok, bad, started, sample };
}

// Removing row i moves the rows below up by one.
export function removeRow(doc, c, values, rows, i) {
  const cols = itemCols(doc, c); const v = { ...values }; for (let n = i + 1; n <= rows.length; n++) for (const k of cols) { const next = v[`${k} ${n + 1}`]; if (n < rows.length && next !== undefined) v[`${k} ${n}`] = next; else delete v[`${k} ${n}`]; }
  return [v, rows.filter((_, j) => j !== i)];
}
