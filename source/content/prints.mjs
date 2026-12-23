// Printables, drawn in millimetres. Each entry returns pages { w, h, svg } for the paper it is given.
import { isoWeek } from './sheets.mjs';
import { COLORING } from './coloring.mjs';
import { COLORING2 } from './coloring-more.mjs';
const G = '#3056d3'; const Y = '#f2c230'; const INK = '#1b2130'; const GREY = '#747d91'; const HAIR = '#b9c1d2'; const SOFT = '#ebeffb';
const FIVE = ['#d5ebe2', '#fdf0b8', '#f9d9c4', '#d3e0f3', '#e6d9ee'];
const r2 = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const MONTHS = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'] };
const DAYS = { en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], de: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'] };
export const holidays = (lang) => (lang === 'de' ? { '1-1': 'Neujahr', '3-26': 'Karfreitag', '3-29': 'Ostermontag', '5-1': 'Tag der Arbeit', '5-6': 'Christi Himmelfahrt', '5-17': 'Pfingstmontag', '10-3': 'Dt. Einheit', '12-25': '1. Weihnachtstag', '12-26': '2. Weihnachtstag' } : {});

class Page {
  constructor(size, land = false) { [this.w, this.h] = land ? [size.h, size.w] : [size.w, size.h]; this.o = []; }
  raw(s) { this.o.push(s); return this; }
  rect(x, y, w, h, { fill = 'none', stroke = HAIR, sw = 0.25, r = 0, dash } = {}) { return this.raw(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"${r ? ` rx="${r}"` : ''} fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`); }
  line(x1, y1, x2, y2, { stroke = HAIR, sw = 0.25, dash } = {}) { return this.raw(`<path d="M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}" fill="none" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`); }
  circle(x, y, r, { fill = 'none', stroke = HAIR, sw = 0.25, dash } = {}) { return this.raw(`<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`); }
  path(d, { fill = 'none', stroke = INK, sw = 0.35, dash, tf, cap } = {}) { return this.raw(`<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${tf ? r2(sw / Math.abs(tf.match(/scale\((-?[\d.]+)/)[1])) : sw}" stroke-linejoin="round"${cap ? ' stroke-linecap="round"' : ''}` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}${tf ? ` transform="${tf}"` : ''}/>`); }
  text(x, y, s, size = 3.5, { fill = INK, bold, al = 'start', rot } = {}) { return this.raw(`<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" fill="${fill}"${bold ? ' font-weight="700"' : ''}${al !== 'start' ? ` text-anchor="${al}"` : ''}${rot ? ` transform="rotate(${rot} ${r2(x)} ${r2(y)})"` : ''}>${esc(s)}</text>`); }
  title(s, x = 14, y = 21) { return this.text(x, y, s, 8, { bold: true, fill: G }); }
  field(x, y, w, label) { this.text(x, y, label, 3.2, { fill: GREY }); const o = label.length * 1.75 + 2; return this.line(x + o, y + 0.6, x + w, y + 0.6); }
  lines(x, y, w, n, gap) { for (let i = 0; i < n; i++) this.line(x, y + i * gap, x + w, y + i * gap); return this; }
  done(side) { if (side) this.text(this.w - 4.4, this.h / 2, 'template.cool', 2.4, { al: 'middle', fill: GREY, rot: -90 }); else this.text(this.w - 8, this.h - 4.2, 'template.cool', 2.4, { al: 'end', fill: GREY }); return { w: this.w, h: this.h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}mm" height="${this.h}mm" viewBox="0 0 ${this.w} ${this.h}" font-family="Arial, Helvetica, sans-serif">${this.o.join('')}</svg>` }; }
}
const poly = (pts) => `M${pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L')}Z`;
const polar = (cx, cy, r, deg) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
const CUT = { stroke: INK, sw: 0.4 }; const FOLD = { stroke: GREY, sw: 0.3, dash: '2 1.4' };
const at = (d, x, y, s, o = {}) => [d, { ...o, tf: `translate(${r2(x)} ${r2(y)}) scale(${s})` }];

const HEART = 'M50 90C20 66 0 50 0 27C0 11 12 0 27 0C37 0 46 6 50 15C54 6 63 0 73 0C88 0 100 11 100 27C100 50 80 66 50 90Z';
const starPts = (cx, cy, r, n, inner) => Array.from({ length: n * 2 }, (_, i) => polar(cx, cy, i % 2 ? r * inner : r, i * 180 / n));
const treePts = (cx, y, w, h) => [[0, 0], [0.2, 0.3], [0.11, 0.3], [0.35, 0.6], [0.2, 0.6], [0.5, 0.9], [0.08, 0.9], [0.08, 1]].flatMap(([a, b], i) => (i ? [[cx + a * w, y + b * h]] : [[cx, y]])).concat([[0.08, 1], [0.08, 0.9], [0.5, 0.9], [0.2, 0.6], [0.35, 0.6], [0.11, 0.3], [0.2, 0.3]].map(([a, b]) => [cx - a * w, y + b * h]));
// Snowflakes: cuts are given as [radius, angle] in a 30 degree wedge.
const FLAKES = [
  { edge: [[90, 0], [62, 13], [74, 30]], cuts: [[0, [[74, 0], [62, 7], [52, 0]]], [0, [[38, 0], [30, 12], [22, 0]]], [30, [[58, 30], [48, 17], [38, 30]]]] },
  { edge: [[90, 0], [80, 5], [70, 5], [76, 12], [56, 16], [66, 30]], cuts: [[0, [[78, 0], [70, 2.5], [62, 0]]], [0, [[54, 0], [48, 9], [36, 0]]], [0, [[26, 0], [21, 11], [14, 0]]], [30, [[56, 30], [50, 23], [43, 30]]], [30, [[38, 30], [31, 15], [25, 30]]]] },
  { edge: [[92, 0], [84, 4], [78, 3], [82, 9], [72, 9], [64, 6], [69, 14], [56, 17], [70, 30]], cuts: [[0, [[74, 0], [68, 3], [58, 0]]], [0, [[52, 0], [50, 7], [44, 7], [40, 0]]], [0, [[33, 0], [30, 10], [25, 10], [22, 0]]], [30, [[63, 30], [57, 25], [51, 30]]], [30, [[46, 30], [44, 21], [38, 19], [35, 30]]], [30, [[28, 30], [21, 16], [17, 30]]]] },
];
function flake(p, f, cx, cy, s, o) {
  const all = []; for (let k = 0; k < 6; k++) { all.push(...f.edge.map(([r, a]) => polar(cx, cy, r * s, k * 60 + a)), ...f.edge.slice(0, -1).reverse().map(([r, a]) => polar(cx, cy, r * s, k * 60 + 60 - a)).slice(0, -1)); }
  const holes = f.cuts.flatMap(([e, pts]) => Array.from({ length: 6 }, (_, k) => poly([...pts.map(([r, a]) => polar(cx, cy, r * s, k * 60 + a)), ...pts.slice(1, -1).reverse().map(([r, a]) => polar(cx, cy, r * s, k * 60 + 2 * e - a))])));
  p.path(poly(all) + holes.join(''), { fill: 'none', ...o });
}
const wing = { up: 'M50 34C46 10 26 -4 10 2C-6 8 0 38 14 46C26 52 42 50 50 46Z', low: 'M50 46C38 50 20 50 14 60C8 72 18 88 30 86C42 84 48 66 50 56Z' };
function butterfly(p, x, y, s, deco) {
  for (const tf of [`translate(${r2(x)} ${r2(y)}) scale(${s})`, `translate(${r2(x + 100 * s)} ${r2(y)}) scale(${-s} ${s})`]) {
    const a = (d, o = {}) => p.path(d, { sw: 0.4, tf, ...o });
    a(wing.up); a(wing.low);
    if (deco) { a('M42 34C38 18 26 8 14 10C4 14 10 34 20 39C28 43 38 42 42 40Z'); a('M42 54C34 54 24 55 21 62C18 71 24 79 30 78C38 76 42 64 44 57Z'); a('M12 18a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z'); a('M24 27a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z'); a('M25 67a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z'); a('M14 28C18 32 22 33 26 35'); }
    a('M50.5 27C48 18 44 12 38 9', { cap: true });
  }
  p.path('M50 25C54 25 54 32 53 36C54.5 48 53 60 50 66C47 60 45.5 48 47 36C46 32 46 25 50 25Z', { fill: '#fff', sw: 0.4, tf: `translate(${r2(x)} ${r2(y)}) scale(${s})` });
}
const PUMPKIN = 'M100 12C70 -2 8 10 4 80C0 150 50 172 100 160C150 172 200 150 196 80C192 10 130 -2 100 12Z';
const FACES = [
  ['M40 62L62 30L84 62Z', 'M116 62L138 30L160 62Z', 'M90 92L100 74L110 92Z', 'M32 98C55 118 145 118 168 98C160 142 40 142 32 98Z'],
  ['M42 50a18 22 0 1 0 36 0a18 22 0 1 0 -36 0Z', 'M122 50a18 22 0 1 0 36 0a18 22 0 1 0 -36 0Z', 'M94 86a6 5 0 1 0 12 0a6 5 0 1 0 -12 0Z', 'M80 122a20 22 0 1 0 40 0a20 22 0 1 0 -40 0Z', 'M38 20C48 10 66 10 76 18C66 18 50 19 38 20Z', 'M162 20C152 10 134 10 124 18C134 18 150 19 162 20Z'],
  ['M34 34L86 56C82 74 50 76 34 34Z', 'M166 34L114 56C118 74 150 76 166 34Z', 'M92 90L108 90L100 78Z', 'M36 134C60 100 140 100 164 134L150 128L142 136L130 122L122 132L108 118L100 130L92 118L78 132L70 122L58 136L50 128Z'],
  ['M28 26C50 34 72 44 88 64C66 72 38 62 28 26Z', 'M172 26C150 34 128 44 112 64C134 72 162 62 172 26Z', 'M94 74L98 92L88 90Z', 'M106 74L102 92L112 90Z', 'M20 92L42 104L50 122L62 108L74 128L86 111L100 132L114 111L126 128L138 108L150 122L158 104L180 92C172 128 152 146 142 148L132 134L122 151L110 137L100 153L90 137L78 151L68 134L58 148C48 146 28 128 20 92Z'],
];

export const PRINTS = {
  ...COLORING, ...COLORING2,
  calendar(L, lang, S) {
    const hol = holidays(lang); const pages = [];
    const y = new Page(S); y.text(14, 26, '2027', 17, { bold: true, fill: G });
    y.text(y.w - 14, 26, L('Weeks start on Monday', 'Mit Kalenderwochen und bundesweiten Feiertagen'), 3.2, { al: 'end', fill: GREY });
    const cw = (y.w - 28 - 12) / 3; const ch = (y.h - 48) / 4;
    const info = (m) => ({ first: (new Date(Date.UTC(2027, m, 1)).getUTCDay() + 6) % 7, n: new Date(Date.UTC(2027, m + 1, 0)).getUTCDate() });
    MONTHS[lang].forEach((name, m) => {
      const x0 = 14 + (m % 3) * (cw + 6); const y0 = 38 + Math.floor(m / 3) * ch; const { first, n } = info(m); const c = cw / 8;
      y.text(x0, y0, name, 4.6, { bold: true }); y.line(x0, y0 + 2, x0 + cw, y0 + 2, { stroke: G, sw: 0.5 });
      DAYS[lang].forEach((d, i) => y.text(x0 + c * (i + 1.5), y0 + 7, d.slice(0, lang === 'de' ? 2 : 1), 2.7, { al: 'middle', fill: GREY }));
      for (let d = 1; d <= n; d++) { const k = first + d - 1; const yy = y0 + 12.4 + Math.floor(k / 7) * 5.6; const h = hol[`${m + 1}-${d}`]; if (h) y.circle(x0 + c * (k % 7 + 1.5), yy - 1.15, 2.4, { fill: Y, stroke: null }); if (d === 1 || k % 7 === 0) y.text(x0 + c * 0.5, yy, isoWeek(2027, m, d), 2.3, { al: 'middle', fill: '#939bac' }); y.text(x0 + c * (k % 7 + 1.5), yy, d, 3.2, { al: 'middle', bold: k % 7 > 4, fill: k % 7 > 4 ? G : INK }); }
    });
    pages.push(y.done());
    MONTHS[lang].forEach((name, m) => {
      const p = new Page(S, true); const { first, n } = info(m); const rows = Math.ceil((first + n) / 7);
      p.text(14, 22, name, 11, { bold: true, fill: G }); p.text(p.w - 14, 22, '2027', 11, { al: 'end', fill: GREY });
      const x0 = 22; const c = (p.w - 14 - x0) / 7; const top = 34; const rh = (p.h - top - 12) / rows;
      DAYS[lang].forEach((d, i) => p.text(x0 + c * i + 2, top - 3, d, 3.4, { bold: true, fill: i > 4 ? G : INK }));
      for (let k = 0; k < rows * 7; k++) { const d = k - first + 1; const x = x0 + (k % 7) * c; const yy = top + Math.floor(k / 7) * rh; const ok = d >= 1 && d <= n; p.rect(x, yy, c, rh, { fill: !ok ? '#f6f7fb' : k % 7 > 4 ? SOFT : '#fff' }); if (k % 7 === 0) p.text(18, yy + 6, isoWeek(2027, m, d), 3, { al: 'middle', fill: GREY }); if (ok) { p.text(x + 2, yy + 6.2, d, 5, { bold: true }); const h = hol[`${m + 1}-${d}`]; if (h) { p.rect(x, yy + rh - 6, c, 6, { fill: Y, stroke: null }); p.text(x + 2, yy + rh - 1.9, h, 3); } } }
      p.text(18, top - 3, L('Wk', 'KW'), 2.8, { al: 'middle', fill: GREY });
      pages.push(p.done());
    });
    return pages;
  },
  weekly(L, lang, S) {
    const p = new Page(S, true); p.title(L('Weekly planner', 'Wochenplaner')); p.field(p.w - 104, 20, 90, L('Week', 'Woche'));
    const W = p.w - 28;
    [1, 2, 3].forEach((n, i) => { const x = 14 + i * (W / 3); p.circle(x + 3.2, 32, 3.2, { fill: Y, stroke: null }); p.text(x + 3.2, 33.3, n, 3.6, { al: 'middle', bold: true }); p.line(x + 9, 34, x + W / 3 - 5, 34); });
    const c = W / 7; const top = 42; const hh = p.h - top - 56;
    DAYS[lang].forEach((d, i) => { p.rect(14 + i * c, top, c, 9, { fill: i > 4 ? '#d9e1f8' : G, stroke: '#fff' }); p.text(14 + i * c + 2.5, top + 6, d, 3.6, { bold: true, fill: i > 4 ? G : '#fff' }); p.rect(14 + i * c, top + 9, c, hh); p.lines(14 + i * c + 2.5, top + 18, c - 5, Math.floor((hh - 6) / 8), 8); });
    const b = top + hh + 17; const half = W / 2 - 3;
    p.text(14, b, L('No day yet', 'Noch ohne Tag'), 3.8, { bold: true, fill: G }); p.text(14 + half + 6, b, L('Notes', 'Notizen'), 3.8, { bold: true, fill: G });
    for (let i = 0; i < 8; i++) { const x = 14 + (i % 2) * (half / 2 + 1); const yy = b + 9 + Math.floor(i / 2) * 7; p.rect(x, yy - 3.4, 3.4, 3.4, { r: 0.6, stroke: GREY }); p.line(x + 5.5, yy, x + half / 2 - 2, yy); }
    p.lines(14 + half + 6, b + 9, half, 4, 7);
    return [p.done()];
  },
  daily(L, lang, S) {
    const p = new Page(S); p.title(L('Daily planner', 'Tagesplaner')); p.field(p.w - 84, 20, 70, L('Date', 'Datum'));
    const top = 32; const rh = (p.h - top - 14) / 17; const lw = (p.w - 28) * 0.52;
    for (let i = 0; i < 17; i++) { const y = top + i * rh; p.rect(14, y, lw, rh, { fill: i % 2 ? '#fff' : '#f6f8fc' }); p.text(16.5, y + 6, lang === 'de' ? `${6 + i} Uhr` : `${((5 + i) % 12) + 1} ${6 + i < 12 ? 'am' : 'pm'}`, 3.4, { bold: true, fill: G }); p.line(32, y + rh / 2, 14 + lw, y + rh / 2, { dash: '0.6 1' }); p.line(32, y, 32, y + rh); }
    const x = 14 + lw + 7; const w = p.w - 14 - x; let y = top + 4; const hd = (t) => { p.text(x, y, t, 4, { bold: true, fill: G }); y += 9; };
    hd(L('Three main tasks', 'Drei Hauptaufgaben')); for (let i = 1; i < 4; i++) { p.circle(x + 3, y, 3, { fill: Y, stroke: null }); p.text(x + 3, y + 1.3, i, 3.6, { al: 'middle', bold: true }); p.line(x + 8.5, y + 2, x + w, y + 2); y += 10; }
    y += 4; hd(L('Small tasks', 'Kleinkram')); const small = Math.floor((p.h - 14 - y - 120) / 7.5) + 2; for (let i = 0; i < small; i++) { p.rect(x, y - 3.2, 3.6, 3.6, { r: 0.6, stroke: GREY }); p.line(x + 6, y + 0.4, x + w, y + 0.4); y += 7.5; }
    y += 4; hd(L('Meals', 'Mahlzeiten')); for (const m of [L('Breakfast', 'Frühstück'), L('Lunch', 'Mittagessen'), L('Dinner', 'Abendessen')]) { p.field(x, y, w, m); y += 8; }
    y += 4; hd(L('Water', 'Trinken')); for (let i = 0; i < 8; i++) p.path(`M${r2(x + i * 8.6)} ${r2(y - 4)}h6l-0.9 7.5h-4.2Z`, { stroke: GREY, sw: 0.3 }); y += 14;
    hd(L('What went well', 'Das war gut')); y -= 1; while (y < p.h - 13) { p.line(x, y, x + w, y); y += 8; }
    return [p.done()];
  },
  todo(L, lang, S) {
    const p = new Page(S); p.title(L('To-do list', 'To-do-Liste')); p.field(p.w - 84, 20, 70, L('Date', 'Datum'));
    const W = p.w - 28; p.rect(14, 30, W, 43, { fill: '#fdf3c4', stroke: null, r: 2 }); p.text(19, 38, L('Must happen today', 'Muss heute sein'), 4, { bold: true });
    for (let i = 0; i < 3; i++) { const y = 49 + i * 9; p.rect(19, y - 4.4, 4.6, 4.6, { r: 0.8, stroke: INK, sw: 0.35, fill: '#fff' }); p.line(27, y, p.w - 19, y, { stroke: '#c9b768' }); }
    const top = 88; const gap = (p.h - top - 14) / 21; p.text(22, top - 5, L('Everything else', 'Alles andere'), 4, { bold: true, fill: G }); p.text(p.w - 47, top - 5, L('Priority', 'Priorität'), 3, { al: 'middle', fill: GREY }); p.text(p.w - 24, top - 5, L('Due', 'Bis'), 3, { al: 'middle', fill: GREY });
    for (let i = 1; i <= 21; i++) { const y = top + i * gap - 1; p.rect(14, y - 4.2, 4.2, 4.2, { r: 0.8, stroke: GREY }); p.line(22, y, p.w - 60, y); [0, 1, 2].forEach((k) => p.circle(p.w - 52 + k * 5, y - 2, 1.6, { stroke: GREY })); p.line(p.w - 34, y, p.w - 14, y); }
    return [p.done()];
  },
  habit(L, lang, S) {
    const p = new Page(S, true); p.title('Habit Tracker'); p.field(p.w - 94, 20, 80, L('Month', 'Monat'));
    const lw = 54; const c = (p.w - 28 - lw) / 31; const top = 40; const rh = (p.h - top - 32) / 12;
    p.text(14, top - 3, L('Habit', 'Gewohnheit'), 3.6, { bold: true, fill: G });
    for (let d = 0; d < 31; d++) p.text(14 + lw + c * (d + 0.5), top - 3, d + 1, 2.9, { al: 'middle', fill: GREY });
    for (let i = 0; i < 12; i++) { const y = top + i * rh; p.line(14, y + rh, p.w - 14, y + rh, { stroke: '#dbe0eb' }); p.text(14, y + rh - 3, i + 1, 3.2, { fill: GREY }); for (let d = 0; d < 31; d++) p.rect(14 + lw + c * d + 0.5, y + (rh - c) / 2 + 0.5, c - 1, c - 1, { r: 1, stroke: G, fill: FIVE[i % 5], sw: 0.2 }); }
    p.field(14, p.h - 16, p.w - 28, L('My reward', 'Meine Belohnung'));
    return [p.done()];
  },
  meal(L, lang, S) {
    const p = new Page(S, true); p.title(L('Meal planner', 'Essensplan')); p.field(p.w - 104, 20, 90, L('Week', 'Woche'));
    const heads = [L('Breakfast', 'Frühstück'), L('Lunch', 'Mittagessen'), L('Dinner', 'Abendessen'), L('Notes', 'Notizen')]; const a = 32; const c = (p.w - 28 - a) / 4; const top = 30; const rh = (p.h - top - 22) / 7;
    heads.forEach((h, i) => { p.rect(14 + a + i * c, top, c, 9, { fill: G, stroke: '#fff' }); p.text(14 + a + i * c + 3, top + 6, h, 3.8, { bold: true, fill: '#fff' }); });
    DAYS[lang].forEach((d, r) => { const y = top + 9 + r * rh; p.rect(14, y, a, rh, { fill: r > 4 ? '#fdf3c4' : SOFT, stroke: '#fff' }); p.text(17, y + rh / 2 + 1.4, d, 3.8, { bold: true }); heads.forEach((_, i) => p.rect(14 + a + i * c, y, c, rh)); });
    const q = new Page(S); q.title(L('Shopping list', 'Einkaufsliste'));
    const secs = [L('Fruit and vegetables', 'Obst und Gemüse'), L('Bread', 'Brot'), L('Milk, eggs, cheese', 'Milch, Eier, Käse'), L('Meat, fish, plant-based', 'Fleisch, Fisch, Pflanzliches'), L('Pasta, rice, tins', 'Nudeln, Reis, Dosen'), L('Frozen', 'Tiefkühl'), L('Drinks', 'Getränke'), L('Household', 'Haushalt')];
    const cw = (q.w - 34) / 2; const bh = (q.h - 44) / 4;
    secs.forEach((s, i) => { const x = 14 + (i % 2) * (cw + 6); const y = 30 + Math.floor(i / 2) * bh; q.rect(x, y, cw, 8, { fill: FIVE[i % 5], stroke: null, r: 1.5 }); q.text(x + 3, y + 5.5, s, 3.8, { bold: true }); const n = Math.floor((bh - 14) / 7.2); for (let k = 0; k < n; k++) { const yy = y + 15.5 + k * 7.2; q.rect(x, yy - 3.4, 3.6, 3.6, { r: 0.6, stroke: GREY }); q.line(x + 6, yy, x + cw, yy); } });
    return [p.done(), q.done()];
  },
  lined(L, lang, S) {
    const gaps = lang === 'de' ? [10, 9, 7] : [8.7, 7.1, 6.4];
    const out = gaps.map((g) => { const p = new Page(S); for (let y = 28; y < p.h - 12; y += g) p.line(8, y, p.w - 8, y, { stroke: '#9fb3c4' }); p.line(lang === 'de' ? p.w - 35 : 32, 0 + 8, lang === 'de' ? p.w - 35 : 32, p.h - 8, { stroke: '#e07a5f' }); return p.done(); });
    const p = new Page(S); for (let y = 24; y + 15 < p.h - 10; y += 23) { p.rect(14, y + 5, p.w - 28, 5, { fill: '#eef4fa', stroke: null }); [0, 5, 10, 15].forEach((d) => p.line(14, y + d, p.w - 14, y + d, { stroke: d === 10 ? '#5b7d99' : '#9fb3c4', sw: d === 10 ? 0.45 : 0.2, dash: d === 5 ? '1.5 1' : undefined })); }
    out.push(p.done()); return out;
  },
  graph(L, lang, S) {
    const grid = (p, step, col, sw) => { const nx = Math.floor((p.w - 10) / 10) * 10; const ny = Math.floor((p.h - 10) / 10) * 10; const x0 = (p.w - nx) / 2; const y0 = (p.h - ny) / 2; let d = ''; for (let i = 0; i <= nx + 0.01; i += step) d += `M${r2(x0 + i)} ${r2(y0)}v${ny}`; for (let i = 0; i <= ny + 0.01; i += step) d += `M${r2(x0)} ${r2(y0 + i)}h${nx}`; p.path(d, { stroke: col, sw }); return { nx, ny, x0, y0 }; };
    const a = new Page(S); grid(a, 5, '#b7c3cc', 0.18);
    const b = new Page(S); grid(b, 1, '#efc9b8', 0.08); grid(b, 5, '#e5ab92', 0.14); grid(b, 10, '#d98a6a', 0.24);
    const c = new Page(S); { const nx = Math.floor((c.w - 10) / 10) * 10; const ny = Math.floor((c.h - 10) / 10) * 10; const x0 = (c.w - nx) / 2; const y0 = (c.h - ny) / 2; let d = ''; for (let y = 0; y <= ny; y += 5) for (let x = 0; x <= nx; x += 5) d += `M${r2(x0 + x)} ${r2(y0 + y)}h0`; c.path(d, { stroke: '#8d9aa3', sw: 0.45, cap: true }); }
    const e = new Page(S); { const s = 5; const h = s * Math.sqrt(3) / 2; const nx = Math.floor((e.w - 12) / (2 * h)) * 2; const x0 = (e.w - nx * h) / 2; const y0 = 6; const y1 = y0 + Math.floor((e.h - 14) / s) * s; let d = ''; for (let i = 0; i <= nx; i++) d += `M${r2(x0 + i * h)} ${y0}V${y1}`;
      const t = 1 / Math.sqrt(3); const w = nx * h; for (let k = -nx / 2 * s; k <= y1 - y0; k += s) for (const sg of [1, -1]) { const ya = sg > 0 ? y0 + k : y0 + k + w * t; const X = (y) => (y - ya) / (sg * t); let xa = 0; let xb = w; const lo = Math.min(X(y0), X(y1)); const hi = Math.max(X(y0), X(y1)); xa = Math.max(xa, lo); xb = Math.min(xb, hi); if (xb > xa) d += `M${r2(x0 + xa)} ${r2(ya + sg * t * xa)}L${r2(x0 + xb)} ${r2(ya + sg * t * xb)}`; }
      e.path(d, { stroke: '#b7c3cc', sw: 0.16 }); }
    return [a, b, c, e].map((p) => p.done());
  },
  cornell(L, lang, S) {
    const p = new Page(S); p.field(14, 18, 105, L('Topic', 'Thema')); p.field(126, 18, p.w - 140, L('Date', 'Datum'));
    const x = 14 + 58; const bot = p.h - 62; p.line(14, 24, p.w - 14, 24, { stroke: G, sw: 0.6 }); p.line(x, 24, x, bot, { stroke: G, sw: 0.6 }); p.line(14, bot, p.w - 14, bot, { stroke: G, sw: 0.6 });
    p.text(14, 31, L('Questions, key words', 'Fragen, Stichwörter'), 3.6, { bold: true, fill: G }); p.text(x + 4, 31, L('Notes', 'Notizen'), 3.6, { bold: true, fill: G }); p.text(14, bot + 7, L('Summary', 'Zusammenfassung'), 3.6, { bold: true, fill: G });
    for (let y = 41; y < bot - 3; y += 8) p.line(x + 4, y, p.w - 14, y); p.lines(14, bot + 17, p.w - 28, 4, 9.5);
    return [p.done()];
  },
  timetable(L, lang, S) {
    return [0, 1].map((col) => { const p = new Page(S, true); p.title(L('Class schedule', 'Stundenplan')); p.field(p.w - 124, 20, 60, L('Name', 'Name')); p.field(p.w - 60, 20, 46, L('Class', 'Klasse'));
      const a = 30; const c = (p.w - 28 - a) / 5; const top = 30; const rh = (p.h - top - 22) / 10; p.text(17, top + 6, L('Time', 'Zeit'), 3.6, { bold: true, fill: G });
      DAYS[lang].slice(0, 5).forEach((d, i) => { const x = 14 + a + i * c; p.rect(x, top, c, 9, { fill: col ? ['#8cc7b4', Y, '#f0a988', '#9dbce6', '#c3a6d4'][i] : SOFT, stroke: '#fff' }); p.text(x + 3, top + 6.1, d, 4, { bold: true }); for (let r = 0; r < 10; r++) p.rect(x, top + 9 + r * rh, c, rh, { fill: col ? FIVE[i] : '#fff', stroke: col ? '#fff' : HAIR, sw: col ? 0.6 : 0.25 }); });
      for (let r = 0; r < 10; r++) { p.rect(14, top + 9 + r * rh, a, rh, { fill: '#fff', stroke: col ? '#fff' : HAIR }); p.text(17, top + 9 + r * rh + rh / 2 + 1.6, r + 1, 4.4, { bold: true, fill: G }); p.line(24, top + 9 + r * rh + rh / 2 + 2, 14 + a - 3, top + 9 + r * rh + rh / 2 + 2); }
      return p.done(); });
  },
  storyboard(L, lang, S) {
    const p = new Page(S); p.title('Storyboard'); p.field(p.w - 104, 20, 90, L('Project', 'Projekt'));
    const cw = (p.w - 36) / 2; const fh = cw * 9 / 16; const bh = (p.h - 42) / 3;
    for (let i = 0; i < 6; i++) { const x = 14 + (i % 2) * (cw + 8); const y = 30 + Math.floor(i / 2) * bh; p.rect(x, y, cw, fh, { stroke: INK, sw: 0.5 }); p.rect(x, y, 8, 6, { fill: G, stroke: null }); p.text(x + 4, y + 4.3, i + 1, 3.6, { al: 'middle', bold: true, fill: '#fff' }); [L('Picture', 'Bild'), L('Sound', 'Ton'), L('Duration', 'Dauer')].forEach((t, k) => p.field(x, y + fh + 7 + k * 7.5, cw, t)); }
    const q = new Page(S); const W = q.w - 28; const H = q.h - 28; const g = 4; const b = (x, y, w, h) => q.rect(14 + x, 14 + y, w, h, { stroke: INK, sw: 0.7 }); const h = (H - 3 * g) / 4;
    b(0, 0, W, h); b(0, h + g, W * 0.38, h); b(W * 0.38 + g, h + g, W * 0.62 - g, h); const y3 = 2 * (h + g); const w3 = (W - 2 * g) / 3; [0, 1, 2].forEach((i) => b(i * (w3 + g), y3, w3, h)); b(0, 3 * (h + g), W * 0.62 - g, h); b(W * 0.62, 3 * (h + g), W * 0.38, h);
    return [p.done(), q.done()];
  },
  venn(L, lang, S) {
    const a = new Page(S, true); a.title(L('Venn diagram', 'Venn-Diagramm')); const r = 68; const cy = a.h / 2 + 12; const cx = a.w / 2;
    a.circle(cx - 42, cy, r, { stroke: G, sw: 0.8, fill: 'rgba(130,158,240,.22)' }).circle(cx + 42, cy, r, { stroke: '#c79a10', sw: 0.8, fill: 'rgba(242,194,48,.18)' });
    a.text(cx, cy - 36, L('Both', 'Beides'), 4, { al: 'middle', bold: true }); [-1, 1].forEach((s) => a.line(cx + s * 78 - 20, cy - 38, cx + s * 78 + 20, cy - 38, { stroke: GREY }));
    const b = new Page(S); b.title(L('Venn diagram', 'Venn-Diagramm')); const R = 56; const y = b.h / 2 + 6; const x = b.w / 2; const d = 38;
    [[0, -d, '140,199,180', G], [-d * 0.95, d * 0.66, '242,194,48', '#c79a10'], [d * 0.95, d * 0.66, '224,122,95', '#c0573b']].forEach(([dx, dy, c, st]) => b.circle(x + dx, y + dy, R, { stroke: st, sw: 0.8, fill: `rgba(${c},.18)` }));
    b.line(x - 20, y - d - 42, x + 20, y - d - 42, { stroke: GREY }); b.line(x - 75, y + 48, x - 40, y + 48, { stroke: GREY }); b.line(x + 40, y + 48, x + 75, y + 48, { stroke: GREY }); b.text(x, y + 1, L('All', 'Alle'), 4, { al: 'middle', bold: true });
    return [a.done(), b.done()];
  },
  bingo(L, lang, S) {
    let seed = 2027; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const card = (p, x, y, w, nums) => { const c = w / 5; 'BINGO'.split('').forEach((l, i) => { p.rect(x + i * c, y, c, c * 0.8, { fill: ['#8cc7b4', Y, '#f0a988', '#9dbce6', '#c3a6d4'][i], stroke: INK, sw: 0.4 }); p.text(x + (i + 0.5) * c, y + c * 0.62, l, c * 0.6, { al: 'middle', bold: true }); for (let r = 0; r < 5; r++) { const yy = y + c * 0.8 + r * c; const mid = i === 2 && r === 2; p.rect(x + i * c, yy, c, c, { fill: mid ? SOFT : '#fff', stroke: INK, sw: 0.4 }); if (mid) { p.path(poly(starPts(x + 2.5 * c, yy + c / 2, c * 0.36, 5, 0.42)), { fill: Y, stroke: null }); } else if (nums) p.text(x + (i + 0.5) * c, yy + c * 0.66, nums[i][r], c * 0.46, { al: 'middle' }); } }); };
    const mk = () => [0, 1, 2, 3, 4].map((i) => { const pool = Array.from({ length: 15 }, (_, k) => i * 15 + k + 1); for (let k = 14; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; } return pool.slice(0, 5); });
    const pages = [0, 1].map(() => { const p = new Page(S); const w = (p.w - 34) / 2; const h = w * 1.16; const gy = (p.h - 2 * h) / 3; for (let i = 0; i < 4; i++) card(p, 12 + (i % 2) * (w + 10), gy + Math.floor(i / 2) * (h + gy), w, mk()); p.line(p.w / 2, 5, p.w / 2, p.h - 5, FOLD); p.line(5, p.h / 2, p.w - 5, p.h / 2, FOLD); return p; });
    const b = new Page(S); b.title('Bingo'); card(b, 18, 32, b.w - 36, null); pages.push(b);
    const k = new Page(S); k.title(L("Caller's sheet", 'Liste für die Spielleitung')); const cw = (k.w - 28) / 5; const rh = (k.h - 62) / 15; 'BINGO'.split('').forEach((l, i) => { k.text(14 + (i + 0.5) * cw, 38, l, 9, { al: 'middle', bold: true, fill: G }); for (let r = 0; r < 15; r++) { k.rect(14 + i * cw, 43 + r * rh, cw, rh); k.rect(18 + i * cw, 43 + r * rh + rh / 2 - 2.2, 4.4, 4.4, { stroke: GREY, r: 0.8 }); k.text(28 + i * cw, 43 + r * rh + rh / 2 + 2, i * 15 + r + 1, 5.4, { bold: true }); } }); pages.push(k);
    return pages.map((p) => p.done());
  },
  fishbone(L, lang, S) {
    const p = new Page(S, true); p.title(L('Fishbone diagram', 'Ishikawa-Diagramm')); const cy = p.h / 2 + 8; const x1 = p.w - 66;
    p.line(14, cy, x1, cy, { stroke: G, sw: 1.4 }); p.path(`M${x1} ${cy - 4}l8 4l-8 4Z`, { fill: G, stroke: null }); p.rect(x1 + 8, cy - 21, 44, 42, { fill: '#fdf3c4', stroke: G, sw: 0.6, r: 2 }); p.text(x1 + 11, cy - 14, 'Problem', 3.8, { bold: true, fill: G });
    const N = [[L('People', 'Mensch'), L('Method', 'Methode'), L('Machine', 'Maschine')], [L('Material', 'Material'), L('Environment', 'Mitwelt'), L('Measurement', 'Messung')]]; const span = (x1 - 22) / 3;
    N.forEach((row, s) => row.forEach((n, i) => { const sg = s ? 1 : -1; const bx = 14 + (i + 1) * span; const tx = bx - 26; const ty = cy + sg * 60; p.line(tx, ty, bx, cy, { stroke: G, sw: 0.8 }); p.rect(tx - 19, s ? ty : ty - 9, 38, 9, { fill: G, stroke: null, r: 1.5 }); p.text(tx, s ? ty + 6.1 : ty - 2.9, n, 4, { al: 'middle', bold: true, fill: '#fff' }); for (let k = 1; k <= 4; k++) { const t = k / 5; const xx = tx + (bx - tx) * t; const yy = ty + (cy - ty) * t; p.line(xx - (span - 32), yy, xx, yy, { stroke: GREY }); } }));
    const q = new Page(S); q.title(L('Five times why', 'Fünfmal Warum')); q.text(14, 32, 'Problem', 3.8, { bold: true, fill: G }); q.rect(14, 35, q.w - 28, 20, { fill: '#fdf3c4', stroke: null, r: 2 }); const bh = (q.h - 60 - 46) / 5;
    for (let i = 0; i < 5; i++) { const y = 62 + i * bh; q.circle(20, y + 7, 6, { fill: G, stroke: null }); q.text(20, y + 8.7, i + 1, 5, { al: 'middle', bold: true, fill: '#fff' }); q.text(31, y + 5, L('Why? Because …', 'Warum? Weil …'), 3.8, { bold: true }); q.rect(31, y + 8, q.w - 45, bh - 13); if (i < 4) q.line(20, y + 15, 20, y + bh - 1, { stroke: G, sw: 0.6 }); }
    q.text(14, q.h - 37, L('Cause we can change, and the measure', 'Ursache, die wir ändern können, und die Maßnahme'), 3.8, { bold: true, fill: G }); q.rect(14, q.h - 34, q.w - 28, 20, { fill: SOFT, stroke: null, r: 2 });
    return [p.done(), q.done()];
  },
  mindmap(L, lang, S) {
    const p = new Page(S, true); const cx = p.w / 2; const cy = p.h / 2; const cols = ['#0b5a49', '#c79a10', '#c0573b', '#3b69a8', '#7d4f9a', '#4d8a35'];
    const rows = [cy - 64, cy, cy + 64];
    [-1, 1].forEach((s, si) => rows.forEach((y, i) => { const c = cols[si * 3 + i]; const ex = cx + s * 62; p.path(`M${cx} ${cy}C${r2(cx + s * 32)} ${cy} ${r2(cx + s * 30)} ${y} ${ex} ${y}`, { stroke: c, sw: 2.2, cap: true }); p.line(ex, y, ex + s * 26, y, { stroke: c, sw: 1.4 }); const kx = ex + s * 26; [-19, 0, 19].forEach((d) => { p.path(`M${kx} ${y}C${r2(kx + s * 8)} ${y} ${r2(kx + s * 5)} ${y + d} ${r2(kx + s * 13)} ${y + d}H${r2(s > 0 ? p.w - 12 : 12)}`, { stroke: c, sw: 0.7 }); }); }));
    p.raw(`<ellipse cx="${cx}" cy="${cy}" rx="34" ry="20" fill="#fdf3c4" stroke="${INK}" stroke-width="0.8"/>`); p.text(cx, cy + 14, L('Topic', 'Thema'), 3.4, { al: 'middle', fill: GREY });
    return [p.done()];
  },
  familytree(L, lang, S) {
    const p = new Page(S, true); p.title(L('Family tree', 'Stammbaum')); p.field(p.w - 104, 20, 90, L('Family', 'Familie'));
    const top = 28; const H = p.h - top - 12; const gw = (p.w - 28) / 4; const bw = gw - 9; const hs = [38, 34, 30, 19];
    const mid = (g, i) => top + H * (i + 0.5) / 2 ** g; const labs = L(['Name', 'Born', 'Died'], ['Name', 'Geboren', 'Gestorben']);
    for (let g = 0; g < 4; g++) for (let i = 0; i < 2 ** g; i++) { const x = 14 + g * gw; const y = mid(g, i); const h = hs[g]; if (g < 3) { p.path(`M${r2(x + bw)} ${r2(y)}h4.5M${r2(x + bw + 4.5)} ${r2(mid(g + 1, i * 2))}V${r2(mid(g + 1, i * 2 + 1))}M${r2(x + bw + 4.5)} ${r2(mid(g + 1, i * 2))}h4.5M${r2(x + bw + 4.5)} ${r2(mid(g + 1, i * 2 + 1))}h4.5`, { stroke: G, sw: 0.5 }); } p.rect(x, y - h / 2, bw, h, { fill: g ? '#fff' : '#fdf3c4', stroke: G, sw: 0.4, r: 2 }); labs.forEach((t, k) => p.field(x + 2.5, y - h / 2 + (h / 3) * (k + 0.72), bw - 5, t)); }
    const q = new Page(S); q.text(q.w / 2, 20, L('My family', 'Meine Familie'), 11, { al: 'middle', bold: true, fill: G }); const cx = q.w / 2; const b = q.h - 18;
    [[0, 84, 57], [-54, 104, 44], [54, 104, 44], [-46, 72, 40], [46, 72, 40], [-36, 68, 36], [36, 68, 36]].forEach(([dx, y, r]) => q.circle(cx + dx, y, r, { fill: '#d5ebe2', stroke: null }));
    q.path(`M${cx - 15} ${b}C${cx - 8} ${b - 40} ${cx - 8} ${b - 70} ${cx - 12} 130H${cx + 12}C${cx + 8} ${b - 70} ${cx + 8} ${b - 40} ${cx + 15} ${b}Z`, { fill: '#d8b894', stroke: null }); q.line(20, b, q.w - 20, b, { stroke: '#8cc7b4', sw: 1.2 });
    const n = (x, y, r, t) => { q.circle(x, y, r, { fill: '#fff', stroke: G, sw: 0.6 }); q.rect(x - 19, y + r + 1.5, 38, 7, { fill: '#fff', stroke: HAIR, r: 2 }); q.text(x, y + 1.2, t, 3, { al: 'middle', fill: GREY }); };
    const gm = L('Grandma', 'Oma'); const gp = L('Grandpa', 'Opa'); [[-72, gm], [-26, gp], [26, gm], [72, gp]].forEach(([d, t]) => n(cx + d, 62, 14, t)); n(cx - 40, 112, 17, L('Mum', 'Mama')); n(cx + 40, 112, 17, L('Dad', 'Papa')); n(cx, 175, 22, L('Me', 'Ich')); n(cx - 62, 190, 14, L('Sibling', 'Geschwister')); n(cx + 62, 190, 14, L('Sibling', 'Geschwister'));
    return [p.done(), q.done()];
  },
  wishlist(L, lang, S) {
    const p = new Page(S); const W = p.w; p.rect(8, 8, W - 16, p.h - 16, { stroke: G, sw: 1.2, r: 5 }).rect(11, 11, W - 22, p.h - 22, { stroke: '#c0573b', sw: 0.5, r: 3.5, dash: '3 2' });
    [[28, 32], [W - 28, 32]].forEach(([x, y]) => p.path(poly(starPts(x, y, 9, 5, 0.42)), { fill: Y, stroke: null })); p.text(W / 2, 36, L('My wish list', 'Mein Wunschzettel'), 12, { al: 'middle', bold: true, fill: G });
    p.field(22, 52, 90, L('My name', 'Ich heiße')); p.field(122, 52, W - 144, L('Age', 'Alter'));
    for (let i = 0; i < 5; i++) { const y = 70 + i * 13; p.path(poly(starPts(26, y - 2, 4, 5, 0.42)), { fill: '#fdf3c4', stroke: '#c79a10', sw: 0.3 }); p.line(35, y + 1, W - 22, y + 1); }
    p.text(22, 142, L('My biggest wish (draw or stick it here)', 'Mein größter Wunsch (malen oder aufkleben)'), 4, { bold: true, fill: G }); p.rect(22, 146, W - 44, p.h - 146 - 46, { r: 3, stroke: G, sw: 0.5 }); p.text(22, p.h - 34, L('This year I am proud that …', 'Dieses Jahr bin ich stolz darauf, dass …'), 4, { bold: true, fill: G }); p.line(22, p.h - 22, W - 22, p.h - 22);
    const q = new Page(S); q.title(L('Gift planner', 'Geschenkeplaner')); q.field(14, 31, 80, L('Occasion', 'Anlass')); q.field(104, 31, q.w - 118, L('Total budget', 'Gesamtbudget'));
    const cols = [[L('For', 'Für'), 0.2], [L('Idea', 'Idee'), 0.36], ['Budget', 0.11], [L('Paid', 'Bezahlt'), 0.11], [L('Bought', 'Gekauft'), 0.11], [L('Wrapped', 'Verpackt'), 0.11]]; const tw = q.w - 28; const rh = (q.h - 62) / 20; let x = 14;
    cols.forEach(([t, f], i) => { const w = tw * f; q.rect(x, 38, w, 9, { fill: G, stroke: '#fff' }); q.text(x + 1.6, 44, t, 3.2, { bold: true, fill: '#fff' }); for (let r = 0; r < 20; r++) { q.rect(x, 47 + r * rh, w, rh); if (i > 3) q.rect(x + w / 2 - 2.2, 47 + r * rh + rh / 2 - 2.2, 4.4, 4.4, { stroke: GREY, r: 0.8 }); } x += w; });
    return [p.done(), q.done()];
  },
  tags(L, lang, S) {
    const p = new Page(S); const w = 46; const h = 80; const x0 = (p.w - 4 * w - 6) / 2; const y0 = (p.h - 3 * h - 6) / 2;
    for (let i = 0; i < 12; i++) { const d = Math.floor(i / 4); const x = x0 + (i % 4) * (w + 2); const y = y0 + d * (h + 3); p.path(`M${r2(x + 10)} ${r2(y)}h${w - 20}l10 12v${h - 12}h${-w}v${-(h - 12)}Z`, { ...CUT, fill: '#fff' }); p.circle(x + w / 2, y + 8, 2.5, CUT);
      if (d === 0) { for (let k = 0; k < 9; k++) p.path(poly(starPts(x + 9 + (k % 3) * 14, y + 21 + Math.floor(k / 3) * 11 + (k % 3 === 1 ? 4 : 0), 2.4 + (k * 2 % 3) * 0.8, 5, 0.42)), { fill: k % 2 ? Y : '#8cc7b4', stroke: null }); }
      if (d === 1) { for (let k = 0; k < 6; k++) p.line(x + 0.3, y + 19 + k * 4.6, x + w - 0.3, y + 19 + k * 4.6, { stroke: k % 2 ? '#e07a5f' : G, sw: 1.8 }); }
      if (d === 2) { p.path(...at(HEART, x + w / 2 - 12, y + 18, 0.24, { fill: '#f0a988', stroke: null })); }
      p.field(x + 5, y + 58, w - 10, L('For', 'Für')); p.field(x + 5, y + 69, w - 10, L('From', 'Von')); }
    const q = new Page(S); const cw = 85; const ch = 80; const qx = (q.w - 2 * cw - 6) / 2; const qy = (q.h - 3 * ch - 8) / 2;
    for (let i = 0; i < 6; i++) { const x = qx + (i % 2) * (cw + 6); const y = qy + Math.floor(i / 2) * (ch + 4); q.rect(x, y, cw, ch, CUT); q.line(x, y + ch / 2, x + cw, y + ch / 2, FOLD); const c = ['#8cc7b4', Y, '#f0a988'][Math.floor(i / 2)]; q.rect(x + 4, y + ch / 2 + 4, cw - 8, ch / 2 - 8, { stroke: c, sw: 0.9, r: 2 }); q.line(x + 16, y + ch - 14, x + cw - 16, y + ch - 14); }
    return [p.done(), q.done()];
  },
  heart(L, lang, S) {
    const a = new Page(S); a.path(...at(HEART, a.w / 2 - 85, a.h / 2 - 76.5, 1.7));
    const b = new Page(S); const put = (p, cm, n, y) => { const s = cm / 10; const g = (p.w - n * cm * 10) / (n + 1); for (let i = 0; i < n; i++) p.path(...at(HEART, g + i * (cm * 10 + g), y, s)); }; put(b, 9, 2, 14); put(b, 7, 2, 108); put(b, 7, 2, 184);
    const c = new Page(S); put(c, 5, 3, 12); put(c, 5, 3, 64); put(c, 5, 3, 116); put(c, 3, 5, 170); put(c, 3, 5, 202); put(c, 3, 5, 234);
    return [a, b, c].map((p) => p.done());
  },
  star(L, lang, S) {
    const st = (p, x, y, r, n = 5, k = 0.382, fold) => { const pts = starPts(x, y, r, n, k); p.path(poly(pts), CUT); if (fold) pts.forEach((q, i) => p.line(x, y, q[0], q[1], i % 2 ? { stroke: GREY, sw: 0.25, dash: '1 1' } : FOLD)); };
    const a = new Page(S); st(a, a.w / 2, a.h / 2 + 8, 95, 5, 0.42, true);
    const b = new Page(S); const w = b.w; st(b, w / 2 - 50, 60, 48); st(b, w / 2 + 50, 60, 48); [0, 1, 2].forEach((i) => st(b, w / 2 + (i - 1) * 64, 136, 32)); [0, 1, 2, 3].forEach((i) => st(b, w / 2 + (i - 1.5) * 47, 191, 22)); for (let i = 0; i < 12; i++) st(b, w / 2 + (i % 6 - 2.5) * 31, 226 + Math.floor(i / 6) * 28, 13);
    const c = new Page(S); st(c, c.w / 2, 82, 70, 6, 0.55, true); st(c, c.w / 2 - 48, 206, 46, 8, 0.5); st(c, c.w / 2 + 48, 206, 46, 8, 0.7);
    return [a, b, c].map((p) => p.done());
  },
  snowflake(L, lang, S) {
    const a = new Page(S); a.title(L('Cutting patterns', 'Schnittmuster')); a.text(14, 29, L('Lay the wedge on the folded paper, tip on the folded centre. Cut away the grey parts.', 'Keil auf das gefaltete Papier legen, Spitze auf die gefaltete Mitte. Die grauen Teile wegschneiden.'), 3.5, { fill: GREY });
    const names = [L('Easy', 'Einfach'), L('Medium', 'Mittel'), L('Delicate', 'Filigran')];
    FLAKES.forEach((f, i) => { const cx = a.w / 2 + (i - 1) * 62; const cy = 146; const q = ([r, g]) => polar(cx, cy, r * 1.08, g - 15); const E = f.edge.map(q); a.path(poly([[cx, cy], ...E]), { fill: '#fff', ...CUT }); a.path(poly([q([99, 0]), ...E, q([99, 30])]), { fill: '#dfe3ec', stroke: GREY, sw: 0.2 }); f.cuts.forEach(([, pts]) => a.path(poly(pts.map(q)), { fill: '#dfe3ec', stroke: INK, sw: 0.4 })); a.line(cx, cy, ...q([99, 0]), FOLD); a.line(cx, cy, ...q([99, 30]), FOLD); a.text(cx, cy + 8, names[i], 4, { al: 'middle', bold: true, fill: G }); flake(a, f, cx, 200, 0.31, { fill: SOFT, stroke: G, sw: 0.3 }); });
    const b = new Page(S); b.title(L('How to fold', 'So wird gefaltet')); const T = L(['1. Cut a square, about 20 × 20 cm.', '2. Fold it into a triangle.', '3. Fold in half. The corner at the bottom is the centre.', '4. Fold into thirds, one side to the front, one to the back or over it.', '5. Cut off the ends, lay on the pattern, cut.', '6. Unfold carefully.'], ['1. Ein Quadrat zuschneiden, etwa 20 × 20 cm.', '2. Zum Dreieck falten.', '3. Halbieren. Die Ecke unten ist die Mitte.', '4. In Drittel falten, beide Seiten liegen übereinander.', '5. Enden abschneiden, Muster auflegen, schneiden.', '6. Vorsichtig aufklappen.']);
    if (lang === 'en') T[3] = '4. Fold into thirds so both sides overlap.';
    const cw = (b.w - 28) / 2; const ch = (b.h - 42) / 3; const Lh = 46; const hh = Lh * Math.SQRT1_2; const P = { fill: SOFT, stroke: G, sw: 0.5 };
    T.forEach((t, i) => { const x = 14 + (i % 2) * cw; const y = 32 + Math.floor(i / 2) * ch; const cx = x + cw / 2; const by = y + 64; b.text(x, y, t, 3.3, { bold: true });
      const v = (r, g) => polar(cx, by, r, g);
      if (i === 0) { b.rect(cx - 25, y + 10, 50, 50, P); b.line(cx - 25, y + 60, cx + 25, y + 10, FOLD); }
      if (i === 1) { b.path(poly([[cx - 36, y + 54], [cx + 36, y + 54], [cx, y + 18]]), P); b.line(cx, y + 54, cx, y + 18, FOLD); b.circle(cx, y + 54, 1.2, { fill: '#c0573b', stroke: null }); }
      if (i === 2) { b.path(poly([v(0, 0), v(Lh, -45), v(Lh, 45)]), P); [-15, 15].forEach((g) => b.line(cx, by, ...v(hh / Math.cos(Math.PI / 12), g), FOLD)); b.circle(cx, by, 1.2, { fill: '#c0573b', stroke: null }); }
      if (i === 3 || i === 4) { b.path(poly([v(0, 0), v(hh / Math.cos(Math.PI / 12), -15), v(Lh, 15)]), P); b.path(poly([v(0, 0), v(hh / Math.cos(Math.PI / 12), 15), v(Lh, -15)]), P); b.circle(cx, by, 1.2, { fill: '#c0573b', stroke: null }); if (i === 4) { b.path(poly([v(0, 0), ...FLAKES[0].edge.map(([r, g]) => v(r * 0.35, g - 15))]), { fill: '#fff', stroke: INK, sw: 0.5 }); FLAKES[0].cuts.forEach(([, pts]) => b.path(poly(pts.map(([r, g]) => v(r * 0.35, g - 15))), { fill: '#c9cfdd', stroke: INK, sw: 0.4 })); b.line(cx - 16, by - hh * 1.0, cx + 16, by - hh * 1.0, { stroke: '#c0573b', sw: 0.6, dash: '2 1.2' }); } }
      if (i === 5) flake(b, FLAKES[0], cx, y + 37, 0.34, P); });
    const c = new Page(S); flake(c, FLAKES[1], c.w / 2, 72, 0.7, CUT); flake(c, FLAKES[0], c.w / 2 - 47, 186, 0.5, CUT); flake(c, FLAKES[2], c.w / 2 + 47, 186, 0.5, CUT); [0, 1, 2, 0].forEach((k, i) => flake(c, FLAKES[k], c.w / 2 + (i - 1.5) * 46, 252, 0.21, CUT));
    return [a, b, c].map((p) => p.done());
  },
  box(L, lang, S) {
    const note = (p) => p.text(14, 12, L('Cut solid lines, fold dashed lines, glue the tabs', 'Durchgezogene Linien schneiden, gestrichelte falten, Laschen kleben'), 3.2, { fill: GREY });
    const a = new Page(S); note(a); { const s = 55; const t = 9; const i = 4; const x = a.w / 2 - s / 2; const y = (a.h - 4 * s - t) / 2 + 4; const x2 = x + s;
      const tabR = (yy) => `L${x2 + t} ${yy + i}V${yy + s - i}L${x2} ${yy + s}`; const tabL = (yy) => `L${x - t} ${yy + s - i}V${yy + i}L${x} ${yy}`; const up = (xa) => `V${y + s}`; void up;
      a.path(`M${x + i} ${y - t}H${x2 - i}L${x2} ${y}${tabR(y)}H${x2 + s}V${y + 2 * s}H${x2}${tabR(y + 2 * s)}${tabR(y + 3 * s)}H${x}${tabL(y + 3 * s)}${tabL(y + 2 * s)}H${x - s}V${y + s}H${x}${tabL(y)}Z`, CUT);
      for (let k = 0; k < 4; k++) a.line(x, y + k * s, x2, y + k * s, FOLD); [x, x2].forEach((X) => a.line(X, y, X, y + 4 * s, FOLD)); }
    const b = new Page(S); note(b); { const W = 90; const H = 60; const d = 25; const t = 10; const x = b.w / 2 - W / 2; const x2 = x + W; const y0 = (b.h - 185) / 2 + 2; const y1 = y0 + d; const y2 = y1 + H; const y3 = y2 + d; const y4 = y3 + H; const y5 = y4 + 15;
      b.path(`M${x} ${y0}H${x2}V${y1}L${x2 + 3} ${y1 - t}H${x2 + d - 3}L${x2 + d} ${y1}V${y2}L${x2 + d - 3} ${y2 + t}H${x2 + 3}L${x2} ${y2}V${y4}L${x2 - 4} ${y5}H${x + 4}L${x} ${y4}V${y2}L${x - 3} ${y2 + t}H${x - d + 3}L${x - d} ${y2}V${y1}L${x - d + 3} ${y1 - t}H${x - 3}L${x} ${y1}Z`, CUT);
      [y1, y2].forEach((y) => b.line(x - d, y, x2 + d, y, FOLD)); [y3, y4].forEach((y) => b.line(x, y, x2, y, FOLD)); [x, x2].forEach((X) => b.line(X, y1, X, y2, FOLD));
      b.text(b.w / 2, (y1 + y2) / 2, L('Base', 'Boden'), 3.6, { al: 'middle', fill: GREY }); b.text(b.w / 2, (y3 + y4) / 2, L('Lid', 'Deckel'), 3.6, { al: 'middle', fill: GREY }); b.text(b.w / 2, y4 + 9, L('Tuck in, do not glue', 'Einstecken, nicht kleben'), 3, { al: 'middle', fill: GREY }); }
    return [a.done(), b.done()];
  },
  envelope(L, lang, S) {
    const env = (p, cx, y, W, H, side, bot, top) => { const x = cx - W / 2; const x2 = x + W; const y1 = y + top; const y2 = y1 + H; const k = side * 0.45; p.path(`M${r2(x)} ${r2(y1)}L${r2(cx - W * 0.12)} ${r2(y + 3)}Q${r2(cx)} ${r2(y - 3)} ${r2(cx + W * 0.12)} ${r2(y + 3)}L${r2(x2)} ${r2(y1)}L${r2(x2 + side)} ${r2(y1 + k)}V${r2(y2 - k)}L${r2(x2)} ${r2(y2)}L${r2(x2 - bot * 0.28)} ${r2(y2 + bot)}H${r2(x + bot * 0.28)}L${r2(x)} ${r2(y2)}L${r2(x - side)} ${r2(y2 - k)}V${r2(y1 + k)}Z`, CUT); p.rect(x, y1, W, H, { stroke: GREY, sw: 0.3, dash: '2 1.4' }); const o = { al: 'middle', fill: GREY }; p.text(x - side / 2 + 1, y1 + H / 2, '1', 4, o); p.text(x2 + side / 2 - 1, y1 + H / 2, '1', 4, o); p.text(cx, y2 + bot / 2, L('2  glue', '2  kleben'), 4, o); p.text(cx, y + top / 2 + 4, '3', 4, o); };
    const a = new Page(S); env(a, a.w / 2, (a.h - 216) / 2, 137, 96, 20, 70, 50); const b = new Page(S); const y = (b.h - 253) / 2; env(b, b.w / 2, y, 90, 60, 14, 40, 24); env(b, b.w / 2, y + 129, 90, 60, 14, 40, 24);
    return [a.done(), b.done()];
  },
  pumpkin(L, lang, S) {
    return FACES.map((f) => { const p = new Page(S); const s = 0.92; const x = p.w / 2 - 100 * s; const y = p.h / 2 - 82 * s; p.path(...at(PUMPKIN, x, y, s, { stroke: HAIR, sw: 0.5, dash: '3 2' })); p.path(...at('M92 10C90 -4 96 -16 110 -20L118 -10C110 -8 108 0 110 10', x, y, s, { stroke: HAIR, sw: 0.5, dash: '3 2' })); f.forEach((d) => p.path(...at(d, x, y, s, { fill: '#dfe3ec', stroke: INK, sw: 0.6 }))); p.text(p.w / 2, p.h - 14, L('Cut out the grey areas', 'Graue Flächen ausschneiden'), 3.4, { al: 'middle', fill: GREY }); return p.done(); });
  },
  tree(L, lang, S) {
    const a = new Page(S); const cx = a.w / 2; a.path(poly(treePts(cx, 34, 178, 224)), { ...CUT, sw: 0.6 }); a.path(poly(starPts(cx, 26, 14, 5, 0.42)), { fill: '#fff', ...CUT, sw: 0.6 });
    [[-12, 82, 7], [14, 88, 6], [-30, 138, 8], [4, 128, 7], [32, 146, 8], [-8, 156, 6], [-56, 212, 9], [-24, 190, 8], [8, 206, 9], [36, 188, 7], [60, 216, 8], [-10, 224, 6]].forEach(([x, y, r]) => { a.rect(cx + x - 1.4, y - r - 2.4, 2.8, 2.6, { stroke: INK, sw: 0.4 }); a.circle(cx + x, y, r, { stroke: INK, sw: 0.4 }); });
    a.path(`M${cx - 22} 98Q${cx} 114 ${cx + 24} 97M${cx - 45} 164Q${cx} 186 ${cx + 46} 162`, { sw: 0.4 });
    const b = new Page(S); [0, 1].forEach((i) => { const x = b.w / 2 + (i ? 47 : -47); const y = 60; const h = 130; b.path(poly(treePts(x, y, 88, h)), CUT); b.line(x, i ? y : y + h / 2, x, i ? y + h / 2 : y + h, { stroke: '#c0573b', sw: 0.7 }); b.text(x, y + h + 9, i ? L('Part B: slot from above', 'Teil B: Schlitz von oben') : L('Part A: slot from below', 'Teil A: Schlitz von unten'), 3.6, { al: 'middle', fill: GREY }); }); b.title(L('3D tree', '3D-Baum'));
    const c = new Page(S); for (let i = 0; i < 9; i++) c.path(poly(treePts(c.w / 2 + (i % 3 - 1) * 62, 14 + Math.floor(i / 3) * 84, 54, 76)), CUT);
    return [a, b, c].map((p) => p.done());
  },
  butterfly(L, lang, S) {
    const a = new Page(S); butterfly(a, a.w / 2 - 92, a.h / 2 - 80, 1.84, true); const b = new Page(S); [0, 1].forEach((i) => butterfly(b, b.w / 2 - 92 + i * 96, 20, 0.88)); for (let i = 0; i < 4; i++) butterfly(b, b.w / 2 - 78 + (i % 2) * 90, 118 + Math.floor(i / 2) * 74, 0.66);
    return [a.done(), b.done()];
  },
  bookmark(L, lang, S) {
    const p = new Page(S); const w = 34; const h = 180; const x0 = (p.w - 5 * w - 12) / 2; const y = (p.h - h) / 2; const X = (i) => x0 + i * (w + 3);
    for (let i = 0; i < 5; i++) { p.rect(X(i), y, w, h, CUT); p.circle(X(i) + w / 2, y + 7, 2.2, CUT); }
    for (let r = 0; r < 9; r++) for (let c = 0; c < 2; c++) { const cx = X(0) + 9 + c * 16; const cy = y + 21 + r * 18.5 + (c ? 0 : 0); for (let k = 0; k < 6; k++) { const [a, b] = polar(cx, cy, 4.2, k * 60); p.circle(a, b, 2.4, { stroke: INK, sw: 0.3 }); } p.circle(cx, cy, 2, { stroke: INK, sw: 0.3, fill: '#fff' }); }
    for (let r = 0; r < 38; r++) for (let c = 0; c < 4; c++) { const k = 8.5; const x = X(1) + c * k; const yy = y + 13.5 + r * 4.3; p.path(`M${r2(x)} ${r2(yy)}a${k / 2} ${k / 2} 0 0 0 ${k} 0M${r2(x + 1.8)} ${r2(yy)}a2.45 2.45 0 0 0 4.9 0`, { sw: 0.3 }); } 
    p.text(X(2) + w / 2, y + 17, L('I have read', 'Gelesen'), 4, { al: 'middle', bold: true, fill: G }); for (let r = 0; r < 11; r++) { const yy = y + 30 + r * 13.4; p.line(X(2) + 3, yy, X(2) + w - 3, yy); for (let s = 0; s < 5; s++) p.path(poly(starPts(X(2) + 5.5 + s * 5.6, yy + 3.6, 1.7, 5, 0.42)), { stroke: GREY, sw: 0.2 }); }
    for (let m = 0; m <= 160; m++) { const yy = y + 14 + m; const l = m % 10 === 0 ? 8 : m % 5 === 0 ? 5.5 : 3.5; p.line(X(3), yy, X(3) + l, yy, { stroke: INK, sw: 0.2 }); if (m % 10 === 0) p.text(X(3) + 10, yy + 1.2, m / 10, 3.4); } p.text(X(3) + w - 10, y + 15.2, 'cm', 3.4, { fill: GREY });
    return [p.done()];
  },
  comic(L, lang, S) {
    const head = (p) => { p.field(12, 14, 120, L('Title', 'Titel')); p.field(p.w - 72, 14, 60, L('By', 'Von')); };
    const pan = (p, x, y, w, h) => p.rect(x, y, w, h, { stroke: INK, sw: 0.7 });
    const m = 12; const g = 5; const top = 20;
    const a = new Page(S); head(a); { const w = a.w - 2 * m; const h = (a.h - top - m - 2 * g) / 3; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) pan(a, m + c * ((w - g) / 2 + g), top + r * (h + g), (w - g) / 2, h); }
    const b = new Page(S); head(b); { const w = b.w - 2 * m; const H = b.h - top - m - 3 * g; const h = H / 4.4; const tw = (w - 2 * g) / 3; pan(b, m, top, w, h * 1.4); [0, 1, 2].forEach((i) => pan(b, m + i * (tw + g), top + h * 1.4 + g, tw, h)); const y = top + h * 2.4 + 2 * g; b.path(`M${m} ${r2(y)}H${r2(m + w * 0.6)}L${r2(m + w * 0.5)} ${r2(y + h)}H${m}Z`, { sw: 0.7 }); b.path(`M${r2(m + w * 0.6 + g)} ${r2(y)}H${m + w}V${r2(y + h)}H${r2(m + w * 0.5 + g)}Z`, { sw: 0.7 }); pan(b, m, y + h + g, w * 0.35, h); pan(b, m + w * 0.35 + g, y + h + g, w * 0.65 - g, h); }
    const c = new Page(S, true); head(c); { const w = (c.w - 2 * m - 2 * g) / 3; const h = (c.h - top - m - 2 * g) / 3; for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) pan(c, m + i * (w + g), top + r * (h + g), w, h); }
    const d = new Page(S); d.text(m, 15, L('Speech bubbles to cut out and glue in', 'Sprechblasen zum Ausschneiden und Einkleben'), 3.6, { fill: GREY });
    const bub = (x, y, w, h, k) => { const rx = w / 2; const ry = h / 2; const cx = x + rx; const cy = y + ry; if (k === 'burst') return d.path(poly(Array.from({ length: 28 }, (_, i) => { const t = i * Math.PI / 14; const q = i % 2 ? 0.76 : 1; return [cx + rx * q * Math.cos(t), cy + ry * q * Math.sin(t)]; })), { sw: 0.6 });
      if (k === 'think') { const n = 11; const pts = Array.from({ length: n }, (_, i) => [cx + rx * 0.86 * Math.cos(i * 2 * Math.PI / n), cy + ry * 0.8 * Math.sin(i * 2 * Math.PI / n)]); let o = `M${r2(pts[0][0])} ${r2(pts[0][1])}`; for (let i = 1; i <= n; i++) { const q = pts[i % n]; const pr = pts[i - 1]; const rr = Math.hypot(q[0] - pr[0], q[1] - pr[1]) * 0.56; o += `A${r2(rr)} ${r2(rr)} 0 0 1 ${r2(q[0])} ${r2(q[1])}`; } d.path(`${o}Z`, { sw: 0.6 }); d.circle(x + w * 0.2, y + h + 3, 2.6, { stroke: INK, sw: 0.6 }); return d.circle(x + w * 0.12, y + h + 8, 1.5, { stroke: INK, sw: 0.6 }); }
      const t1 = 1.95; const t2 = 2.35; const P1 = [cx + rx * Math.cos(t1), cy + ry * Math.sin(t1)]; const P2 = [cx + rx * Math.cos(t2), cy + ry * Math.sin(t2)]; return d.path(`M${r2(P1[0])} ${r2(P1[1])}A${r2(rx)} ${r2(ry)} 0 1 0 ${r2(P2[0])} ${r2(P2[1])}L${r2(x + w * 0.12)} ${r2(y + h + 7)}Z`, { sw: 0.6 }); };
    const cw = (d.w - 2 * m - 10) / 2; [[0, 0, 'say'], [1, 0, 'say'], [0, 1, 'say'], [1, 1, 'think'], [0, 2, 'think'], [1, 2, 'burst'], [0, 3, 'burst'], [1, 3, 'say']].forEach(([i, r, k]) => bub(m + i * (cw + 10), 24 + r * 62, cw, 44, k));
    return [a, b, c, d].map((p) => p.done());
  },
  wanted(L, lang, S) {
    const mk = (fill) => { const p = new Page(S); const cx = p.w / 2; const B = '#4a2f1a'; if (fill) p.rect(0, 0, p.w, p.h, { fill: '#ecd9b0', stroke: null }); p.rect(9, 9, p.w - 18, p.h - 18, { stroke: B, sw: 1.4 }); p.rect(12, 12, p.w - 24, p.h - 24, { stroke: B, sw: 0.4 });
      const o = { al: 'middle', bold: true, fill: B }; const F = (y, t, s, len) => p.raw(`<text x="${r2(cx)}" y="${y}" font-size="${s}" fill="${B}" font-weight="700" text-anchor="middle" font-family="Rockwell, Georgia, 'Times New Roman', serif" textLength="${r2(len)}" lengthAdjust="spacingAndGlyphs">${t}</text>`);
      F(52, L('WANTED', 'GESUCHT'), 40, p.w - 46); [20, p.w - 20].forEach((x) => { [20, p.h - 20].forEach((y) => p.path(poly(starPts(x, y, 4, 5, 0.42)), { fill: B, stroke: null })); }); F(66, L('DEAD TIRED OR WIDE AWAKE', 'HUNDEMÜDE ODER PUTZMUNTER'), 8.5, p.w - 76); const pw = 118; p.rect(cx - pw / 2, 74, pw, 104, { fill: '#fff', stroke: B, sw: 1 }); p.text(cx, 128, L('Photo or drawing', 'Foto oder Zeichnung'), 4.5, { al: 'middle', fill: GREY });
      p.line(38, 196, p.w - 38, 196, { stroke: B, sw: 0.5 }); p.text(cx, 201.5, 'Name', 3.6, { al: 'middle', fill: B }); p.text(cx, 211, L('for', 'wegen'), 5, { ...o, bold: false }); p.line(38, 222, p.w - 38, 222, { stroke: B, sw: 0.5 }); F(243, L('REWARD', 'BELOHNUNG'), 17, L(76, 92)); p.line(50, p.h - 24, p.w - 50, p.h - 24, { stroke: B, sw: 0.5 }); return p.done(); };
    return [mk(true), mk(false)];
  },
  vision(L, lang, S) {
    const a = new Page(S, true); a.title(L('My vision for', 'Meine Vision für'), 12, 20); a.line(L(66, 76), 21, L(100, 110), 21, { stroke: INK, sw: 0.4 }); const f = [L('Health', 'Gesundheit'), L('People', 'Menschen'), L('Work', 'Arbeit'), L('Money', 'Geld'), '', L('Learning', 'Lernen'), L('Home', 'Zuhause'), L('Travel', 'Reisen'), L('Joy', 'Freude')]; const g = 4; const w = (a.w - 24 - 2 * g) / 3; const h = (a.h - 28 - 10 - 2 * g) / 3;
    f.forEach((t, i) => { const x = 12 + (i % 3) * (w + g); const y = 28 + Math.floor(i / 3) * (h + g); if (!t) { a.rect(x, y, w, h, { fill: G, stroke: null, r: 3 }); a.text(x + w / 2, y + 9, L('Word of the year', 'Wort des Jahres'), 4, { al: 'middle', fill: '#fff' }); a.line(x + 14, y + h / 2 + 6, x + w - 14, y + h / 2 + 6, { stroke: '#fff', sw: 0.4 }); } else { a.rect(x, y, w, h, { fill: FIVE[(i * 2) % 5], stroke: null, r: 3 }); a.text(x + 4, y + 7, t, 4.2, { bold: true, fill: G }); } });
    const b = new Page(S); b.title(L('From picture to plan', 'Vom Bild zum Plan')); const cols = [L('What I want', 'Was ich will'), L('Why it matters', 'Warum es zählt'), L('First small step', 'Erster kleiner Schritt'), L('By', 'Bis')]; const ws = [48, 48, 62, b.w - 28 - 158]; let x = 14; cols.forEach((t, i) => { b.rect(x, 30, ws[i], 9, { fill: G, stroke: null }); b.text(x + 2, 36, t, 3.5, { bold: true, fill: '#fff' }); for (let r = 0; r < 8; r++) b.rect(x, 39 + r * 27, ws[i], 27); x += ws[i]; });
    return [a.done(), b.done()];
  },
  gingerbread(L, lang, S) {
    const nt = (p, t, n) => { p.text(14, 14, t, 6, { bold: true, fill: G }); p.text(14, 20.5, n, 3.6, { fill: GREY }); };
    const a = new Page(S); nt(a, L('Front and back', 'Vorder- und Rückseite'), L('Cut 2. Cut the door out of one of them only.', '2 Mal ausschneiden. Die Tür nur bei einem Teil.')); { const w = 120; const h = 80; const k = 60; const x = a.w / 2 - 60; const y = 95; a.path(`M${x} ${y}L${x + w / 2} ${y - k}L${x + w} ${y}V${y + h}H${x}Z`, { sw: 0.5 }); a.path(`M${x + 46} ${y + h}V${y + 42}A14 14 0 0 1 ${x + 74} ${y + 42}V${y + h}`, FOLD); a.path(...at(HEART, a.w / 2 - 8, y - 22, 0.16)); a.text(a.w / 2, y + h + 7, '12 cm', 3.6, { al: 'middle', fill: GREY }); a.text(x - 4, y + 42, '8 cm', 3.6, { al: 'end', fill: GREY }); a.text(x + 26, y - 34, '8.5 cm'.replace('.', L('.', ',')), 3.6, { al: 'end', fill: GREY });
      a.text(14, 205, L('Extras', 'Extras'), 5, { bold: true, fill: G }); const t = treePts(50, 212, 42, 48); a.path(poly(t), { sw: 0.5 }); a.path(poly(treePts(100, 224, 32, 36)), { sw: 0.5 }); a.path('M140 260V232H168V260ZM140 246H168M154 232V260', { sw: 0.5 }); a.text(154, 266, L('Window', 'Fenster'), 3.4, { al: 'middle', fill: GREY }); }
    const b = new Page(S); nt(b, L('Side walls', 'Seitenwände'), L('Cut 2 of this piece.', '2 Mal ausschneiden.')); { const x = b.w / 2 - 70; b.rect(x, 34, 140, 80, { stroke: INK, sw: 0.5 }); [32, 86].forEach((d) => b.rect(x + d, 56, 22, 26, FOLD)); b.text(b.w / 2, 121, '14 cm', 3.6, { al: 'middle', fill: GREY }); b.text(x - 4, 76, '8 cm', 3.6, { al: 'end', fill: GREY }); b.text(14, 138, L('How to build it', 'So wird gebaut'), 5, { bold: true, fill: G });
      L(['Roll the dough to 5 mm and place the paper pieces on it.', 'Cut around them with a sharp knife. Bake.', 'Lay the paper on the warm biscuits and trim the edges straight.', 'Let everything cool completely, best overnight.', 'Stick the walls together with thick icing. Support them with cups.', 'Wait one hour, then add the roof and hold it for two minutes.', 'Decorate when the roof is firm.'], ['Teig 5 mm dick ausrollen und die Papierteile auflegen.', 'Mit einem scharfen Messer umschneiden. Backen.', 'Papier auf das warme Gebäck legen und Kanten gerade nachschneiden.', 'Alles ganz auskühlen lassen, am besten über Nacht.', 'Wände mit dickem Zuckerguss kleben und mit Tassen stützen.', 'Eine Stunde warten, Dach aufsetzen und zwei Minuten halten.', 'Verzieren, wenn das Dach fest ist.']).forEach((s, i) => { b.circle(18, 148 + i * 13, 3.4, { fill: G, stroke: null }); b.text(18, 149.4 + i * 13, i + 1, 3.8, { al: 'middle', bold: true, fill: '#fff' }); b.text(26, 149.4 + i * 13, s, 4); }); }
    const c = new Page(S); nt(c, L('Roof', 'Dach'), L('Cut 2 of this piece.', '2 Mal ausschneiden.')); c.rect(c.w / 2 - 80, 34, 160, 95, { stroke: INK, sw: 0.5 }); for (let r = 1; r < 6; r++) c.line(c.w / 2 - 80, 34 + r * 15.8, c.w / 2 + 80, 34 + r * 15.8, FOLD); c.text(c.w / 2, 136, L('16 cm wide, 9.5 cm high', '16 cm breit, 9,5 cm hoch'), 3.6, { al: 'middle', fill: GREY });
    c.text(14, 152, L('Chimney', 'Schornstein'), 5, { bold: true, fill: G }); c.text(14, 158, L('Cut 1 of each and check the slant against the baked roof.', 'Je 1 Mal. Die Schräge am gebackenen Dach prüfen.'), 3.6, { fill: GREY }); { const y = 170; c.rect(24, y, 22, 20, { stroke: INK, sw: 0.5 }); c.rect(58, y, 22, 42, { stroke: INK, sw: 0.5 }); c.path(`M92 ${y}H114V${y + 42}L92 ${y + 20}Z`, { sw: 0.5 }); c.path(`M126 ${y}H148V${y + 20}L126 ${y + 42}Z`, { sw: 0.5 }); }
    return [a, b, c].map((p) => p.done());
  },
  cupcake(L, lang, S) {
    const a = new Page(S, true); a.text(12, 9, L('Wrappers for standard cupcakes: 5 cm at the bottom, 7 cm at the top', 'Banderolen für normale Cupcakes: unten 5 cm, oben 7 cm'), 3.4, { fill: GREY });
    const R1 = 115; const R2 = 161; const h = 39.2; const cx = a.w / 2; const a2 = new Page(S, true); const wrap = (a, i, j) => { const cy = 22 + R2 + j * 66; const q = (r, d) => polar(cx, cy, r, d).map(r2).join(' '); if (i === 0) for (let k = -36; k < 39; k += 6.5) a.path(`M${q(R2, k)}A9.2 9.2 0 0 0 ${q(R2, k + 6.5)}`, { stroke: G, sw: 0.4 }); if (i === 1) for (let k = -36; k < 39; k += 5) { const [x, y] = polar(cx, cy, k % 10 ? 128 : 146, k); a.path(...at(HEART, x - 3.5, y - 3.2, 0.07)); }
      a.path(`M${q(R1, -h)}L${q(R2, -h)}A${R2} ${R2} 0 0 1 ${q(R2, h + 4)}L${q(R1, h + 4)}A${R1} ${R1} 0 0 0 ${q(R1, -h)}Z`, CUT); a.path(`M${q(R1, h)}L${q(R2, h)}`, FOLD); }; wrap(a, 0, 0); wrap(a, 1, 1); wrap(a2, 2, 0); wrap(a2, 2, 1);
    const b = new Page(S); b.text(14, 11, L('Toppers, 5 cm: cut out, tape to a toothpick', 'Topper, 5 cm: ausschneiden und an einen Zahnstocher kleben'), 3.4, { fill: GREY }); const gx = (b.w - 150) / 4; const gy = (b.h - 16 - 250) / 6; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { const x = gx + c * (50 + gx) + 25; const y = 16 + gy + r * (50 + gy) + 25; const k = (r * 3 + c) % 5; const n = r === 4; const o = { fill: n ? 'none' : FIVE[k], stroke: null }; if (!n) { if (k % 2) b.path(poly(starPts(x, y, 24, 18, 0.93)), o); else b.circle(x, y, 23.5, o); b.circle(x, y, 18.5, { fill: '#fff', stroke: null }); if (k === 0) b.path(...at(HEART, x - 11, y - 9.5, 0.22, { fill: '#e07a5f', stroke: null })); if (k === 1) b.path(poly(starPts(x, y, 13, 5, 0.45)), { fill: Y, stroke: null }); if (k === 2) b.text(x, y + 2, L('Hooray!', 'Hurra!'), 7.5, { al: 'middle', bold: true, fill: G }); if (k === 3) { b.path(`M${x} ${y - 2}c-12 -13 -22 4 -2 5c-16 7 -5 15 2 1c7 14 18 6 2 -1c20 -1 10 -18 -2 -5Z`, { fill: '#8fa9d8', stroke: null }); } if (k === 4) b.text(x, y + 5, '1', 15, { al: 'middle', bold: true, fill: '#8a6bb0' }); } b.circle(x, y, 25, CUT); }
    return [a.done(), a2.done(), b.done()];
  },
  tshirt(L, lang, S) {
    const shirt = (p, cx, y, s, back) => { const X = (v) => r2(cx + v * s); const YY = (v) => r2(y + v * s); const nk = back ? 5 : 15; p.path(`M${X(-16)} ${YY(0)}C${X(-10)} ${YY(nk)} ${X(10)} ${YY(nk)} ${X(16)} ${YY(0)}L${X(34)} ${YY(6)}C${X(43)} ${YY(14)} ${X(52)} ${YY(30)} ${X(58)} ${YY(44)}L${X(40)} ${YY(53)}L${X(33)} ${YY(38)}C${X(32)} ${YY(66)} ${X(34)} ${YY(90)} ${X(34)} ${YY(112)}C${X(16)} ${YY(115)} ${X(-16)} ${YY(115)} ${X(-34)} ${YY(112)}C${X(-34)} ${YY(90)} ${X(-32)} ${YY(66)} ${X(-33)} ${YY(38)}L${X(-40)} ${YY(53)}L${X(-58)} ${YY(44)}C${X(-52)} ${YY(30)} ${X(-43)} ${YY(14)} ${X(-34)} ${YY(6)}Z`, { sw: 0.6 });
      p.path(`M${X(-19)} ${YY(1)}C${X(-12)} ${YY(nk + 5)} ${X(12)} ${YY(nk + 5)} ${X(19)} ${YY(1)}`, { sw: 0.3 }); p.path(`M${X(-34)} ${YY(6)}C${X(-30)} ${YY(16)} ${X(-31)} ${YY(28)} ${X(-33)} ${YY(38)}M${X(34)} ${YY(6)}C${X(30)} ${YY(16)} ${X(31)} ${YY(28)} ${X(33)} ${YY(38)}M${X(-55.5)} ${YY(41)}L${X(-38.5)} ${YY(49.5)}M${X(55.5)} ${YY(41)}L${X(38.5)} ${YY(49.5)}M${X(-34)} ${YY(108.5)}C${X(-16)} ${YY(111.5)} ${X(16)} ${YY(111.5)} ${X(34)} ${YY(108.5)}`, { sw: 0.3, stroke: GREY }); };
    const a = new Page(S); shirt(a, a.w / 2, 42, 1.62); const b = new Page(S); shirt(b, b.w / 2, 42, 1.62, true); [[a, L('Front', 'Vorderseite')], [b, L('Back', 'Rückseite')]].forEach(([p, t]) => { p.title(t); p.field(14, p.h - 14, 85, L('Name', 'Name')); p.field(p.w / 2 + 6, p.h - 14, 85, L('Colours', 'Farben')); });
    const c = new Page(S, true); c.title(L('Order sketch', 'Skizze für die Druckerei')); shirt(c, c.w * 0.25, 34, 1.02); shirt(c, c.w * 0.72, 34, 1.02, true); c.text(c.w * 0.25, 160, L('Front', 'Vorn'), 4, { al: 'middle', bold: true }); c.text(c.w * 0.72, 160, L('Back', 'Hinten'), 4, { al: 'middle', bold: true }); [L('Shirt colour', 'Shirtfarbe'), L('Print colours', 'Druckfarben'), L('Print size in cm', 'Druckgröße in cm')].forEach((t, i) => c.field(14, 174 + i * 10, c.w / 2 - 24, t)); [L('Sizes and quantities', 'Größen und Mengen'), L('Printing method', 'Druckverfahren'), L('Needed by', 'Gebraucht bis')].forEach((t, i) => c.field(c.w / 2 + 6, 174 + i * 10, c.w / 2 - 20, t));
    return [a, b, c].map((p) => p.done());
  },
  flower(L, lang, S) {
    const fl = (p, cx, cy, r, n, k = 1, dot = 0.2) => { const pt = (rr, d) => polar(cx, cy, rr, d).map(r2).join(' '); const st = 360 / n; const ri = r * (n > 7 ? 0.36 : 0.32); let d = `M${pt(ri, -st / 2)}`; for (let i = 0; i < n; i++) { const m = i * st; if (k === 1) d += `C${pt(r * 0.72, m - st * 0.5)} ${pt(r * 1.06, m - st * 0.42)} ${pt(r, m)}C${pt(r * 1.06, m + st * 0.42)} ${pt(r * 0.72, m + st * 0.5)} ${pt(ri, m + st / 2)}`; else d += `C${pt(r * 0.8, m - st * 0.5)} ${pt(r * 1.12, m - st * 0.3)} ${pt(r * 0.9, m)}C${pt(r * 1.12, m + st * 0.3)} ${pt(r * 0.8, m + st * 0.5)} ${pt(ri, m + st / 2)}`; } p.path(`${d}Z`, CUT); p.circle(cx, cy, r * dot, CUT); };
    const a = new Page(S); fl(a, a.w / 2, a.h / 2, 92, 6); const b = new Page(S); fl(b, 60, 66, 46, 5); fl(b, b.w - 60, 66, 46, 8); fl(b, 52, 162, 38, 5, 2); fl(b, b.w - 52, 162, 38, 6, 2); fl(b, b.w / 2, 120, 24, 5); [0, 1, 2, 3].forEach((i) => fl(b, 32 + i * (b.w - 64) / 3, 232, 22, [5, 6, 8, 5][i], i === 3 ? 2 : 1));
    const c = new Page(S); c.title(L('Layered paper flower', 'Papierblume in Lagen')); c.text(14, 28, L('Cut all four, bend the petals up, glue them on top of each other with the petals staggered.', 'Alle vier ausschneiden, Blätter hochbiegen, versetzt aufeinanderkleben.'), 3.5, { fill: GREY }); fl(c, 66, 92, 54, 6, 1, 0.04); fl(c, c.w - 50, 80, 40, 6, 1, 0.05); fl(c, c.w - 42, 152, 28, 6, 1, 0.07); c.circle(c.w - 42, 200, 10, CUT); const lf = (x, y, s, t) => c.raw(`<g transform="translate(${x} ${y}) rotate(${t}) scale(${s})"><path d="M0 0C-22 -20 -20 -55 0 -80C20 -55 22 -20 0 0Z" fill="none" stroke="${INK}" stroke-width="${0.4 / s}"/><path d="M0 0V-66" stroke="${GREY}" stroke-width="${0.3 / s}" stroke-dasharray="2 1.4"/></g>`); lf(38, 250, 1, -8); lf(82, 250, 1, 8); lf(122, 250, 0.8, 0);
    return [a, b, c].map((p) => p.done());
  },
  leaf(L, lang, S) {
    // Right half of each leaf in a 100 x 120 field, mirrored to the left; the vein lines come second.
    const K = { maple: ['M50 120V96', [[50, 96], [62, 99], [70, 97], [68, 90], [82, 84], [92, 80], [87, 74], [95, 62], [100, 52], [88, 51], [86, 43], [75, 50], [68, 56], [70, 40], [74, 28], [64, 31], [59, 17], [50, 2]], 'M50 96V20M50 92L78 78M50 82L88 56M50 58L70 38M50 92L22 78M50 82L12 56M50 58L30 38'], };
    const mir = (pts) => poly([...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [100 - x, y])]);
    const curve = { birch: 'M50 104C30 104 8 84 10 60C12 38 34 22 50 2C66 22 88 38 90 60C92 84 70 104 50 104Z', oak: 'M50 108C44 100 38 102 32 98C24 92 30 86 24 82C12 78 12 66 20 62C10 54 14 42 24 42C18 30 26 22 34 24C36 10 44 4 50 4C56 4 64 10 66 24C74 22 82 30 76 42C86 42 90 54 80 62C88 66 88 78 76 82C70 86 76 92 68 98C62 102 56 100 50 108Z', beech: 'M50 106C24 96 16 66 24 42C30 24 40 12 50 2C60 12 70 24 76 42C84 66 76 96 50 106Z', ginkgo: 'M50 96C46 74 26 66 4 52C6 30 22 14 44 14C47 24 49 32 50 40C51 32 53 24 56 14C78 14 94 30 96 52C74 66 54 74 50 96Z' };
    const veins = { birch: 'M50 104V14M50 88L22 68M50 88L78 68M50 66L22 46M50 66L78 46M50 44L34 32M50 44L66 32', oak: 'M50 108V16M50 90L32 84M50 90L68 84M50 70L26 62M50 70L74 62M50 50L30 42M50 50L70 42', beech: 'M50 106V12M50 86L30 72M50 86L70 72M50 66L26 52M50 66L74 52M50 46L32 34M50 46L68 34', ginkgo: 'M50 96C48 76 34 64 14 50M50 96C48 74 38 50 30 24M50 96C52 76 66 64 86 50M50 96C52 74 62 50 70 24' };
    const put = (p, k, x, y, s, v = true) => { if (K[k]) { p.path(...at(mir(K[k][1]), x, y, s, { sw: 0.45 })); p.path(...at(K[k][0], x, y, s, { sw: 0.9 })); if (v) p.path(...at(K[k][2], x, y, s, { sw: 0.25, stroke: GREY })); } else { p.path(...at(curve[k], x, y, s, { sw: 0.45 })); p.path(...at(k === 'ginkgo' ? 'M50 96V120' : 'M50 104V120', x, y, s, { sw: 0.9 })); if (v) p.path(...at(veins[k], x, y, s, { sw: 0.25, stroke: GREY })); } };
    const a = new Page(S); put(a, 'maple', a.w / 2 - 90, a.h / 2 - 108, 1.8); const b = new Page(S); [['oak', 0, 0, L('Oak', 'Eiche')], ['birch', 1, 0, L('Birch', 'Birke')], ['beech', 0, 1, L('Beech', 'Buche')], ['ginkgo', 1, 1, 'Ginkgo']].forEach(([k, c, r, t]) => { const x = 14 + c * (b.w / 2 - 8); put(b, k, x, 14 + r * 128, 0.92); b.text(x + 46, 14 + r * 128 + 117, t, 4.2, { al: 'middle', fill: GREY }); });
    const c = new Page(S); ['maple', 'oak', 'birch', 'beech', 'ginkgo', 'maple', 'birch', 'ginkgo', 'maple', 'oak', 'beech', 'birch'].forEach((k, i) => put(c, k, 14 + (i % 3) * (c.w - 28) / 3 + 4, 12 + Math.floor(i / 3) * 65, 0.5, false)); return [a, b, c].map((p) => p.done());
  },
  egg(L, lang, S) {
    const E = 'M50 0C74 0 100 44 100 78C100 108 78 128 50 128C22 128 0 108 0 78C0 44 26 0 50 0Z';
    const a = new Page(S); a.path(...at(E, a.w / 2 - 87.5, a.h / 2 - 112, 1.75, { sw: 0.5 }));
    const b = new Page(S); const s = 1.75; const x0 = b.w / 2 - 87.5; const y0 = b.h / 2 - 112; b.raw(`<clipPath id="eg"><path d="${E}" transform="translate(${r2(x0)} ${r2(y0)}) scale(${s})"/></clipPath><g clip-path="url(#eg)">`); const cx = b.w / 2; const band = (y, f) => { b.line(x0, y, x0 + 175, y, { stroke: INK, sw: 0.5 }); f(y); }; band(y0 + 40, () => { for (let i = 0; i < 13; i++) b.path(`M${r2(x0 + i * 14)} ${y0 + 62}l7 -16l7 16`, { sw: 0.5 }); }); band(y0 + 68, () => { for (let i = 0; i < 6; i++) { const X = x0 + 15 + i * 29; for (let k = 0; k < 6; k++) { const [p, q] = polar(X, y0 + 87, 7.5, k * 60); b.circle(p, q, 4.4, { stroke: INK, sw: 0.45 }); } b.circle(X, y0 + 87, 3.4, { stroke: INK, sw: 0.45 }); } }); band(y0 + 106, () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) b.circle(x0 + 8 + i * 15 + r * 7.5, y0 + 115 + r * 11, 4.2, { stroke: INK, sw: 0.45 }); }); band(y0 + 136, () => { for (let i = 0; i < 9; i++) b.path(...at(HEART, x0 + 3 + i * 19.6, y0 + 143, 0.13)); }); band(y0 + 164, () => { for (let r = 0; r < 3; r++) for (let i = -1; i < 10; i++) b.path(`M${r2(x0 + i * 19 + (r % 2) * 9.5)} ${y0 + 176 + r * 9}q9.5 -12 19 0`, { sw: 0.45 }); }); band(y0 + 199, () => {}); void cx; b.raw('</g>'); b.path(...at(E, x0, y0, s, { sw: 0.6 }));
    const c = new Page(S); const g = (c.w - 180) / 4; for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) c.path(...at(E, g + i * (60 + g), 14 + r * 86, 0.6, { sw: 0.4 })); return [a, b, c].map((p) => p.done());
  },
  circles(L, lang, S) {
    const c = (p, x, y, d) => { p.circle(x, y, d / 2, CUT); p.path(`M${r2(x - 2)} ${r2(y)}H${r2(x + 2)}M${r2(x)} ${r2(y - 2)}V${r2(y + 2)}`, { stroke: GREY, sw: 0.2 }); p.text(x, y + 6.5, lang === 'de' ? `${String(d / 10).replace('.', ',')} cm` : `${d / 10} cm`, 3, { al: 'middle', fill: GREY }); };
    const a = new Page(S); c(a, a.w / 2, a.h / 2, 190); const b = new Page(S); c(b, b.w / 2, 74, 120); c(b, 58, 196, 90); c(b, b.w - 52, 192, 80); c(b, b.w / 2 + 2, 246, 40);
    const grid = (d, n, m, y0) => { const p = new Page(S); const g = (p.w - n * d) / (n + 1); for (let r = 0; r < m; r++) for (let i = 0; i < n; i++) c(p, g + d / 2 + i * (d + g), y0 + d / 2 + r * (d + 5), d); return p; }; const e = grid(60, 3, 4, 12); const f = grid(40, 4, 5, 26); const h = grid(25, 6, 8, 20);
    const j = new Page(S); { const cx = j.w / 2; const cy = 118; j.text(14, 14, L('Circle divided into 12 parts, for clocks, wheels and pie charts', 'Kreis in 12 Teilen, für Uhren, Glücksräder und Tortendiagramme'), 3.6, { fill: GREY }); [90, 60, 30].forEach((r) => j.circle(cx, cy, r, r === 90 ? CUT : { stroke: GREY })); for (let i = 0; i < 12; i++) { const [x, y] = polar(cx, cy, 90, i * 30); j.line(cx, cy, x, y, { stroke: i % 3 ? HAIR : GREY, sw: 0.3 }); } [0, 1, 2].forEach((i) => c(j, cx + (i - 1) * 56, 240, 50)); }
    return [a, b, e, f, h, j].map((p) => p.done());
  },
  postcard(L, lang, S) {
    const a = new Page(S, true); const w = a.w / 2; const h = a.h / 2; const cross = (p) => { p.line(w, 0, w, p.h, { dash: '2 2' }); p.line(0, h, p.w, h, { dash: '2 2' }); };
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const x = c * w; const y = r * h; a.line(x + w * 0.53, y + 10, x + w * 0.53, y + h - 10, { stroke: INK, sw: 0.3 }); a.rect(x + w - 32, y + 10, 21, 25, { stroke: GREY, dash: '1.4 1.2' }); a.text(x + w - 21.5, y + 23.5, L('Stamp', 'Marke'), 3, { al: 'middle', fill: GREY }); a.lines(x + w * 0.53 + 8, y + 52, w * 0.47 - 19, 4, 10.5); } cross(a);
    const b = new Page(S, true); const pic = [(x, y) => { b.rect(x + 7, y + 7, w - 14, h - 14, { fill: '#d3e0f3', stroke: null }); b.circle(x + w - 36, y + 30, 11, { fill: Y, stroke: null }); b.path(`M${x + 7} ${y + h - 7}V${y + 66}L${x + 42} ${y + 34}L${x + 70} ${y + 62}L${x + 92} ${y + 44}L${x + w - 7} ${y + 74}V${y + h - 7}Z`, { fill: G, stroke: null }); b.path(`M${x + 7} ${y + h - 7}V${y + 82}Q${x + 50} ${y + 68} ${x + 84} ${y + 82}T${x + w - 7} ${y + 80}V${y + h - 7}Z`, { fill: '#8cc7b4', stroke: null }); }, (x, y) => { b.rect(x + 7, y + 7, w - 14, h - 14, { fill: '#f9d9c4', stroke: null }); b.text(x + w / 2, y + h / 2 + 4, L('Greetings!', 'Viele Grüße!'), 15, { al: 'middle', bold: true, fill: G }); b.line(x + 34, y + h / 2 + 12, x + w - 34, y + h / 2 + 12, { stroke: Y, sw: 1.6 }); }, (x, y) => { b.rect(x + 7, y + 7, w - 14, h - 14, { stroke: INK, sw: 0.4 }); b.text(x + w / 2, y + h / 2, L('Draw your own', 'Male selbst'), 4, { al: 'middle', fill: GREY }); }, (x, y) => { const cw = (w - 17) / 2; const ch = (h - 17) / 2; for (let i = 0; i < 4; i++) b.rect(x + 7 + (i % 2) * (cw + 3), y + 7 + (i >> 1) * (ch + 3), cw, ch, { fill: FIVE[i], stroke: null }); b.text(x + w / 2, y + h / 2 + 1.2, L('Four photos', 'Vier Fotos'), 3.4, { al: 'middle', fill: INK }); }];
    pic.forEach((f, i) => f((i % 2) * w, (i >> 1) * h)); cross(b); return [b.done(), a.done()];
  },
  frame(L, lang, S) {
    const a = new Page(S); const w = 88; const h = 107; const gx = (a.w - 2 * w) / 3; const gy = (a.h - 2 * h - 8) / 3; for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const x = gx + c * (w + gx); const y = 8 + gy + r * (h + gy); a.rect(x, y, w, h, CUT); a.rect(x + 4.5, y + 5, 79, 79, { fill: SOFT, stroke: GREY, sw: 0.25 }); a.text(x + w / 2, y + 46, L('Photo 79 × 79 mm', 'Foto 79 × 79 mm'), 3.4, { al: 'middle', fill: GREY }); a.line(x + 14, y + 98, x + w - 14, y + 98); }
    const b = new Page(S); const n = 9; const sw = 54; const sh = 66; const hx = (b.w - 3 * sw) / 4; const hy = (b.h - 4 * sh) / 5; for (let i = 0; i < n + 3; i++) { const x = hx + (i % 3) * (sw + hx); const y = hy + Math.floor(i / 3) * (sh + hy); b.rect(x, y, sw, sh, CUT); b.rect(x + 3, y + 3.5, 48, 48, { fill: SOFT, stroke: GREY, sw: 0.25 }); }
    const c = new Page(S); { const x = c.w / 2 - 88; const y = c.h / 2 - 113; const W = 176; const H = 226; c.rect(x, y, W, H, CUT); c.rect(x + 36.5, y + 37, 103, 152, CUT); c.text(c.w / 2, y + 108, L('Cut out for a 4 × 6 in photo', 'Ausschneiden für ein Foto 10 × 15 cm'), 3.8, { al: 'middle', fill: GREY }); for (let i = 0; i < 9; i++) for (const yy of [y + 18, y + H - 18]) c.path(poly(starPts(x + 12 + i * 19, yy, 6.5, i % 2 ? 5 : 8, i % 2 ? 0.45 : 0.7)), { sw: 0.4 }); for (let i = 0; i < 7; i++) for (const xx of [x + 18, x + W - 18]) c.path(poly(starPts(xx, y + 43 + i * 23.4, 6.5, i % 2 ? 8 : 5, i % 2 ? 0.7 : 0.45)), { sw: 0.4 }); }
    return [a.done(), b.done(true), c.done()];
  },
  shopping(L, lang, S) {
    const cats = L(['Fruit and vegetables', 'Bread', 'Dairy and eggs', 'Meat, fish, plant-based', 'Pantry', 'Frozen', 'Drinks', 'Household'], ['Obst und Gemüse', 'Brot', 'Milch und Eier', 'Fleisch, Fisch, Pflanzliches', 'Vorrat', 'Tiefkühl', 'Getränke', 'Haushalt']);
    const a = new Page(S); a.title(L('Shopping list', 'Einkaufsliste')); a.field(a.w - 74, 20, 60, L('Week', 'Woche')); const w = (a.w - 34) / 2; const h = (a.h - 28 - 12 - 15) / 4; cats.forEach((t, i) => { const x = 14 + (i % 2) * (w + 6); const y = 28 + Math.floor(i / 2) * (h + 5); a.rect(x, y, w, 8, { fill: G, stroke: null, r: 1.5 }); a.text(x + 3, y + 5.6, t, 4, { bold: true, fill: '#fff' }); const n = Math.floor((h - 9) / 7.6); for (let k = 0; k < n; k++) { const yy = y + 15 + k * 7.6; a.rect(x + 1, yy - 3.6, 3.6, 3.6, { stroke: INK, sw: 0.3, r: 0.6 }); a.line(x + 7, yy, x + w, yy); } });
    const b = new Page(S); { const W = b.w / 2; b.line(W, 6, W, b.h - 6, { dash: '2 2' }); [0, 1].forEach((i) => { const x = i * W + 10; b.text(x, 18, L('Shopping', 'Einkauf'), 7, { bold: true, fill: G }); for (let k = 0; k < Math.floor((b.h - 42) / 8.5); k++) { const y = 32 + k * 8.5; b.rect(x, y - 4, 4, 4, { stroke: INK, sw: 0.3, r: 0.6 }); b.line(x + 7, y, x + W - 20, y); } }); }
    return [a.done(), b.done()];
  },
  aboutme(L, lang, S) {
    const p = new Page(S); p.title(L('All about me', 'Das bin ich'), 14, 22); p.rect(14, 30, 70, 82, { fill: FIVE[1], stroke: null, r: 4 }); p.text(49, 107, L('My portrait', 'Mein Porträt'), 3.6, { al: 'middle', fill: GREY }); L(['My name', 'I am … years old', 'My birthday', 'I live in', 'My family', 'My languages', 'My pet or favourite animal'], ['Ich heiße', 'Ich bin … Jahre alt', 'Mein Geburtstag', 'Ich wohne in', 'Meine Familie', 'Meine Sprachen', 'Mein Haustier oder Lieblingstier']).forEach((t, i) => { p.text(92, 34 + i * 12, t, 3.4, { fill: GREY }); p.line(92, 41 + i * 12, p.w - 14, 41 + i * 12); });
    const f = L(['Favourite food', 'Favourite book', 'Favourite colour', 'Favourite game', 'Favourite song', 'Favourite place'], ['Lieblingsessen', 'Lieblingsbuch', 'Lieblingsfarbe', 'Lieblingsspiel', 'Lieblingslied', 'Lieblingsort']); const w = (p.w - 36) / 3; f.forEach((t, i) => { const x = 14 + (i % 3) * (w + 4); const y = 120 + Math.floor(i / 3) * 34; p.rect(x, y, w, 30, { fill: FIVE[(i * 2) % 5], stroke: null, r: 3 }); p.text(x + 4, y + 7, t, 3.8, { bold: true, fill: G }); }); const g = L(['I am good at', 'I want to learn', 'This makes me laugh'], ['Das kann ich gut', 'Das will ich lernen', 'Darüber lache ich']); g.forEach((t, i) => { const y = 194 + i * ((p.h - 204) / 3); p.text(14, y + 4, t, 4.2, { bold: true, fill: G }); p.lines(14, y + 13, p.w - 28, 2, 8.5); });
    const q = new Page(S); q.title(L('Friendship page', 'Freundebuch-Seite'), 14, 22); L(['Name and nickname', 'Birthday and star sign', 'Where we met', 'My best quality', 'My worst habit', 'I cannot live without', 'Best film or series', 'On a free day I', 'What I like about you', 'Our funniest moment', 'In ten years I will be', 'A wish for you'], ['Name und Spitzname', 'Geburtstag und Sternzeichen', 'Kennengelernt haben wir uns', 'Meine beste Eigenschaft', 'Meine schlimmste Angewohnheit', 'Ohne das geht es nicht', 'Bester Film oder beste Serie', 'An einem freien Tag', 'Das mag ich an dir', 'Unser lustigster Moment', 'In zehn Jahren bin ich', 'Das wünsche ich dir']).forEach((t, i) => { const y = 32 + i * ((q.h - 44) / 12); q.rect(14, y, q.w - 28, (q.h - 44) / 12 - 3, { fill: i % 2 ? '#fff' : SOFT, stroke: HAIR, r: 2 }); q.text(18, y + 6, t, 3.6, { bold: true, fill: G }); });
    return [p.done(), q.done()];
  },

  bloodpressure(L, lang, S) {
    const head = (p, sub) => { p.title(L('Blood pressure log', 'Blutdrucktabelle')); p.text(14, 27.5, sub, 3.3, { fill: GREY }); p.field(14, 37, 84, 'Name'); p.field(104, 37, 46, L('Born', 'Geboren')); p.field(156, 37, p.w - 170, L('Arm', 'Arm')); };
    const p = new Page(S); head(p, L('One week: measure twice in the morning and twice in the evening, one minute apart.', 'Eine Woche: morgens und abends je zweimal messen, mit einer Minute Abstand.'));
    const x0 = 14; const dw = 27; const cw = (p.w - 28 - dw) / 12; const y0 = 45; const rh = (p.h - y0 - 74) / 8;
    [L('Morning, before medicine', 'Morgens, vor den Tabletten'), L('Evening', 'Abends')].forEach((t, i) => { p.rect(x0 + dw + i * 6 * cw, y0, 6 * cw, 8, { fill: G, stroke: '#fff' }); p.text(x0 + dw + i * 6 * cw + 3 * cw, y0 + 5.5, t, 3.4, { al: 'middle', bold: true, fill: '#fff' }); });
    for (let k = 0; k < 4; k++) p.text(x0 + dw + k * 3 * cw + 1.5 * cw, y0 + 12.4, L(`Reading ${k % 2 + 1}`, `${k % 2 + 1}. Messung`), 2.9, { al: 'middle', bold: true, fill: G });
    for (let k = 0; k < 12; k++) p.text(x0 + dw + (k + 0.5) * cw, y0 + 17, L(['Upper', 'Lower', 'Pulse'], ['oben', 'unten', 'Puls'])[k % 3], 2.6, { al: 'middle', fill: GREY });
    const ty = y0 + 19; for (let i = 0; i < 8; i++) { const y = ty + i * rh; if (i === 7) p.rect(x0, y, p.w - 28, rh, { fill: SOFT, stroke: null }); p.text(x0 + 2, y + rh / 2 + 1, i === 7 ? L('Average', 'Mittelwert') : DAYS[lang][i], 3.4, { bold: true, fill: i === 7 ? G : INK }); if (i < 7) p.text(x0 + 2, y + rh / 2 + 5, L('Date', 'Datum'), 2.4, { fill: GREY }); p.line(x0, y, p.w - 14, y); }
    p.rect(x0, ty, p.w - 28, rh * 8, { stroke: GREY }); for (let k = 0; k < 12; k++) p.line(x0 + dw + k * cw, ty, x0 + dw + k * cw, ty + rh * 8, k % 3 ? {} : { stroke: GREY, sw: k === 6 ? 0.7 : 0.35 });
    const ny = ty + rh * 8 + 8; p.text(14, ny, L('Medicines, sport, stress, illness this week', 'Medikamente, Sport, Stress, Krankheit in dieser Woche'), 3.4, { bold: true, fill: G }); p.lines(14, ny + 9, p.w - 28, 3, 8.5);
    p.text(14, ny + 34, L('At home, an average of 135/85 mmHg or more counts as high. Talk to your doctor about your values.', 'Zu Hause gilt ein Mittelwert ab 135/85 mmHg als zu hoch. Besprich deine Werte in der Arztpraxis.'), 3, { fill: GREY });
    const q = new Page(S); head(q, L('One month: one reading in the morning, one in the evening.', 'Ein Monat: morgens eine Messung, abends eine Messung.')); const h = (q.h - 45 - 26) / 32; const W = [12, 19, 19, 19, 19, 19, 19]; const last = q.w - 28 - W.reduce((a, b) => a + b); const xs = [...W, last].reduce((a, w) => [...a, a.at(-1) + w], [14]);
    q.rect(14, 45, q.w - 28, h, { fill: G, stroke: null }); L(['Day', 'AM upper', 'AM lower', 'Pulse', 'PM upper', 'PM lower', 'Pulse', 'Notes'], ['Tag', 'früh oben', 'früh unten', 'Puls', 'ab. oben', 'ab. unten', 'Puls', 'Notiz']).forEach((t, i) => q.text((xs[i] + xs[i + 1]) / 2, 45 + h / 2 + 1, t, 2.9, { al: 'middle', bold: true, fill: '#fff' }));
    for (let i = 1; i <= 31; i++) { const y = 45 + i * h; if (i % 2 === 0) q.rect(14, y, q.w - 28, h, { fill: SOFT, stroke: null }); q.text(20, y + h / 2 + 1.1, i, 3.1, { al: 'middle', bold: true }); q.line(14, y + h, q.w - 14, y + h); } xs.forEach((x, i) => q.line(x, 45 + h, x, 45 + 32 * h, i === 1 || i === 4 || i === 7 ? { stroke: GREY, sw: 0.4 } : {}));
    return [p.done(), q.done()];
  },

  medication(L, lang, S) {
    const p = new Page(S, true); p.title(L('Medication list', 'Medikamentenplan')); p.field(14, 32, 92, 'Name'); p.field(112, 32, 52, L('Born', 'Geboren am')); p.field(170, 32, p.w - 184, L('As of', 'Stand')); p.field(14, 41, 150, L('Allergies', 'Allergien')); p.field(170, 41, p.w - 184, L('Doctor, phone', 'Praxis, Telefon'));
    const cols = [[L('Medicine and strength', 'Medikament und Stärke'), 60], [L('For what', 'Wofür'), 36], [L('Morning', 'Morgens'), 17], [L('Noon', 'Mittags'), 17], [L('Evening', 'Abends'), 17], [L('Night', 'Nachts'), 17], [L('How to take it', 'Hinweis zur Einnahme'), 0], [L('Since', 'Seit'), 20]]; cols[6][1] = p.w - 28 - cols.reduce((a, c) => a + c[1], 0); const xs = cols.reduce((a, c) => [...a, a.at(-1) + c[1]], [14]); const y0 = 48; const n = 10; const rh = (p.h - y0 - 30) / n;
    p.rect(14, y0, p.w - 28, 9, { fill: G, stroke: null }); cols.forEach(([t], i) => p.text(i > 1 && i < 6 ? (xs[i] + xs[i + 1]) / 2 : xs[i] + 2, y0 + 6, t, 3.1, { bold: true, fill: '#fff', al: i > 1 && i < 6 ? 'middle' : 'start' }));
    p.rect(xs[2], y0 + 9, xs[6] - xs[2], rh * n, { fill: SOFT, stroke: null }); for (let i = 0; i <= n; i++) p.line(14, y0 + 9 + i * rh, p.w - 14, y0 + 9 + i * rh); xs.forEach((x) => p.line(x, y0 + 9, x, y0 + 9 + n * rh));
    p.text(14, p.h - 14, L('Include drops, sprays, patches and everything you buy without a prescription.', 'Auch Tropfen, Sprays, Pflaster und alles eintragen, was du ohne Rezept kaufst.'), 3.2, { fill: GREY });
    const q = new Page(S); q.title(L('Taken? One week', 'Genommen? Eine Woche')); q.field(14, 31, 100, 'Name'); q.field(122, 31, q.w - 136, L('Week', 'Woche')); const lw = 46; const dw = (q.w - 28 - lw) / 7; const ty = 40; const m = 9; const h = (q.h - ty - 26) / m; const short = DAYS[lang].map((d) => d.slice(0, lang === 'de' ? 2 : 3)); const part = L(['M', 'N', 'E', 'N'], ['M', 'M', 'A', 'N']);
    q.rect(14, ty, q.w - 28, 8, { fill: G, stroke: null }); q.text(16, ty + 5.5, L('Medicine', 'Medikament'), 3.2, { bold: true, fill: '#fff' }); short.forEach((d, i) => q.text(14 + lw + dw * (i + 0.5), ty + 5.5, d, 3.2, { al: 'middle', bold: true, fill: '#fff' }));
    for (let r = 0; r < m; r++) { const y = ty + 8 + r * h; q.line(14, y + h, q.w - 14, y + h); for (let d = 0; d < 7; d++) { const x = 14 + lw + d * dw; if (d % 2 === 0) q.rect(x, y, dw, h, { fill: SOFT, stroke: null }); for (let k = 0; k < 4; k++) { const cx = x + dw / 2 + (k % 2 ? 4.6 : -4.6); const cy = y + h / 2 + (k > 1 ? 4.6 : -4.6); q.circle(cx, cy, 3.6, { fill: '#fff', stroke: G }); q.text(cx, cy + 1, part[k], 2.6, { al: 'middle', fill: GREY }); } } }
    q.text(14, q.h - 9, L('M morning, N noon, E evening, N night. Cross out what you do not need.', 'M morgens, M mittags, A abends, N nachts. Was nicht zutrifft, durchstreichen.'), 3.1, { fill: GREY });
    const w = new Page(S); w.text(14, 14, L('Cards for your wallet: cut out along the solid line, fold along the dashed line.', 'Kärtchen für den Geldbeutel: außen ausschneiden, an der gestrichelten Linie falten.'), 3.4, { fill: GREY });
    for (let i = 0; i < 4; i++) { const x = (w.w - 171.2) / 2; const y = 22 + i * 60; w.rect(x, y, 171.2, 54, CUT); w.line(x + 85.6, y, x + 85.6, y + 54, FOLD); w.rect(x, y, 85.6, 11, { fill: G, stroke: null }); w.text(x + 5, y + 7.4, L('In an emergency', 'Im Notfall'), 4.6, { bold: true, fill: '#fff' }); [L('Name', 'Name'), L('Born', 'Geboren'), L('Please call', 'Bitte anrufen'), L('Blood group', 'Blutgruppe'), L('Allergies', 'Allergien')].forEach((t, k) => w.field(x + 5, y + 19 + k * 7.4, 75, t)); w.text(x + 90.6, y + 7.4, L('My medicines', 'Meine Medikamente'), 4, { bold: true, fill: G }); w.lines(x + 90.6, y + 16, 75, 5, 7.6); }
    return [p.done(), q.done(), w.done()];
  },

  workout(L, lang, S) {
    const p = new Page(S, true); p.title(L('Workout plan', 'Trainingsplan')); p.field(p.w - 104, 20, 90, L('Week', 'Woche')); p.field(14, 32, p.w - 28, L('My goal', 'Mein Ziel')); const cw = (p.w - 28 - 6 * 3) / 7; const y0 = 40; const H = p.h - y0 - 44;
    DAYS[lang].forEach((d, i) => { const x = 14 + i * (cw + 3); p.rect(x, y0, cw, H, { r: 2 }); p.path(`M${r2(x)} ${y0 + 9}V${y0 + 2}a2 2 0 0 1 2 -2h${r2(cw - 4)}a2 2 0 0 1 2 2v7Z`, { fill: i > 4 ? Y : G, stroke: null }); p.text(x + cw / 2, y0 + 6.2, d, 3.5, { al: 'middle', bold: true, fill: i > 4 ? INK : '#fff' }); p.text(x + 3, y0 + 15, L('What', 'Was'), 2.8, { fill: GREY }); p.lines(x + 3, y0 + 23, cw - 6, 6, 8); [L('Minutes', 'Minuten'), L('Pulse, pace', 'Puls, Tempo')].forEach((t, k) => p.field(x + 3, y0 + H - 25 + k * 9, cw - 6, t)); L(['easy', 'ok', 'hard'], ['leicht', 'gut', 'hart']).forEach((t, k) => { const cx = x + cw / 2 + (k - 1) * (cw / 3.2); p.circle(cx, y0 + H - 8.5, 2.1, { stroke: G }); p.text(cx, y0 + H - 3, t, 2.4, { al: 'middle', fill: GREY }); }); });
    p.text(14, p.h - 34, L('This week went well', 'Das lief gut'), 3.4, { bold: true, fill: G }); p.lines(14, p.h - 25, 126, 2, 9); p.text(150, p.h - 34, L('Next week I change', 'Nächste Woche ändere ich'), 3.4, { bold: true, fill: G }); p.lines(150, p.h - 25, p.w - 164, 2, 9);
    const q = new Page(S, true); q.title(L('Strength log', 'Krafttraining')); q.field(q.w - 104, 20, 90, 'Plan'); const ew = 58; const sw = (q.w - 28 - ew) / 6; const ty = 30; const n = 10; const rh = (q.h - ty - 16 - 16) / n;
    q.rect(14, ty, q.w - 28, 8, { fill: G, stroke: null }); q.text(16, ty + 5.5, L('Exercise, sets × reps', 'Übung, Sätze × Wiederholungen'), 3.1, { bold: true, fill: '#fff' }); for (let i = 0; i < 6; i++) { const x = 14 + ew + i * sw; q.text(x + 2, ty + 5.5, L('Date', 'Datum'), 2.8, { fill: '#fff' }); q.line(x + 11, ty + 6, x + sw - 3, ty + 6, { stroke: '#fff' }); q.text(x + sw / 4, ty + 12.5, 'kg', 2.7, { al: 'middle', fill: GREY }); q.text(x + sw * 0.75, ty + 12.5, L('Reps', 'Wdh.'), 2.7, { al: 'middle', fill: GREY }); }
    const by = ty + 15; for (let r = 0; r <= n; r++) q.line(14, by + r * rh, q.w - 14, by + r * rh, r === n ? { stroke: GREY } : {}); for (let i = 0; i < 6; i++) { const x = 14 + ew + i * sw; q.line(x, by, x, by + n * rh, { stroke: GREY, sw: 0.4 }); q.line(x + sw / 2, by, x + sw / 2, by + n * rh, { dash: '1 1' }); }
    q.text(14, q.h - 9, L('Add weight once you manage every set with clean form twice in a row.', 'Mehr Gewicht erst, wenn alle Sätze zweimal nacheinander sauber klappen.'), 3.1, { fill: GREY });
    return [p.done(), q.done()];
  },

  bracket(L, lang, S) {
    const draw = (n) => { const p = new Page(S, true); p.title(L(`Tournament bracket, ${n} teams`, `Turnierplan, ${n} Teams`)); p.field(p.w - 104, 20, 90, L('Tournament', 'Turnier')); const rounds = Math.log2(n); const half = rounds - 1; const bw = n === 8 ? 43 : 30; const gap = (p.w - 28 - 2 * half * bw - bw) / (2 * half); const top = 36; const H = p.h - top - 22; const bh = n === 8 ? 10 : 8.4;
      const names = { 1: L('Final', 'Finale'), 2: L('Semi-final', 'Halbfinale'), 4: L('Quarter-final', 'Viertelfinale'), 8: L('Round of 16', 'Achtelfinale') };
      const box = (x, y, seed) => { p.rect(x, y - bh / 2, bw, bh, { fill: '#fff', stroke: G, sw: 0.35, r: 1 }); p.line(x + bw - 9, y - bh / 2, x + bw - 9, y + bh / 2, { stroke: G }); if (seed) p.text(x + 2, y + 1.2, seed, 2.9, { fill: GREY }); };
      for (const side of [0, 1]) { let seed = side * n / 2; for (let r = 0; r < half; r++) { const m = n / 2 / 2 ** r; const step = H / m; const x = side ? p.w - 14 - bw - r * (bw + gap) : 14 + r * (bw + gap); p.text(x + bw / 2, top - 4, names[n / 2 / 2 ** r], 3, { al: 'middle', fill: GREY });
        for (let i = 0; i < m; i++) { const y = top + step * (i + 0.5); const ex = side ? x : x + bw; const nx = side ? x - gap : x + bw + gap; const py = top + step * 2 * (Math.floor(i / 2) + 0.5); if (r < half - 1) p.path(`M${r2(ex)} ${r2(y)}H${r2((ex + nx) / 2)}V${r2(py)}H${r2(nx)}`, { stroke: GREY, sw: 0.35 }); else { const fy = top + H / 2 + (side ? 9 : -9); p.path(`M${r2(ex)} ${r2(y)}H${r2((ex + nx) / 2)}V${r2(fy)}H${r2(nx)}`, { stroke: GREY, sw: 0.35 }); } box(x, y, r === 0 ? ++seed : 0); } } }
      const cx = p.w / 2; const cy = top + H / 2; p.text(cx, top - 4, names[1], 3, { al: 'middle', fill: GREY }); box(cx - bw / 2, cy - 9); box(cx - bw / 2, cy + 9); p.path(poly(starPts(cx, cy - 47, 8, 5, 0.45)), { fill: Y, stroke: null }); p.rect(cx - bw / 2, cy - 36, bw, 13, { fill: SOFT, stroke: G, sw: 0.6, r: 1.5 }); p.text(cx, cy - 32.4, L('Winner', 'Sieger'), 2.7, { al: 'middle', fill: G }); p.text(cx, cy + 30, L('Match for third place', 'Spiel um Platz 3'), 2.8, { al: 'middle', fill: GREY }); box(cx - bw / 2, cy + 38); box(cx - bw / 2, cy + 38 + bh + 2);
      return p.done(); };
    const g = new Page(S); g.title(L('Everyone plays everyone', 'Jeder gegen jeden')); g.field(g.w - 84, 20, 70, L('Group', 'Gruppe')); const nW = 56; const cW = (g.w - 28 - nW) / 9; g.text(14, 33, L('Table for up to six teams', 'Tabelle für bis zu sechs Teams'), 3.6, { bold: true, fill: G }); g.rect(14, 37, g.w - 28, 9, { fill: G, stroke: null }); [1, 2, 3, 4, 5, 6, L('Goals', 'Tore'), L('Points', 'Punkte'), L('Rank', 'Platz')].forEach((t, i) => g.text(14 + nW + cW * (i + 0.5), 43, t, 2.8, { al: 'middle', bold: true, fill: '#fff' }));
    for (let r = 0; r < 6; r++) { const y = 46 + r * 12; g.text(16, y + 7.4, r + 1, 3.4, { bold: true, fill: G }); g.rect(14 + nW + r * cW, y, cW, 12, { fill: '#c9d5f6', stroke: null }); g.line(14, y + 12, g.w - 14, y + 12); } for (let i = 0; i <= 9; i++) g.line(14 + nW + i * cW, 46, 14 + nW + i * cW, 118); g.rect(14, 46, g.w - 28, 72);
    g.text(14, 131, L('Order of play', 'Spielplan'), 3.6, { bold: true, fill: G }); g.text(14, 136.5, L('Four teams: play only the matches with a blue number. Five teams: skip every match of team 6.', 'Vier Teams: nur die Spiele mit blauer Nummer. Fünf Teams: alle Spiele von Team 6 auslassen.'), 2.9, { fill: GREY });
    const M = [[1, 6], [2, 5], [3, 4], [5, 1], [4, 6], [3, 2], [1, 4], [5, 3], [6, 2], [3, 1], [2, 4], [6, 5], [1, 2], [6, 3], [4, 5]]; const mh = (g.h - 143 - 14) / 8; M.forEach(([a, b], i) => { const x = 14 + Math.floor(i / 8) * ((g.w - 22) / 2); const w = (g.w - 36) / 2; const y = 143 + (i % 8) * mh; const four = a < 5 && b < 5; g.circle(x + 4, y + mh / 2, 3.4, { fill: four ? G : '#fff', stroke: G }); g.text(x + 4, y + mh / 2 + 1.1, i + 1, 2.9, { al: 'middle', bold: true, fill: four ? '#fff' : G }); g.text(x + 12, y + mh / 2 + 1.2, `Team ${a}  –  Team ${b}`, 3.6); g.rect(x + w - 26, y + mh / 2 - 4, 11, 8); g.text(x + w - 13, y + mh / 2 + 1, ':', 4, { al: 'middle' }); g.rect(x + w - 11, y + mh / 2 - 4, 11, 8); });
    return [draw(8), draw(16), g.done()];
  },

  letters(L, lang, S) {
    const all = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...(lang === 'de' ? 'ÄÖÜß' : ''), ...(lang === 'de' ? '0123456789&+!?' : '0123456789&+!?')]; const pages = [];
    for (let i = 0; i < all.length; i += 4) { const p = new Page(S); const cw = p.w / 2; const ch = (p.h - 10) / 2; p.line(p.w / 2, 8, p.w / 2, p.h - 12, FOLD); p.line(8, 4 + ch, p.w - 8, 4 + ch, FOLD); all.slice(i, i + 4).forEach((t, k) => { const x = cw * (k % 2 + 0.5); const y = 4 + ch * Math.floor(k / 2) + ch / 2 + 37; p.raw(`<text x="${r2(x)}" y="${r2(y)}" font-size="100" font-weight="700" text-anchor="middle" fill="#fff" stroke="${INK}" stroke-width="0.7" stroke-linejoin="round">${esc(t)}</text>`); }); pages.push(p.done()); }
    return pages;
  },

  bunting(L, lang, S) {
    const flag = (p, x, y, w, h, up, o = {}, deco) => { const s = up ? -1 : 1; const id = `b${Math.round(x)}-${Math.round(y)}-${up ? 1 : 0}`; const pts = [[x, y], [x + w, y], [x + w / 2, y + s * h]]; p.rect(x, up ? y : y - 12, w, 12, { fill: '#fff', ...CUT }); p.path(poly(pts), { sw: 0.4, ...o }); if (deco) { p.raw(`<clipPath id="${id}"><path d="${poly(pts)}"/></clipPath><g clip-path="url(#${id})">`); deco(x, up ? y - h : y, w, h); p.raw('</g>'); p.path(poly(pts), { sw: 0.4 }); } p.line(x, y, x + w, y, FOLD); };
    const w = 88; const h = Math.min(112, (S.h - 70) / 2); const page = (styles, note) => { const p = new Page(S); p.text(14, 10, note, 3.2, { fill: GREY }); const x = (p.w - w * 1.5 - 12) / 2; const y = 28; const D = styles(p); flag(p, x, y, w, h, false, D[0][0], D[0][1]); flag(p, x + w / 2 + 12, y + h, w, h, true, D[1][0], D[1][1]); const y2 = y + h + 25; flag(p, x, y2, w, h - 4, false, D[2][0], D[2][1]); flag(p, x + w / 2 + 12, y2 + h - 4, w, h - 4, true, D[3][0], D[3][1]); return p.done(true); };
    const note = L('Cut along the solid lines, fold the strip over a cord and glue it down.', 'Außen ausschneiden, den Streifen über eine Schnur falten und festkleben.');
    const dots = (p) => (x, y, ww, hh) => { for (let r = 0; r * 13 < hh + 10; r++) for (let c = 0; c * 15 < ww + 15; c++) p.circle(x + c * 15 + (r % 2 ? 7.5 : 0), y + r * 13 + 5, 3.4, { fill: '#fff', stroke: null }); };
    const stripes = (p, col) => (x, y, ww, hh) => { for (let r = 0; r * 16 < hh; r++) p.rect(x, y + r * 16 + 4, ww, 7, { fill: col, stroke: null }); };
    const stars = (p) => (x, y, ww, hh) => { for (let r = 0; r * 22 < hh + 10; r++) for (let c = 0; c * 24 < ww + 24; c++) p.path(poly(starPts(x + c * 24 + (r % 2 ? 12 : 0) - 2, y + r * 22 + 9, 6, 5, 0.45)), { fill: Y, stroke: null }); };
    const m = new Page(S); m.text(14, 10, L('Mini bunting for a cake: fold in half over a thread, glue, stretch between two straws.', 'Mini-Girlande für den Kuchen: über einen Faden falten, kleben, zwischen zwei Strohhalme spannen.'), 3.2, { fill: GREY }); const mw = 34; const mh = 40; const n = Math.floor((m.w - 20) / (mw + 5)); const x0 = (m.w - n * (mw + 5) + 5) / 2; const col = [G, Y, '#a9bcf2', '#f9d9c4', '#fff'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) { const x = x0 + c * (mw + 5); const y = 60 + r * 86; m.path(poly([[x, y], [x + mw / 2, y - mh], [x + mw, y], [x + mw / 2, y + mh]]), { fill: col[(r * 2 + c) % 5], sw: 0.35 }); m.line(x, y, x + mw, y, { stroke: INK, sw: 0.3, dash: '2 1.4' }); }
    return [page((p) => [[{ fill: G }, dots(p)], [{ fill: Y }], [{ fill: '#fff' }, stripes(p, G)], [{ fill: '#a9bcf2' }, stars(p)]], note), page(() => [[{}], [{}], [{}], [{}]], note), m.done()];
  },

  recipecard(L, lang, S) {
    const W = 152; const H = 102; const mk = (back) => { const p = new Page(S); const x = (p.w - W) / 2; p.text(x, 12, back ? L('Back: print on the other side, or glue on.', 'Rückseite: auf die zweite Seite drucken oder aufkleben.') : L('Recipe cards, 6 × 4 inches (15 × 10 cm)', 'Rezeptkarten, 15 × 10 cm'), 3.3, { fill: GREY });
      for (let i = 0; i < 2; i++) { const y = 20 + i * (H + 14); p.rect(x, y, W, H, CUT); if (back) { p.text(x + 8, y + 12, L('Method, continued', 'Zubereitung, Fortsetzung'), 3.8, { bold: true, fill: G }); p.lines(x + 8, y + 22, W - 16, 7, 8); p.rect(x + 8, y + H - 22, W - 16, 14, { fill: SOFT, stroke: null, r: 2 }); p.text(x + 11, y + H - 16.5, L('Next time', 'Beim nächsten Mal'), 3, { bold: true, fill: G }); } else {
        p.rect(x, y, W, 15, { fill: i ? Y : G, stroke: INK, sw: 0.4 }); p.text(x + 8, y + 9.6, L('Recipe', 'Rezept'), 4.6, { bold: true, fill: i ? INK : '#fff' }); p.line(x + 30, y + 10.4, x + W - 8, y + 10.4, { stroke: i ? INK : '#fff', sw: 0.35 }); [L('Serves', 'Portionen'), L('Time', 'Zeit'), L('Oven', 'Ofen'), L('From', 'Von')].forEach((t, k) => p.field(x + 8 + k * 34.5, y + 23, 32, t)); p.text(x + 8, y + 32, L('Ingredients', 'Zutaten'), 3.4, { bold: true, fill: G }); p.lines(x + 8, y + 40, 48, 8, 7.4); p.line(x + 61, y + 29, x + 61, y + H - 7); p.text(x + 66, y + 32, L('Method', 'Zubereitung'), 3.4, { bold: true, fill: G }); p.lines(x + 66, y + 40, W - 74, 8, 7.4); } } return p.done(); };
    const q = new Page(S); q.title(L('Recipe', 'Rezept')); q.line(46, 21.5, q.w - 14, 21.5, { stroke: G, sw: 0.5 }); [L('Serves', 'Portionen'), L('Working time', 'Arbeitszeit'), L('Oven, minutes', 'Ofen, Minuten')].forEach((t, k) => q.field(14 + k * ((q.w - 22) / 3), 33, (q.w - 46) / 3, t));
    q.rect(14, 41, q.w - 28, 58, { r: 2 }); q.text(q.w / 2, 71, L('Photo or drawing', 'Foto oder Zeichnung'), 3.4, { al: 'middle', fill: GREY }); const y = 110; const n = Math.floor((q.h - y - 56) / 8.6); q.text(14, y, L('Ingredients', 'Zutaten'), 4.2, { bold: true, fill: G }); for (let i = 0; i < n; i++) { q.rect(14, y + 6 + i * 8.6, 3.6, 3.6, { stroke: G }); q.line(20, y + 9.8 + i * 8.6, 76, y + 9.8 + i * 8.6); } q.text(86, y, L('Method', 'Zubereitung'), 4.2, { bold: true, fill: G }); for (let i = 0; i < n; i++) q.line(86, y + 9.8 + i * 8.6, q.w - 14, y + 9.8 + i * 8.6);
    const by = q.h - 40; q.rect(14, by, q.w - 28, 24, { fill: SOFT, stroke: null, r: 2 }); q.text(18, by + 6.5, L('Tips and swaps', 'Tipps und Ersatz'), 3.4, { bold: true, fill: G }); return [mk(false), mk(true), q.done()];
  },

  reward(L, lang, S) {
    const p = new Page(S); p.title(L('My reward path', 'Mein Belohnungsweg')); p.field(14, 32, 84, L('Name', 'Name')); p.field(104, 32, p.w - 118, L('I practise', 'Ich übe')); const N = 20; const C = 4; const R = 14.5; const gx = (p.w - 48) / (C - 1); const gy = (p.h - 118) / 4; const pos = (i) => { const r = Math.floor(i / C); const c = r % 2 ? C - 1 - (i % C) : i % C; return [24 + c * gx, 56 + r * gy]; };
    const pts = Array.from({ length: N }, (_, i) => pos(i)); p.path(`M${pts.map((q) => q.map(r2).join(' ')).join('L')}`, { stroke: '#a9bcf2', sw: 4.5, cap: true }); pts.forEach(([x, y], i) => { const five = (i + 1) % 5 === 0; if (five) p.path(poly(starPts(x, y, R * 1.2, 5, 0.62)), { fill: Y, stroke: INK, sw: 0.5 }); else p.circle(x, y, R, { fill: ['#fff', ...FIVE][(i % 5) + 1], stroke: INK, sw: 0.5 }); p.text(x, y + 3, i + 1, 8, { al: 'middle', bold: true, fill: five ? INK : G }); });
    p.rect(14, p.h - 40, p.w - 28, 26, { fill: SOFT, stroke: G, sw: 0.6, r: 3 }); p.text(20, p.h - 31, L('At the finish we will', 'Am Ziel machen wir'), 4.4, { bold: true, fill: G }); p.line(20, p.h - 20, p.w - 20, p.h - 20);
    const q = new Page(S, true); q.title(L('My week', 'Meine Woche')); q.field(q.w - 104, 20, 90, L('Name', 'Name')); const lw = 74; const dw = (q.w - 28 - lw) / 7; const y0 = 32; const n = 6; const h = (q.h - y0 - 48) / n; DAYS[lang].forEach((d, i) => q.text(14 + lw + dw * (i + 0.5), y0 + 5, d.slice(0, lang === 'de' ? 2 : 3), 4.2, { al: 'middle', bold: true, fill: i > 4 ? '#8a6400' : G })); for (let r = 0; r < n; r++) { const y = y0 + 9 + r * h; q.rect(14, y + 1, q.w - 28, h - 2, { fill: FIVE[r % 5], stroke: null, r: 3 }); q.line(20, y + h / 2 + 4, 14 + lw - 6, y + h / 2 + 4, { stroke: GREY }); for (let i = 0; i < 7; i++) q.path(poly(starPts(14 + lw + dw * (i + 0.5), y + h / 2 + 0.6, Math.min(h, dw) * 0.4, 5, 0.5)), { fill: '#fff', stroke: INK, sw: 0.4 }); }
    q.text(14, q.h - 26, L('Stars I need', 'So viele Sterne brauche ich'), 4, { bold: true, fill: G }); q.rect(lang === 'de' ? 74 : 46, q.h - 33, 16, 11, { r: 2 }); q.field(lang === 'de' ? 98 : 70, q.h - 26, q.w - (lang === 'de' ? 112 : 84), L('Then we', 'Dann')); return [p.done(), q.done()];
  },

  crown(L, lang, S) {
    const W = 186; const strip = (p, x, y) => { p.rect(x, y, W, 34, CUT); p.line(x + 12, y, x + 12, y + 34, FOLD); p.text(x + 7, y + 17, L('glue', 'kleben'), 2.8, { al: 'middle', fill: GREY, rot: -90 }); p.text(x + W / 2, y + 18.5, L('Strip for the back, cut to fit', 'Streifen für hinten, passend kürzen'), 3, { al: 'middle', fill: GREY }); };
    const zig = (x, y, n, o) => { const b = y + 86; const s = W / n; let d = `M${r2(x)} ${r2(b)}V${r2(y + 42)}`; for (let i = 0; i < n; i++) d += o === 'round' ? `C${r2(x + s * (i + 0.12))} ${r2(y + 4)} ${r2(x + s * (i + 0.88))} ${r2(y + 4)} ${r2(x + s * (i + 1))} ${r2(y + 42)}` : `L${r2(x + s * (i + 0.5))} ${r2(y + (o === 'queen' && i === Math.floor(n / 2) ? 2 : o === 'queen' ? 14 : 8))}L${r2(x + s * (i + 1))} ${r2(y + 42)}`; return `${d}V${r2(b)}Z`; };
    const page = (o, n, deco) => { const p = new Page(S); const x = (p.w - W) / 2 - 2; p.text(x, 11, L('Cut both halves, glue them together, add the strip and fit it to the head.', 'Beide Hälften ausschneiden, zusammenkleben und mit dem Streifen an den Kopf anpassen.'), 3.2, { fill: GREY });
      for (let k = 0; k < 2; k++) { const y = 14 + k * 97; p.path(zig(x, y, n, o), { fill: deco ? (o === 'queen' ? '#a9bcf2' : Y) : '#fff', sw: 0.45 }); p.line(x + 12, y + 44, x + 12, y + 86, FOLD); if (deco) { p.rect(x + 12.3, y + 72, W - 12.5, 8, { fill: G, stroke: null }); for (let i = 0; i < n; i++) { const cx = x + (W / n) * (i + 0.5); if (i || cx > x + 18) { const c = i % 2 ? '#fff' : G; if (i % 2) p.path(poly(starPts(cx, y + 53, 8, 5, 0.45)), { fill: c, stroke: INK, sw: 0.35 }); else p.path(poly([[cx, y + 44], [cx + 6.5, y + 53], [cx, y + 62], [cx - 6.5, y + 53]]), { fill: c, stroke: INK, sw: 0.35 }); } } } }
      strip(p, x, 212); return p.done(true); };
    return [page('zig', 5, true), page('queen', 5, true), page('zig', 5), page('round', 5)];
  },
};
