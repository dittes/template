import { AlignmentType, BorderStyle, Document, Footer, Header, HeightRule, LineRuleType, PageNumber, LevelFormat, PageOrientation, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, PageBorderDisplay, PageBorderOffsetFrom, TextRun, VerticalAlign, VerticalAlignSection, WidthType } from 'docx';
import { gridCells, runs } from './blocks.mjs';

const LOOK = {
  plain: { font: 'Arial', size: 21, ink: '1b2130', head: '1b2130', fill: 'eef0f5', headInk: '1b2130' },
  modern: { font: 'Arial', size: 20, ink: '1b2130', head: '3056d3', fill: '3056d3', headInk: 'ffffff' },
  resume: { font: 'Georgia', size: 20, ink: '1b2130', head: '1b2130', fill: 'eef0f5', headInk: '1b2130', rule: true },
  essay: { font: 'Times New Roman', size: 24, ink: '000000', head: '000000', fill: 'ffffff', headInk: '000000', essay: true },
  cards: { font: 'Arial', size: 17, ink: '1b2130', head: '3056d3', fill: 'ffffff', headInk: '1b2130' },
  labels: { font: 'Arial', size: 18, ink: '1b2130', head: '1b2130', fill: 'ffffff', headInk: '1b2130' },
  panels: { font: 'Arial', size: 24, ink: '1b2130', head: '3056d3', fill: 'eef0f5', headInk: '1b2130', panels: true },
  elegant: { font: 'Georgia', size: 30, ink: '262b38', head: '3056d3', fill: 'eef0f5', headInk: '1b2130', center: true },
};
const none = { style: BorderStyle.NONE, size: 0, color: 'auto' };
const edge = { style: BorderStyle.DOUBLE, size: 6, color: '3056d3', space: 24 };
const frame = { pageBorders: { display: PageBorderDisplay.ALL_PAGES, offsetFrom: PageBorderOffsetFrom.PAGE }, pageBorderTop: edge, pageBorderRight: edge, pageBorderBottom: edge, pageBorderLeft: edge };
const line = { style: BorderStyle.SINGLE, size: 4, color: 'b9c1d2' };

export function buildDocx(blocks, { style = 'plain', lang = 'en', landscape = false, title = '' }, values = {}) {
  const k = LOOK[style] || LOOK.plain;
  const [pw, ph] = lang === 'de' ? [11906, 16838] : [12240, 15840];
  const margin = k.essay ? 1440 : k.panels ? 0 : landscape ? 900 : 1247;
  const line2 = k.essay ? (lang === 'de' ? 360 : 480) : 283;
  const grid = blocks.find((b) => b.t === 'grid'); const tw = (mm) => Math.round(mm * 56.6929);
  const width = (landscape ? ph : pw) - 2 * margin;
  const tr = (s, o = {}) => runs(s, values).map((r) => new TextRun({
    text: r.x, bold: r.b || o.bold, size: o.size || k.size, color: o.color || k.ink, font: k.font,
    ...(r.f && !r.filled ? { shading: { type: ShadingType.CLEAR, fill: 'fdf3c4', color: 'auto' }, ...(o.color === 'ffffff' ? { color: k.ink } : {}) } : {}),
  }));
  const withBreaks = (parts, o) => parts.flatMap((p, i) => [...(i ? [new TextRun({ break: 1, text: '' })] : []), ...tr(p, o)]);
  const al = (a) => (a === 'r' ? AlignmentType.RIGHT : a === 'c' || k.center ? AlignmentType.CENTER : AlignmentType.LEFT);
  const kids = [];
  let ol = 0;
  let breakNext = false;
  const P = (o) => { kids.push(new Paragraph({ ...o, pageBreakBefore: breakNext })); breakNext = false; };
  let side = 0;
  for (const b of blocks) {
    if (k.panels && b.t === 'table') {
      side++; const cw = b.w.map(() => Math.round(width / 3));
      if (side > 1) kids.push(new Paragraph({ pageBreakBefore: true, spacing: { line: 20, lineRule: LineRuleType.EXACT }, children: [] }));
      kids.push(new Table({ layout: TableLayoutType.FIXED, width: { size: width, type: WidthType.DXA }, columnWidths: cw, rows: b.rows.map((r) => new TableRow({ height: { value: (landscape ? pw : ph) - 120, rule: HeightRule.EXACT }, children: r.map((x, i) => { const cover = side === 1 && i === 2; return new TableCell({ width: { size: cw[i], type: WidthType.DXA }, margins: { top: 800, bottom: 400, left: 560, right: 560 }, borders: { top: none, bottom: none, left: none, right: none }, shading: cover ? { type: ShadingType.CLEAR, fill: '3056d3', color: 'auto' } : side === 1 && !i ? { type: ShadingType.CLEAR, fill: 'ebeffb', color: 'auto' } : undefined,
        children: x.split(/(?:^| )\/\/(?= |$)/).map((l) => l.trim()).map((l, j) => new Paragraph({ spacing: { after: 60, line: 300 }, children: tr(l, { color: cover ? 'ffffff' : undefined, ...(/^\*\*/.test(l) ? { size: cover ? 52 : 34, color: cover ? 'ffffff' : k.head } : {}) }) })).concat(side === 1 && i === 1 ? [new Paragraph({ spacing: { before: 360 }, children: [new TextRun({ text: 'template.cool', font: 'Arial', size: 14, color: '747d91' })] })] : []) }); }) })) }));
      kids.push(new Paragraph({ spacing: { line: 20, lineRule: LineRuleType.EXACT }, children: [] }));
      continue;
    }
    if (k.panels && b.t === 'pb') continue;
    if (b.t === 'pb') breakNext = true;
    else if (b.t === 'grid') {
      const cells = gridCells(b); const cut = style === 'cards' ? { style: BorderStyle.DASHED, size: 2, color: 'b9c1d2' } : none; const all = { top: cut, bottom: cut, left: cut, right: cut };
      const cw = Array.from({ length: b.gx ? b.c * 2 - 1 : b.c }, (_, i) => (b.gx && i % 2 ? tw(b.gx) : tw(b.w)));
      const tight = (b.ph - b.r * b.h - (b.r - 1) * b.gy) / 2 < 9;
      const rows = Array.from({ length: b.r }, (_, r) => new TableRow({ height: { value: tw(b.h), rule: HeightRule.EXACT }, cantSplit: true, children: cw.map((w, i) => { const space = b.gx && i % 2; const c = cells[r * b.c + (b.gx ? i / 2 : i)];
        return new TableCell({ width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 40, bottom: 40, left: space ? 0 : tw(b.w * 0.07), right: space ? 0 : 60 }, borders: space ? { top: none, bottom: none, left: none, right: none } : all, children: space ? [new Paragraph({ children: [] })] : c.map(([s, x]) => new Paragraph({ alignment: b.lines[0][0] === 'big' && b.w < 87 && b.h > 53 && style === 'labels' ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { after: s === 'big' ? 40 : 0 }, children: tr(x, s === 'big' ? { bold: true, size: k.size + 9, color: k.head } : s === 'small' ? { size: k.size - 3, color: '5e677b' } : {}) })).concat(tight && r === b.r - 1 && i === cw.length - 1 ? [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: 'template.cool', font: 'Arial', size: 12, color: '747d91' })] })] : []) }); }) }));
      kids.push(new Table({ layout: TableLayoutType.FIXED, width: { size: cw.reduce((x, y) => x + y, 0), type: WidthType.DXA }, columnWidths: cw, rows }));
      kids.push(new Paragraph({ spacing: { line: 20, lineRule: LineRuleType.EXACT }, children: [] }));
    }
    else if (b.t === 'h') {
      const size = k.essay ? (b.l === 1 && lang === 'de' ? 32 : 24) : [0, k.center ? 72 : 40, k.center ? 34 : 25, 22][b.l];
      P({ alignment: k.essay && lang === 'en' && b.l < 3 ? AlignmentType.CENTER : al(''), keepNext: true, heading: `Heading${b.l}`, spacing: { before: k.essay && lang === 'en' ? 0 : b.l === 1 ? 0 : 260, after: k.essay && lang === 'en' ? 0 : b.l === 1 ? 160 : 90, ...(k.essay ? { line: line2 } : {}) },
        border: k.rule && b.l === 2 ? { bottom: line } : undefined, children: tr(b.x, { bold: true, size, color: k.head }) });
    } else if (b.t === 'p') P({ alignment: al(b.al), indent: b.al === 'hang' ? { left: 720, hanging: 720 } : k.essay && lang === 'en' && !b.al && b.lines.length === 1 ? { firstLine: 720 } : undefined, spacing: { after: k.essay && lang === 'en' ? 0 : 170, line: line2 }, children: withBreaks(b.lines) });
    else if (b.t === 'note') P({ alignment: al(''), spacing: { before: 120, after: 80 }, children: tr(b.x, { size: k.center ? 20 : 16, color: '5e677b' }) });
    else if (b.t === 'hr') P({ border: { bottom: line }, spacing: { after: 160 }, children: [] });
    else if (b.t === 'ul' || b.t === 'chk') b.items.forEach((i) => P({ numbering: { reference: b.t, level: 0 }, spacing: { after: 60 }, children: tr(i) }));
    else if (b.t === 'ol') { ol++; const inst = ol; b.items.forEach((i) => P({ numbering: { reference: 'ol', level: 0, instance: inst }, spacing: { after: 60 }, children: tr(i) })); }
    else if (b.t === 'table' || b.t === 'sign') {
      const sign = b.t === 'sign';
      const w = sign ? b.names.map(() => 1) : b.w;
      const sum = w.reduce((a, c) => a + c, 0);
      const cw = w.map((x) => Math.round((x / sum) * width));
      const mk = (cells, head) => new TableRow({ tableHeader: head, cantSplit: true, children: cw.map((cwi, i) => new TableCell({
        width: { size: cwi, type: WidthType.DXA }, verticalAlign: VerticalAlign.TOP,
        margins: sign ? { top: 60, bottom: 60, left: 0, right: 200 } : { top: 70, bottom: 70, left: b.border ? 100 : 0, right: 100 },
        shading: head ? { type: ShadingType.CLEAR, fill: k.fill, color: 'auto' } : undefined,
        borders: !sign && b.border ? { top: line, bottom: line, left: line, right: line } : { top: none, bottom: none, left: none, right: none },
        children: sign
          ? [new Paragraph({ spacing: { before: 760 }, border: { top: { style: BorderStyle.SINGLE, size: 6, color: '6a7387', space: 4 } }, children: tr(cells[i], { size: 17 }) })]
          : [new Paragraph({ children: withBreaks((cells[i] || '').split(/(?:^| )\/\/(?= |$)/).map((x) => x.trim()), head ? { bold: true, color: k.headInk } : {}) })],
      })) });
      const rows = sign ? [mk(b.names, false)] : [...(b.head ? [mk(b.head, true)] : []), ...b.rows.map((r) => mk(r, false))];
      kids.push(new Table({ layout: TableLayoutType.FIXED, width: { size: width, type: WidthType.DXA }, columnWidths: cw, rows }));
      kids.push(new Paragraph({ spacing: { after: 100, line: 160 }, children: [] }));
    }
  }
  // The small address: page footer, or inside the sheet where the paper has no margin.
  const url = (o = {}) => new Paragraph({ alignment: AlignmentType.RIGHT, ...o, children: [new TextRun({ text: 'template.cool', font: 'Arial', size: 14, color: '747d91' })] });
  const rest = grid && (grid.ph - grid.r * grid.h - (grid.r - 1) * grid.gy) / 2;
  const footers = k.panels || (grid && rest < 9) ? {} : { footers: { default: new Footer({ children: [url(grid ? { indent: { right: tw(8) }, spacing: { line: 160, lineRule: LineRuleType.EXACT } } : k.center ? { alignment: AlignmentType.CENTER } : {})] }) } };
  const bullet = (reference, text) => ({ reference, levels: [{ level: 0, format: LevelFormat.BULLET, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] });
  return new Document({
    title, creator: 'template.cool', description: '',
    styles: { default: { document: { run: { font: k.font, size: k.size, language: { value: lang === 'de' ? 'de-DE' : 'en-US' } } } } },
    numbering: { config: [bullet('ul', '•'), bullet('chk', '☐'), { reference: 'ol', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 400 } } } }] }] },
    sections: [{ ...footers, ...(k.essay ? { headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ font: k.font, size: 24, children: [PageNumber.CURRENT] })] })] }) } } : {}), properties: { ...(k.center ? { verticalAlign: VerticalAlignSection.CENTER } : {}), page: { ...(k.center ? { borders: frame } : {}), size: { width: pw, height: ph, orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: grid ? { top: tw((grid.ph - grid.r * grid.h - (grid.r - 1) * grid.gy) / 2), bottom: 0, left: tw((grid.pw - grid.c * grid.w - (grid.c - 1) * grid.gx) / 2), right: 0, header: 0, footer: rest < 9 ? 0 : tw(4) } : k.panels ? { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 } : { top: k.essay ? 1440 : 1130, bottom: k.essay ? 1440 : 1130, left: margin, right: margin } } }, children: kids }],
  });
}
