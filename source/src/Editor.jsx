import React, { useEffect, useState } from 'react';
import { Button, Input } from 'antd';
import { CopyOutlined, FileWordOutlined, PrinterOutlined } from '@ant-design/icons';
import { Theme } from './Shell.jsx';
import { fields, parse, toText } from './blocks.mjs';
import { T } from './i18n.mjs';

export function Editor({ lang, doc, style, land, title, slug }) {
  const t = T[lang]; const list = fields(doc); const [v, setV] = useState({}); const [busy, setBusy] = useState(false); const [note, setNote] = useState('');
  const paper = () => document.querySelector('#paper');
  const clean = () => Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim()));
  useEffect(() => {
    paper().querySelectorAll('.f').forEach((el) => { const f = list.find((x) => x.label === el.dataset.f); const val = v[el.dataset.f]; el.textContent = val || f.ex || `[${f.label}]`; el.classList.toggle('on', !!val); });
  }, [v]);
  useEffect(() => {
    const go = (e) => { const f = e.target.closest('.f'); if (f) document.getElementById(`f-${list.findIndex((x) => x.label === f.dataset.f)}`)?.focus(); };
    paper().addEventListener('click', go); return () => paper().removeEventListener('click', go);
  }, []);
  const mark = (label, on) => { const all = paper().querySelectorAll(`.f[data-f="${CSS.escape(label)}"]`); all.forEach((e) => e.classList.toggle('now', on)); if (on && all[0] && matchMedia('(min-width:1100px)').matches) { const r = all[0].getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 40) window.scrollBy({ top: r.top - innerHeight / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } };
  const word = async () => {
    setBusy(true); setNote('');
    try {
      const [{ buildDocx }, { Packer }] = await Promise.all([import('./docx.mjs'), import('docx')]);
      const url = URL.createObjectURL(await Packer.toBlob(buildDocx(parse(doc), { style, lang, landscape: land, title }, clean())));
      const a = document.createElement('a'); a.href = url; a.download = `${slug}.docx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) { console.error(e); setNote(t.failed); }
    setBusy(false);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(toText(parse(doc), clean())); setNote(t.copied); } catch { setNote(t.failed); } };
  return (
    <Theme>
      <p className="hint">{t.fillHint}</p>
      <div className="fields">
        {list.map((f, i) => { const C = f.ex.length > 55 ? Input.TextArea : Input; return (
          <label key={f.label} htmlFor={`f-${i}`}><span>{f.label}</span><C id={`f-${i}`} value={v[f.label] || ''} placeholder={f.ex} autoComplete="off" {...(C === Input ? {} : { rows: 3 })} onChange={(e) => { const x = e.target.value; setV((o) => ({ ...o, [f.label]: x })); }} onFocus={() => mark(f.label, true)} onBlur={() => mark(f.label, false)} /></label>); })}
      </div>
      <div className="acts">
        <Button type="primary" icon={<FileWordOutlined />} loading={busy} onClick={word}>{t.dlFilled}</Button>
        <Button icon={<PrinterOutlined />} onClick={() => window.print()}>{t.print}</Button>
        <Button icon={<CopyOutlined />} onClick={copy}>{t.copy}</Button>
        <Button type="text" onClick={() => { setV({}); setNote(''); }}>{t.reset}</Button>
      </div>
      <p className="note-live" role="status">{note}</p>
    </Theme>
  );
}
