import fs from 'node:fs';
const dir = new URL('../content/docs/', import.meta.url);

function section(lines) {
  const o = { tips: [], faq: [], doc: '' }; let mode = '';
  for (const l of lines) {
    if (mode === 'doc') { o.doc += l + '\n'; continue; }
    if (l === 'tips:' || l === 'faq:' || l === 'doc:') { mode = l.slice(0, -1); continue; }
    if (!l.trim()) continue;
    if (mode === 'tips' && l.startsWith('- ')) o.tips.push(l.slice(2));
    else if (mode === 'faq' && l.startsWith('? ')) o.faq.push({ q: l.slice(2), a: '' });
    else if (mode === 'faq' && l.startsWith('! ')) o.faq.at(-1).a = l.slice(2);
    else { const m = l.match(/^(\w+): (.*)$/); if (!m || mode) throw new Error(`Cannot read line: ${l}`); o[m[1]] = m[2]; }
  }
  o.kw = o.kw.split(',').map((s) => s.trim());
  o.doc = o.doc.trim();
  return o;
}

// Longer guides: content/guides/*.txt, entries "=== template-id" or "=== cat:business", sections "--- en".
export function loadGuides() {
  const out = {}; const d = new URL('../content/guides/', import.meta.url);
  for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.txt')) for (const e of fs.readFileSync(new URL(f, d), 'utf8').split(/^=== /m).slice(1)) { const [id, ...rest] = e.split(/\n--- /); out[id.trim()] = Object.fromEntries(rest.map((x) => [x.slice(0, 2), x.slice(3).trim()])); }
  return out;
}

export function load() {
  const out = [];
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith('.txt')) continue;
    for (const entry of fs.readFileSync(new URL(f, dir), 'utf8').split(/^=== /m).slice(1)) {
      const lines = entry.split('\n'); const t = { id: lines[0].trim() }; let lang = null; let buf = [];
      const flush = () => { if (lang) t[lang] = section(buf); buf = []; };
      for (const l of lines.slice(1)) {
        const m = l.match(/^--- (\w\w)$/);
        if (m) { flush(); lang = m[1]; } else if (lang) buf.push(l);
        else if (l.trim()) { const k = l.match(/^(\w+): (.*)$/); t[k[1]] = /^\d+$/.test(k[2]) ? +k[2] : k[2]; }
      }
      flush(); out.push(t);
    }
  }
  return out.sort((a, b) => b.pop - a.pop);
}
