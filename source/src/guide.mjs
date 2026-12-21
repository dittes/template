// Guides use the document markup plus {id|text} for links to templates and "src: Name | https://…" for sources.
import { parse } from './blocks.mjs';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function guideHtml(text, link) {
  const src = []; const body = text.split('\n').filter((l) => { const m = l.match(/^src: (.*?) \| (https:\S+)$/); if (m) src.push([m[1], m[2]]); return !m; }).join('\n').replace(/\{([\w-]+)\|([^}|]+)\}/g, '{$1\u0001$2}'); // the | of a link must not split table cells
  const x = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>').replace(/\{([\w-]+)\u0001([^}]+)\}/g, (_, id, t) => `<a href="${link(id)}">${t}</a>`);
  const html = parse(body).map((b) => {
    if (b.t === 'h') return `<h${b.l + 1}>${x(b.x)}</h${b.l + 1}>`;
    if (b.t === 'p') return `<p>${b.lines.map(x).join('<br>')}</p>`;
    if (b.t === 'ul' || b.t === 'ol') return `<${b.t}>${b.items.map((i) => `<li>${x(i)}</li>`).join('')}</${b.t}>`;
    if (b.t === 'table') return `<div class="tw"><table>${b.head ? `<thead><tr>${b.head.map((c) => `<th>${x(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${x(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    throw new Error(`Guides cannot contain ${b.t}`);
  }).join('');
  return { html, src };
}
