// Checks the built site: links, language pairs, titles, sitemap. node build/check.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../..', import.meta.url)); const S = 'https://template.cool'; const bad = []; const pages = {};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { if (['source', '.git', '.github', 'files', 'img', 'assets'].includes(e.name)) return; const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.html')) pages[`/${path.relative(ROOT, f).replace(/index\.html$/, '')}`] = fs.readFileSync(f, 'utf8'); });
walk(ROOT); const ok = (u) => { const f = path.join(ROOT, decodeURIComponent(u.split(/[?#]/)[0])); return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html'))); };
const one = (h, r) => h.match(r)?.[1]; const seen = { t: {}, d: {} }; let links = 0; const linked = new Set();
for (const [u, h] of Object.entries(pages)) {
  const say = (m) => bad.push(`${u}: ${m}`);
  for (const m of h.matchAll(/(?:href|src)="([^"]+)"/g)) { let l = m[1].replace(/&amp;/g, '&'); if (l.startsWith(S)) l = l.slice(S.length); if (!l.startsWith('/')) { if (!/^(https:|mailto:|#)/.test(l)) say(`odd link ${l}`); continue; } links++; if (!ok(l)) say(`broken link ${l}`); if (m[0].startsWith('href')) linked.add(l); }
  if (/\{[a-z][\w-]*(\||<|\u0001)|\u0001/.test((one(h, /<section class="guide[^"]*">([\s\S]*?)<\/section>/) || '') + (h.match(/<td>[^<]*\{[a-z][^<]*</)?.[0] || ''))) say('broken guide link');
  if (u === '/404.html') continue;
  const lang = one(h, /<html lang="(\w+)"/); if (u !== '/' && lang !== u.slice(1, 3)) say('wrong language');
  const t = one(h, /<title>([^<]*)/); const d = one(h, /name="description" content="([^"]*)/); if (t.replace(/&amp;/g, '&').length > 65) say(`title ${t.length} characters: ${t}`); if (d.length > 175 || d.length < 50) say(`description ${d.length} characters`);
  if (seen.t[t]) say(`same title as ${seen.t[t]}`); if (seen.d[d]) say(`same description as ${seen.d[d]}`); seen.t[t] = u; seen.d[d] = u;
  if ((h.match(/<h1[ >]/g) || []).length !== 1) say('needs exactly one h1'); if (one(h, /rel="canonical" href="([^"]*)/) !== S + u) say('canonical is wrong'); if (/undefined|\[object|NaN/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) say('contains undefined');
  const alt = [...h.matchAll(/hreflang="([\w-]+)" href="([^"]*)/g)].filter((m) => m[2].startsWith(S)); if (alt.length) { if (!alt.some((a) => a[1] === lang && a[2] === S + u)) !(u === '/' && alt.some((a) => a[1] === 'x-default' && a[2] === S + u)) && say('hreflang does not name itself'); for (const a of alt) { const p = pages[a[2].slice(S.length)]; if (!p || !p.includes(`href="${S}${u}"`)) say(`hreflang not returned by ${a[2]}`); } }
  for (const m of h.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { say('broken JSON'); }
  for (const m of h.matchAll(/<(?:img|script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)) if (!m[1].startsWith(S)) say(`external request ${m[1]}`);
}
const map = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/template\.cool([^<]+)/g)].map((m) => m[1]); for (const u of Object.keys(pages)) if (u !== '/404.html') { if (!map.includes(u)) bad.push(`${u}: not in sitemap`); if (!linked.has(u)) bad.push(`${u}: no page links here`); } if (map.length !== Object.keys(pages).length - 1) bad.push('sitemap has extra pages');
// Quality gate: every template page needs its own text, and no two pages may read alike.
const main = (h) => h.slice(h.indexOf('<main'), h.indexOf('</main>')); const text = {};
for (const [u, h] of Object.entries(pages)) { if (u.split('/').length !== 5) continue; const m = main(h); if (!m.includes('<section class="guide">')) bad.push(`${u}: has no guide`); const own = `${one(m, /<p class="lead">([\s\S]*?)<\/p>/)} ${m.match(/<div class="info">[\s\S]*?<\/section><section>[\s\S]*?<\/section>/)?.[0] || ''} ${m.match(/<section class="guide">[\s\S]*?<\/section>/)?.[0] || ''}`; const w = own.replace(/<[^>]+>/g, ' ').toLowerCase().match(/[\p{L}\d]+/gu) || []; if (w.length < 90) bad.push(`${u}: only ${w.length} words of its own`); text[u] = new Set(w.slice(4).map((_, i) => w.slice(i, i + 5).join(' '))); }
const us = Object.keys(text); let worst = [0]; for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) { if (us[i].slice(1, 3) !== us[j].slice(1, 3)) continue; let n = 0; const [a, b] = [text[us[i]], text[us[j]]]; for (const s of a) if (b.has(s)) n++; const r = n / Math.min(a.size, b.size); if (r > worst[0]) worst = [r, us[i], us[j]]; if (r > 0.2) bad.push(`${us[i]} and ${us[j]} share ${Math.round(r * 100)}% of their text`); }
console.log(`${us.length} template pages, most alike: ${Math.round(worst[0] * 100)}% (${worst[1]}, ${worst[2]})`);
console.log(`${Object.keys(pages).length} pages, ${links} links checked, ${bad.length} problems`); bad.slice(0, 60).forEach((b) => console.log('-', b)); process.exit(bad.length ? 1 : 0);
