// Draws a document (see blocks.mjs) as a PDF in the browser, looking like the sheet on the page (paper.css).
// Fonts come in as bytes, so the same code runs in the build tests. Loaded only when somebody asks for a PDF.
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { gridCells, runs } from './blocks.mjs';

const MM = 72 / 25.4; const hex = (h) => rgb(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const INK = '1b2130'; const LINE = 'b9c1d2'; const BLUE = '3056d3'; const URL_INK = '747d91';
export const FACE = { resume: 'serif', elegant: 'serif', essay: 'times' };
const LOOK = {
  plain: { size: 10.5, lh: 1.42, head: INK, fill: 'eef0f5', headInk: INK }, modern: { size: 10, lh: 1.42, head: BLUE, fill: BLUE, headInk: 'ffffff' }, resume: { size: 10, lh: 1.42, head: INK, fill: 'eef0f5', headInk: INK, rule: true },
  elegant: { size: 15, lh: 1.42, head: BLUE, fill: 'eef0f5', headInk: INK, center: true }, essay: { size: 12, lh: 2, head: '000000', ink: '000000', fill: 'ffffff', headInk: '000000', essay: true },
};
const BR = /(?:^| )\/\/(?= |$)/; const split = (s) => (s || '').split(BR).map((x) => x.trim());

export class MissingGlyphs extends Error { missing = true; }

export async function buildPdf(blocks, { style = 'plain', lang = 'en', land = false, title = '' }, values, fonts, finish) {
  const pdf = await PDFDocument.create(); pdf.registerFontkit(fontkit); const kit = fontkit.create(fonts.regular);
  const all = blocks.flatMap((b) => [b.x, ...(b.lines || []).flat(), ...(b.items || []), ...(b.names || []), ...(b.head || []), ...(b.rows || []).flat()]).filter(Boolean).flatMap((s) => runs(s, values).map((r) => r.x)).join('') + title;
  const miss = [...new Set(all)].filter((ch) => !'☐☆'.includes(ch) && ch.codePointAt(0) > 31 && !kit.hasGlyphForCodePoint(ch.codePointAt(0))); if (miss.length) throw new MissingGlyphs(miss.join(' '));
  const reg = await pdf.embedFont(fonts.regular, { subset: false }); const bold = await pdf.embedFont(fonts.bold, { subset: false }); const small = fonts.sans && fonts.sans !== fonts.regular ? await pdf.embedFont(fonts.sans, { subset: false }) : reg;
  const [pw, ph] = (([w, h]) => (land ? [h, w] : [w, h]))(lang === 'de' ? [210 * MM, 297 * MM] : [612, 792]); const size = [pw, ph]; const k = LOOK[style] || LOOK.plain; const ink = k.ink || INK;
  const width = (s, f, z) => f.widthOfTextAtSize(s, z); const text = (pg, s, x, y, f, z, c) => { if (s.trim()) pg.drawText(s, { x, y, font: f, size: z, color: hex(c) }); };
  const line = (pg, x1, y1, x2, y2, c = LINE, t = 0.75) => pg.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: t, color: hex(c) });
  const box = (pg, x, y, z) => pg.drawRectangle({ x, y, width: z, height: z, borderWidth: 0.9, borderColor: hex('555e73') });

  // Breaks paragraphs (each a line of markup) into lines of pieces { s, f, w, c }.
  const wrap = (paras, w, z, o = {}) => {
    const out = [];
    for (const para of paras) {
      const words = []; let cur = null; const color = o.color || ink;
      for (const r of runs(para, values)) for (const s of r.x.replace(/\r?\n/g, '\n').split(/(\n|[ \t]+|[☐☆]|(?<=[\p{L}\d][-–/@])(?=[\p{L}\d]))/u)) {
        if (!s) continue; if (s === '\n') { words.push({ nl: true }); cur = null; continue; } const f = r.b || o.bold ? bold : reg;
        if (/^[ \t]+$/.test(s)) { if (words.length) words.at(-1).sp = (words.at(-1).sp || 0) + width(' ', f, z) * s.length; cur = null; continue; }
        const glue = cur && !/[-–/@]$/.test(cur.p.at(-1).s); const p = { s, f, w: /^[☐☆]+$/.test(s) ? z * s.length : width(s, f, z), c: color }; if (glue) { cur.p.push(p); cur.w += p.w; } else words.push((cur = { p: [p], w: p.w }));
      }
      let ln = { p: [], w: 0, sp: 0 }; let first = true; const lim = () => w - (first ? o.first || 0 : o.rest || 0); const push = () => { out.push({ ...ln, first }); first = false; ln = { p: [], w: 0, sp: 0 }; };
      for (const wd of words) {
        if (wd.nl) { push(); continue; } if (ln.p.length && ln.w + ln.sp + wd.w > lim() + 0.01) push();
        while (wd.w > lim() + 0.01) { const p = wd.p[0]; let n = 0; let ww = 0; const ch = [...p.s]; while (n < ch.length && ww + width(ch[n], p.f, z) <= lim() - ln.w) ww += width(ch[n++], p.f, z); if (n >= ch.length) { ln.p.push({ ...p, x: ln.w }); ln.w += p.w; wd.p.shift(); wd.w -= p.w; if (!wd.p.length) break; continue; } n = Math.max(n, ln.p.length ? 0 : 1); if (n) { const s = ch.slice(0, n).join(''); ln.p.push({ ...p, s, x: ln.w, w: width(s, p.f, z) }); ln.w += width(s, p.f, z); p.s = ch.slice(n).join(''); wd.w -= p.w; p.w = width(p.s, p.f, z); wd.w += p.w; } push(); }
        if (!wd.p.length) continue; let x = ln.p.length ? ln.w + ln.sp : 0; for (const p of wd.p) { ln.p.push({ ...p, x }); x += p.w; } ln.w = x; ln.sp = wd.sp || 0;
      }
      push();
    }
    return out;
  };
  const drawLines = (pg, ls, x, top, w, z, lh, al, o = {}) => ls.forEach((l, i) => { const base = top - i * lh - lh / 2 - z * 0.34; const dx = al === 'r' ? w - l.w : al === 'c' ? (w - l.w) / 2 : l.first ? o.first || 0 : o.rest || 0; for (const p of l.p) if (p.s === '☐') box(pg, x + dx + p.x + z * 0.08, base - z * 0.05, z * 0.75); else if (p.s === '☆') pg.drawSvgPath(Array.from({ length: 10 }, (_, q) => { const r2 = z * (q % 2 ? 0.19 : 0.45); const t2 = (q * Math.PI) / 5 - Math.PI / 2; return `${q ? 'L' : 'M'}${(r2 * Math.cos(t2)).toFixed(2)} ${(r2 * Math.sin(t2)).toFixed(2)}`; }).join('') + 'Z', { x: x + dx + p.x + z / 2, y: base + z * 0.33, borderWidth: 0.8, borderColor: hex('555e73') }); else text(pg, p.s, x + dx + p.x, base, p.f, z, p.c); });

  if (style === 'cards' || style === 'labels') {
    const b = blocks.find((x) => x.t === 'grid'); const pg = pdf.addPage([b.pw * MM, b.ph * MM]); const [w, h] = [b.w * MM, b.h * MM]; const x0 = ((b.pw - b.c * b.w - (b.c - 1) * b.gx) / 2) * MM; const y0 = ph0(b); const z = b.pw * MM * 0.0142;
    gridCells(b).forEach((cell, i) => {
      const x = x0 + (i % b.c) * (b.w + b.gx) * MM; const top = y0 - Math.floor(i / b.c) * (b.h + b.gy) * MM; if (style === 'cards') pg.drawRectangle({ x, y: top - h, width: w, height: h, borderWidth: 0.5, borderColor: hex(LINE), borderDashArray: [3, 3] });
      const pad = b.pw * MM * 0.028; const iw = w - pad - b.pw * MM * 0.01; let sc = 1; let parts; let total;
      for (;; sc *= 0.92) { parts = cell.map(([s, x2]) => { const fz = z * sc * (s === 'big' ? 1.55 : s === 'small' ? 0.86 : 1); return { fz, s, ls: wrap([x2], iw, fz, { bold: s === 'big', color: s === 'big' ? (style === 'cards' ? BLUE : INK) : s === 'small' ? '5e677b' : INK }) }; }); total = parts.reduce((a, p) => a + p.ls.length * p.fz * 1.3 + (p.s === 'big' ? p.fz * 0.15 : 0), 0); if (total <= h - 2 || sc < 0.4) break; }
      let y = top - (h - total) / 2; for (const p of parts) { drawLines(pg, p.ls, x + pad, y, iw, p.fz, p.fz * 1.3, ''); y -= p.ls.length * p.fz * 1.3 + (p.s === 'big' ? p.fz * 0.15 : 0); }
    });
    text(pg, 'template.cool', b.pw * MM * 0.964 - width('template.cool', small, 6), b.ph * MM * (style === 'labels' ? 0.0045 : 0.012), small, 6, URL_INK);
    return save();
  }
  if (style === 'panels') {
    blocks.filter((b) => b.t === 'table').forEach((b, side) => {
      const pg = pdf.addPage(size); const cw = pw / 3; const z0 = pw * 0.015;
      b.rows[0].forEach((c, i) => {
        const cover = !side && i === 2; const x = cw * i; if (cover || (!side && !i)) pg.drawRectangle({ x, y: 0, width: cw, height: ph, color: hex(cover ? BLUE : 'ebeffb') }); const px = pw * 0.034; const inner = cw - 2 * px; let sc = 1; let parts; let total;
        for (;; sc *= 0.94) { parts = split(c).map((l) => { const h = /^\*\*/.test(l); const z = z0 * sc * (h ? (cover ? 2.2 : 1.45) : 1); return { z, lh: z * (h ? 1.2 : 1.5), ls: wrap([l], inner, z, { color: cover ? 'ffffff' : h ? BLUE : INK }) }; }); total = parts.reduce((a, p) => a + p.ls.length * p.lh, 0); if (total < ph - pw * 0.12 || sc < 0.4) break; }
        let y = ph - pw * 0.05; for (const p of parts) { drawLines(pg, p.ls, x + px, y, inner, p.z, p.lh, ''); y -= p.ls.length * p.lh; } if (!side && i === 1) text(pg, 'template.cool', x + px, y - 24, small, 7, URL_INK);
      });
    });
    return save();
  }

  // Flowing text. Every block becomes parts { h, draw(pg, top), keep }, which are then put on pages.
  const M = k.essay ? { x: 72, y: 72 } : k.center ? { x: 22 * MM, y: 24 * MM } : { x: 20 * MM, y: 18 * MM }; const W = pw - 2 * M.x; const H = ph - 2 * M.y;
  const flow = (list, sc) => {
    const z = k.size * sc; const LH = z * (k.essay && lang === 'de' ? 1.5 : k.lh); const parts = []; const gap = (h, keep) => { if (!h) return; const l = parts.at(-1); if (l?.gap) l.h = Math.max(l.h, h); else parts.push({ h, gap: true, keep }); }; // margins collapse, as in CSS
    const al0 = k.center ? 'c' : ''; const APA = k.essay && lang === 'en';
    const para = (ls, o) => ls.forEach((l, i) => parts.push({ h: o.lh, keep: (i === 0 && ls.length > 1) || i === ls.length - 2 || (o.keep && i === ls.length - 1), draw: (pg, top) => { drawLines(pg, [l], M.x + (o.x || 0), top, W - (o.x || 0), o.z, o.lh, o.al, o); if (!i) o.mark?.(pg, top); } }));
    for (const b of list) {
      if (b.t === 'pb') parts.push({ h: 0, pb: true });
      else if (b.t === 'h') { const hz = k.essay ? (b.l === 1 && lang === 'de' ? 16 : 12) : (k.center ? [0, 36, 17, 11] : [0, 20, 12.5, 11])[b.l] * sc; gap(APA || b.l === 1 && !k.essay ? 0 : hz * (b.l === 3 ? 1 : k.essay ? 0.8 : 1.25)); const lh = APA ? LH : hz * 1.2; para(wrap([b.x], W, hz, { bold: true, color: k.head }), { z: hz, lh, al: APA && b.l < 3 ? 'c' : al0, keep: true }); if (k.rule && b.l === 2) parts.push({ h: hz * 0.15, keep: true, draw: (pg, top) => line(pg, M.x, top - hz * 0.15, M.x + W, top - hz * 0.15) }); if (!APA) gap(hz * [0, 0.5, 0.4, 0.3][b.l], true); }
      else if (b.t === 'p') { const hang = b.al === 'hang' ? { rest: 36 } : APA && !b.al && b.lines.length === 1 ? { first: 36 } : {}; para(wrap(b.lines, W, z, hang), { z, lh: LH, al: b.al === 'hang' ? '' : b.al || al0, ...hang }); gap(APA ? 0 : z * (k.essay ? 0.7 : 0.85)); }
      else if (b.t === 'note') { const nz = (k.center ? 10 : 8) * sc; gap(nz * 0.8); para(wrap([b.x], W, nz, { color: '5e677b' }), { z: nz, lh: nz * 1.42, al: al0 }); gap(nz * 0.5); }
      else if (b.t === 'hr') { gap(z * 0.4); parts.push({ h: 1, draw: (pg, top) => line(pg, M.x, top, M.x + W, top) }); gap(z); }
      else if (b.t === 'ul' || b.t === 'ol' || b.t === 'chk') { b.items.forEach((it, n) => { const ind = z * (b.t === 'chk' ? 1.7 : 1.6); para(wrap([it], W - ind, z), { z, lh: LH, x: ind, al: '', mark: (pg, top) => { const base = top - LH / 2 - z * 0.34; if (b.t === 'chk') box(pg, M.x + 0.5, base - z * 0.04, z * 0.78); else { const m = b.t === 'ol' ? `${n + 1}.` : '•'; text(pg, m, M.x + ind - z * 0.45 - width(m, reg, z), base, reg, z, ink); } } }); gap(z * 0.25); }); gap(z); }
      else if (b.t === 'sign') { const g = z * 2.2; const n = b.names.length; const cw = (W - g * (n - 1)) / n; const sz = 8.5 * Math.min(1, sc); const ls = b.names.map((x) => wrap([x], cw, sz)); const h = Math.max(...ls.map((l) => l.length)) * sz * 1.42 + sz * 0.35; gap(z * 3.6); parts.push({ h, draw: (pg, top) => ls.forEach((l, i) => { const x = M.x + i * (cw + g); const y = top; line(pg, x, y, x + cw, y, '6a7387'); drawLines(pg, l, x, y - sz * 0.35, cw, sz, sz * 1.42, ''); }) }); gap(z); }
      else if (b.t === 'table') {
        const sum = b.w.reduce((a, c) => a + c, 0); const cw = b.w.map((x) => (x / sum) * W); const py = z * 0.36; const px = z * 0.5; const n = b.w.length;
        const mk = (cells, head) => { const o = head ? { bold: true, color: b.border ? k.headInk : k.head } : {}; const ls = cw.map((w, i) => wrap(split(cells[i]), w - px - (b.border ? px : 0), z, o)); const max = Math.max(...ls.map((l) => l.length)); return { ls, max, head }; };
        const rowPart = (r, a, e, head) => ({ h: (e - a) * LH + 2 * py, draw: (pg, top) => { const h = (e - a) * LH + 2 * py; let x = M.x; for (let i = 0; i < n; i++) { if (r.head && b.border) pg.drawRectangle({ x, y: top - h, width: cw[i], height: h, color: hex(k.fill) }); if (b.border) pg.drawRectangle({ x, y: top - h, width: cw[i], height: h, borderWidth: 0.75, borderColor: hex(LINE) }); drawLines(pg, r.ls[i].slice(a, e), x + (b.border ? px : 0), top - py, cw[i] - px - (b.border ? px : 0), z, LH, k.center ? '' : ''); x += cw[i]; } }, ...(head ? { repeat: head } : {}) });
        const head = b.head ? rowPart(mk(b.head, true), 0, mk(b.head, true).max) : null; if (head) parts.push({ ...head, keep: true });
        for (const r of b.rows.map((x) => mk(x, false))) { const fit = Math.max(1, Math.floor((H - 2 * py - (head?.h || 0)) / LH)); for (let a = 0; a < r.max; a += fit) parts.push(rowPart(r, a, Math.min(r.max, a + fit), head)); } gap(z * 1.1);
      }
    }
    while (parts.at(-1)?.gap) parts.pop(); return parts;
  };
  const stamp = (pg, n) => { const z = 7; const w = width('template.cool', small, z); text(pg, 'template.cool', k.center ? (pw - w) / 2 : pw - M.x - w, k.center ? 10 * MM + 11 : k.essay ? 34 : M.y / 2 - 2, small, z, URL_INK); if (k.essay) { const s = String(n); text(pg, s, pw - M.x - width(s, reg, 12), ph - 42, reg, 12, '000000'); } };
  if (k.center) {
    const pages = [[]]; for (const b of blocks) if (b.t === 'pb') pages.push([]); else pages.at(-1).push(b);
    pages.forEach((p) => { let sc = 1; let parts; let h; for (;; sc *= 0.95) { parts = flow(p, sc); h = parts.reduce((a, x) => a + x.h, 0); if (h <= H || sc < 0.35) break; } const pg = pdf.addPage(size); const m = 10 * MM; for (const d of [0, 2.5]) pg.drawRectangle({ x: m + d, y: m + d, width: pw - 2 * (m + d), height: ph - 2 * (m + d), borderWidth: 1.2, borderColor: hex(BLUE) }); let y = ph / 2 + h / 2; for (const x of parts) { x.draw?.(pg, y); y -= x.h; } stamp(pg); });
    return save();
  }
  const parts = flow(blocks, 1); let pg = null; let y = 0; let n = 0; const next = () => { pg = pdf.addPage(size); stamp(pg, ++n); y = ph - M.y; }; next();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; if (p.pb) { next(); continue; } const fresh = y > ph - M.y - 0.5; if (p.gap && fresh) continue;
    let need = p.h; for (let j = i; parts[j]?.keep && parts[j + 1] && !parts[j + 1].pb; j++) need += parts[j + 1].h; if (need > H) need = p.h;
    if (!p.gap && y - need < M.y - 0.5 && !fresh) { next(); if (p.repeat) { p.repeat.draw(pg, y); y -= p.repeat.h; } }
    p.draw?.(pg, y); y -= p.h;
  }
  return save();

  function ph0(b) { return (b.ph - (b.ph - b.r * b.h - (b.r - 1) * b.gy) / 2) * MM; }
  async function save() { pdf.setTitle(title, { showInWindowTitleBar: true }); pdf.setLanguage(lang === 'de' ? 'de-DE' : 'en'); pdf.setCreator('template.cool'); pdf.setProducer('template.cool (pdf-lib)'); await finish?.(pdf); return pdf.save({ useObjectStreams: !finish }); }
}
