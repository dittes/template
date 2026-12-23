import React, { useRef, useState } from 'react';
import { AutoComplete, Button, ConfigProvider, Drawer, Input, Layout, Menu } from 'antd';
import { AppstoreOutlined, BankOutlined, BgColorsOutlined, BookOutlined, CalendarOutlined, FileExcelOutlined, FilePdfOutlined, FilePptOutlined, FileWordOutlined, FundProjectionScreenOutlined, GiftOutlined, IdcardOutlined, MailOutlined, MenuOutlined, PieChartOutlined, ProjectOutlined, SafetyCertificateOutlined, ScissorOutlined, SearchOutlined, TeamOutlined, TranslationOutlined } from '@ant-design/icons';
import { CATS, FORMATS, LANGS, PAGES, T } from './i18n.mjs';
import { search } from './search.mjs';
import { theme } from './theme.mjs';

const IC = { business: BankOutlined, application: IdcardOutlined, work: TeamOutlined, letters: MailOutlined, contracts: SafetyCertificateOutlined, finance: PieChartOutlined, projects: ProjectOutlined, planner: CalendarOutlined, slides: FundProjectionScreenOutlined, school: BookOutlined, events: GiftOutlined, crafts: ScissorOutlined, coloring: BgColorsOutlined, docx: FileWordOutlined, xlsx: FileExcelOutlined, pptx: FilePptOutlined, print: FilePdfOutlined };

export const Theme = ({ children }) => <ConfigProvider theme={theme} button={{ autoInsertSpace: false }} wave={{ disabled: true }}>{children}</ConfigProvider>;
export const Logo = ({ href, label }) => <a className="logo" href={href} aria-label={label}><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="5" fill="#f2c230" /><path d="M8 7h11l5 5v13H8Z" fill="#fff" stroke="#1b2130" strokeWidth="1.6" strokeLinejoin="round" /><path d="M12 14h8M16 14v7.5" stroke="#1b2130" strokeWidth="2.4" fill="none" /></svg><span>template<b>.cool</b></span></a>;

function Nav({ lang, active, id }) {
  const t = T[lang]; const base = LANGS[lang].base;
  const item = (key, o) => { const I = IC[key]; return { key, icon: <I aria-hidden="true" />, label: <a href={`${base}${o[lang][1]}/`} aria-current={active === key ? 'page' : undefined}>{o[lang][0]}</a> }; };
  return (
    <Menu id={id} mode="inline" theme="dark" selectedKeys={active ? [active] : []} inlineIndent={12} items={[
      { key: 'all', icon: <AppstoreOutlined aria-hidden="true" />, label: <a href={`${base}${PAGES.all[lang]}/`} aria-current={active === 'all' ? 'page' : undefined}>{t.all}</a> },
      { key: 'g1', type: 'group', label: t.topics, children: Object.entries(CATS).map(([k, o]) => item(k, o)) },
      { key: 'g2', type: 'group', label: t.formats, children: Object.entries(FORMATS).map(([k, o]) => item(k, o)) },
    ]} />
  );
}

function Search({ lang, index }) {
  const t = T[lang]; const [q, setQ] = useState(''); const [list, setList] = useState(null); const loading = useRef(false);
  const load = () => { if (loading.current) return; loading.current = true; fetch(index).then((r) => r.json()).then(setList).catch(() => { loading.current = false; }); };
  const all = `${LANGS[lang].base}${PAGES.all[lang]}/?q=${encodeURIComponent(q.trim())}`;
  const hits = q.trim() && list ? search(list, q).slice(0, 7) : [];
  const options = hits.map((h) => ({ value: h.u, label: <a className="hit" href={h.u} tabIndex={-1}><img src={h.i} alt="" width="40" height="40" /><span>{h.t}<small>{h.f}</small></span></a> }));
  if (hits.length) options.push({ value: all, label: <span className="hit-all">{t.showAll}</span> });
  return (
    <AutoComplete id="search" className="search" value={q} options={options} onFocus={load} onChange={(v) => { if (!String(v).startsWith('/')) setQ(v); }} onSelect={(v) => { window.location.href = v; }} defaultActiveFirstOption={false} notFoundContent={q.trim() && list ? t.noHit : null} popupMatchSelectWidth getPopupContainer={(n) => n.parentNode}>
      <Input size="large" type="search" enterKeyHint="search" prefix={<SearchOutlined aria-hidden="true" />} placeholder={t.search} aria-label={t.searchLabel} onPressEnter={(e) => { if (!e.target.getAttribute('aria-activedescendant') || !document.querySelector('.ant-select-item-option-active')) window.location.href = all; }} />
    </AutoComplete>
  );
}

export function Shell({ lang, active, alt, index, html = '' }) {
  const t = T[lang]; const base = LANGS[lang].base; const other = lang === 'en' ? 'de' : 'en'; const [open, setOpen] = useState(false);
  const side = (id) => <><Logo href={base} label={`template.cool, ${t.home}`} /><nav aria-label={t.nav}><Nav lang={lang} active={active} id={id} /></nav></>;
  return (
    <Theme>
      <Layout className="shell">
        <Layout.Sider width={256} className="side">{side('nav')}</Layout.Sider>
        <Layout>
          <Layout.Header className="top">
            <Button className="burger" size="large" icon={<MenuOutlined />} aria-label={t.menu} onClick={() => setOpen(true)} />
            <Search lang={lang} index={index} />
            <Button className="lang" size="large" type="text" href={alt || LANGS[other].base} hrefLang={other} lang={other} icon={<TranslationOutlined />} aria-label={t.otherLong}><span className="lang-t">{t.other}</span></Button>
          </Layout.Header>
          <main id="main" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
        </Layout>
        <Drawer placement="left" open={open} onClose={() => setOpen(false)} size={288} rootClassName="side-drawer" title={null} closable={{ 'aria-label': 'Close' }}>{side('nav-m')}</Drawer>
      </Layout>
    </Theme>
  );
}
