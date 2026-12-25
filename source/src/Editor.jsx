import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Input } from 'antd';
import { CopyOutlined, DeleteOutlined, FilePdfOutlined, FileWordOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { Theme } from './Shell.jsx';
import { fields, parse, toPages, toText } from './blocks.mjs';
import { calcOf, calculate, itemCols, MAX_ROWS, removeRow, sampleRows } from './calc.mjs';
import { company, keep, kept, load, save, wipe } from './store.mjs';
import { T } from './i18n.mjs';

const EXTRA = ['E-Mail des Kunden', 'Ansprechpartner', 'Telefon', 'Leitweg-ID oder Bestellzeichen', 'USt-IdNr. des Kunden'];
const send = (data, type, name) => { const url = URL.createObjectURL(new Blob([data], { type })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); };

export function Editor({ id, lang, doc, style, land, title, slug }) {
  const t = T[lang]; const c = useMemo(() => calcOf(id, lang), []); const cols = c ? itemCols(doc, c) : []; const list = useMemo(() => fields(doc), []); const ex = Object.fromEntries(list.map((f) => [f.label, f.ex]));
  const blank = () => ({ v: {}, rows: c ? Array.from({ length: sampleRows(doc, c) }, (_, i) => i + 1) : null, exempt: false });
  const [st, setSt] = useState(blank); const [ready, setReady] = useState(false); const [stay, setStay] = useState(false); const [busy, setBusy] = useState(''); const [note, setNote] = useState(''); const [errs, setErrs] = useState([]);
  const { v, rows, exempt } = st; const calc = useMemo(() => (c ? calculate(doc, c, v, rows, exempt) : null), [st]); const now = calc ? calc.doc : doc; const vals = calc ? calc.values : Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim()));
  const rowOf = (label) => { const m = label.match(/^(.*) (\d+)$/); return m && cols.includes(m[1]) ? [m[1], +m[2]] : null; }; const done = c ? [c.net, c.tax, c.total].filter(Boolean) : [];
  const plain = list.filter((f) => !rowOf(f.label) && !done.includes(f.label)); const at = c ? list.slice(0, list.findIndex((f) => rowOf(f.label))).filter((f) => plain.includes(f)).length : -1;
  const labels = [...plain.map((f) => f.label), ...(c?.einvoice ? EXTRA : [])]; const idOf = (label) => { const r = rowOf(label); return r ? `r-${cols.indexOf(r[0])}-${r[1]}` : `f-${labels.indexOf(label)}`; };
  const put = (label, x) => { setErrs([]); setSt((o) => ({ ...o, v: { ...o.v, [label]: x } })); }; const paper = () => document.querySelector('#paper'); const first = useRef(true);

  useEffect(() => { const s = load(`${lang}:${slug}`); setStay(kept()); if (s?.v && (!c || Array.isArray(s.rows))) setSt({ ...blank(), ...s }); else { const me = company(labels); if (Object.keys(me).length) setSt((o) => ({ ...o, v: me })); } setReady(true); }, []);
  useEffect(() => { if (ready) save(`${lang}:${slug}`, st, labels); }, [st, ready]);
  useEffect(() => {
    if (first.current) { first.current = false; return; } if (c) paper().innerHTML = toPages(parse(now), style);
    const e2 = c ? Object.fromEntries(fields(now).map((f) => [f.label, f.ex])) : ex; paper().querySelectorAll('.f').forEach((el) => { const k = el.dataset.f; el.textContent = vals[k] || e2[k] || `[${k}]`; el.classList.toggle('on', !!vals[k]); });
  }, [st]);
  useEffect(() => { const go = (e) => { const f = e.target.closest('.f'); if (f) document.getElementById(idOf(f.dataset.f))?.focus(); }; paper().addEventListener('click', go); return () => paper().removeEventListener('click', go); }, []);
  const mark = (label, on) => { const all = paper().querySelectorAll(`.f[data-f="${CSS.escape(label)}"]`); all.forEach((e) => e.classList.toggle('now', on)); if (on && all[0] && matchMedia('(min-width:1100px)').matches) { const r = all[0].getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 40) window.scrollBy({ top: r.top - innerHeight / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } };

  // After a download: which fields still show sample text?
  const left = () => { const l = fields(now).map((f) => f.label).filter((k) => !vals[k] && !done.includes(k) && !(rowOf(k) && rowOf(k)[0] === c.amount) && k !== c?.rate); return l.length ? t.left(l.length, l.slice(0, 3).join(', ') + (l.length > 3 ? ' …' : '')) : t.saved; };
  const job = async (name, fn) => { setBusy(name); setNote(''); setErrs([]); try { await fn(); } catch (e) { if (e.missing) setNote(t.glyphs(e.message)); else { console.error(e); setNote(t.failed); } } setBusy(''); };
  const word = () => job('word', async () => { const [{ buildDocx }, { Packer }] = await Promise.all([import('./docx.mjs'), import('docx')]); send(await Packer.toBlob(buildDocx(parse(now), { style, lang, landscape: land, title }, vals)), '', `${slug}.docx`); setNote(left()); });
  const makePdf = async (name, finish) => { const [{ buildPdf }, { fontsFor }] = await Promise.all([import('./pdf.mjs'), import('./pdf-files.mjs')]); return buildPdf(parse(now), { style, lang, land, title: name }, vals, await fontsFor(style), finish); };
  const pdf = () => job('pdf', async () => { send(await makePdf(title), 'application/pdf', `${slug}.pdf`); setNote(left()); });
  const einvoice = (xr) => job(xr ? 'xr' : 'zf', async () => {
    const m = await import('./einvoice.mjs'); const { data, errors } = m.prepare(calc, xr, exempt); if (errors.length) { setErrs(errors); return; } const name = `Rechnung ${data.no}`; const file = `rechnung-${data.no.replace(/[^\w-]+/g, '-')}`;
    if (xr) send(m.toCii(data, true), 'application/xml', `${file}-xrechnung.xml`); else { const { profile } = await import('./pdf-files.mjs'); send(await makePdf(name, m.zugferd(m.toCii(data, false), await profile(), name)), 'application/pdf', `${file}-zugferd.pdf`); } setNote(t.saved);
  });
  const copy = async () => { try { await navigator.clipboard.writeText(toText(parse(now), vals)); setNote(t.copied); } catch { setNote(t.failed); } };

  const field = (label, sample = '', name = label) => { const C = sample.length > 55 ? Input.TextArea : Input; const wrong = calc?.bad.includes(label); return (
    <label key={label} htmlFor={idOf(label)}><span>{name}</span><C id={idOf(label)} value={v[label] || ''} placeholder={sample} autoComplete="off" {...(C === Input ? {} : { rows: 3 })} {...(wrong ? { status: 'error', 'aria-invalid': true } : {})} onChange={(e) => put(label, e.target.value)} onFocus={() => mark(label, true)} onBlur={() => mark(label, false)} />{wrong && <small className="bad">{t.badNum}</small>}</label>); };
  const amount = (n) => vals[`${c.amount} ${n}`]; const nums = cols.filter((k) => k === c?.qty || k === c?.price || k === c?.gross); const texts = cols.filter((k) => !nums.includes(k) && k !== c?.amount);
  const exOf = (k, i) => (rows[i] && !(v[`${c.name} ${i + 1}`] || '').trim() ? ex[`${k} ${rows[i]}`] : '') || '';
  const sum = (k) => { const m = calc && fields(calc.doc).find((f) => f.label === k); return vals[k] || m?.ex || '–'; };
  const items = c && (
    <div className="items" key="items">
      {rows.map((_, i) => <fieldset key={i}><legend>{t.row(i + 1)}</legend>{rows.length > 1 && <Button size="small" type="text" icon={<DeleteOutlined />} aria-label={t.delRow(i + 1)} onClick={() => setSt((o) => { const [nv, nr] = removeRow(doc, c, o.v, o.rows, i); return { ...o, v: nv, rows: nr }; })} />}
        {texts.map((k) => field(`${k} ${i + 1}`, exOf(k, i), k === 'Item' || k === 'Position' ? t.what : k))}<div className="nums">{nums.map((k) => field(`${k} ${i + 1}`, exOf(k, i), k))}</div>{c.amount && amount(i + 1) && <p className="line">{t.amount} <b>{amount(i + 1)}</b></p>}</fieldset>)}
      <Button block icon={<PlusOutlined />} disabled={rows.length >= MAX_ROWS} onClick={() => { setSt((o) => ({ ...o, rows: [...o.rows, 0] })); setTimeout(() => document.getElementById(`r-${cols.indexOf(texts[0])}-${rows.length + 1}`)?.focus(), 60); }}>{t.addRow}</Button>
      {c.exempt && <label className="tick"><input type="checkbox" checked={exempt} onChange={(e) => { const on = e.target.checked; setErrs([]); setSt((o) => ({ ...o, exempt: on })); }} /><span>{t.exempt}</span></label>}
      <dl className="sums" aria-live="polite">{done.filter((k) => !(exempt && k !== c.total)).map((k) => <div key={k} className={k === c.total ? 'all' : ''}><dt>{t.sum[k === c.net ? 'net' : k === c.tax ? 'tax' : 'total']}</dt><dd>{sum(k)}</dd></div>)}</dl>
    </div>);
  const shown = plain.filter((f) => !(exempt && f.label === c?.rate)); const cut = c ? shown.filter((f) => plain.indexOf(f) < at).length : shown.length;
  return (
    <Theme>
      <p className="hint">{t.fillHint}</p>
      <div className="fields">
        {shown.slice(0, cut).map((f) => field(f.label, f.ex))}{items}{shown.slice(cut).map((f) => field(f.label, f.ex))}
        {c?.einvoice && <details className="einv"><summary>{t.ei}</summary><p>{t.eiHint}</p>{EXTRA.map((k) => field(k))}<div className="two-b"><Button icon={<FilePdfOutlined />} loading={busy === 'zf'} onClick={() => einvoice(false)}>{t.zf}</Button><Button loading={busy === 'xr'} onClick={() => einvoice(true)}>{t.xr}</Button></div>{errs.length > 0 && <div role="alert" className="errs"><b>{t.eiMiss}</b><ul>{errs.map((e) => <li key={e}>{e}</li>)}</ul></div>}</details>}
      </div>
      <div className="acts">
        <Button type="primary" icon={<FilePdfOutlined />} loading={busy === 'pdf'} onClick={pdf}>{t.dlPdf}</Button>
        <Button icon={<FileWordOutlined />} loading={busy === 'word'} onClick={word}>{t.dlFilled}</Button>
        <Button icon={<PrinterOutlined />} onClick={() => window.print()}>{t.print}</Button>
        <Button icon={<CopyOutlined />} onClick={copy}>{t.copy}</Button>
        <Button type="text" onClick={() => { setSt(blank()); setNote(''); setErrs([]); }}>{t.reset}</Button>
      </div>
      <p className="note-live" role="status">{note}</p>
      <div className="stay"><label className="tick"><input type="checkbox" checked={stay} onChange={(e) => { const on = e.target.checked; keep(on); setStay(on); save(`${lang}:${slug}`, st, labels); }} /><span>{t.stay}</span></label><p>{stay ? t.stayOn : t.stayOff} <button type="button" onClick={() => { wipe(); setStay(false); setSt(blank()); setNote(t.wiped); }}>{t.wipe}</button></p></div>
    </Theme>
  );
}
