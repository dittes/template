// Slide model -> .pptx and HTML.
import pptx from 'pptxgenjs';
const Pptx = pptx.default || pptx;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const URL_AT = { x: 11.3, y: 7.12, w: 1.7, h: 0.22 };
const dark = (s) => ['3056d3', 'f2c230'].includes(s.bg); // the yellow slide has a blue circle in that corner

export async function toPptx(slides, title) {
  const p = new Pptx(); p.layout = 'LAYOUT_WIDE'; p.title = title; p.author = 'template.cool'; p.company = 'template.cool'; p.theme = { headFontFace: 'Arial', bodyFontFace: 'Arial' };
  const shape = { ellipse: 'ellipse', round: 'roundRect', diamond: 'diamond' };
  // The small address sits on the slide master, so it can be changed in one place.
  for (const [n, color] of [['LIGHT', '747d91'], ['DARK', 'dbe4fc']]) p.defineSlideMaster({ title: n, background: { color: 'ffffff' }, objects: [{ text: { text: 'template.cool', options: { ...URL_AT, fontFace: 'Arial', fontSize: 9, color, align: 'right', valign: 'middle', margin: 0 } } }] });
  for (const s of slides) {
    const sl = p.addSlide({ masterName: dark(s) ? 'DARK' : 'LIGHT' }); if (s.bg) sl.background = { color: s.bg }; if (s.notes) sl.addNotes(s.notes);
    for (const e of s.el) {
      if (e.k === 'line') { const o = { x: Math.min(e.x1, e.x2), y: Math.min(e.y1, e.y2), w: Math.abs(e.x2 - e.x1), h: Math.abs(e.y2 - e.y1), line: { color: e.color, width: e.w, ...(e.arrow ? { endArrowType: 'triangle' } : {}) } }; if (e.x2 < e.x1) o.flipH = true; if (e.y2 < e.y1) o.flipV = true; sl.addShape('line', o); continue; }
      if (e.k === 'chart') { sl.addChart('bar', [{ name: e.name, labels: e.labels, values: e.values }], { x: e.x, y: e.y, w: e.w, h: e.h, barDir: 'col', chartColors: ['3056d3'], showValue: true, dataLabelColor: '1b2130', dataLabelFontSize: 14, dataLabelFormatCode: '0', catAxisLabelFontSize: 14, valAxisHidden: true, valGridLine: { style: 'none' }, barGapWidthPct: 45, showLegend: false, altText: e.name }); continue; }
      const o = { x: e.x, y: e.y, w: e.w, h: e.h }; const st = { ...(e.fill ? { fill: { color: e.fill } } : {}), ...(e.line ? { line: { color: e.line, width: 1 } } : {}) };
      if (e.text === undefined || e.text === '') { if (e.fill || e.line) sl.addShape(shape[e.shape] || 'rect', { ...o, ...st }); continue; }
      const t = Array.isArray(e.text) ? e.text.map((x, i) => ({ text: x, options: { bullet: { indent: e.size * 1.1 }, breakLine: i < e.text.length - 1, paraSpaceAfter: e.size * 0.6 } })) : e.text;
      sl.addText(t, { ...o, ...(e.fill || e.line ? { shape: shape[e.shape] || 'rect', ...st } : {}), fontFace: 'Arial', fontSize: e.size, color: e.color || '1b2130', bold: !!e.bold, align: e.al || 'left', valign: e.va || 'top', margin: 6, fit: 'shrink' });
    }
  }
  return p.write({ outputType: 'nodebuffer' });
}

// 100 px per inch, so a slide is 1333 x 750 px.
export function toSlideHtml(s) {
  const P = (n) => `${(n * 100).toFixed(1)}px`; let h = ''; let svg = '';
  const flush = () => { if (svg) { h += `<svg style="position:absolute;inset:0" width="1333" height="750"><defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#3056d3"/></marker></defs>${svg}</svg>`; svg = ''; } };
  for (const e of s.el) {
    if (e.k === 'line') { svg += `<line x1="${e.x1 * 100}" y1="${e.y1 * 100}" x2="${e.x2 * 100}" y2="${e.y2 * 100}" stroke="#${e.color}" stroke-width="${e.w * 1.39}"${e.arrow ? ' marker-end="url(#a)"' : ''}/>`; continue; }
    flush();
    if (e.k === 'chart') { const max = Math.max(...e.values); const bw = e.w * 100 / e.values.length; h += `<svg style="position:absolute;left:${P(e.x)};top:${P(e.y)}" width="${e.w * 100}" height="${e.h * 100}" font-family="Arial" font-size="19" text-anchor="middle">${e.values.map((v, i) => { const bh = v / max * (e.h * 100 - 70); return `<rect x="${i * bw + bw * 0.16}" y="${e.h * 100 - 32 - bh}" width="${bw * 0.68}" height="${bh}" fill="#3056d3"/><text x="${(i + 0.5) * bw}" y="${e.h * 100 - 40 - bh}">${v}</text><text x="${(i + 0.5) * bw}" y="${e.h * 100 - 8}">${esc(e.labels[i])}</text>`; }).join('')}</svg>`; continue; }
    const st = [`left:${P(e.x)};top:${P(e.y)};width:${P(e.w)};height:${P(e.h)}`]; let bg = '';
    if (e.shape === 'diamond') bg = `<svg style="position:absolute;inset:0;z-index:-1" width="${e.w * 100}" height="${e.h * 100}"><path d="M${e.w * 50} 1L${e.w * 100 - 1} ${e.h * 50}L${e.w * 50} ${e.h * 100 - 1}L1 ${e.h * 50}Z" fill="#${e.fill}" stroke="#${e.line}" stroke-width="1.4"/></svg>`;
    else { if (e.fill) st.push(`background:#${e.fill}`); if (e.line) st.push(`border:1.4px solid #${e.line}`); if (e.shape === 'ellipse') st.push('border-radius:50%'); if (e.shape === 'round') st.push('border-radius:16px'); }
    if (e.text) st.push(`font-size:${(e.size * 1.389).toFixed(1)}px;color:#${e.color || '1b2130'};padding:8px;text-align:${e.al || 'left'};justify-content:${{ middle: 'center', bottom: 'flex-end' }[e.va] || 'flex-start'}`); if (e.bold) st.push('font-weight:700'); if (bg) st.push('z-index:0');
    h += `<div style="${st.join(';')}">${bg}${Array.isArray(e.text) ? `<ul style="margin:0;padding-left:1.1em">${e.text.map((x) => `<li style="margin-bottom:.6em">${esc(x)}</li>`).join('')}</ul>` : e.text ? `<span>${esc(e.text)}</span>` : ''}</div>`;
  }
  flush(); h += `<div style="left:${P(URL_AT.x)};top:${P(URL_AT.y)};width:${P(URL_AT.w)};text-align:right;font-size:12.5px;color:#${dark(s) ? 'dbe4fc' : '747d91'}">template.cool</div>`;
  return `<section class="slide" style="width:1333px;height:750px;background:#${s.bg || 'ffffff'}">${h}</section>`;
}
