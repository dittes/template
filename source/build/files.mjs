// Makes every download and every picture: node build/build.mjs --files [id ...]
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { Packer } from 'docx';
import { parse, toPages } from '../src/blocks.mjs';
import { buildDocx } from '../src/docx.mjs';
import { SHEETS as BASE } from '../content/sheets.mjs';
import { MORE } from '../content/sheets-office.mjs';
import { SLIDES } from '../content/slides.mjs';
import { PRINTS, MONTHS, holidays } from '../content/prints.mjs';
import { address, compute, toXlsx, toTable } from './sheet.mjs';
import { toPptx, toSlideHtml } from './slide.mjs';

const SHEETS = { ...BASE, ...MORE };
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const css = fs.readFileSync(new URL('../src/paper.css', import.meta.url), 'utf8');
const MM = 96 / 25.4; const SIZE = { a4: { w: 210, h: 297 }, letter: { w: 215.9, h: 279.4 } };
const html = (body, extra = '') => `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}${extra}</style>${body}`;

export async function makeFiles(templates, root, only) {
  const F = path.join(root, 'files'); const I = path.join(root, 'img'); fs.mkdirSync(F, { recursive: true }); fs.mkdirSync(I, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const manifestFile = new URL('./manifest.json', import.meta.url); const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};
  const jobs = templates.filter((t) => !only.length || only.includes(t.id)).flatMap((t) => ['en', 'de'].filter((l) => t[l]).map((l) => [t, l]));
  const worker = async () => { const page = await browser.newPage(); for (let j; (j = jobs.shift());) { try { manifest[`${j[0].id}.${j[1]}`] = await one(page, ...j); } catch (e) { e.message = `${j[0].id} (${j[1]}): ${e.message}`; throw e; } } };
  await Promise.all(Array.from({ length: 6 }, worker));
  await browser.close();
  fs.writeFileSync(manifestFile, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1));

  async function one(page, t, lang) {
    const c = t[lang]; const L = lang === 'de' ? (_, b) => b : (a) => a; const s = c.slug; const files = []; const pics = []; let thumb = null;
    const put = (name, buf, kind, note) => { fs.writeFileSync(path.join(F, name), buf); files.push({ name, kind, note, size: buf.length }); };
    const size = lang === 'de' ? 'a4' : 'letter';
    const shot = async (name, clip, outW, q = 82) => { await page.screenshot({ path: path.join(I, name), type: 'webp', quality: q, clip: { ...clip, scale: outW / clip.width }, captureBeyondViewport: true }); return { name, w: outW, h: Math.round(outW * clip.height / clip.width) }; };
    const set = async (h, w = 1400) => { await page.setViewport({ width: w, height: 1000 }); await page.setContent(h); };
    if (c.doc) {
      const blocks = parse(c.doc); const st = t.style || 'plain'; const P = t.land ? { w: SIZE[size].h, h: SIZE[size].w } : SIZE[size];
      put(`${s}.docx`, await Packer.toBuffer(buildDocx(blocks, { style: st, lang, landscape: !!t.land, title: c.title })), 'docx');
      const body = `<div lang="${lang}" class="paper ${st}">${toPages(blocks, st)}</div>`; const el = st === 'elegant'; const full = st === 'cards' || st === 'labels' || st === 'panels'; const pad = full ? '0' : el ? '10mm' : st === 'essay' ? '25.4mm' : '18mm 20mm'; const vars = `.paper{--fh:${P.h - 20.5}mm}.frame+.frame{margin-top:0!important}`;
      await set(html(body, `@page{size:${P.w}mm ${P.h}mm;margin:${pad}${full || el ? '' : ';@bottom-right{content:"template.cool";font:7pt Arial;color:#747d91}'}${st === 'essay' ? ';@top-right{content:counter(page);font:12pt Times New Roman;vertical-align:middle}' : ''}}${vars}${st === 'labels' ? '.labels .cardgrid>div{outline:0!important}' : ''}.paper .pb{border:0;margin:0}.paper .f{background:none;color:inherit}`)); put(`${s}.pdf`, Buffer.from(await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true })), 'pdf');
      const w = Math.round(P.w * MM); const h = Math.round(P.h * MM); await set(html(`<div style="position:relative;padding:${pad};width:${w}px;height:${h}px;overflow:hidden">${body}${full || el ? '' : '<span class="mark" style="left:0;right:0;bottom:0;height:13mm;padding:4mm 20mm 0;text-align:right;background:#fff;font-size:7pt">template.cool</span>'}</div>`, `${vars}.paper::after{content:none!important}.frame+.frame{display:none!important}.paper .f{background:none;color:inherit}.paper .pb{visibility:hidden;height:2000px}`), w);
      thumb = await shot(`${s}.webp`, { x: 0, y: 0, width: w, height: h }, t.land ? 640 : 480);
    }
    if (t.slides) {
      const m = SLIDES[t.slides](L); put(`${s}.pptx`, await toPptx(m, c.title), 'pptx', m.length);
      await set(html(m.map(toSlideHtml).join(''), '@page{size:1333px 750px;margin:0}.slide{break-after:page}'), 1333); put(`${s}.pdf`, Buffer.from(await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true })), 'pdf', m.length);
      await set(html(m.map(toSlideHtml).join('')), 1333);
      for (let i = 0; i < m.length; i++) pics.push(await shot(`${s}-${i + 1}.webp`, { x: 0, y: i * 750, width: 1333, height: 750 }, 960));
      thumb = await shot(`${s}.webp`, { x: 0, y: 0, width: 1333, height: 750 }, 640);
    }
    if (t.print) {
      const sizes = lang === 'de' ? ['a4'] : ['letter', 'a4'];
      for (const z of sizes) {
        const m = PRINTS[t.print](L, lang, SIZE[z]);
        await set(html(m.map((p) => `<div class="${p.w > p.h ? 'l' : 'p'}">${p.svg}</div>`).join(''), `@page p{size:${SIZE[z].w}mm ${SIZE[z].h}mm;margin:0}@page l{size:${SIZE[z].h}mm ${SIZE[z].w}mm;margin:0}.p{page:p}.l{page:l}svg{display:block}div{break-inside:avoid;overflow:hidden}`));
        const pdf = Buffer.from(await page.pdf({ preferCSSPageSize: true, printBackground: true })); put(z === 'a4' && lang === 'en' ? `${s}-a4.pdf` : `${s}.pdf`, pdf, 'pdf', z);
        const n = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length; if (n !== m.length) throw new Error(`${z} PDF has ${n} pages, expected ${m.length}`);
        if (z !== sizes[0]) continue;
        for (let i = 0; i < m.length; i++) {
          const p = m[i]; const w = p.w * MM; const h = p.h * MM; await set(html(p.svg, 'svg{display:block}'));
          pics.push(await shot(`${s}-${i + 1}.webp`, { x: 0, y: 0, width: w, height: h }, p.w > p.h ? 960 : 720, 80));
          if (i === (t.print === 'calendar' ? 1 : 0)) thumb = await shot(`${s}.webp`, { x: 0, y: 0, width: w, height: h }, p.w > p.h ? 640 : 480);
          if (t.cat === 'crafts' || /SVG/.test(c.desc)) put(`${s}-${i + 1}.svg`, Buffer.from(p.svg), 'svg', i + 1);
        }
      }
    }
    if (t.sheet) {
      const m = address(SHEETS[t.sheet](L, lang, { MONTHS, holidays })); const calc = compute(m); put(`${s}.xlsx`, Buffer.from(await toXlsx(m, calc.val, { lang, title: c.title })), 'xlsx', m.length);
      if (!t.print) for (let i = 0; i < m.length; i++) {
        await set(html(`<div id="x" style="display:inline-block;padding:16px">${toTable(m[i], i, calc, lang, m[i].preview || 28)}</div>`, 'body{width:3000px}'), 3000);
        const b = await (await page.$('#x')).boundingBox(); const w = Math.max(b.width, 640);
        if (!i) thumb = await shot(`${s}.webp`, { x: 0, y: 0, width: Math.min(w, 1000), height: Math.min(w, 1000) * 0.72 }, 640);
        pics.push({ ...await shot(`${s}-${i + 1}.webp`, { x: 0, y: 0, width: w, height: b.height }, Math.min(1400, Math.round(w)), 86), title: m[i].name });
      }
      calc.hf.destroy();
    }
    // Share picture, 1200 x 630.
    const src = `data:image/webp;base64,${fs.readFileSync(path.join(I, thumb.name)).toString('base64')}`; const land = thumb.w > thumb.h;
    await page.setViewport({ width: 1200, height: 630 });
    await page.setContent(html(`<div style="width:1200px;height:630px;overflow:hidden;position:relative;background:#3056d3;background-image:linear-gradient(#ffffff14 1px,transparent 1px),linear-gradient(90deg,#ffffff14 1px,transparent 1px);background-size:42px 42px;color:#fff;font-family:Schib,Arial"><p style="position:absolute;left:64px;top:52px;margin:0;font-size:28px;font-weight:700">template<span style="color:#f2c230">.cool</span></p><p style="position:absolute;left:64px;width:${land ? 480 : 560}px;top:170px;margin:0;font-size:${c.title.length > 42 ? 48 : 58}px;line-height:1.08;font-weight:800;letter-spacing:-.02em">${c.title}</p><p style="position:absolute;left:64px;bottom:52px;margin:0;font-size:28px;color:#d5dffb">${L('Free, no sign-up', 'Kostenlos, ohne Anmeldung')}</p><img src="${src}" style="position:absolute;${land ? 'width:600px;right:-20px;top:120px' : 'width:430px;right:80px;top:60px'};transform:rotate(3deg);box-shadow:0 20px 40px #0006"></div>`, `@font-face{font-family:Schib;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:400 900}`)); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(I, `${s}-og.jpg`), type: 'jpeg', quality: 78 });
    return { files, pics, thumb };
  }
}
const font = fs.readFileSync(new URL('../node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2', import.meta.url)).toString('base64');
