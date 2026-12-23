// Spreadsheet model -> .xlsx (with computed results) and HTML preview.
import ExcelJS from 'exceljs';
import { HyperFormula } from 'hyperformula';
const colName = (i) => { let s = ''; i++; while (i) { s = String.fromCharCode(65 + ((i - 1) % 26)) + s; i = Math.floor((i - 1) / 26); } return s; };
const colIdx = (s) => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
const norm = (c) => (c && typeof c === 'object' ? c : { v: c ?? null });
const fmt = (f, lang) => ({ d: lang === 'de' ? 'dd.mm.yyyy' : 'dd mmm yyyy', ds: lang === 'de' ? 'dd.mm.' : 'dd mmm', dd: 'd', c: lang === 'de' ? '#,##0.00 "€"' : '#,##0.00', c0: '#,##0', n2: '0.00', i: '0', y: '0', p: '0%', p2: '0.0%', t: 'hh:mm' }[f]);

// The small address in the last cell of the first row, on every sheet.
export function address(sheets) {
  for (const s of sheets) { const r = s.rows[0]; const x = s.cols.length - 1; if (r[x] !== null && r[x] !== undefined) throw new Error(`${s.name}: no room for the address`); while (r.length < x) r.push(null); r[x] = { v: 'template.cool', s: 'url' }; r.forEach((c, i) => { if (c?.span && i + c.span > x) c.span = x - i; }); }
  return sheets;
}

export function compute(sheets) {
  const hf = HyperFormula.buildFromSheets(Object.fromEntries(sheets.map((s) => [s.name, s.rows.map((r) => r.map((c) => norm(c).v))])), { licenseKey: 'gpl-v3', useArrayArithmetic: false });
  const val = sheets.map((s) => { const id = hf.getSheetId(s.name); return s.rows.map((r, y) => r.map((_, x) => { const v = hf.getCellValue({ sheet: id, row: y, col: x }); if (v && typeof v === 'object') throw new Error(`${s.name}!${colName(x)}${y + 1}: ${v.value} in ${norm(r[x]).v}`); return v; })); });
  return { hf, val };
}

export async function toXlsx(sheets, val, { lang, title }) {
  const wb = new ExcelJS.Workbook(); wb.creator = 'template.cool'; wb.title = title;
  const argb = (h) => ({ argb: `FF${h}` }); const solid = (h) => ({ type: 'pattern', pattern: 'solid', fgColor: argb(h) });
  sheets.forEach((s, si) => {
    const headAt = s.rows.findIndex((r) => r.filter((c) => norm(c).s === 'head').length > 2) + 1;
    const ws = wb.addWorksheet(s.name, { views: [s.rows.length > 45 && headAt ? { state: 'frozen', ySplit: headAt, showGridLines: false } : { showGridLines: false }], pageSetup: { paperSize: lang === 'de' ? 9 : 1, orientation: s.land ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 } } });
    s.cols.forEach((w, i) => { ws.getColumn(i + 1).width = w + 1; });
    s.rows.forEach((r, y) => r.forEach((raw, x) => {
      const c = norm(raw); const cell = ws.getCell(y + 1, x + 1);
      if (typeof c.v === 'string' && c.v.startsWith('=')) cell.value = { formula: c.v.slice(1).replace(/\bMAXIFS\(/g, '_xlfn.MAXIFS('), result: val[si][y][x] ?? '' }; else if (c.v !== null && c.v !== undefined) cell.value = c.v;
      const f = fmt(c.f, lang); if (f) cell.numFmt = f;
      const big = c.s === 'title'; cell.font = { name: 'Arial', size: big ? 18 : c.s === 'url' ? 7 : 10, bold: ['title', 'head', 'total', 'bold'].includes(c.s), color: argb(big ? '3056D3' : c.s === 'head' ? 'FFFFFF' : c.s === 'sub' ? '5E677B' : c.s === 'url' ? '747D91' : '1B2130') };
      if (c.s === 'head') cell.fill = solid('3056D3'); if (c.s === 'total') cell.fill = solid('E2E9FA'); if (c.s === 'in') cell.fill = solid('FFFBE6');
      const num = c.f && c.f !== 'dd'; cell.alignment = { vertical: 'middle', horizontal: num || c.s === 'url' ? 'right' : c.f === 'dd' ? 'center' : 'left', wrapText: c.s === 'head' || (c.s === 'in' && !num && s.cols[x] > 25) };
      if (raw !== null && raw !== undefined && !['title', 'sub', 'url'].includes(c.s)) { const b = { style: 'thin', color: argb('DDE2EC') }; cell.border = { top: b, left: b, bottom: b, right: b }; }
      if (big) ws.getRow(y + 1).height = 28;
    }));
    (s.cf || []).forEach((c, i) => ws.addConditionalFormatting({ ref: c.ref, rules: [{ type: 'expression', priority: i + 1, stopIfTrue: true, formulae: [c.formula], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: argb(c.color.toUpperCase()) } } }] }));
    for (const li of [s.list || []].flat()) { const [a, b] = li.ref.split(':'); const col = a.replace(/\d/g, ''); for (let i = +a.replace(/\D/g, ''); i <= +b.replace(/\D/g, ''); i++) ws.getCell(`${col}${i}`).dataValidation = { type: 'list', allowBlank: true, formulae: [li.src] }; }
  });
  return wb.xlsx.writeBuffer();
}

const MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
function show(v, f, lang) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v !== 'number') return String(v);
  const nf = (d, o = {}) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d, ...o });
  const D = () => new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5); const p2 = (n) => String(n).padStart(2, '0');
  switch (f) {
    case 'd': { const d = D(); return lang === 'de' ? `${p2(d.getUTCDate())}.${p2(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}` : `${p2(d.getUTCDate())} ${MON.en[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
    case 'ds': { const d = D(); return lang === 'de' ? `${p2(d.getUTCDate())}.${p2(d.getUTCMonth() + 1)}.` : `${p2(d.getUTCDate())} ${MON.en[d.getUTCMonth()]}`; }
    case 'dd': return String(D().getUTCDate());
    case 'c': return nf(2) + (lang === 'de' ? ' €' : ''); case 'c0': return nf(0); case 'n2': return nf(2); case 'i': case 'y': return String(Math.round(v));
    case 'p': return `${Math.round(v * 100)}%`; case 'p2': return `${nf(1, {}).length ? (v * 100).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : ''}%`;
    case 't': { const m = Math.round(v * 1440); return `${p2(Math.floor(m / 60))}:${p2(m % 60)}`; }
    default: return v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 2, useGrouping: false });
  }
}
const shift = (f, dy, dx) => f.replace(/(\$?)\b([A-Z]{1,2})(\$?)(\d+)\b/g, (_, a, c, b, r) => `${a}${a ? c : colName(colIdx(c) + dx)}${b}${b ? r : +r + dy}`);

export function toTable(s, si, { hf, val }, lang, maxRows = 28) {
  const id = hf.getSheetId(s.name); const n = Math.min(maxRows, s.rows.length); const W = s.cols.length;
  const color = (y, x) => { for (const c of s.cf || []) { const [a, b = a] = c.ref.split(':'); const p = (q) => [+q.replace(/\D/g, '') - 1, colIdx(q.replace(/\d/g, ''))]; const [y0, x0] = p(a); const [y1, x1] = p(b); if (y < y0 || y > y1 || x < x0 || x > x1) continue; let v = false; try { v = hf.calculateFormula(`=${shift(c.formula, y - y0, x - x0)}`, id); } catch { /* not visible in the preview */ } if (v === true) return c.color; } return null; };
  let h = `<table class="sheet" style="width:${s.cols.reduce((a, w) => a + w * 7.4 + 10, 0)}px"><colgroup>${s.cols.map((w) => `<col style="width:${w * 7.4 + 10}px">`).join('')}</colgroup>`;
  for (let y = 0; y < n; y++) { h += '<tr>'; for (let x = 0; x < W; x++) { const raw = s.rows[y][x]; const c = norm(raw); const t = show(val[si][y]?.[x], c.f, lang); const bg = color(y, x); const span = c.span ? Math.min(c.span, W - x) : 1; const cls = [c.s, c.f && 'n', c.s === 'in' && !c.f && s.cols[x] > 25 && 'w'].filter(Boolean).join(' '); const st = (bg ? `background:#${bg};` : '') + (raw === undefined || raw === null ? 'border-color:transparent;' : '') + (c.s === 'bold' ? 'font-weight:700;' : ''); h += `<td${cls ? ` class="${cls}"` : ''}${span > 1 ? ` colspan="${span}"` : ''}${st ? ` style="${st}"` : ''}>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</td>`; x += span - 1; } h += '</tr>'; }
  return `${h}</table>`;
}
