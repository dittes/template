// Page markup. Runs only during the build.
import React from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { Alert, Breadcrumb, Button, Tag } from 'antd';
import { ArrowRightOutlined, DownloadOutlined } from '@ant-design/icons';
import { CATS, FORMATS, LANGS, PAGES, ROOT_PAGE, SITE, T, TEXTS } from './i18n.mjs';
import { Shell, Theme } from './Shell.jsx';
import { Editor } from './Editor.jsx';
import { Filter } from './Filter.jsx';
import { guideHtml } from './guide.mjs';
import { parse, toPages } from './blocks.mjs';

const CATS_AS_FORMAT = new Set(['slides']); // its free title would repeat the PowerPoint page
const KIND = { docx: 'Word', xlsx: 'Excel', pptx: 'PowerPoint', pdf: 'PDF', svg: 'SVG' };
export const url = (t, lang) => `${LANGS[lang].base}${CATS[t.cat][lang][1]}/${t[lang].slug}/`;
export const kinds = (t, m) => [...new Set(m.files.map((f) => f.kind))];
export const filterKeys = (t, m) => [...kinds(t, m).filter((k) => k !== 'pdf' && k !== 'svg'), ...(t.print ? ['print'] : [])];
const kb = (n, lang) => (n > 1e6 ? `${(n / 1e6).toLocaleString(lang, { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);
const fmtLine = (t, m) => kinds(t, m).map((k) => KIND[k]).join(', ');

const Card = ({ t, lang, m, eager, H = 'h3' }) => (
  <a className="card" href={url(t, lang)} data-c={t.cat} data-k={filterKeys(t, m).join(' ')}>
    <span className={`cover ${m.thumb.w > m.thumb.h ? 'wide' : 'tall'}`}><img src={`/img/${m.thumb.name}`} width={m.thumb.w} height={m.thumb.h} alt="" loading={eager ? undefined : 'lazy'} decoding="async" /></span>
    <H className="ct">{t[lang].title}</H><span className="cf">{fmtLine(t, m)}</span>
  </a>
);
const Grid = ({ list, lang, man, eager = 0, id, H }) => <div className="cards" id={id}>{list.map((t, i) => <Card key={t.id} t={t} lang={lang} m={man[`${t.id}.${lang}`]} eager={i < eager} H={H} />)}</div>;
const Crumbs = ({ items }) => <Breadcrumb items={items.map(([x, href]) => ({ title: href ? <a href={href}>{x}</a> : <span aria-current="page">{x}</span> }))} />;
const crumbLd = (items, self) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + (href || self) })) });
const Footer = ({ lang }) => { const t = T[lang]; const b = LANGS[lang].base; return <footer><nav aria-label="Footer">{['guide', 'about', 'imprint', 'privacy'].map((k) => <a key={k} href={`${b}${PAGES[k][lang]}/`}>{t[k]}</a>)}</nav></footer>; };

// The line people see in Google: what it is, that it is free, and which files there are. Takes the longest version that fits.
const KW = { docx: /\bWord\b/, xlsx: /\bExcel\b/, pptx: /PowerPoint/, pdf: /\bPDF\b/ };
export function seoTitle(title, ks, lang, einvoice) {
  const names = ['docx', 'xlsx', 'pptx', 'pdf'].filter((k) => ks.includes(k)); const rest = names.filter((k) => !KW[k].test(title)).map((k) => KIND[k]); const join = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} & ${a.at(-1)}` : a[0] || ''); const all = rest.length < names.length ? '' : join(rest); // a title that names a file type says enough
  const base = title.replace(/ \((?:Printable|Deutsch)\)$/, ''); const free = lang === 'de' ? `${base} kostenlos` : /^Free /.test(base) ? base : `Free ${base}`;
  const list = lang === 'de' ? [einvoice && `${free}: ${join([...rest, 'E-Rechnung'])}`, all && (base.includes(':') ? `${free} (${all})` : `${free}: ${all}`), all && rest.length > 1 && `${free} (${rest[0]})`, free] : [all && (/\)$/.test(free) ? `${free}: ${all}` : `${free} (${all})`), free, base];
  return list.filter(Boolean).find((x) => x.length <= 62) || title;
}

function page({ seo, lang, path, alt, title, desc, body, active, ld = [], og, data = {}, index, noindex, assets }) {
  const html = renderToStaticMarkup(<Theme>{body}<Footer lang={lang} /></Theme>)
    .replace('<!--editor-->', () => (data.editor ? renderToString(<Editor {...data.editor} />, { identifierPrefix: 'e' }) : ''))
    .replace('<!--filter-->', () => (data.filter ? renderToString(<Filter {...data.filter} />, { identifierPrefix: 'f' }) : ''));
  const shell = { lang, active, alt: alt?.[lang === 'en' ? 'de' : 'en'], index };
  const app = renderToString(<Shell {...shell} html={html} />, { identifierPrefix: 's' });
  const e = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); const name = seo || title; const full = name.length < 46 ? `${name} | template.cool` : name; const self = SITE + path;
  const langs = alt && Object.keys(alt).length > 1 ? [...Object.entries(alt).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${u}">`), `<link rel="alternate" hreflang="x-default" href="${SITE}${alt.en === LANGS.en.base ? '/' : alt.en}">`].join('') : '';
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c'); const image = `${SITE}/img/${og || (lang === 'de' ? 'og-de.jpg' : 'og-en.jpg')}`;
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(full)}</title><meta name="description" content="${e(desc)}">${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${self}"><meta name="robots" content="max-image-preview:large">`}${langs}
<meta property="og:type" content="website"><meta property="og:site_name" content="template.cool"><meta property="og:locale" content="${LANGS[lang].locale}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${self}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#3056d3"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.png" sizes="96x96" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="${assets.font}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${assets.css}"><script type="module" src="${assets.js}"></script>${ld.length ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': ld })}</script>` : ''}</head>
<body><a class="skip" href="#main">${lang === 'de' ? 'Zum Inhalt' : 'Skip to content'}</a><div id="app">${app}</div><script type="application/json" id="data">${json({ shell, ...data })}</script></body></html>`;
}

export function render({ templates, man, assets, guides }) {
  const out = {}; const alts = (fn, langs = ['en', 'de']) => Object.fromEntries(langs.map((l) => [l, fn(l)]));
  for (const lang of ['en', 'de']) {
    const t = T[lang]; const b = LANGS[lang].base; const list = templates.filter((x) => x[lang]); const M = (x) => man[`${x.id}.${lang}`]; const common = { lang, assets, index: assets.index[lang] };
    const home = [t.home, b]; const G = (k) => { const g = guides[k]?.[lang]; if (!g) return null; const r = guideHtml(g, (id) => { const x = templates.find((y) => y.id === id); if (!x?.[lang]) throw new Error(`Guide ${k} (${lang}) links to ${id}`); return url(x, lang); }); return <section className="guide"><div dangerouslySetInnerHTML={{ __html: r.html }} />{r.src.length > 0 && <div className="src"><h2>{t.sources}</h2><ul>{r.src.map(([n, u]) => <li key={u}><a href={u} rel="noopener">{n}</a></li>)}</ul><p>{t.checked}</p></div>}</section>; };
    const itemList = (l) => ({ '@type': 'ItemList', numberOfItems: l.length, itemListElement: l.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[lang].title, url: SITE + url(x, lang) })) });

    // Home
    const heroIds = ['calendar-2027', 'resume', 'monthly-budget', 'heart', 'pitch-deck']; const hero = heroIds.map((id) => list.find((x) => x.id === id)).filter(Boolean);
    out[b] = page({ ...common, path: b, alt: alts((l) => LANGS[l].base), title: t.homeTitle, desc: t.homeDesc, ld: [{ '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'template.cool', url: SITE + b, inLanguage: lang }],
      body: <>
        <section className="hero mat"><div className="hero-t"><h1>{t.heroH}</h1><p>{t.heroP(list.length)}</p><div className="hero-b">{Object.entries(FORMATS).map(([k, f]) => <Button key={k} size="large" href={`${b}${f[lang][1]}/`}>{f[lang][0]}</Button>)}</div></div>
          <div className="pile">{hero.map((x, i) => <a key={x.id} href={url(x, lang)} className={`p${i}`} aria-label={x[lang].title}><img src={`/img/${M(x).thumb.name}`} width={M(x).thumb.w} height={M(x).thumb.h} alt="" /></a>)}</div></section>
        <section><h2>{t.popular}</h2><Grid list={list.slice(0, 15)} lang={lang} man={man} /><p className="more"><Button type="primary" size="large" href={`${b}${PAGES.all[lang]}/`}>{t.seeAll} <ArrowRightOutlined /></Button></p></section>
        <section><h2>{t.browse}</h2><div className="topics">{Object.entries(CATS).map(([k, c]) => { const l = list.filter((x) => x.cat === k); return <div key={k} className="topic"><h3><a href={`${b}${c[lang][1]}/`}>{c[lang][0]}</a></h3><p>{l.slice(0, 4).map((x, i) => <React.Fragment key={x.id}>{i > 0 && ', '}<a href={url(x, lang)}>{short(x[lang].title)}</a></React.Fragment>)}</p></div>; })}</div></section>
        <section className="why">{t.homeText.map(([h, p]) => <div key={h}><h2>{h}</h2><p>{p}</p></div>)}</section>
      </> });

    // Topics and file types
    const listing = (key, c, l, path, alt) => { const cr = [home, [c[2]]]; out[path] = page({ ...common, path, alt, active: key, title: c[2], seo: /^(Free|Kostenlos)/.test(c[2]) || CATS_AS_FORMAT.has(key) ? undefined : `${lang === 'de' ? 'Kostenlose' : 'Free'} ${c[2]}`, desc: c[3], ld: [crumbLd(cr, path), { '@type': 'CollectionPage', name: c[2], url: SITE + path, inLanguage: lang, mainEntity: itemList(l) }], body: <><Crumbs items={cr} /><h1>{c[2]}</h1><p className="lead">{c[4]}</p><Grid list={l} lang={lang} man={man} eager={6} H="h2" />{G(`cat:${key}`)}</> }); };
    for (const [k, c] of Object.entries(CATS)) listing(k, c[lang], list.filter((x) => x.cat === k), `${b}${c[lang][1]}/`, alts((l) => `${LANGS[l].base}${c[l][1]}/`));
    for (const [k, c] of Object.entries(FORMATS)) listing(k, c[lang], list.filter((x) => filterKeys(x, M(x)).includes(k)), `${b}${c[lang][1]}/`, alts((l) => `${LANGS[l].base}${c[l][1]}/`));

    // All templates
    { const path = `${b}${PAGES.all[lang]}/`; const cr = [home, [t.all]]; const l = [...list].sort((x, y) => x[lang].title.localeCompare(y[lang].title, lang));
      out[path] = page({ ...common, path, active: 'all', alt: alts((x) => `${LANGS[x].base}${PAGES.all[x]}/`), title: t.allTitle, desc: t.allDesc, ld: [crumbLd(cr, path)], data: { filter: { lang, index: assets.index[lang], total: l.length } }, body: <><Crumbs items={cr} /><h1>{t.allH}</h1><p className="lead">{t.allP}</p><div id="filter" dangerouslySetInnerHTML={{ __html: '<!--filter-->' }} /><Grid id="all" list={l} lang={lang} man={man} eager={4} H="h2" /><p id="none" hidden>{t.filterNone}</p></> }); }

    // Text pages
    for (const [k, x] of Object.entries(TEXTS)) { const c = x[lang]; const path = `${b}${PAGES[k][lang]}/`; const cr = [home, [c.title]]; out[path] = page({ ...common, path, alt: alts((l) => `${LANGS[l].base}${PAGES[k][l]}/`), title: c.title, desc: c.desc, ld: k === 'guide' ? [crumbLd(cr, path)] : [], body: <><Crumbs items={cr} /><h1>{c.title}</h1><div className="prose" dangerouslySetInnerHTML={{ __html: c.html }} /></> }); }

    // Templates
    for (const x of list) {
      const c = x[lang]; const m = M(x); const path = url(x, lang); const cat = CATS[x.cat][lang]; const cr = [home, [cat[0], `${b}${cat[1]}/`], [c.title]]; const ks = kinds(x, m);
      const files = m.files.filter((f) => f.kind !== 'svg'); if (x.print) files.sort((p, q) => (p.kind === 'pdf' ? 0 : 1) - (q.kind === 'pdf' ? 0 : 1)); const svgs = m.files.filter((f) => f.kind === 'svg');
      const words = new Set(c.kw.join(' ').toLowerCase().split(/\W+/)); const rel = list.filter((y) => y !== x).map((y) => [y, (y.cat === x.cat ? 3 : 0) + y[lang].kw.join(' ').toLowerCase().split(/\W+/).filter((w) => w.length > 4 && words.has(w) && !/template|vorlage|printable|ausdrucken/.test(w)).length + y.pop / 200]).sort((p, q) => q[1] - p[1]).slice(0, 5).map((p) => p[0]);
      const count = x.slides ? t.slidesN(m.pics.length) : x.print && m.pics.length > 1 ? t.pagesN(m.pics.length) : x.sheet && !x.print && m.pics.length > 1 ? t.sheetsN(m.pics.length) : null;
      const name = (f) => KIND[f.kind] + (f.note === 'letter' ? ' (US Letter)' : f.note === 'a4' && lang === 'en' ? ' (A4)' : '');
      const buttons = files.map((f, i) => <Button key={f.name} type={i ? 'default' : 'primary'} size="large" href={`/files/${f.name}`} download icon={<DownloadOutlined />}><span>{name(f)}</span><small>{kb(f.size, lang)}</small></Button>);
      const editor = c.doc ? { id: x.id, lang, doc: c.doc, style: x.style || 'plain', land: !!x.land, title: c.title, slug: c.slug } : null;
      const big = m.pics[0] || m.thumb;
      out[path] = page({ ...common, path, active: x.cat, og: `${c.slug}-og.jpg`, alt: alts((l) => url(x, l), ['en', 'de'].filter((l) => x[l])), title: c.title, seo: seoTitle(c.title, ks, lang, x.id === 'invoice' && lang === 'de'), desc: c.desc, data: editor ? { editor } : {},
        ld: [crumbLd(cr, path), { '@type': 'WebPage', name: c.title, description: c.desc, url: SITE + path, inLanguage: lang, isPartOf: { '@id': `${SITE}/#site` }, primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/img/${c.slug}-og.jpg`, width: 1200, height: 630 } }],
        body: <>
          <Crumbs items={cr} /><h1>{c.title}</h1><p className="lead">{c.intro}</p>
          <div className="dl"><div className="dl-b">{buttons}</div>
            {svgs.length > 0 && <p className="svgs">{t.single}: {svgs.map((f) => <a key={f.name} href={`/files/${f.name}`} download aria-label={`SVG ${f.note}`}>{f.note}</a>)}</p>}
            {count && <p className="free"><Tag>{count}</Tag></p>}{editor && <p className="free"><a href="#editor">{t.orFill}</a></p>}</div>
          <div className={editor ? 'work' : 'work solo'}>
            <section className="desk mat" aria-label={t.preview}>
              {editor ? <div className={`paper ${editor.style}${editor.land ? ' land' : ''}`} lang={lang} id="paper" dangerouslySetInnerHTML={{ __html: toPages(parse(c.doc), editor.style) }} />
                : <div className={`pics ${m.pics.length > 1 ? 'many' : ''} ${big.w > big.h ? 'wide' : 'tall'}`}>{m.pics.map((p, i) => <figure key={p.name}><a href={`/img/${p.name}`}><img src={`/img/${p.name}`} width={p.w} height={p.h} alt={`${c.title}${m.pics.length > 1 ? `, ${p.title || (lang === 'de' ? (x.slides ? 'Folie' : 'Seite') : (x.slides ? 'slide' : 'page')) + ` ${i + 1}`}` : ''}`} loading={i > 1 ? 'lazy' : undefined} /></a>{p.title && m.pics.length > 1 && <figcaption>{p.title}</figcaption>}</figure>)}</div>}
            </section>
            {editor && <aside className="form"><h2>{t.fill}</h2><div id="editor" dangerouslySetInnerHTML={{ __html: '<!--editor-->' }} /></aside>}
          </div>
          {(x.cat === 'contracts' || ['invoice', 'withdrawal-letter', 'payment-reminder', 'birth-plan'].includes(x.id)) && <Alert type="info" showIcon title={t.legal} />}
          <div className="info">
            <section><h2>{t.tips}</h2><ul>{c.tips.map((s) => <li key={s}>{s}</li>)}</ul></section>
            <section><h2>{t.faq}</h2>{c.faq.map((f) => <div key={f.q} className="qa"><h3>{f.q}</h3><p>{f.a}</p></div>)}</section>
            <section><h2>{t.use}</h2>{ks.filter((k) => t.how[k] && (k !== 'pdf' || x.print)).map((k) => <p key={k}>{t.how[k]}</p>)}</section>
          </div>
          {G(x.id)}
          <section><h2>{t.related}</h2><Grid list={rel} lang={lang} man={man} /></section>
        </> });
    }
  }
  { const t = T.en; const d = T.de; out['/404.html'] = page({ lang: 'en', assets, index: assets.index.en, path: '/404.html', noindex: true, title: t.nfH, desc: t.nfP, body: <><h1>{t.nfH}</h1><p className="lead">{t.nfP} <span lang="de">{d.nfP}</span></p><p className="more"><Button type="primary" size="large" href="/en/templates/">{t.seeAll}</Button> <Button size="large" href="/de/vorlagen/" lang="de">{d.seeAll}</Button></p></> }); }
  // The start page only offers the two languages. There is no automatic redirect: visitors and Google can reach both.
  out['/'] = page({ lang: 'en', assets, index: assets.index.en, path: '/', alt: alts((l) => LANGS[l].base), title: ROOT_PAGE.title, desc: ROOT_PAGE.desc, ld: [{ '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'template.cool', url: `${SITE}/`, inLanguage: ['en', 'de'] }],
    body: <><h1>{ROOT_PAGE.h}</h1><div className="two">{['en', 'de'].map((l) => { const t = T[l]; const list = templates.filter((x) => x[l]); return <section key={l} lang={l}><h2><a href={LANGS[l].base}>{t.enter}</a></h2><p className="lead">{t.heroP(list.length)}</p><Grid list={list.slice(0, 6)} lang={l} man={man} eager={3} /><p className="more"><Button type="primary" size="large" href={LANGS[l].base}>{t.enter} <ArrowRightOutlined /></Button></p></section>; })}</div></> });
  return out;
}
const short = (s) => s.replace(/\s*\((Printable|Gewohnheiten)\)/, '').replace(/ (Templates?|Vorlagen?)( zum Ausdrucken| zum Basteln| zum Ausschneiden)?$/, '');
export const indexOf = (templates, man, lang) => templates.filter((t) => t[lang]).map((t) => ({ t: t[lang].title, u: url(t, lang), k: t[lang].kw.join(' '), f: fmtLine(t, man[`${t.id}.${lang}`]), i: `/img/${man[`${t.id}.${lang}`].thumb.name}` }));
