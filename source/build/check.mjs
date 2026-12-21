// Checks the built site: links, language pairs, titles, sitemap. node build/check.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../..', import.meta.url)); const S = 'https://template.cool'; const bad = []; const pages = {};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { if (['source', '.git', 'files', 'img', 'assets'].includes(e.name)) return; const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.html')) pages[`/${path.relative(ROOT, f).replace(/index\.html$/, '')}`] = fs.readFileSync(f, 'utf8'); });
walk(ROOT); const ok = (u) => { const f = path.join(ROOT, decodeURIComponent(u.split(/[?#]/)[0])); return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html'))); };
const one = (h, r) => h.match(r)?.[1]; const seen = { t: {}, d: {} }; let links = 0; const linked = new Set();
for (const [u, h] of Object.entries(pages)) {
  const say = (m) => bad.push(`${u}: ${m}`);
  for (const m of h.matchAll(/(?:href|src)="([^"]+)"/g)) { let l = m[1].replace(/&amp;/g, '&'); if (l.startsWith(S)) l = l.slice(S.length); if (!l.startsWith('/')) { if (!/^(https:|mailto:|#)/.test(l)) say(`odd link ${l}`); continue; } links++; if (!ok(l)) say(`broken link ${l}`); if (m[0].startsWith('href')) linked.add(l); }
  if (u === '/404.html') continue;
  const lang = one(h, /<html lang="(\w+)"/); if ((lang === 'de') !== u.startsWith('/de/')) say('wrong language');
  const t = one(h, /<title>([^<]*)/); const d = one(h, /name="description" content="([^"]*)/); if (t.length > 65) say(`title ${t.length} characters: ${t}`); if (d.length > 175 || d.length < 50) say(`description ${d.length} characters`);
  if (seen.t[t]) say(`same title as ${seen.t[t]}`); if (seen.d[d]) say(`same description as ${seen.d[d]}`); seen.t[t] = u; seen.d[d] = u;
  if ((h.match(/<h1[ >]/g) || []).length !== 1) say('needs exactly one h1'); if (one(h, /rel="canonical" href="([^"]*)/) !== S + u) say('canonical is wrong'); if (/undefined|\[object|NaN/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) say('contains undefined');
  const alt = [...h.matchAll(/hreflang="([\w-]+)" href="([^"]*)/g)].filter((m) => m[2].startsWith(S)); if (alt.length) { if (!alt.some((a) => a[1] === lang && a[2] === S + u)) say('hreflang does not name itself'); for (const a of alt) { const p = pages[a[2].slice(S.length)]; if (!p || !p.includes(`href="${S}${u}"`)) say(`hreflang not returned by ${a[2]}`); } }
  for (const m of h.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { say('broken JSON'); }
  for (const m of h.matchAll(/<(?:img|script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)) if (!m[1].startsWith(S)) say(`external request ${m[1]}`);
}
const map = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/template\.cool([^<]+)/g)].map((m) => m[1]); for (const u of Object.keys(pages)) if (u !== '/404.html') { if (!map.includes(u)) bad.push(`${u}: not in sitemap`); if (!linked.has(u)) bad.push(`${u}: no page links here`); } if (map.length !== Object.keys(pages).length - 1) bad.push('sitemap has extra pages');
console.log(`${Object.keys(pages).length} pages, ${links} links checked, ${bad.length} problems`); bad.slice(0, 60).forEach((b) => console.log('-', b)); process.exit(bad.length ? 1 : 0);
