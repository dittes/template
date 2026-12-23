// Spreadsheet models. Each returns a list of sheets: { name, cols, rows, cf, land }.
// A cell is a value, a "=FORMULA" string, or { v, s: style, f: number format, span }.
export const c = (v, s, f, span) => ({ v, s, f, span });
export const T = (v, span = 6) => [c(v, 'title', null, span)];
export const S = (v, span = 6) => [c(v, 'sub', null, span)];
export const H = (...a) => a.map((v) => c(v, 'head'));
export const inp = (v, f) => c(v, 'in', f);
export const tot = (v, f) => c(v, 'total', f);
export const serial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5);
export const col = (i) => { let s = ''; i++; while (i) { s = String.fromCharCode(65 + ((i - 1) % 26)) + s; i = Math.floor((i - 1) / 26); } return s; };
export const isoWeek = (y, m, d) => { const t = new Date(Date.UTC(y, m, d)); t.setUTCDate(t.getUTCDate() + 3 - ((t.getUTCDay() + 6) % 7)); return 1 + Math.round((t - Date.UTC(t.getUTCFullYear(), 0, 4)) / 6048e5 - 0 + (((new Date(Date.UTC(t.getUTCFullYear(), 0, 4)).getUTCDay() + 6) % 7) - 3) / 7); };

export const months = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'] };
export const days = { en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], de: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] };

function invoiceLike(L, lang, kind) {
  const q = kind === 'quote';
  const rows = [
    T(q ? L('Quote', 'Angebot') : L('Invoice', 'Rechnung'), 5), [],
    [c(L('Your company', 'Deine Firma'), 'in'), null, null, q ? L('Quote no.', 'Angebotsnr.') : L('Invoice no.', 'Rechnungsnr.'), inp(q ? 'Q-2027-001' : '2027-001')],
    [c(L('Street, city', 'Straße, Ort'), 'in'), null, null, L('Date', 'Datum'), inp(serial(2027, 1, 15), 'd')],
    [c(L('Tax number', 'Steuernr. / USt-IdNr.'), 'in'), null, null, q ? L('Valid until', 'Gültig bis') : L('Due date', 'Zahlbar bis'), c('=E4+30', null, 'd')],
    q ? [] : [null, null, null, L('Date of service', 'Leistungsdatum'), inp(serial(2027, 1, 12), 'd')],
    [c(q ? L('Prepared for', 'Angebot für') : L('Bill to', 'Rechnung an'), 'bold')],
    [c(L('Customer name', 'Kunde'), 'in')], [c(L('Customer address', 'Kundenadresse'), 'in')], [],
    H(L('Description', 'Leistung'), L('Qty', 'Menge'), L('Unit price', 'Einzelpreis'), L('Discount', 'Rabatt'), L('Amount', 'Betrag')),
  ];
  const ex = [[L('Website design, three pages', 'Gestaltung Website, drei Seiten'), 1, 900, 0], [L('Photo editing', 'Bildbearbeitung'), 6, 45, 0.1], [L('Domain and set-up', 'Domain und Einrichtung'), 1, 60, 0]];
  for (let i = 0; i < 12; i++) { const r = 12 + i; const e = ex[i] || [null, null, null, null]; rows.push([inp(e[0]), inp(e[1], 'n'), inp(e[2], 'c'), inp(e[3], 'p'), c(`=IF(B${r}="","",ROUND(B${r}*C${r}*(1-D${r}),2))`, null, 'c')]); }
  rows.push([null, null, null, L('Subtotal', 'Nettobetrag'), c('=SUM(E12:E23)', null, 'c')],
    [null, null, L('Tax rate', 'Steuersatz'), inp(lang === 'de' ? 0.19 : 0.2, 'p'), c('=ROUND(E24*D25,2)', null, 'c')],
    [null, null, null, tot(L('Total', 'Gesamtbetrag')), tot('=E24+E25', 'c')], [],
    [c(q ? L('Accepted on / signature:', 'Angenommen am / Unterschrift:') : L('Please transfer the total to: account holder, IBAN, BIC', 'Bitte überweisen an: Kontoinhaber, IBAN, BIC'), 'in', null, 5)]);
  if (lang === 'de') rows.push([c('Kleinunternehmer: Steuersatz auf 0 % setzen und „Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.“ ergänzen.', 'sub', null, 5)]);
  return [{ name: q ? L('Quote', 'Angebot') : L('Invoice', 'Rechnung'), cols: [42, 9, 14, 18, 16], rows }];
}

export const SHEETS = {
  invoice: (L, lang) => invoiceLike(L, lang, 'invoice'),
  quote: (L, lang) => invoiceLike(L, lang, 'quote'),

  budget(L) {
    const cats = [[L('Rent and utilities', 'Miete und Nebenkosten'), 950, 'N'], [L('Groceries', 'Lebensmittel'), 380, 'N'], [L('Transport', 'Mobilität'), 120, 'N'], [L('Insurance', 'Versicherungen'), 95, 'N'], [L('Phone and internet', 'Handy und Internet'), 55, 'N'], [L('Health', 'Gesundheit'), 40, 'N'], [L('Children', 'Kinder'), 0, 'N'],
      [L('Eating out', 'Essen gehen'), 120, 'W'], [L('Clothes', 'Kleidung'), 70, 'W'], [L('Fun and hobbies', 'Freizeit und Hobbys'), 110, 'W'], [L('Subscriptions', 'Abos'), 35, 'W'], [L('Presents', 'Geschenke'), 30, 'W'],
      [L('Savings', 'Sparen'), 250, 'S'], [L('Loan repayment', 'Kreditrate'), 0, 'S']];
    const log = L('Expenses', 'Ausgaben');
    const rows = [T(L('Monthly budget', 'Haushaltsbuch'), 5), [L('Month', 'Monat'), inp(L('January 2027', 'Januar 2027'))], [],
      H(L('Income', 'Einnahmen'), L('Plan', 'Plan'), L('Actual', 'Ist'), L('Difference', 'Differenz')),
      [L('Salary (net)', 'Gehalt (netto)'), inp(2450, 'c'), inp(2450, 'c'), c('=C5-B5', null, 'c')],
      [L('Side job', 'Nebenjob'), inp(200, 'c'), inp(180, 'c'), c('=C6-B6', null, 'c')],
      [L('Other', 'Sonstiges'), inp(0, 'c'), inp(0, 'c'), c('=C7-B7', null, 'c')],
      [tot(L('Total income', 'Summe Einnahmen')), tot('=SUM(B5:B7)', 'c'), tot('=SUM(C5:C7)', 'c'), tot('=C8-B8', 'c')], [],
      H(L('Spending', 'Ausgaben'), L('Plan', 'Plan'), L('Actual', 'Ist'), L('Left', 'Übrig'), L('Type', 'Art'))];
    cats.forEach((k, i) => { const r = 11 + i; rows.push([k[0], inp(k[1], 'c'), c(`=SUMIF('${log}'!C$4:C$203,A${r},'${log}'!D$4:D$203)`, null, 'c'), c(`=B${r}-C${r}`, null, 'c'), k[2] === 'N' ? L('Need', 'Bedarf') : k[2] === 'W' ? L('Want', 'Wunsch') : L('Saving', 'Sparen')]); });
    const e = 10 + cats.length;
    const t = e + 1;
    rows.push([tot(L('Total spending', 'Summe Ausgaben')), tot(`=SUM(B11:B${e})`, 'c'), tot(`=SUM(C11:C${e})`, 'c'), tot(`=B${t}-C${t}`, 'c')], [],
      [tot(L('Left over', 'Bleibt übrig')), tot(`=B8-B${t}`, 'c'), tot(`=C8-C${t}`, 'c')], [],
      H(L('50/30/20 check (plan)', '50-30-20-Vergleich (Plan)'), L('Share', 'Anteil'), L('Goal', 'Richtwert')));
    [[L('Need', 'Bedarf'), 0.5], [L('Want', 'Wunsch'), 0.3], [L('Saving', 'Sparen'), 0.2]].forEach(([n, g]) => rows.push([n, c(`=IF(B$8=0,0,SUMIF(E$11:E$${e},A${rows.length + 1},B$11:B$${e})/B$8)`, null, 'p'), c(g, null, 'p')]));
    const d = (n) => serial(2027, 1, n);
    const ex = [[d(2), L('Weekly shopping', 'Wocheneinkauf'), cats[1][0], 84.3], [d(3), L('January rent', 'Miete Januar'), cats[0][0], 950], [d(5), L('Monthly ticket', 'Monatskarte'), cats[2][0], 58], [d(8), L('Pizza with friends', 'Pizza mit Freunden'), cats[7][0], 23.5], [d(9), L('Weekly shopping', 'Wocheneinkauf'), cats[1][0], 91.15], [d(12), L('Winter shoes', 'Winterschuhe'), cats[8][0], 79], [d(15), L('Transfer to savings', 'Überweisung aufs Sparkonto'), cats[12][0], 250]];
    const lr = [T(L('Expenses', 'Ausgaben'), 4), S(L('Category must match the name on the first sheet.', 'Die Kategorie muss so heißen wie auf dem ersten Blatt.'), 4), H(L('Date', 'Datum'), L('What', 'Was'), L('Category', 'Kategorie'), L('Amount', 'Betrag'))];
    for (let i = 0; i < 200; i++) { const x = ex[i] || [null, null, null, null]; lr.push([inp(x[0], 'd'), inp(x[1]), inp(x[2]), inp(x[3], 'c')]); }
    return [{ name: 'Budget', preview: 34, cols: [32, 15, 15, 15, 12], rows, cf: [{ ref: `D11:D${e}`, formula: 'D11<0', color: 'f6d5cf' }] }, { name: log, cols: [14, 34, 26, 14], rows: lr, list: { ref: 'C4:C203', src: `Budget!$A$11:$A$${e}` } }];
  },

  expense(L, lang) {
    const rows = [T(L('Expense report', 'Reisekostenabrechnung'), 7), [], [L('Name', 'Name'), inp(null), null, L('Trip / purpose', 'Reise / Anlass'), inp(null)], [L('From', 'Von'), inp(serial(2027, 1, 18), 'd'), null, L('Rate per km', 'Satz pro km'), inp(lang === 'de' ? 0.3 : 0.45, 'c')], [L('Until', 'Bis'), inp(serial(2027, 1, 20), 'd'), null, L('Advance', 'Vorschuss'), inp(100, 'c')], [],
      H(L('Receipt', 'Beleg'), L('Date', 'Datum'), L('Category', 'Kategorie'), L('Description', 'Beschreibung'), 'km', L('Amount', 'Betrag'), L('Total', 'Gesamt'))];
    const d = (n) => serial(2027, 1, n);
    const K = [L('Mileage', 'Fahrt Pkw'), L('Accommodation', 'Übernachtung'), L('Meals', 'Verpflegung'), L('Train, taxi', 'Bahn, Taxi'), L('Other', 'Sonstiges')];
    const ex = [[null, d(18), K[0], L('To the client and back', 'Zum Kunden und zurück'), 214, null], [1, d(18), K[1], L('Hotel, two nights', 'Hotel, zwei Nächte'), null, 178], [2, d(19), K[2], L('Dinner', 'Abendessen'), null, 21.4], [3, d(20), K[4], L('Parking', 'Parken'), null, 12]];
    for (let i = 0; i < 20; i++) { const r = 8 + i; const x = ex[i] || Array(6).fill(null); rows.push([inp(x[0], 'i'), inp(x[1], 'd'), inp(x[2]), inp(x[3]), inp(x[4], 'n'), inp(x[5], 'c'), c(`=IF(AND(E${r}="",F${r}=""),"",ROUND(E${r}*E$4,2)+F${r})`, null, 'c')]); }
    rows.push([], ...K.map((k, i) => [null, null, k, null, null, null, c(`=SUMIF(C$8:C$27,C${29 + i},G$8:G$27)`, null, 'c')]),
      [null, null, tot(L('Total', 'Summe')), tot(null), tot(null), tot(null), tot('=SUM(G8:G27)', 'c')], [null, null, L('Less advance', 'Abzüglich Vorschuss'), null, null, null, c('=-E5', null, 'c')], [null, null, tot(L('To be paid out', 'Auszahlung')), tot(null), tot(null), tot(null), tot('=G34+G35', 'c')], [], [L('Date, signature', 'Datum, Unterschrift'), null, null, null, L('Approved', 'Genehmigt')]);
    return [{ name: L('Expenses', 'Reisekosten'), cols: [11, 13, 18, 34, 10, 13, 14], rows, land: 1 }];
  },

  pnl(L, lang) {
    const m = months[lang];
    const mk = (label, base, step = 0) => [label, ...m.map((_, i) => inp(base ? base + step * i : 0, 'c0'))];
    const rows = [T(L('Profit and loss statement', 'Gewinn- und Verlustrechnung'), 8), [L('Year', 'Jahr'), inp(2027, 'y')], [], H('', ...m, L('Year', 'Jahr'))];
    const line = (arr) => { const r = rows.length + 1; rows.push([...arr, c(`=SUM(B${r}:M${r})`, null, 'c0')]); return r; };
    const calc = (label, f, fmt = 'c0') => { const r = rows.length + 1; rows.push([tot(label), ...Array.from({ length: 13 }, (_, i) => tot(f(col(i + 1)), fmt))]); return r; };
    const a = line(mk(L('Sales: services', 'Umsatz Dienstleistung'), 6200, 150)); const b = line(mk(L('Sales: products', 'Umsatz Produkte'), 1800, 40)); line(mk(L('Other income', 'Sonstige Erträge'), 0));
    const inc = calc(L('Total income', 'Summe Erträge'), (x) => `=SUM(${x}${a}:${x}${b + 1})`);
    const d1 = line(mk(L('Goods and materials', 'Waren und Material'), 900, 20)); const d2 = line(mk(L('External services', 'Fremdleistungen'), 600));
    const gp = calc(L('Gross profit', 'Rohertrag'), (x) => `=${x}${inc}-SUM(${x}${d1}:${x}${d2})`);
    const names = [[L('Wages and salaries', 'Löhne und Gehälter'), 2400], [L('Rent', 'Miete'), 650], [L('Marketing', 'Werbung'), 200], [L('Software, phone', 'Software, Telefon'), 140], [L('Vehicle, travel', 'Fahrzeug, Reisen'), 180], [L('Insurance', 'Versicherungen'), 90], [L('Accounting, advice', 'Steuerberatung'), 120], [L('Depreciation', 'Abschreibungen'), 110], [L('Other costs', 'Sonstige Kosten'), 60]];
    const f1 = rows.length + 1; names.forEach(([n, v]) => line(mk(n, v))); const f2 = rows.length;
    const fx = calc(L('Total overheads', 'Summe Gemeinkosten'), (x) => `=SUM(${x}${f1}:${x}${f2})`);
    const op = calc(L('Operating profit', 'Betriebsergebnis'), (x) => `=${x}${gp}-${x}${fx}`);
    const it = line(mk(L('Interest', 'Zinsen'), 45)); const tx = line(mk(L('Taxes', 'Steuern'), 0));
    const np = calc(L('Net profit', 'Jahresüberschuss'), (x) => `=${x}${op}-${x}${it}-${x}${tx}`);
    calc(L('Net margin', 'Umsatzrendite'), (x) => `=IF(${x}${inc}=0,0,${x}${np}/${x}${inc})`, 'p');
    return [{ name: L('P&L', 'GuV'), cols: [26, ...Array(12).fill(10), 12], rows, land: 1, cf: [{ ref: `B${np}:N${np}`, formula: `B${np}<0`, color: 'f6d5cf' }] }];
  },

  cashflow(L, lang) {
    const m = months[lang];
    const rows = [T(L('Cash flow forecast', 'Liquiditätsplan'), 8), [L('Opening balance', 'Kontostand zu Beginn'), inp(3500, 'c0')], [], H('', ...m)];
    const mk = (n, arr) => rows.push([n, ...m.map((_, i) => inp(Array.isArray(arr) ? arr[i] : arr, 'c0'))]);
    const calc = (n, f) => rows.push([tot(n), ...m.map((_, i) => tot(f(col(i + 1), i), 'c0'))]);
    calc(L('Balance at start of month', 'Bestand am Monatsanfang'), (x, i) => (i ? `=${col(i)}23` : '=B2'));
    mk(L('Payments from customers', 'Zahlungen von Kunden'), [4200, 3900, 5200, 6100, 6400, 6000, 4100, 3800, 6500, 7000, 7200, 6800]); mk(L('Loans, own money', 'Kredite, Einlagen'), [0, 5000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); mk(L('Other money in', 'Sonstige Einzahlungen'), 0);
    calc(L('Money in', 'Einzahlungen'), (x) => `=SUM(${x}6:${x}8)`);
    [[L('Goods, materials', 'Waren, Material'), 1100], [L('Wages', 'Löhne'), 1600], [L('Rent, energy', 'Miete, Energie'), 750], [L('Marketing', 'Werbung'), 200], [L('Insurance', 'Versicherungen'), [480, 0, 0, 0, 0, 0, 480, 0, 0, 0, 0, 0]], [L('Taxes', 'Steuern, Umsatzsteuer'), [0, 600, 700, 0, 650, 700, 0, 650, 700, 0, 750, 800]], [L('Loan repayment', 'Kreditraten'), 220], [L('Equipment', 'Anschaffungen'), [0, 0, 1800, 0, 0, 0, 0, 0, 0, 0, 0, 0]], [L('Private withdrawals', 'Privatentnahme'), 1400], [L('Other money out', 'Sonstige Auszahlungen'), 100]].forEach(([n, v]) => mk(n, v));
    calc(L('Money out', 'Auszahlungen'), (x) => `=SUM(${x}10:${x}19)`); rows.push([]);
    calc(L('Change this month', 'Veränderung im Monat'), (x) => `=${x}9-${x}20`); calc(L('Balance at end of month', 'Bestand am Monatsende'), (x) => `=${x}5+${x}22`);
    rows.push([], [L('Lowest balance', 'Niedrigster Stand'), c('=MIN(B23:M23)', null, 'c0')]);
    return [{ name: L('Cash flow', 'Liquidität'), cols: [28, ...Array(12).fill(10)], rows, land: 1, cf: [{ ref: 'B23:M23', formula: 'B23<0', color: 'f3b7ab' }, { ref: 'B25', formula: 'B25<0', color: 'f3b7ab' }] }];
  },

  mileage(L, lang) {
    const B = L('Business', 'Geschäftlich'); const P = L('Private', 'Privat'); const C = L('Commute', 'Arbeitsweg'); const n = 200; const a = 11; const e = a + n - 1;
    const rows = [T(L('Mileage log', 'Fahrtenbuch'), 8), [],
      [L('Driver', 'Fahrer/in'), inp(null), null, L('Vehicle, plate', 'Fahrzeug, Kennzeichen'), inp(null), null, L('Business', 'Geschäftlich'), c(`=SUMIF(I${a}:I${e},"${B}",H${a}:H${e})`, null, 'n')],
      [L('Year', 'Jahr'), inp(2027, 'y'), null, L('Rate per mile or km', 'Satz pro km'), inp(lang === 'de' ? 0.3 : 0.55, 'c'), null, P, c(`=SUMIF(I${a}:I${e},"${P}",H${a}:H${e})`, null, 'n')],
      [null, null, null, null, null, null, C, c(`=SUMIF(I${a}:I${e},"${C}",H${a}:H${e})`, null, 'n')],
      [null, null, null, null, null, null, tot(L('Total', 'Gesamt')), tot('=SUM(H3:H5)', 'n')],
      [null, null, null, null, null, null, L('Business share', 'Anteil geschäftlich'), c('=IF(H6=0,0,H3/H6)', null, 'p2')],
      [null, null, null, null, null, null, tot(L('Claim', 'Erstattung')), tot('=ROUND(H3*E4,2)', 'c')], [],
      H(L('Date', 'Datum'), L('From', 'Start'), L('To', 'Ziel'), L('Purpose', 'Zweck'), L('Customer, contact', 'Kunde, Kontakt'), L('Odometer start', 'km-Stand Beginn'), L('Odometer end', 'km-Stand Ende'), L('Distance', 'Strecke'), L('Type', 'Art'), L('Detour, note', 'Umweg, Notiz'))];
    const d = (k) => serial(2027, 1, k);
    const ex = [[d(4), L('Office', 'Büro'), L('Harbour Street 12', 'Hafenstraße 12, Bremen'), L('First meeting', 'Erstgespräch'), L('Lindqvist Boats', 'Bootsbau Lindqvist'), 48210, 48256, B, null], [d(4), L('Harbour Street 12', 'Hafenstraße 12, Bremen'), L('Office', 'Büro'), L('Way back', 'Rückfahrt'), null, 48256, 48305, B, L('Road closed, 3 longer', 'Sperrung, 3 km länger')], [d(5), L('Home', 'Wohnung'), L('Office', 'Büro'), null, null, 48305, 48317, C, null], [d(9), null, null, null, null, 48317, 48402, P, null]];
    for (let i = 0; i < n; i++) { const r = a + i; const x = ex[i] || Array(9).fill(null); rows.push([inp(x[0], 'd'), inp(x[1]), inp(x[2]), inp(x[3]), inp(x[4]), inp(x[5], 'i'), inp(x[6], 'i'), c(`=IF(OR(F${r}="",G${r}=""),"",G${r}-F${r})`, null, 'n'), inp(x[7]), inp(x[8])]); }
    return [{ name: L('Mileage', 'Fahrten'), cols: [16, 22, 24, 20, 22, 14, 18, 12, 14, 22], rows, land: 1, preview: 26, cf: [{ ref: `F${a + 1}:F${e}`, formula: `AND(F${a + 1}<>"",G${a}<>"",F${a + 1}<>G${a})`, color: 'f6d5cf' }], list: { ref: `I${a}:I${e}`, src: `"${B},${P},${C}"` } }];
  },

  hourlyrate(L) {
    const cost = [[L('Rent, workspace', 'Miete, Arbeitsplatz'), 2400], [L('Software and devices', 'Software und Geräte'), 1500], [L('Phone, internet', 'Telefon, Internet'), 600], [L('Business insurance', 'Betriebliche Versicherungen'), 500], [L('Accountant, bank', 'Steuerberatung, Konto'), 1200], [L('Marketing, website', 'Werbung, Website'), 600], [L('Travel', 'Reisen'), 900], [L('Training', 'Weiterbildung'), 700], [L('Other', 'Sonstiges'), 600]];
    const rows = [T(L('Hourly rate calculator', 'Stundensatz-Rechner'), 3), S(L('Change the yellow cells. All amounts are per year and before VAT.', 'Ändere die gelben Felder. Alle Beträge gelten pro Jahr und ohne Umsatzsteuer.'), 4), [],
      H(L('1. What you need', '1. Was du brauchst'), L('Amount', 'Betrag'), L('Note', 'Hinweis')),
      [L('Private living costs', 'Private Lebenshaltung'), inp(26400, 'c'), L('12 × your normal month', '12 × ein normaler Monat')],
      [L('Health insurance and pension', 'Krankenversicherung und Altersvorsorge'), inp(10800, 'c'), L('What an employer would share', 'Zahlst du als Selbstständige/r allein')],
      [L('Savings for bad months', 'Rücklage für schwache Monate'), inp(3000, 'c')],
      [L('Income tax, share of profit', 'Einkommensteuer, Anteil am Gewinn'), inp(0.18, 'p'), L('Your average rate, not the top rate', 'Durchschnittssatz, nicht Spitzensatz')],
      [tot(L('Profit you need', 'Nötiger Gewinn')), tot('=ROUND((B5+B6+B7)/(1-B8),2)', 'c')], [],
      H(L('2. Running the business', '2. Was der Betrieb kostet'), L('Amount', 'Betrag'), L('Note', 'Hinweis')), ...cost.map(([k, v]) => [k, inp(v, 'c')]),
      [tot(L('Business costs', 'Betriebskosten')), tot('=SUM(B12:B20)', 'c')], [],
      H(L('3. Hours you can sell', '3. Stunden, die du verkaufen kannst'), L('Value', 'Wert'), L('Note', 'Hinweis')),
      [L('Working days per week', 'Arbeitstage pro Woche'), inp(5, 'n')], [L('Weeks of holiday', 'Wochen Urlaub'), inp(5, 'n')], [L('Public holidays, sick days, training (days)', 'Feiertage, Krankheit, Weiterbildung (Tage)'), inp(22, 'n')],
      [L('Hours per day', 'Stunden pro Tag'), inp(8, 'n')], [L('Share you can bill', 'Anteil, den du abrechnen kannst'), inp(0.6, 'p'), L('Quotes, emails and bookkeeping are unpaid', 'Angebote, E-Mails und Buchhaltung zahlt niemand')],
      [L('Working days per year', 'Arbeitstage pro Jahr'), c('=MAX(0,(52-B25)*B24-B26)', null, 'n')], [tot(L('Billable hours per year', 'Abrechenbare Stunden pro Jahr')), tot('=ROUND(B29*B27*B28,0)', 'n')], [],
      H(L('4. Your rate', '4. Dein Satz'), L('Amount', 'Betrag'), L('Note', 'Hinweis')),
      [L('Break-even rate per hour', 'Mindestsatz pro Stunde'), c('=IF(B30=0,0,ROUND((B9+B21)/B30,2))', 'bold', 'c'), L('Below this you pay to work', 'Darunter zahlst du drauf')], [L('Margin for risk and growth', 'Aufschlag für Risiko und Wachstum'), inp(0.15, 'p')],
      [tot(L('Your hourly rate', 'Dein Stundensatz')), tot('=ROUND(B33*(1+B34),2)', 'c')], [tot(L('Your day rate', 'Dein Tagessatz')), tot('=ROUND(B35*B27,2)', 'c')], [L('Revenue per month at this rate', 'Umsatz pro Monat mit diesem Satz'), c('=ROUND(B35*B30/12,2)', null, 'c')]];
    return [{ name: L('Hourly rate', 'Stundensatz'), cols: [44, 16, 44, 12], rows, preview: 37 }];
  },

  breakeven(L) {
    const fix = [[L('Rent and energy', 'Miete und Energie'), 1450], [L('Wages, fixed', 'Löhne, fest'), 2600], [L('Insurance', 'Versicherungen'), 180], [L('Loan interest, leasing', 'Zinsen, Leasing'), 240], [L('Marketing', 'Werbung'), 300], [L('Other', 'Sonstiges'), 230]];
    const va = [[L('Ingredients or material', 'Material oder Zutaten'), 1.1], [L('Packaging', 'Verpackung'), 0.2], [L('Payment and sales fees', 'Zahlungs- und Verkaufsgebühren'), 0.1], [L('Shipping, other', 'Versand, Sonstiges'), 0]];
    const rows = [T(L('Break-even calculator', 'Break-even-Rechner'), 4), S(L('Example: a small coffee bar, one month. Change the yellow cells.', 'Beispiel: eine kleine Kaffeebar, ein Monat. Ändere die gelben Felder.'), 5), [],
      [c(L('Fixed costs per month', 'Fixkosten pro Monat'), 'head'), c(null, 'head'), null, c(L('Per unit sold', 'Pro verkauftem Stück'), 'head'), c(null, 'head')]];
    for (let i = 0; i < 6; i++) rows.push([fix[i][0], inp(fix[i][1], 'c'), null, ...(i === 0 ? [L('Price without VAT', 'Preis ohne Umsatzsteuer'), inp(3.4, 'c')] : i <= 4 ? [va[i - 1][0], inp(va[i - 1][1], 'c')] : [tot(L('Left over per unit', 'Deckungsbeitrag pro Stück')), tot('=E5-SUM(E6:E9)', 'c')])]);
    rows.push([tot(L('Fixed costs', 'Fixkosten')), tot('=SUM(B5:B10)', 'c'), null, L('Share of the price', 'Anteil am Preis'), c('=IF(E5=0,0,E10/E5)', null, 'p2')], [],
      H(L('Result', 'Ergebnis'), L('Value', 'Wert')).concat([null, c(L('Goal', 'Ziel'), 'head'), c(null, 'head')]),
      [tot(L('Break-even, units', 'Break-even in Stück')), tot('=IF(E10<=0,"–",ROUNDUP(ROUND(B11/E10,6),0))', 'c0'), null, L('Profit you want per month', 'Gewünschter Gewinn im Monat'), inp(2000, 'c')],
      [L('Break-even, revenue', 'Break-even als Umsatz'), c('=IF(E10<=0,"–",B14*E5)', null, 'c'), null, tot(L('Units for this profit', 'Stück für diesen Gewinn')), tot('=IF(E10<=0,"–",ROUNDUP(ROUND((B11+E14)/E10,6),0))', 'c0')],
      [L('Open days per month', 'Öffnungstage im Monat'), inp(26, 'n'), null, L('Units per day for this profit', 'Stück pro Tag für diesen Gewinn'), c('=IF(OR(E10<=0,B16=0),"–",ROUNDUP(ROUND(E15/B16,6),0))', null, 'c0')],
      [L('Break-even, units per day', 'Break-even, Stück pro Tag'), c('=IF(OR(E10<=0,B16=0),"–",ROUNDUP(ROUND(B14/B16,6),0))', null, 'c0')], [],
      H(L('Units sold', 'Verkaufte Stück'), L('Revenue', 'Umsatz'), L('Variable costs', 'Variable Kosten'), L('Fixed costs', 'Fixkosten'), L('Profit or loss', 'Gewinn oder Verlust')));
    for (let i = 0; i <= 10; i++) { const r = 20 + i; rows.push([i ? c(`=A${r - 1}+A$32`, null, 'c0') : c(0, null, 'c0'), c(`=A${r}*E$5`, null, 'c'), c(`=A${r}*SUM(E$6:E$9)`, null, 'c'), c('=B$11', null, 'c'), c(`=B${r}-C${r}-D${r}`, 'bold', 'c')]); }
    rows.push([], [inp(500, 'c0'), L('Step between the rows', 'Schritt zwischen den Zeilen')]);
    rows.splice(30, 1); // the step sits right below the table
    return [{ name: 'Break-even', cols: [30, 17, 17, 33, 18], rows: rows.map((r) => r.map((x) => (x && typeof x.v === 'string' ? { ...x, v: x.v.replaceAll('A$32', 'A$31') } : x))), preview: 31, cf: [{ ref: 'E20:E30', formula: 'E20<0', color: 'f6d5cf' }, { ref: 'E20:E30', formula: 'E20>=0', color: 'd5ebe2' }] }];
  },

  decision(L) {
    const opt = L(['Flat by the park', 'Flat in the centre', 'House outside'], ['Wohnung am Park', 'Wohnung im Zentrum', 'Haus am Stadtrand']);
    const crit = [[L('Monthly cost', 'Kosten im Monat'), 5, 3, 2, 4], [L('Way to work', 'Arbeitsweg'), 4, 4, 5, 2], [L('Space', 'Platz'), 3, 3, 2, 5], [L('Quiet', 'Ruhe'), 3, 4, 2, 5], [L('Shops nearby', 'Einkaufen in der Nähe'), 2, 3, 5, 1], [L('Condition', 'Zustand'), 3, 4, 3, 2]];
    const rows = [T(L('Decision matrix', 'Entscheidungsmatrix'), 8), S(L('Weight: 1 (nice) to 5 (essential). Score: 1 (poor) to 5 (excellent).', 'Gewicht: 1 (nett) bis 5 (entscheidend). Punkte: 1 (schlecht) bis 5 (sehr gut).'), 9), [],
      [c(L('Decision', 'Entscheidung'), 'bold'), c(L('Where do we want to live?', 'Wo wollen wir wohnen?'), 'in', null, 5)], [],
      [null, null, ...[0, 1, 2, 3].map((i) => c(opt[i] ?? `Option ${i + 1}`, 'in', null, 2)).flatMap((x) => [x, null])],
      H(L('Criterion', 'Kriterium'), L('Weight', 'Gewicht'), ...[0, 1, 2, 3].flatMap(() => [L('Score', 'Punkte'), L('Weighted', 'Gewichtet')]))];
    const col2 = ['C', 'E', 'G', 'I'];
    for (let i = 0; i < 12; i++) { const r = 8 + i; const x = crit[i] || []; rows.push([inp(x[0] ?? null), inp(x[1] ?? null, 'n'), ...col2.flatMap((k, j) => [inp(x[2 + j] ?? null, 'n'), c(`=IF(OR($B${r}="",${k}${r}=""),"",$B${r}*${k}${r})`, null, 'n')])]); }
    const w = ['D', 'F', 'H', 'J'];
    rows.push([tot(L('Total', 'Summe')), tot('=SUM(B8:B19)', 'n'), ...w.flatMap((k) => [tot(null), tot(`=SUM(${k}8:${k}19)`, 'n')])],
      [L('Share of the maximum', 'Anteil am Maximum'), null, ...w.flatMap((k) => [null, c(`=IF($B20=0,0,${k}20/($B20*5))`, null, 'p')])],
      [L('Rank', 'Rang'), null, ...w.flatMap((k) => [null, c(`=IF(${k}20=0,"",1+COUNTIF($D20,">"&${k}20)+COUNTIF($F20,">"&${k}20)+COUNTIF($H20,">"&${k}20)+COUNTIF($J20,">"&${k}20))`, 'bold', 'i')])], [],
      [c(L('Our decision and why', 'Unsere Entscheidung und warum'), 'bold')], [c(null, 'in', null, 9)], [c(null, 'in', null, 9)]);
    return [{ name: L('Matrix', 'Matrix'), cols: [32, 11, 10, 13, 10, 13, 10, 13, 10, 15], rows, land: 1, preview: 26, cf: [{ ref: 'C22:J22', formula: 'AND(C22<>"",C22=1)', color: 'd5ebe2' }] }];
  },

  loan(L) {
    const rows = [T(L('Loan amortization schedule', 'Tilgungsplan'), 6), [], [L('Loan amount', 'Kreditbetrag'), inp(18000, 'c'), null, L('Monthly payment', 'Monatsrate'), c('=IF(B4=0,B3/(B5*12),ROUND(PMT(B4/12,B5*12,-B3),2))', 'total', 'c')], [L('Interest rate per year', 'Sollzins pro Jahr'), inp(0.045, 'p2'), null, L('Total interest', 'Zinsen gesamt'), c('=SUM(D9:D368)', 'total', 'c')], [L('Term in years', 'Laufzeit in Jahren'), inp(5, 'n'), null, L('Number of payments', 'Anzahl Raten'), c('=COUNTIF(C9:C368,">0")', 'total', 'i')], [L('First payment', 'Erste Rate'), inp(serial(2027, 2, 1), 'd')], [],
      H(L('No.', 'Nr.'), L('Date', 'Datum'), L('Payment', 'Rate'), L('Interest', 'Zinsen'), L('Repaid', 'Tilgung'), L('Extra payment', 'Sondertilgung'), L('Balance', 'Restschuld'))];
    for (let i = 0; i < 360; i++) { const r = 9 + i; const prev = i ? `G${r - 1}` : 'B$3';
      rows.push([c(i ? `=IF(OR(${prev}="",${prev}<=0.005),"",A${r - 1}+1)` : 1, null, 'i'), c(`=IF(A${r}="","",EDATE(B$6,A${r}-1))`, null, 'd'), c(`=IF(A${r}="","",IF(OR(A${r}=B$5*12,E$3>${prev}+D${r}),${prev}+D${r},E$3))`, null, 'c'), c(`=IF(A${r}="","",ROUND(${prev}*B$4/12,2))`, null, 'c'), c(`=IF(A${r}="","",C${r}-D${r})`, null, 'c'), inp(null, 'c'), c(`=IF(A${r}="","",MAX(0,ROUND(${prev}-E${r}-F${r},2)))`, null, 'c')]); }
    return [{ name: L('Loan', 'Tilgungsplan'), cols: [24, 14, 14, 20, 14, 16, 15], rows }];
  },

  timesheet(L, lang) {
    const rows = [T(L('Timesheet', 'Stundenzettel'), 7), [L('Name', 'Name'), inp(null), null, L('Hours per day', 'Sollstunden pro Tag'), null, inp(8, 'n')], [L('First day of month', 'Erster Tag im Monat'), inp(serial(2027, 1, 1), 'd')], [], H(L('Date', 'Datum'), L('Day', 'Tag'), L('Start', 'Beginn'), L('End', 'Ende'), L('Break (min)', 'Pause (Min.)'), L('Hours', 'Stunden'), L('Target', 'Soll'), L('Note', 'Bemerkung'))];
    const ex = { 1: [null, null, null, L('Public holiday', 'Feiertag')], 4: [8 / 24, 16.5 / 24, 30], 5: [8.25 / 24, 17 / 24, 45], 6: [8 / 24, 18 / 24, 45, L('Delivery', 'Lieferung')], 7: [9 / 24, 17 / 24, 30], 8: [8 / 24, 15 / 24, 30] };
    for (let i = 1; i <= 31; i++) { const r = 5 + i; const x = ex[i] || [];
      rows.push([c(i === 1 ? '=B3' : `=IF(A${r - 1}="","",IF(MONTH(A${r - 1}+1)=MONTH(B$3),A${r - 1}+1,""))`, null, 'd'), c(`=IF(A${r}="","",CHOOSE(WEEKDAY(A${r},2),${days[lang].map((d) => `"${d}"`).join(',')}))`), inp(x[0] ?? null, 't'), inp(x[1] ?? null, 't'), inp(x[2] ?? null, 'i'), c(`=IF(OR(C${r}="",D${r}=""),0,ROUND((D${r}-C${r}+IF(D${r}<C${r},1,0))*24-E${r}/60,2))`, null, 'n2'), c(`=IF(OR(C${r}="",D${r}=""),0,F$2)`, null, 'n2'), inp(x[3] ?? null)]); }
    rows.push([tot(L('Total', 'Summe')), tot(null), tot(null), tot(null), tot(null), tot('=SUM(F6:F36)', 'n2'), tot('=SUM(G6:G36)', 'n2'), tot(null)], [L('Overtime', 'Überstunden'), null, null, null, null, c('=F37-G37', 'bold', 'n2')], [], [L('Date, employee', 'Datum, Mitarbeiter/in'), null, null, null, L('Date, manager', 'Datum, Vorgesetzte')]);
    return [{ name: L('Timesheet', 'Stundenzettel'), cols: [20, 14, 10, 18, 13, 10, 10, 26], rows, cf: [{ ref: 'A6:H36', formula: 'AND($A6<>"",WEEKDAY($A6,2)>5)', color: 'e9ecf3' }] }];
  },

  schedule(L, lang) {
    const E = L('E', 'F'); const La = L('L', 'S'); const N = 'N'; const O = L('OFF', 'U');
    const rows = [T(L('Weekly work schedule', 'Dienstplan'), 8), [L('Week from', 'Woche ab'), inp(serial(2027, 1, 4), 'd')], [], H(L('Name', 'Name'), ...days[lang], L('Hours', 'Stunden')),
      [null, ...days[lang].map((_, i) => c(`=$B$2+${i}`, 'sub', 'ds'))]];
    const p = [['Amira', E, E, La, La, null, E, null], ['Ben', La, La, E, E, E, null, null], ['Carla', null, N, N, N, null, null, La], ['David', E, null, E, E, La, La, null], ['Elif', O, O, O, O, O, null, null]];
    for (let i = 0; i < 15; i++) { const r = 6 + i; const x = p[i] || Array(8).fill(null); rows.push([...x.map((v) => inp(v)), c(`=COUNTIF(B${r}:H${r},A$26)*C$26+COUNTIF(B${r}:H${r},A$27)*C$27+COUNTIF(B${r}:H${r},A$28)*C$28`, null, 'n')]); }
    [[E, L('Early', 'Früh')], [La, L('Late', 'Spät')], [N, L('Night', 'Nacht')]].forEach(([k, n], i) => rows.push([tot(`${L('Staff', 'Besetzung')} ${n}`), ...days[lang].map((_, j) => tot(`=COUNTIF(${col(j + 1)}$6:${col(j + 1)}$20,$A$${26 + i})`, 'i')), tot(null)]));
    rows.push([], H(L('Code', 'Kürzel'), L('Shift', 'Schicht'), L('Hours', 'Stunden'), L('Time', 'Zeit')), [inp(E), L('Early', 'Früh'), inp(8, 'n'), '6–14'], [inp(La), L('Late', 'Spät'), inp(8, 'n'), '14–22'], [inp(N), L('Night', 'Nacht'), inp(8, 'n'), '22–6'], [inp(O), L('Day off, leave', 'Frei, Urlaub'), inp(0, 'n')]);
    return [{ name: L('Schedule', 'Dienstplan'), cols: [22, ...Array(7).fill(11), 10], rows, land: 1, cf: [{ ref: 'B6:H20', formula: `B6=$A$26`, color: 'fdf0b8' }, { ref: 'B6:H20', formula: 'B6=$A$27', color: 'f9d9c4' }, { ref: 'B6:H20', formula: 'B6=$A$28', color: 'cfdcf0' }, { ref: 'B6:H20', formula: 'B6=$A$29', color: 'e3e6ee' }] }];
  },

  gantt(L) {
    const n = 42; const s = serial(2027, 1, 4);
    const tasks = [[L('Define goals', 'Ziele festlegen'), 'Ana', 0, 3, 1], [L('Interview customers', 'Kunden befragen'), 'Tom', 2, 7, 1], [L('First design', 'Erster Entwurf'), 'Mia', 8, 8, 0.6], [L('Feedback round', 'Feedbackrunde'), 'Ana', 16, 3, 0], [L('Build', 'Umsetzung'), 'Tom', 18, 14, 0], [L('Test', 'Test'), 'Mia', 30, 6, 0], [L('Training', 'Schulung'), 'Ana', 33, 4, 0], [L('Launch', 'Start'), L('All', 'Alle'), 39, 1, 0]];
    const rows = [T(L('Gantt chart', 'Gantt-Diagramm'), 5), [L('Show from', 'Anzeigen ab'), inp(s, 'd')], [], [...H(L('Task', 'Aufgabe'), L('Who', 'Wer'), L('Start', 'Beginn'), L('Days', 'Tage'), L('End', 'Ende'), L('Done', 'Fertig')), ...Array.from({ length: n }, (_, i) => c(`=$B$2+${i}`, 'head', 'dd'))]];
    for (let i = 0; i < 25; i++) { const r = 5 + i; const t = tasks[i]; rows.push([inp(t?.[0] ?? null), inp(t?.[1] ?? null), inp(t ? s + t[2] : null, 'd'), inp(t?.[3] ?? null, 'i'), c(`=IF(OR(C${r}="",D${r}=""),"",C${r}+D${r}-1)`, null, 'd'), inp(t?.[4] ?? null, 'p'), ...Array(n).fill(null)]); }
    const ref = `G5:${col(5 + n)}29`;
    return [{ name: 'Gantt', cols: [26, 9, 12, 7, 12, 8, ...Array(n).fill(3)], rows, land: 1, preview: 14, cf: [{ ref, formula: 'AND($C5<>"",G$4>=$C5,G$4<$C5+ROUND($D5*$F5,0))', color: '3056d3' }, { ref, formula: 'AND($C5<>"",G$4>=$C5,G$4<$C5+$D5)', color: 'a9bcf2' }, { ref, formula: 'WEEKDAY(G$4,2)>5', color: 'eef0f5' }] }];
  },

  risk(L) {
    const rows = [T(L('Risk assessment', 'Risikobewertung'), 8), S(L('Likelihood and impact from 1 (very low) to 5 (very high)', 'Wahrscheinlichkeit und Auswirkung von 1 (sehr gering) bis 5 (sehr hoch)'), 8), [], H(L('No.', 'Nr.'), L('Risk (cause and effect)', 'Risiko (Ursache und Folge)'), L('Likelihood', 'Wahrsch.'), L('Impact', 'Auswirkung'), L('Score', 'Punkte'), L('Rating', 'Stufe'), L('Measure', 'Maßnahme'), L('Owner', 'Zuständig'), L('Due', 'Bis'), L('Status', 'Stand'))];
    const ex = [[L('Supplier delivers late, opening is postponed', 'Lieferant liefert zu spät, Eröffnung verschiebt sich'), 4, 4, L('Second supplier, order two weeks earlier', 'Zweiter Lieferant, zwei Wochen früher bestellen'), 'Ana'], [L('Key person falls ill, knowledge is missing', 'Schlüsselperson fällt aus, Wissen fehlt'), 2, 4, L('Document steps, name a deputy', 'Schritte dokumentieren, Vertretung benennen'), 'Tom'], [L('Costs rise by more than 10%', 'Kosten steigen um mehr als 10 %'), 3, 3, L('Fix prices, keep a reserve', 'Preise fixieren, Reserve einplanen'), 'Mia'], [L('Rain on the opening day', 'Regen am Eröffnungstag'), 3, 1, L('Rent a tent', 'Zelt mieten'), 'Ana']];
    for (let i = 0; i < 20; i++) { const r = 5 + i; const x = ex[i] || []; rows.push([i + 1, inp(x[0] ?? null), inp(x[1] ?? null, 'i'), inp(x[2] ?? null, 'i'), c(`=IF(OR(C${r}="",D${r}=""),"",C${r}*D${r})`, null, 'i'), c(`=IF(E${r}="","",IF(E${r}>=15,"${L('High', 'Hoch')}",IF(E${r}>=8,"${L('Medium', 'Mittel')}","${L('Low', 'Gering')}")))`), inp(x[3] ?? null), inp(x[4] ?? null), inp(x[0] ? serial(2027, 2, 1 + i * 5) : null, 'd'), inp(x[0] ? L('open', 'offen') : null)]); }
    const mx = [T(L('Risk matrix', 'Risikomatrix'), 6), S(L('Number of risks per field', 'Anzahl der Risiken pro Feld'), 6), [], H(L('Likelihood ↓ / Impact →', 'Wahrsch. ↓ / Auswirkung →'), 1, 2, 3, 4, 5)];
    const nm = L('Risks', 'Risiken');
    for (let k = 5; k >= 1; k--) mx.push([c(k, 'head'), ...[1, 2, 3, 4, 5].map((j) => c(`=COUNTIFS('${nm}'!$C$5:$C$24,${k},'${nm}'!$D$5:$D$24,${j})`, null, 'i'))]);
    const col3 = (ref, e) => [{ ref, formula: `AND(${e}<>"",${e}>=15)`, color: 'f3b7ab' }, { ref, formula: `AND(${e}<>"",${e}>=8)`, color: 'fbe6a2' }, { ref, formula: `${e}<>""`, color: 'cfe8d8' }];
    return [{ name: nm, cols: [6, 42, 11, 11, 9, 10, 38, 12, 13, 10], rows, land: 1, cf: col3('E5:F24', '$E5') }, { name: 'Matrix', cols: [28, 9, 9, 9, 9, 9], rows: mx, cf: col3('B5:F9', '($A5*B$4)') }];
  },

  raci(L) {
    const rows = [T(L('RACI matrix', 'RACI-Matrix'), 8), S(L('R = does the work · A = decides and answers for it · C = is asked first · I = is informed', 'R = führt aus · A = entscheidet und verantwortet · C = wird vorher gefragt · I = wird informiert'), 9), [], [...H(L('Task', 'Aufgabe')), ...[L('Project lead', 'Projektleitung'), L('Marketing', 'Marketing'), 'IT', L('Finance', 'Finanzen'), L('Management', 'Geschäftsführung'), L('Supplier', 'Dienstleister')].map((x) => c(x, 'head')), c(L('Check', 'Prüfung'), 'head')]];
    const ex = [[L('Set the budget', 'Budget festlegen'), 'R', 'C', 'C', 'C', 'A', null], [L('Write the texts', 'Texte schreiben'), 'A', 'R', null, null, 'I', null], [L('Choose the supplier', 'Dienstleister auswählen'), 'A/R', 'C', 'C', 'C', 'I', null], [L('Set up the system', 'System einrichten'), 'A', null, 'R', null, 'I', 'R'], [L('Approve the launch', 'Start freigeben'), 'R', 'C', 'C', 'I', null, 'I']];
    for (let i = 0; i < 20; i++) { const r = 5 + i; const x = ex[i] || Array(7).fill(null); rows.push([...x.map((v) => inp(v)), c(`=IF(A${r}="","",IF(COUNTIF(B${r}:G${r},"*A*")=1,"OK",IF(COUNTIF(B${r}:G${r},"*A*")=0,"${L('No A', 'A fehlt')}","${L('Too many A', 'Zu viele A')}")))`)]); }
    return [{ name: 'RACI', cols: [32, 15, 13, 11, 12, 17, 14, 15], rows, land: 1, cf: [{ ref: 'H5:H24', formula: 'AND(H5<>"",H5<>"OK")', color: 'f3b7ab' }, { ref: 'H5:H24', formula: 'H5="OK"', color: 'cfe8d8' }] }];
  },

  inventory(L) {
    const rows = [T(L('Inventory list', 'Inventarliste'), 7), [L('As of', 'Stand'), inp(serial(2027, 1, 2), 'd'), null, L('Total value', 'Gesamtwert'), c('=SUM(H5:H104)', 'total', 'c')], [], H(L('No.', 'Nr.'), L('Item', 'Artikel'), L('Location', 'Lagerort'), L('Supplier', 'Lieferant'), L('In stock', 'Bestand'), L('Minimum', 'Mindestbestand'), L('Unit price', 'Einkaufspreis'), L('Value', 'Wert'), L('Note', 'Hinweis'))];
    const ex = [['K-01', L('Coffee beans 1 kg', 'Kaffeebohnen 1 kg'), L('Shelf A1', 'Regal A1'), L('Roastery North', 'Rösterei Nord'), 14, 10, 14.9], ['K-02', L('Oat milk 1 l', 'Haferdrink 1 l'), L('Shelf A2', 'Regal A2'), L('Wholesale', 'Großhandel'), 6, 24, 1.45], ['P-01', L('Paper cups, 100', 'Pappbecher, 100 Stück'), L('Cellar', 'Keller'), L('Wholesale', 'Großhandel'), 32, 10, 6.2], ['P-02', L('Napkins, 500', 'Servietten, 500 Stück'), L('Cellar', 'Keller'), L('Wholesale', 'Großhandel'), 4, 5, 8.9]];
    for (let i = 0; i < 100; i++) { const r = 5 + i; const x = ex[i] || []; rows.push([inp(x[0] ?? null), inp(x[1] ?? null), inp(x[2] ?? null), inp(x[3] ?? null), inp(x[4] ?? null, 'i'), inp(x[5] ?? null, 'i'), inp(x[6] ?? null, 'c'), c(`=IF(E${r}="","",E${r}*G${r})`, null, 'c'), c(`=IF(OR(E${r}="",F${r}=""),"",IF(E${r}<F${r},"${L('Reorder', 'Nachbestellen')}","OK"))`)]); }
    return [{ name: L('Inventory', 'Inventar'), cols: [9, 28, 14, 20, 14, 16, 14, 14, 16], rows, land: 1, cf: [{ ref: 'I5:I104', formula: `I5="${L('Reorder', 'Nachbestellen')}"`, color: 'f9d9c4' }] }];
  },

  wedding(L) {
    const it = [[L('Venue', 'Location'), 2200, 2200, 500], [L('Food and drinks', 'Essen und Getränke'), 5200, 5450, 1000], [L('Dress and suit', 'Kleid und Anzug'), 1900, 1780, 1780], [L('Rings', 'Ringe'), 1100, null, 0], [L('Photos', 'Fotos'), 1400, 1500, 300], [L('Music', 'Musik'), 900, null, 0], [L('Flowers, decoration', 'Blumen, Deko'), 700, null, 0], [L('Invitations, printing', 'Einladungen, Druck'), 250, 210, 210], [L('Registry office, ceremony', 'Standesamt, Trauung'), 180, null, 0], [L('Hair, make-up', 'Haare, Make-up'), 280, null, 0], [L('Transport, hotel', 'Fahrt, Hotel'), 400, null, 0], [L('Reserve', 'Reserve'), 1400, null, 0]];
    const b = [T(L('Wedding budget', 'Hochzeitsbudget'), 6), [], H(L('Item', 'Posten'), L('Plan', 'Plan'), L('Actual', 'Tatsächlich'), L('Paid', 'Bezahlt'), L('Still to pay', 'Noch offen'), L('Over plan', 'Über Plan'))];
    it.forEach((x, i) => { const r = 4 + i; b.push([inp(x[0]), inp(x[1], 'c0'), inp(x[2], 'c0'), inp(x[3], 'c0'), c(`=IF(C${r}="",B${r},C${r})-D${r}`, null, 'c0'), c(`=IF(C${r}="",0,MAX(0,C${r}-B${r}))`, null, 'c0')]); });
    const e = 3 + it.length; b.push([tot(L('Total', 'Summe')), ...['B', 'C', 'D', 'E', 'F'].map((x) => tot(`=SUM(${x}4:${x}${e})`, 'c0'))], [], [L('Guests coming', 'Zugesagte Gäste'), c(`='${L('Guests', 'Gäste')}'!B2`, null, 'i')], [L('Planned cost per guest', 'Geplante Kosten pro Gast'), c(`=IF(B${e + 3}=0,0,B${e + 1}/B${e + 3})`, null, 'c')]);
    const Y = L('yes', 'ja'); const g = [T(L('Guest list', 'Gästeliste'), 6), [L('Coming', 'Zusagen'), c(`=SUMIF(C5:C154,"${Y}",B5:B154)`, 'total', 'i'), L('No reply yet', 'Ohne Antwort'), c('=COUNTA(A5:A154)-COUNTA(C5:C154)', 'total', 'i')], [], H('Name', L('People', 'Personen'), L('Coming? (yes/no)', 'Kommt? (ja/nein)'), L('Meal', 'Menü'), L('Allergies', 'Allergien'), L('Table', 'Tisch'))];
    const ex = [['Ruth & Karl', 2, Y, L('Fish', 'Fisch'), null, 1], [L('The Winters', 'Familie Winter'), 4, Y, L('Vegetarian', 'Vegetarisch'), L('Nuts', 'Nüsse'), 2], ['Samir', 1, null, null, null, null], ['Lena', 2, L('no', 'nein'), null, null, null]];
    for (let i = 0; i < 150; i++) { const x = ex[i] || Array(6).fill(null); g.push(x.map((v) => inp(v))); }
    const k = [T(L('Checklist', 'Checkliste'), 4), [], H(L('When', 'Wann'), L('What', 'Was'), L('Who', 'Wer'), L('Done', 'Erledigt'))];
    [[L('12 months before', '12 Monate vorher'), [L('Fix budget and number of guests', 'Budget und Gästezahl festlegen'), L('Book the venue', 'Location buchen')]], [L('9 months', '9 Monate'), [L('Send save the dates', 'Save-the-Date verschicken'), L('Book photographer and music', 'Fotos und Musik buchen')]], [L('6 months', '6 Monate'), [L('Register with the authorities', 'Beim Standesamt anmelden'), L('Look for dress and suit', 'Kleid und Anzug aussuchen'), L('Taste the menu', 'Menü probieren')]], [L('3 months', '3 Monate'), [L('Send invitations', 'Einladungen verschicken'), L('Order rings', 'Ringe bestellen')]], [L('1 month', '1 Monat'), [L('Seating plan', 'Sitzplan'), L('Confirm all bookings', 'Alle Buchungen bestätigen')]], [L('1 week', '1 Woche'), [L('Give the final number to the kitchen', 'Endgültige Gästezahl an die Küche'), L('Hand over questions to a friend', 'Rückfragen an Vertrauensperson übergeben')]], [L('The day', 'Der Tag'), [L('Pack rings and papers', 'Ringe und Papiere einpacken'), L('Eat breakfast', 'Frühstücken')]]].forEach(([w, a]) => a.forEach((x) => k.push([w, x, inp(null), inp(null)])));
    return [{ name: 'Budget', cols: [30, 13, 14, 13, 14, 13], rows: b, cf: [{ ref: `F4:F${e}`, formula: 'F4>0', color: 'f9d9c4' }] }, { name: L('Guests', 'Gäste'), cols: [28, 11, 18, 15, 18, 9], rows: g }, { name: L('Checklist', 'Checkliste'), cols: [18, 42, 16, 10], rows: k }];
  },

  grades(L, lang) {
    const de = lang === 'de';
    const heads = de ? ['KA 1', 'KA 2', 'KA 3', 'Test 1', 'Test 2', 'Test 3', 'Mitarb. 1', 'Mitarb. 2'] : ['Test 1', 'Test 2', 'Test 3', 'Homework 1', 'Homework 2', 'Homework 3', 'Particip. 1', 'Particip. 2'];
    const rows = [T(L('Gradebook', 'Notentabelle'), 8), [L('Weight', 'Gewicht'), c(de ? 'Klassenarbeiten' : 'Tests'), inp(0.5, 'p'), null, c(de ? 'Tests' : 'Homework'), inp(0.2, 'p'), null, c(de ? 'Mitarbeit' : 'Participation'), inp(0.3, 'p')], [], H('Name', ...heads, L('Result %', 'Schnitt'), L('Grade', 'Note'))];
    const ex = de ? [['Ben', 2, 3, null, 2, 1, null, 2, 2], ['Emilia', 1, 2, null, 2, 2, null, 1, 1], ['Yusuf', 3, 4, null, 4, 3, null, 2, 3], ['Zoe', 2, 2, null, 3, null, null, 3, 2]] : [['Ben', 82, 76, null, 90, 85, null, 80, 88], ['Emily', 95, 91, null, 100, 92, null, 90, 95], ['Yusuf', 64, 71, null, 55, 80, null, 75, 70], ['Zoe', 88, 79, null, 85, null, null, 70, 78]];
    for (let i = 0; i < 32; i++) { const r = 5 + i; const x = ex[i] || Array(9).fill(null); const part = (a, b, w) => [`IF(COUNT(${a}${r}:${b}${r})=0,0,AVERAGE(${a}${r}:${b}${r})*${w})`, `IF(COUNT(${a}${r}:${b}${r})=0,0,${w})`]; const p = [part('B', 'D', '$C$2'), part('E', 'G', '$F$2'), part('H', 'I', '$I$2')];
      rows.push([...x.map((v, j) => inp(v, j ? 'n' : null)), c(`=IF(COUNT(B${r}:I${r})=0,"",ROUND((${p.map((q) => q[0]).join('+')})/(${p.map((q) => q[1]).join('+')}),2))`, 'bold', 'n2'), c(de ? `=IF(J${r}="","",ROUND(J${r},0))` : `=IF(J${r}="","",IF(J${r}>=$N$3,"A",IF(J${r}>=$N$4,"B",IF(J${r}>=$N$5,"C",IF(J${r}>=$N$6,"D","F")))))`, 'bold')]); }
    rows.push([tot(L('Class average', 'Klassenschnitt')), ...'BCDEFGHIJ'.split('').map((x) => tot(`=IF(COUNT(${x}5:${x}36)=0,"",AVERAGE(${x}5:${x}36))`, 'n2')), tot(null)]);
    if (!de) { const lim = [['A', 90], ['B', 80], ['C', 70], ['D', 60]]; rows[1][12] = c('Grade', 'head'); rows[1][13] = c('from %', 'head'); lim.forEach(([g, v], i) => { rows[2 + i][12] = g; rows[2 + i][13] = inp(v, 'n'); }); }
    return [{ name: L('Grades', 'Noten'), cols: [20, ...Array(8).fill(13), 11, 9, 3, 9, 9].slice(0, de ? 11 : 14), rows, land: 1, preview: 14 }];
  },

  content(L) {
    const st = [L('Idea', 'Idee'), L('In progress', 'In Arbeit'), L('Ready', 'Fertig'), L('Published', 'Veröffentlicht')];
    const rows = [T(L('Content calendar', 'Redaktionsplan'), 8), st.map((s) => c(`="${s}: "&COUNTIF(G5:G104,"${s}")`, 'total')), [], H(L('Date', 'Datum'), L('Channel', 'Kanal'), L('Topic', 'Thema'), L('Format', 'Format'), L('Text idea', 'Textidee'), L('Who', 'Wer'), 'Status', L('Result', 'Ergebnis'))];
    const ex = [[4, 'Instagram', L('New year, new opening hours', 'Neues Jahr, neue Öffnungszeiten'), L('Photo', 'Foto'), L('Show the door sign being changed', 'Türschild beim Wechseln zeigen'), 'Mia', st[3]], [7, 'LinkedIn', L('What we learned in 2026', 'Was wir 2026 gelernt haben'), 'Text', L('Three mistakes, honestly told', 'Drei Fehler, ehrlich erzählt'), 'Ana', st[2]], [12, 'Newsletter', L('Winter offer', 'Winterangebot'), 'E-Mail', L('One offer, one button', 'Ein Angebot, ein Button'), 'Tom', st[1]], [15, 'YouTube', L('Behind the scenes', 'Blick hinter die Kulissen'), L('Short video', 'Kurzvideo'), L('A morning in the workshop', 'Ein Morgen in der Werkstatt'), 'Mia', st[1]], [20, 'Instagram', L('Customer question', 'Kundenfrage der Woche'), L('Story', 'Story'), L('Collect questions first', 'Vorher Fragen sammeln'), 'Ana', st[0]]];
    for (let i = 0; i < 100; i++) { const x = ex[i]; rows.push([inp(x ? serial(2027, 1, x[0]) : null, 'd'), ...(x ? x.slice(1) : Array(6).fill(null)).map((v) => inp(v)), inp(null)]); }
    return [{ name: 'Plan', cols: [15, 15, 34, 14, 36, 9, 15, 18], rows, land: 1, cf: [{ ref: 'G5:G104', formula: `G5="${st[3]}"`, color: 'cfe8d8' }, { ref: 'G5:G104', formula: `G5="${st[2]}"`, color: 'fdf0b8' }, { ref: 'G5:G104', formula: `G5="${st[1]}"`, color: 'f9d9c4' }] }];
  },

  calendar(L, lang, { MONTHS, holidays }) {
    return MONTHS[lang].map((name, m) => {
      const first = (new Date(Date.UTC(2027, m, 1)).getUTCDay() + 6) % 7; const n = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate();
      const rows = [T(`${name} 2027`, 8), H(L('Week', 'KW'), ...days[lang])];
      for (let w = 0; w * 7 - first < n; w++) {
        const mon = serial(2027, m + 1, 1) - first + w * 7;
        const ds = days[lang].map((_, i) => { const d = w * 7 + i - first + 1; return d >= 1 && d <= n ? d : null; });
        rows.push([c(isoWeek(2027, m, 1 - first + w * 7), 'sub', 'i'), ...ds.map((d, i) => c(d, i > 4 ? 'total' : 'bold', 'i'))]);
        rows.push([null, ...ds.map((d) => inp((d && holidays(lang)[`${m + 1}-${d}`]) || null))], [null, ...ds.map(() => inp(null))], [null, ...ds.map(() => inp(null))]);
      }
      return { name, cols: [7, ...Array(7).fill(18)], rows, land: 1 };
    });
  },
  balance(L) {
    const left = L([['h', 'Fixed assets'], ['Software, licences', 1200, 1600], ['Machines and equipment', 8400, 9600], ['Vehicles', 14500, 18000], ['Land and buildings', 0, 0], ['s', 'Total fixed assets'], ['h', 'Current assets'], ['Stock', 5200, 4300], ['Money owed by customers', 7800, 6100], ['Other claims', 400, 250], ['Bank and cash', 12600, 8900], ['s', 'Total current assets'], ['Prepaid expenses', 300, 300]], [['h', 'A. Anlagevermögen'], ['Software, Lizenzen', 1200, 1600], ['Maschinen, Ausstattung', 8400, 9600], ['Fahrzeuge', 14500, 18000], ['Grundstücke, Gebäude', 0, 0], ['s', 'Summe Anlagevermögen'], ['h', 'B. Umlaufvermögen'], ['Vorräte', 5200, 4300], ['Forderungen aus Lieferungen', 7800, 6100], ['Sonstige Forderungen', 400, 250], ['Bank und Kasse', 12600, 8900], ['s', 'Summe Umlaufvermögen'], ['C. Rechnungsabgrenzung', 300, 300]]);
    const right = L([['h', 'Equity'], ['Paid-in capital', 25000, 25000], ['Retained earnings', 3150, -1200], ['Profit for the year', 5600, 4350], ['', null, null], ['s', 'Total equity'], ['h', 'Liabilities'], ['Provisions', 1500, 1200], ['Bank loans', 9800, 13400], ['Money owed to suppliers', 4100, 5200], ['Other liabilities', 1250, 1100], ['s', 'Total liabilities'], ['Deferred income', 0, 0]], [['h', 'A. Eigenkapital'], ['Gezeichnetes Kapital', 25000, 25000], ['Gewinn- oder Verlustvortrag', 3150, -1200], ['Jahresüberschuss', 5600, 4350], ['', null, null], ['s', 'Summe Eigenkapital'], ['h', 'B. und C. Rückstellungen, Schulden'], ['Rückstellungen', 1500, 1200], ['Bankdarlehen', 9800, 13400], ['Verbindlichkeiten Lieferungen', 4100, 5200], ['Sonstige Verbindlichkeiten', 1250, 1100], ['s', 'Summe Rückstellungen, Schulden'], ['D. Rechnungsabgrenzung', 0, 0]]);
    const rows = [T(L('Balance sheet', 'Bilanz'), 7), [L('Company', 'Firma'), c(L('Your company', 'Deine Firma'), 'in', null, 2), null, null, L('Balance sheet date', 'Stichtag'), inp(serial(2026, 12, 31), 'd')], [], H(L('Assets', 'Aktiva'), 2026, 2025, '', L('Equity and liabilities', 'Passiva'), 2026, 2025)];
    const half = (x, r, a, b) => (x[0] === 'h' ? [c(x[1], 'bold'), null, null] : x[0] === 's' ? [tot(x[1]), ...[a, b].map((k) => tot(`=SUM(${k}${r - 4}:${k}${r - 1})`, 'c0'))] : [x[0], ...[x[1], x[2]].map((v) => (x[0] ? inp(v, 'c0') : null))]);
    left.forEach((x, i) => { const r = 5 + i; rows.push([...half(x, r, 'B', 'C'), null, ...half(right[i], r, 'F', 'G')]); });
    const sum = (k) => tot(`=${k}10+${k}16+${k}17`, 'c0'); rows.push([tot(L('Total assets', 'Bilanzsumme Aktiva')), sum('B'), sum('C'), null, tot(L('Total equity and liabilities', 'Bilanzsumme Passiva')), sum('F'), sum('G')], []);
    rows.push([L('Difference (must be 0)', 'Differenz (muss 0 sein)'), c('=B18-F18', 'bold', 'c0'), c('=C18-G18', 'bold', 'c0')], [L('Equity ratio', 'Eigenkapitalquote'), c('=IF(F18=0,0,F10/F18)', null, 'p'), c('=IF(G18=0,0,G10/G18)', null, 'p')], [L('Cash against short-term debt', 'Bank und Kasse zu Lieferantenschulden'), c('=IF(F14=0,0,B15/F14)', null, 'p'), c('=IF(G14=0,0,C15/G14)', null, 'p')]);
    return [{ name: L('Balance sheet', 'Bilanz'), cols: [30, 12, 12, 3, 32, 12, 12], rows, land: 1, cf: [{ ref: 'B20:C20', formula: 'ROUND(B20,0)<>0', color: 'f6d5cf' }] }];
  },
};
