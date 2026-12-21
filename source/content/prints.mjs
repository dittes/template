// Printables, drawn in millimetres. Each entry returns pages { w, h, svg } for the paper it is given.
import { isoWeek } from './sheets.mjs';
const G = '#0b5a49'; const Y = '#f2c230'; const INK = '#1c2321'; const GREY = '#7b8782'; const HAIR = '#b9c4bf'; const SOFT = '#eaf2ee';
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
  done() { return { w: this.w, h: this.h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}mm" height="${this.h}mm" viewBox="0 0 ${this.w} ${this.h}" font-family="Arial, Helvetica, sans-serif">${this.o.join('')}</svg>` }; }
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
      for (let d = 1; d <= n; d++) { const k = first + d - 1; const yy = y0 + 12.4 + Math.floor(k / 7) * 5.6; const h = hol[`${m + 1}-${d}`]; if (h) y.circle(x0 + c * (k % 7 + 1.5), yy - 1.15, 2.4, { fill: Y, stroke: null }); if (d === 1 || k % 7 === 0) y.text(x0 + c * 0.5, yy, isoWeek(2027, m, d), 2.3, { al: 'middle', fill: '#93a09a' }); y.text(x0 + c * (k % 7 + 1.5), yy, d, 3.2, { al: 'middle', bold: k % 7 > 4, fill: k % 7 > 4 ? G : INK }); }
    });
    pages.push(y.done());
    MONTHS[lang].forEach((name, m) => {
      const p = new Page(S, true); const { first, n } = info(m); const rows = Math.ceil((first + n) / 7);
      p.text(14, 22, name, 11, { bold: true, fill: G }); p.text(p.w - 14, 22, '2027', 11, { al: 'end', fill: GREY });
      const x0 = 22; const c = (p.w - 14 - x0) / 7; const top = 34; const rh = (p.h - top - 12) / rows;
      DAYS[lang].forEach((d, i) => p.text(x0 + c * i + 2, top - 3, d, 3.4, { bold: true, fill: i > 4 ? G : INK }));
      for (let k = 0; k < rows * 7; k++) { const d = k - first + 1; const x = x0 + (k % 7) * c; const yy = top + Math.floor(k / 7) * rh; const ok = d >= 1 && d <= n; p.rect(x, yy, c, rh, { fill: !ok ? '#f6f8f7' : k % 7 > 4 ? SOFT : '#fff' }); if (k % 7 === 0) p.text(18, yy + 6, isoWeek(2027, m, d), 3, { al: 'middle', fill: GREY }); if (ok) { p.text(x + 2, yy + 6.2, d, 5, { bold: true }); const h = hol[`${m + 1}-${d}`]; if (h) { p.rect(x, yy + rh - 6, c, 6, { fill: Y, stroke: null }); p.text(x + 2, yy + rh - 1.9, h, 3); } } }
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
    DAYS[lang].forEach((d, i) => { p.rect(14 + i * c, top, c, 9, { fill: i > 4 ? '#d5ebe2' : G, stroke: '#fff' }); p.text(14 + i * c + 2.5, top + 6, d, 3.6, { bold: true, fill: i > 4 ? G : '#fff' }); p.rect(14 + i * c, top + 9, c, hh); p.lines(14 + i * c + 2.5, top + 18, c - 5, Math.floor((hh - 6) / 8), 8); });
    const b = top + hh + 17; const half = W / 2 - 3;
    p.text(14, b, L('No day yet', 'Noch ohne Tag'), 3.8, { bold: true, fill: G }); p.text(14 + half + 6, b, L('Notes', 'Notizen'), 3.8, { bold: true, fill: G });
    for (let i = 0; i < 8; i++) { const x = 14 + (i % 2) * (half / 2 + 1); const yy = b + 9 + Math.floor(i / 2) * 7; p.rect(x, yy - 3.4, 3.4, 3.4, { r: 0.6, stroke: GREY }); p.line(x + 5.5, yy, x + half / 2 - 2, yy); }
    p.lines(14 + half + 6, b + 9, half, 4, 7);
    return [p.done()];
  },
  daily(L, lang, S) {
    const p = new Page(S); p.title(L('Daily planner', 'Tagesplaner')); p.field(p.w - 84, 20, 70, L('Date', 'Datum'));
    const top = 32; const rh = (p.h - top - 14) / 17; const lw = (p.w - 28) * 0.52;
    for (let i = 0; i < 17; i++) { const y = top + i * rh; p.rect(14, y, lw, rh, { fill: i % 2 ? '#fff' : '#f6f9f7' }); p.text(16.5, y + 6, lang === 'de' ? `${6 + i} Uhr` : `${((5 + i) % 12) + 1} ${6 + i < 12 ? 'am' : 'pm'}`, 3.4, { bold: true, fill: G }); p.line(32, y + rh / 2, 14 + lw, y + rh / 2, { dash: '0.6 1' }); p.line(32, y, 32, y + rh); }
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
    for (let i = 0; i < 12; i++) { const y = top + i * rh; p.line(14, y + rh, p.w - 14, y + rh, { stroke: '#dbe3df' }); p.text(14, y + rh - 3, i + 1, 3.2, { fill: GREY }); for (let d = 0; d < 31; d++) p.rect(14 + lw + c * d + 0.5, y + (rh - c) / 2 + 0.5, c - 1, c - 1, { r: 1, stroke: G, fill: FIVE[i % 5], sw: 0.2 }); }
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
    const e = new Page(S); { const s = 5; const h = s * Math.sqrt(3) / 2; const nx = Math.floor((e.w - 12) / (2 * h)) * 2; const x0 = (e.w - nx * h) / 2; const y0 = 6; const y1 = y0 + Math.floor((e.h - 12) / s) * s; let d = ''; for (let i = 0; i <= nx; i++) d += `M${r2(x0 + i * h)} ${y0}V${y1}`;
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
    a.circle(cx - 42, cy, r, { stroke: G, sw: 0.8, fill: 'rgba(140,199,180,.22)' }).circle(cx + 42, cy, r, { stroke: '#c79a10', sw: 0.8, fill: 'rgba(242,194,48,.18)' });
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
    FLAKES.forEach((f, i) => { const cx = a.w / 2 + (i - 1) * 62; const cy = 146; const q = ([r, g]) => polar(cx, cy, r * 1.08, g - 15); const E = f.edge.map(q); a.path(poly([[cx, cy], ...E]), { fill: '#fff', ...CUT }); a.path(poly([q([99, 0]), ...E, q([99, 30])]), { fill: '#dfe5e2', stroke: GREY, sw: 0.2 }); f.cuts.forEach(([, pts]) => a.path(poly(pts.map(q)), { fill: '#dfe5e2', stroke: INK, sw: 0.4 })); a.line(cx, cy, ...q([99, 0]), FOLD); a.line(cx, cy, ...q([99, 30]), FOLD); a.text(cx, cy + 8, names[i], 4, { al: 'middle', bold: true, fill: G }); flake(a, f, cx, 200, 0.31, { fill: SOFT, stroke: G, sw: 0.3 }); });
    const b = new Page(S); b.title(L('How to fold', 'So wird gefaltet')); const T = L(['1. Cut a square, about 20 × 20 cm.', '2. Fold it into a triangle.', '3. Fold in half. The corner at the bottom is the centre.', '4. Fold into thirds, one side to the front, one to the back or over it.', '5. Cut off the ends, lay on the pattern, cut.', '6. Unfold carefully.'], ['1. Ein Quadrat zuschneiden, etwa 20 × 20 cm.', '2. Zum Dreieck falten.', '3. Halbieren. Die Ecke unten ist die Mitte.', '4. In Drittel falten, beide Seiten liegen übereinander.', '5. Enden abschneiden, Muster auflegen, schneiden.', '6. Vorsichtig aufklappen.']);
    if (lang === 'en') T[3] = '4. Fold into thirds so both sides overlap.';
    const cw = (b.w - 28) / 2; const ch = (b.h - 42) / 3; const Lh = 46; const hh = Lh * Math.SQRT1_2; const P = { fill: SOFT, stroke: G, sw: 0.5 };
    T.forEach((t, i) => { const x = 14 + (i % 2) * cw; const y = 32 + Math.floor(i / 2) * ch; const cx = x + cw / 2; const by = y + 64; b.text(x, y, t, 3.3, { bold: true });
      const v = (r, g) => polar(cx, by, r, g);
      if (i === 0) { b.rect(cx - 25, y + 10, 50, 50, P); b.line(cx - 25, y + 60, cx + 25, y + 10, FOLD); }
      if (i === 1) { b.path(poly([[cx - 36, y + 54], [cx + 36, y + 54], [cx, y + 18]]), P); b.line(cx, y + 54, cx, y + 18, FOLD); b.circle(cx, y + 54, 1.2, { fill: '#c0573b', stroke: null }); }
      if (i === 2) { b.path(poly([v(0, 0), v(Lh, -45), v(Lh, 45)]), P); [-15, 15].forEach((g) => b.line(cx, by, ...v(hh / Math.cos(Math.PI / 12), g), FOLD)); b.circle(cx, by, 1.2, { fill: '#c0573b', stroke: null }); }
      if (i === 3 || i === 4) { b.path(poly([v(0, 0), v(hh / Math.cos(Math.PI / 12), -15), v(Lh, 15)]), P); b.path(poly([v(0, 0), v(hh / Math.cos(Math.PI / 12), 15), v(Lh, -15)]), P); b.circle(cx, by, 1.2, { fill: '#c0573b', stroke: null }); if (i === 4) { b.path(poly([v(0, 0), ...FLAKES[0].edge.map(([r, g]) => v(r * 0.35, g - 15))]), { fill: '#fff', stroke: INK, sw: 0.5 }); FLAKES[0].cuts.forEach(([, pts]) => b.path(poly(pts.map(([r, g]) => v(r * 0.35, g - 15))), { fill: '#c9d3ce', stroke: INK, sw: 0.4 })); b.line(cx - 16, by - hh * 1.0, cx + 16, by - hh * 1.0, { stroke: '#c0573b', sw: 0.6, dash: '2 1.2' }); } }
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
    return FACES.map((f) => { const p = new Page(S); const s = 0.92; const x = p.w / 2 - 100 * s; const y = p.h / 2 - 82 * s; p.path(...at(PUMPKIN, x, y, s, { stroke: HAIR, sw: 0.5, dash: '3 2' })); p.path(...at('M92 10C90 -4 96 -16 110 -20L118 -10C110 -8 108 0 110 10', x, y, s, { stroke: HAIR, sw: 0.5, dash: '3 2' })); f.forEach((d) => p.path(...at(d, x, y, s, { fill: '#dfe5e2', stroke: INK, sw: 0.6 }))); p.text(p.w / 2, p.h - 14, L('Cut out the grey areas', 'Graue Flächen ausschneiden'), 3.4, { al: 'middle', fill: GREY }); return p.done(); });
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
};
