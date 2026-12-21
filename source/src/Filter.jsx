import React, { useEffect, useState } from 'react';
import { Input, Tag } from 'antd';
import { Theme } from './Shell.jsx';
import { CATS, FORMATS, T } from './i18n.mjs';
import { search } from './search.mjs';

export function Filter({ lang, index, total }) {
  const t = T[lang]; const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [fmt, setFmt] = useState(''); const [list, setList] = useState(null); const [n, setN] = useState(total);
  useEffect(() => { fetch(index).then((r) => r.json()).then(setList).catch(() => {}); const p = new URLSearchParams(location.search).get('q'); if (p) setQ(p); }, []);
  useEffect(() => {
    if (!list) return;
    const grid = document.getElementById('all'); const by = new Map([...grid.children].map((e) => [e.getAttribute('href'), e])); let c = 0;
    const hits = search(list, q).filter((o) => { const e = by.get(o.u); return (!cat || e.dataset.c === cat) && (!fmt || e.dataset.k.split(' ').includes(fmt)); });
    by.forEach((e) => { e.hidden = true; }); hits.forEach((o) => { const e = by.get(o.u); e.hidden = false; grid.append(e); c++; });
    setN(c); document.getElementById('none').hidden = c > 0;
  }, [list, q, cat, fmt]);
  const row = (label, cur, set, items) => <div className="tags" role="group" aria-label={label}>{[['', t.filterAll], ...items].map(([k, x]) => <Tag.CheckableTag key={k} role="button" tabIndex={0} aria-pressed={cur === k} checked={cur === k} onChange={() => set(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(k); } }}>{x}</Tag.CheckableTag>)}</div>;
  return (
    <Theme>
      <Input size="large" type="search" allowClear value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.searchLabel} />
      {row(t.topics, cat, setCat, Object.entries(CATS).map(([k, o]) => [k, o[lang][0]]))}
      {row(t.formats, fmt, setFmt, Object.entries(FORMATS).map(([k, o]) => [k, o.short]))}
      <p className="count" role="status">{t.filterCount(n)}</p>
    </Theme>
  );
}
