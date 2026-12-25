// node build/build.mjs              pages, scripts and styles
// node build/build.mjs --files      also all downloads and pictures (needs Chrome)
// node build/build.mjs --files heart star     only these templates
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { load, loadGuides } from './content.mjs';

const SRC = fileURLToPath(new URL('..', import.meta.url)); const ROOT = path.resolve(SRC, '..'); const args = process.argv.slice(2);
const read = (p) => fs.readFileSync(path.join(SRC, p)); const hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 8);
const templates = load();
if (args[0] === '--files') { const { makeFiles } = await import('./files.mjs'); await makeFiles(templates, ROOT, args.slice(1)); }
const man = JSON.parse(read('build/manifest.json'));

// Remove what an earlier build wrote. Only names from its own list are touched.
const listFile = path.join(SRC, 'build/output.json');
for (const n of fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile)) : []) if (/^[\w.-]+$/.test(n) && !['source', '.git', 'CNAME', 'README.md', 'files', 'img'].includes(n)) fs.rmSync(path.join(ROOT, n), { recursive: true, force: true });
const wrote = new Set(); const put = (p, b) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); wrote.add(p.split('/').filter(Boolean)[0]); };

// Files that no template uses any more
const used = new Set(['og-en.jpg', 'og-de.jpg']); for (const [k, m] of Object.entries(man)) { const [id, l] = k.split('.'); if (!templates.some((t) => t.id === id && t[l])) { delete man[k]; continue; } m.files.forEach((f) => used.add(f.name)); m.pics.forEach((f) => used.add(f.name)); used.add(m.thumb.name); used.add(m.thumb.name.replace(/\.webp$/, '-og.jpg')); }
for (const d of ['files', 'img']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (!used.has(f)) { console.log('unused, removed:', d, f); fs.rmSync(path.join(ROOT, d, f)); }

// Server bundle
const tmp = path.join(SRC, '.tmp'); fs.mkdirSync(tmp, { recursive: true });
const common = { bundle: true, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning', loader: { '.ttf': 'file', '.icc': 'file' }, assetNames: '[name]-[hash]', publicPath: '/assets' };
await esbuild.build({ ...common, entryPoints: [path.join(SRC, 'src/server.jsx')], outfile: path.join(tmp, 'server.cjs'), platform: 'node', format: 'cjs', packages: 'external' });
await esbuild.build({ ...common, stdin: { contents: `import {extractStyle} from '@ant-design/static-style-extract';import React from 'react';import {ConfigProvider} from 'antd';import {theme} from './src/theme.mjs';import {unitless,ignore,getComputedToken} from 'antd/lib/theme/useToken';import {defaultTheme} from 'antd/lib/theme/context';import seed from 'antd/lib/theme/themes/seed';import {transformToken} from '@ant-design/cssinjs/lib/util/css-variables';const own=theme.token;export const tokens=transformToken(getComputedToken({...(seed.default||seed),...own},{override:own},defaultTheme),'tc',{prefix:'ant',unitless,ignore})[1];export default extractStyle({customTheme:(n)=>React.createElement(ConfigProvider,{theme:{...theme,zeroRuntime:false}},n),includes:['Layout','Menu','Button','Input','AutoComplete','Select','Drawer','Breadcrumb','Tag','Alert']});`, resolveDir: SRC }, outfile: path.join(tmp, 'css.cjs'), platform: 'node', format: 'cjs', packages: 'external' });
process.env.NODE_ENV = 'production';
const require = createRequire(import.meta.url); const { render, indexOf } = require(path.join(tmp, 'server.cjs')); const { default: ant, tokens } = require(path.join(tmp, 'css.cjs'));
// The static extract leaves out the shared variables (.tc{--ant-color-primary:…}). Without them buttons and fields have no colour or size until the script has run.
if (!tokens?.includes('--ant-color-primary:')) throw new Error('Ant Design tokens not found'); const antCss = tokens + ant;

// Client bundle
const client = await esbuild.build({ ...common, entryPoints: { app: path.join(SRC, 'src/client.jsx') }, outdir: '/assets', entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', splitting: true, format: 'esm', minify: true, target: ['es2022', 'safari16'], write: false, legalComments: 'none' });
let js = ''; for (const f of client.outputFiles) { const n = path.basename(f.path); put(`assets/${n}`, f.contents); if (n.startsWith('app-')) js = `/assets/${n}`; }
const fontDir = 'node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-'; const f1 = read(`${fontDir}latin-wght-normal.woff2`); const font = `/assets/schibsted-${hash(f1)}.woff2`; put(font.slice(1), f1); put('assets/schibsted-ext.woff2', read(`${fontDir}latin-ext-wght-normal.woff2`)); put('assets/pdf-fonts-OFL.txt', read('pdf-fonts/OFL.txt')); put('assets/schibsted-OFL.txt', read('node_modules/@fontsource-variable/schibsted-grotesk/LICENSE'));
const css = (await esbuild.transform(antCss + read('src/paper.css') + read('src/site.css').toString().replace('FONT', font), { loader: 'css', minify: true, target: ['safari16', 'chrome110', 'firefox115'] })).code; const cssName = `/assets/site-${hash(css)}.css`; put(cssName.slice(1), css);
const index = {}; for (const l of ['en', 'de']) { const j = JSON.stringify(indexOf(templates, man, l)); index[l] = `/assets/search-${l}-${hash(j)}.json`; put(index[l].slice(1), j); }

// Pages
const pages = render({ guides: loadGuides(), templates, man, assets: { css: cssName, js, font, index } });
for (const [u, h] of Object.entries(pages)) put(u.endsWith('/') ? `${u.slice(1)}index.html` : u.slice(1), h);

// lastmod changes only when the content of a page changes
const datesFile = path.join(SRC, 'build/dates.json'); const old = fs.existsSync(datesFile) ? JSON.parse(fs.readFileSync(datesFile)) : {}; const today = new Date().toISOString().slice(0, 10); const dates = {};
for (const [u, h] of Object.entries(pages)) { if (u === '/404.html') continue; const k = hash(h.slice(h.indexOf('<main')).replace(/<\/main>[\s\S]*/, '').replace(/<[^>]+>/g, ' ')); dates[u] = old[u]?.[0] === k ? old[u] : [k, today]; }
fs.writeFileSync(datesFile, JSON.stringify(dates, null, 0));
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.entries(dates).map(([u, d]) => `<url><loc>https://template.cool${u}</loc><lastmod>${d[1]}</lastmod></url>`).join('\n')}\n</urlset>\n`);
put('robots.txt', 'User-agent: *\nDisallow: /source/\n\nSitemap: https://template.cool/sitemap.xml\n'); put('.nojekyll', '');
for (const f of fs.readdirSync(path.join(SRC, 'static'))) put(f, read(`static/${f}`));
for (const f of ['og-en.jpg', 'og-de.jpg']) fs.copyFileSync(path.join(SRC, 'static-img', f), path.join(ROOT, 'img', f));
fs.writeFileSync(listFile, JSON.stringify([...wrote].sort()));
const gz = (await import('node:zlib')).gzipSync; console.log(`${Object.keys(pages).length} pages, css ${Math.round(gz(css).length / 1000)} kB, js ${client.outputFiles.map((f) => `${path.basename(f.path)} ${Math.round(gz(f.contents).length / 1000)} kB`).join(', ')}`);
