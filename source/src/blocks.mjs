// The document format shared by the build (HTML preview, PDF, DOCX) and the
// "fill in online" editor in the browser. See ../README.md for the markup.
export const FIELD = /\[([^\]\s=][^\]=]*)(?:=([^\]]*))?\]/g;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function parse(body) {
  const out = [];
  const lines = body.replace(/\s+$/, '').split('\n');
  let para = null;
  const last = () => out[out.length - 1];
  const list = (t, x) => { if (last()?.t === t && !para && !gap) last().items.push(x); else out.push({ t, items: [x] }); };
  let gap = true;
  let grid = null;
  for (const raw of lines) {
    const l = raw.trimEnd();
    let m;
    // Sheets of cards or labels: @grid 2x5 88.9x50.8 0x0 215.9x279.4 (count, size, gap, paper in mm). The lines below fill every card.
    if ((m = l.match(/^@grid (\d+)x(\d+) ([\d.]+)x([\d.]+) ([\d.]+)x([\d.]+) ([\d.]+)x([\d.]+)$/))) { const n = m.slice(1).map(Number); grid = { t: 'grid', c: n[0], r: n[1], w: n[2], h: n[3], gx: n[4], gy: n[5], pw: n[6], ph: n[7], lines: [] }; out.push(grid); continue; }
    if (grid) { grid.lines.push(l.startsWith('# ') ? ['big', l.slice(2)] : l.startsWith('^ ') ? ['small', l.slice(2)] : ['', l]); continue; }
    if (l.trim() === '=') { out.push({ t: 'p', al: 'c', lines: ['\u00a0'] }); para = null; gap = false; continue; }
    if (!l.trim()) { para = null; gap = true; continue; }
    if ((m = l.match(/^(#{1,3}) (.*)/))) { out.push({ t: 'h', l: m[1].length, x: m[2] }); para = null; }
    else if (l === '----') { out.push({ t: 'hr' }); para = null; }
    else if (l === '~~~') { out.push({ t: 'pb' }); para = null; }
    else if ((m = l.match(/^- (.*)/))) { list('ul', m[1]); para = null; }
    else if ((m = l.match(/^\d+\. (.*)/))) { list('ol', m[1]); para = null; }
    else if ((m = l.match(/^\[ \] (.*)/))) { list('chk', m[1]); para = null; }
    else if ((m = l.match(/^\^ (.*)/))) { out.push({ t: 'note', x: m[1] }); para = null; }
    else if ((m = l.match(/^sign: (.*)/))) { out.push({ t: 'sign', names: m[1].split('|').map((s) => s.trim()) }); para = null; }
    else if (l.startsWith('|')) {
      const cells = l.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((s) => s.trim());
      if (cells[0] === '=' || cells[0] === '~') {
        const w = cells.slice(1).map(Number);
        const border = cells[0] === '=';
        if (last()?.t === 'table' && !last().w && last().rows.length === 1 && !gap) { const tb = last(); tb.w = w; tb.border = border; tb.head = tb.rows.pop(); }
        else out.push({ t: 'table', w, border, head: null, rows: [] });
      } else if (last()?.t === 'table' && !gap) last().rows.push(cells);
      else out.push({ t: 'table', w: null, border: true, head: null, rows: [cells] });
      para = null;
    } else {
      const al = l.startsWith('> ') ? 'r' : l.startsWith('< ') ? 'hang' : l.startsWith('= ') ? 'c' : '';
      const x = al ? l.slice(2) : l;
      if (para && para.al === al) para.lines.push(x);
      else { para = { t: 'p', al, lines: [x] }; out.push(para); }
    }
    gap = false;
  }
  for (const b of out) if (b.t === 'table' && !b.w) b.w = b.rows[0].map(() => 1);
  return out;
}

// Splits inline text into runs: { x, b, f } where f is the field label.
export function runs(s, values = {}) {
  const res = [];
  s.split('**').forEach((part, i) => {
    const b = i % 2 === 1;
    let pos = 0;
    for (const m of part.matchAll(FIELD)) {
      if (m.index > pos) res.push({ x: part.slice(pos, m.index), b });
      const v = values[m[1]];
      res.push({ x: v || m[2] || `[${m[1]}]`, b, f: m[1], filled: !!v });
      pos = m.index + m[0].length;
    }
    if (pos < part.length) res.push({ x: part.slice(pos), b });
  });
  return res;
}

export function fields(body) {
  const seen = new Map();
  const g = body.match(/^@grid (\d+)x(\d+)/m);
  if (g && body.includes(' #')) body = Array.from({ length: g[1] * g[2] }, (_, i) => body.replaceAll(' #', ` ${i + 1}`)).join('\n');
  for (const m of body.matchAll(FIELD)) if (!seen.has(m[1]) || (m[2] && !seen.get(m[1]))) seen.set(m[1], m[2] || '');
  return [...seen].map(([label, ex]) => ({ label, ex }));
}

const inline = (s) => runs(s).map((r) => {
  let h = esc(r.x);
  if (r.f) h = `<span class="f" data-f="${esc(r.f)}">${h}</span>`;
  return r.b ? `<strong>${h}</strong>` : h;
}).join('');
export const gridCells = (b) => Array.from({ length: b.c * b.r }, (_, i) => b.lines.map(([k, x]) => [k, x.replaceAll(' #', ` ${i + 1}`)]));
const cell = (s) => s.split(/(?:^| )\/\/(?= |$)/).map((x) => inline(x.trim())).join('<br>');

// Heading level 1 is a paragraph on purpose: the page around the preview owns the real <h1>.
export function toHtml(blocks) {
  return blocks.map((b) => {
    switch (b.t) {
      case 'h': return `<p class="h${b.l}">${inline(b.x)}</p>`;
      case 'grid': { const u = (mm) => `${(mm / b.pw * 100).toFixed(3)}cqw`; return `<div class="cardgrid" style="grid-template-columns:repeat(${b.c},${u(b.w)});grid-auto-rows:${u(b.h)};gap:${u(b.gy)} ${u(b.gx)};padding-top:${u((b.ph - b.r * b.h - (b.r - 1) * b.gy) / 2)};height:${u(b.ph)}">${gridCells(b).map((c) => `<div>${c.map(([k, x]) => `<p class="${k}">${inline(x) || '&nbsp;'}</p>`).join('')}</div>`).join('')}<span class="mark">template.cool</span></div>`; }
      case 'hr': return '<hr>';
      case 'pb': return '<div class="pb"></div>';
      case 'note': return `<p class="note">${inline(b.x)}</p>`;
      case 'p': return `<p${b.al ? ` class="${b.al}"` : ''}>${b.lines.map(inline).join('<br>')}</p>`;
      case 'ul': case 'ol': return `<${b.t}>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${b.t}>`;
      case 'chk': return `<ul class="chk">${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;
      case 'sign': return `<div class="sign">${b.names.map((n) => `<div>${inline(n)}</div>`).join('')}</div>`;
      case 'table': {
        const sum = b.w.reduce((a, c) => a + c, 0);
        const cols = b.w.map((w) => `<col style="width:${((w / sum) * 100).toFixed(2)}%">`).join('');
        const head = b.head ? `<thead><tr>${b.head.map((c) => `<th>${cell(c)}</th>`).join('')}</tr></thead>` : '';
        return `<table class="${b.border ? 'grid' : 'bare'}"><colgroup>${cols}</colgroup>${head}<tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c) || '&nbsp;'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      }
      default: return '';
    }
  }).join('\n');
}

// Elegant sheets (invitations, certificates) get a frame per page, centred on the sheet.
export function toPages(blocks, style) {
  if (style !== 'elegant') return toHtml(blocks);
  const pages = [[]];
  for (const b of blocks) if (b.t === 'pb') pages.push([]); else pages[pages.length - 1].push(b);
  return pages.map((p) => `<div class="frame">${toHtml(p)}</div>`).join('');
}

export function toText(blocks, values = {}) {
  const t = (s) => runs(s, values).map((r) => r.x).join('');
  const c = (s) => t(s).split(/(?:^| )\/\/(?= |$)/).map((x) => x.trim()).filter(Boolean).join(', ');
  return blocks.map((b) => {
    switch (b.t) {
      case 'h': case 'note': return t(b.x);
      case 'grid': return gridCells(b).slice(0, b.lines.some((x) => x[1].includes(' #')) ? undefined : 1).map((c) => c.map((x) => t(x[1])).filter(Boolean).join('\n')).join('\n\n');
      case 'hr': return '----------';
      case 'p': return b.lines.map(t).join('\n');
      case 'ul': return b.items.map((i) => `- ${t(i)}`).join('\n');
      case 'ol': return b.items.map((i, n) => `${n + 1}. ${t(i)}`).join('\n');
      case 'chk': return b.items.map((i) => `[ ] ${t(i)}`).join('\n');
      case 'sign': return b.names.map((n) => `____________________\n${t(n)}`).join('\n\n');
      case 'table': return [b.head, ...b.rows].filter(Boolean).map((r) => r.map(c).join('\t')).join('\n');
      default: return '';
    }
  }).filter(Boolean).join('\n\n');
}
