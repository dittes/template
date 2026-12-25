# template.cool

The website in the folder above is built from this folder. GitHub Pages serves the `main` branch as it is, so the finished pages are committed too. Never edit them by hand, they are overwritten.

```bash
npm install          # once
npm run files        # downloads, previews, then the pages (macOS with Google Chrome, or set CHROME)
npm run build        # only pages, scripts and styles
npm test             # calculations, e-invoice, links, language pairs, titles, sitemap, thin or near-duplicate pages
npm run serve        # http://localhost:4173
```

`node build/build.mjs --files heart star` makes the files of single templates. Commit and push afterwards; GitHub publishes within a few minutes.

## Where things are

| Folder | Content |
| --- | --- |
| `content/docs/*.txt` | All templates: texts in English and German, and the body of letters and forms |
| `content/guides/*.txt` | Longer guides for topic pages, file types and single templates, with sources |
| `content/sheets.mjs`, `content/sheets-office.mjs` | Spreadsheets with formulas |
| `content/coloring.mjs`, `content/coloring-more.mjs` | Coloring pages |
| `content/slides.mjs` | Presentations |
| `content/prints.mjs` | Printables, drawn in millimetres |
| `src/i18n.mjs` | Topics, menu, home page, guide, imprint, privacy |
| `src/` | Ant Design shell (left menu, search), form next to the sheet, page markup, styles |
| `build/` | Build scripts. `manifest.json`, `dates.json` and `output.json` are written by the build |

## The form next to the sheet

Everything happens in the visitor's browser, there is no server.

| File | What it does |
| --- | --- |
| `src/Editor.jsx` | The form: fields, item rows, downloads |
| `src/calc.mjs` | Amounts, tax and totals. `CALC` lists the templates that calculate and the names of their fields |
| `src/pdf.mjs`, `src/pdf-files.mjs`, `pdf-fonts/` | The filled form as a PDF. The fonts cover Latin letters only; for anything else the form suggests printing |
| `src/einvoice.mjs` | ZUGFeRD PDF and XRechnung XML for the German invoice: customer in Germany, euros, 19 % or 7 % or small business (§ 19 UStG) |
| `src/store.mjs` | Keeps entries for the open tab, or on the device after ticking the box. The privacy page in `src/i18n.mjs` describes exactly this, so change both together |

The e-invoice follows XRechnung 3.0. Look for a new version every year at xeinkauf.de. To check files with an official validator, run `node build/test-einvoice.mjs some-folder` and open the samples it writes there in one, for example Mustang.

## Addresses

`/` lets people choose a language, English lives under `/en/`, German under `/de/`. Nothing redirects by itself. After the site is public, keep addresses as they are, because GitHub Pages cannot send real redirects.

## Quality rules

1. One page for one need. Variants of the same thing (sizes, tones, with or without tax) belong on one page.
2. No page without a finished template and a guide that helps on its own.
3. Facts about law, tax and official rules need a source line and a look at the source.
4. `npm test` fails when a template page has fewer than 90 words of its own, or shares more than 20 % of its phrases with another page.
5. Add new templates because people miss them (Search Console, emails), not to raise the number.

## Add a guide

In `content/guides`: `=== my-id` for a template or `=== cat:letters` for a topic (`cat:docx`, `cat:xlsx`, `cat:pptx`, `cat:print` for file types), then `--- en` and `--- de`. Allowed are headings, paragraphs, lists and tables, `**bold**`, `*italic*`, links to templates as `{invoice|invoice template}` and `src: Name | https://…` for sources. The build stops when a linked template does not exist in that language. Update `checked` in `src/i18n.mjs` when you have looked at the sources again.

## Add a template

Add an entry to a file in `content/docs`:

```
=== my-id
cat: letters            topic, see CATS in src/i18n.mjs
pop: 70                 order, 100 comes first
style: plain            plain, modern, resume or elegant
--- en
slug: my-template
title: My Template
kw: other words, people search for
desc: Text for the search result, up to 160 characters.
intro: What it is and what is special about it.
tips:
- A tip
faq:
? A question
! The answer
doc:
# Heading
Dear [Name],
**bold**, [Field=Example text]
--- de
...
```

Instead of `doc:`, `sheet: name`, `slides: name` or `print: name` at the top uses a model from the matching file. `land: 1` turns the page. An entry may exist in one language only.

Body markup: `#`, `##`, `###` headings, `- ` list, `1. ` numbered, `[ ] ` tick box, `> ` right, `= ` centred, `^ ` small note, `----` line, `~~~` new page, `sign: A | B` signature lines, `< ` hanging paragraph, `@grid CxR WxH GXxGY PWxPH` a sheet of equal cards or labels. Tables: `| a | b |`; the row `|=|2|1|` sets column widths and turns the row above into the header, `|~|1|3|` makes a table without borders, ` // ` breaks a line in a cell.

## Add a language

Add it to `LANGS` and give `CATS`, `FORMATS`, `PAGES`, `T` and `TEXTS` in `src/i18n.mjs` a block for it, add `--- xx` sections in `content/docs`, and extend the language lists in `src/server.jsx`, `build/build.mjs`, `build/files.mjs` and the switch in `src/Shell.jsx`. New calendars need a new year in `content/prints.mjs` and `content/sheets.mjs`.
