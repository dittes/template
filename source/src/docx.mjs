import { AlignmentType, BorderStyle, Document, LevelFormat, PageOrientation, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, PageBorderDisplay, PageBorderOffsetFrom, TextRun, VerticalAlign, VerticalAlignSection, WidthType } from 'docx';
import { runs } from './blocks.mjs';

const LOOK = {
  plain: { font: 'Arial', size: 21, ink: '1c2321', head: '1c2321', fill: 'eef1ef', headInk: '1c2321' },
  modern: { font: 'Arial', size: 20, ink: '1c2321', head: '0b5a49', fill: '0b5a49', headInk: 'ffffff' },
  resume: { font: 'Georgia', size: 20, ink: '1c2321', head: '1c2321', fill: 'eef1ef', headInk: '1c2321', rule: true },
  elegant: { font: 'Georgia', size: 30, ink: '26302d', head: '0b5a49', fill: 'eef1ef', headInk: '1c2321', center: true },
};
const none = { style: BorderStyle.NONE, size: 0, color: 'auto' };
const edge = { style: BorderStyle.DOUBLE, size: 6, color: '0b5a49', space: 24 };
const frame = { pageBorders: { display: PageBorderDisplay.ALL_PAGES, offsetFrom: PageBorderOffsetFrom.PAGE }, pageBorderTop: edge, pageBorderRight: edge, pageBorderBottom: edge, pageBorderLeft: edge };
const line = { style: BorderStyle.SINGLE, size: 4, color: 'b9c4bf' };

export function buildDocx(blocks, { style = 'plain', lang = 'en', landscape = false, title = '' }, values = {}) {
  const k = LOOK[style] || LOOK.plain;
  const [pw, ph] = lang === 'de' ? [11906, 16838] : [12240, 15840];
  const margin = landscape ? 900 : 1247;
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
  for (const b of blocks) {
    if (b.t === 'pb') breakNext = true;
    else if (b.t === 'h') {
      const size = [0, k.center ? 72 : 40, k.center ? 34 : 25, 22][b.l];
      P({ alignment: al(''), keepNext: true, heading: `Heading${b.l}`, spacing: { before: b.l === 1 ? 0 : 260, after: b.l === 1 ? 160 : 90 },
        border: k.rule && b.l === 2 ? { bottom: line } : undefined, children: tr(b.x, { bold: true, size, color: k.head }) });
    } else if (b.t === 'p') P({ alignment: al(b.al), spacing: { after: 170, line: 283 }, children: withBreaks(b.lines) });
    else if (b.t === 'note') P({ alignment: al(''), spacing: { before: 120, after: 80 }, children: tr(b.x, { size: k.center ? 20 : 16, color: '5f6b66' }) });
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
          ? [new Paragraph({ spacing: { before: 760 }, border: { top: { style: BorderStyle.SINGLE, size: 6, color: '6c7873', space: 4 } }, children: tr(cells[i], { size: 17 }) })]
          : [new Paragraph({ children: withBreaks((cells[i] || '').split(' // '), head ? { bold: true, color: k.headInk } : {}) })],
      })) });
      const rows = sign ? [mk(b.names, false)] : [...(b.head ? [mk(b.head, true)] : []), ...b.rows.map((r) => mk(r, false))];
      kids.push(new Table({ layout: TableLayoutType.FIXED, width: { size: width, type: WidthType.DXA }, columnWidths: cw, rows }));
      kids.push(new Paragraph({ spacing: { after: 100, line: 160 }, children: [] }));
    }
  }
  const bullet = (reference, text) => ({ reference, levels: [{ level: 0, format: LevelFormat.BULLET, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }] });
  return new Document({
    title, creator: 'template.cool', description: '',
    styles: { default: { document: { run: { font: k.font, size: k.size, language: { value: lang === 'de' ? 'de-DE' : 'en-US' } } } } },
    numbering: { config: [bullet('ul', '•'), bullet('chk', '☐'), { reference: 'ol', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 400 } } } }] }] },
    sections: [{ properties: { ...(k.center ? { verticalAlign: VerticalAlignSection.CENTER } : {}), page: { ...(k.center ? { borders: frame } : {}), size: { width: pw, height: ph, orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: { top: 1130, bottom: 1130, left: margin, right: margin } } }, children: kids }],
  });
}
