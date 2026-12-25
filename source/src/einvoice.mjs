// German e-invoice from the invoice form: CII XML for XRechnung 3.0 and for ZUGFeRD / Factur-X (profile EN 16931).
// One tax rate per invoice, seller and buyer in Germany, euros. Anything else is refused with a message instead of guessed.
import { PDFHexString, PDFName, PDFString, AFRelationship } from 'pdf-lib';

export const EXTRA = [ // fields that only the e-invoice needs
  { k: 'E-Mail des Kunden', xr: true }, { k: 'Ansprechpartner', xr: true }, { k: 'Telefon', xr: true }, { k: 'Leitweg-ID oder Bestellzeichen', xr: true }, { k: 'USt-IdNr. des Kunden' },
];
const MON = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
const ymd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}` : null; };
const year = (s) => (s.length === 2 ? 2000 + +s : +s);
export function date(s) {
  const x = (s || '').trim().toLowerCase(); let m;
  if ((m = x.match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})$/))) return ymd(year(m[3]), +m[2], +m[1]);
  if ((m = x.match(/^(\d{4})-(\d\d)-(\d\d)$/))) return ymd(+m[1], +m[2], +m[3]);
  if ((m = x.match(/^(\d{1,2})\.\s?([a-zä]+)\s(\d{4})$/)) && MON.includes(m[2])) return ymd(+m[3], MON.indexOf(m[2]) + 1, +m[1]);
  return null;
}
// "15.01.2027", "04.–12.01.2027", "28.12.2026 bis 12.01.2027", "Januar 2027", "01/2027" -> [from, to]
export function period(s) {
  const x = (s || '').trim().toLowerCase(); const one = date(x); if (one) return [one, one]; let m;
  if ((m = x.match(/^(?:([a-zä]+)|(\d{1,2})\s?[/.])\s?(\d{4})$/))) { const mo = m[1] ? MON.indexOf(m[1]) + 1 : +m[2]; if (mo < 1 || mo > 12) return null; return [ymd(+m[3], mo, 1), ymd(+m[3], mo, new Date(Date.UTC(+m[3], mo, 0)).getUTCDate())]; }
  const p = x.replace(/^vom\s/, '').split(/\s*(?:–|—|bis|(?<=[.\d])\s?-\s?(?=\d))\s*/); if (p.length !== 2) return null; const b = date(p[1]); if (!b) return null; let a = date(p[0]);
  if (!a && (m = p[0].match(/^(\d{1,2})\.?$/))) a = ymd(+b.slice(0, 4), +b.slice(4, 6), +m[1]); if (!a && (m = p[0].match(/^(\d{1,2})\.\s?(\d{1,2})\.?$/))) a = ymd(+b.slice(0, 4), +m[2], +m[1]);
  return a && a <= b ? [a, b] : null;
}
export function iban(s) { const x = (s || '').replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(x) || (x.startsWith('DE') && x.length !== 22)) return null; let r = 0; for (const c of x.slice(4) + x.slice(0, 4)) r = Number(`${r}${parseInt(c, 36)}`) % 97; return r === 1 ? x : null; }
const city = (s) => { const m = (s || '').trim().match(/^(?:D-)?(\d{5})\s+(\D.*)$/); return m && [m[1], m[2].trim()]; };
const address = (s) => { const m = (s || '').replace(/\s*\n\s*/g, ', ').trim().match(/^(.+?),?\s+(?:D-)?(\d{5})\s+([^\d,][^,]*?)(?:,\s*Deutschland)?$/); return m && [m[1].replace(/,$/, ''), m[2], m[3].trim()]; };
const mail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((s || '').trim());

// r is the result of calculate(). Returns { errors } or { data }. `xr`: XRechnung wants more than ZUGFeRD.
export function prepare(r, xr, exempt) {
  const v = (k) => (r.values[k] || '').trim(); const errors = []; const need = (k, test = (x) => x, hint = '') => { const x = v(k); if (!x) { errors.push(`${k} fehlt.`); return null; } const y = test(x); if (!y) errors.push(`${k}: ${hint}`); return y || null; };
  const d = { exempt, name: need('Deine Firma'), street: need('Deine Straße'), city: need('Dein Ort', city, 'bitte als „28195 Bremen“ schreiben.'), email: need('Deine E-Mail', (x) => mail(x) && x, 'die Adresse ist unvollständig.'), no: need('Rechnungsnummer'), date: need('Rechnungsdatum', date, 'bitte als „15.01.2027“ schreiben.'), period: need('Leistungszeitraum', period, 'bitte als „15.01.2027“, „04.01.2027 – 12.01.2027“ oder „Januar 2027“ schreiben.') };
  const tax = need('Steuernummer'); if (tax) { const t = tax.replace(/\s/g, '').toUpperCase(); if (/^DE\d{9}$/.test(t)) d.vat = t; else if (/^[\d/]{10,16}$/.test(t)) d.tax = tax.replace(/\s/g, ''); else errors.push('Steuernummer: bitte nur eine Nummer eintragen, etwa „DE123456789“ oder „12/345/67890“.'); }
  d.buyer = need('Kunde'); d.buyerAddr = need('Kundenadresse', address, 'bitte als „Bahnhofstraße 48, 30159 Hannover“ schreiben. Die E-Rechnung hier gilt für Kunden in Deutschland.');
  d.due = need('Zahlbar bis', date, 'bitte als „14.02.2027“ schreiben.'); d.iban = need('IBAN', iban, 'die Prüfsumme stimmt nicht.'); d.holder = v('Kontoinhaber') || d.name; const bic = v('BIC').replace(/\s/g, '').toUpperCase(); if (bic) { if (/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic)) d.bic = bic; else errors.push('BIC: 8 oder 11 Zeichen, oder leer lassen.'); }
  const items = r.items; if (!r.started) errors.push('Trag mindestens eine Position ein.');
  else items.forEach((i) => { const w = `Position ${i.n}`; if (!i.name) errors.push(`${w}: Bezeichnung fehlt.`); if (i.amount === null || !i.pReal || !i.qReal) errors.push(`${w}: Menge und Preis müssen Zahlen sein.`); else if (i.p < 0) errors.push(`${w}: Der Preis darf nicht negativ sein, setz das Minus vor die Menge.`); });
  if (r.sum.sym && !/^(€|EUR)$/i.test(r.sum.sym)) errors.push('Die E-Rechnung hier geht nur in Euro.');
  if (!exempt && ![19, 7].includes(r.sum.rate)) errors.push('Steuersatz: 19 % oder 7 %. Ohne Umsatzsteuer nur als Kleinunternehmer.'); if (r.sum.total <= 0 && r.started && r.ok) errors.push('Der Gesamtbetrag muss größer als null sein.');
  const e = (k) => v(k); if (e('E-Mail des Kunden') && !mail(e('E-Mail des Kunden'))) errors.push('E-Mail des Kunden: die Adresse ist unvollständig.'); d.buyerMail = e('E-Mail des Kunden'); d.contact = e('Ansprechpartner'); d.phone = e('Telefon'); d.ref = e('Leitweg-ID oder Bestellzeichen');
  const bv = e('USt-IdNr. des Kunden').replace(/\s/g, '').toUpperCase(); if (bv && !/^DE\d{9}$/.test(bv)) errors.push('USt-IdNr. des Kunden: „DE“ und neun Ziffern, oder leer lassen.'); d.buyerVat = bv;
  if (xr) { for (const x of EXTRA) if (x.xr && !e(x.k)) errors.push(`${x.k} fehlt.`); if (d.phone && (d.phone.match(/\d/g) || []).length < 3) errors.push('Telefon: bitte eine Nummer eintragen.'); }
  if (errors.length) return { errors: [...new Set(errors)] };
  d.items = items.map((i) => ({ name: i.name, q: i.q, p: i.p, a: i.amount })); d.net = r.sum.net; d.tx = exempt ? 0 : r.sum.tax; d.rate = exempt ? 0 : r.sum.rate; d.total = r.sum.total; return { data: d, errors };
}

const x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const el = (n, c, a = '') => (c === '' || c === null || c === undefined ? '' : `<ram:${n}${a}>${c}</ram:${n}>`); const dt = (n, d) => `<ram:${n}><udt:DateTimeString format="102">${d}</udt:DateTimeString></ram:${n}>`;
const m2 = (n) => n.toFixed(2); const dec = (n) => String(Number(n.toFixed(6)));
export const NOTE19 = 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.';

export function toCii(d, xr) {
  const cat = d.exempt ? 'E' : 'S'; const mailEl = (m) => (m ? el('URIUniversalCommunication', `<ram:URIID schemeID="EM">${x(m)}</ram:URIID>`) : '');
  const lines = d.items.map((i, n) => el('IncludedSupplyChainTradeLineItem', el('AssociatedDocumentLineDocument', el('LineID', n + 1)) + el('SpecifiedTradeProduct', el('Name', x(i.name))) + el('SpecifiedLineTradeAgreement', el('NetPriceProductTradePrice', el('ChargeAmount', dec(i.p)))) + el('SpecifiedLineTradeDelivery', `<ram:BilledQuantity unitCode="C62">${dec(i.q)}</ram:BilledQuantity>`) + el('SpecifiedLineTradeSettlement', el('ApplicableTradeTax', el('TypeCode', 'VAT') + el('CategoryCode', cat) + el('RateApplicablePercent', m2(d.rate))) + el('SpecifiedTradeSettlementLineMonetarySummation', el('LineTotalAmount', m2(i.a)))))).join('\n');
  const contact = d.contact || d.phone ? el('DefinedTradeContact', el('PersonName', x(d.contact)) + (d.phone ? el('TelephoneUniversalCommunication', el('CompleteNumber', x(d.phone))) : '') + el('EmailURIUniversalCommunication', el('URIID', x(d.email)))) : '';
  const post = (street, zip, town) => el('PostalTradeAddress', el('PostcodeCode', zip) + el('LineOne', x(street)) + el('CityName', x(town)) + el('CountryID', 'DE')); const one = d.period[0] === d.period[1];
  return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
<rsm:ExchangedDocumentContext>${xr ? el('BusinessProcessSpecifiedDocumentContextParameter', el('ID', 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0')) : ''}${el('GuidelineSpecifiedDocumentContextParameter', el('ID', xr ? 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0' : 'urn:cen.eu:en16931:2017'))}</rsm:ExchangedDocumentContext>
<rsm:ExchangedDocument>${el('ID', x(d.no))}${el('TypeCode', '380')}${dt('IssueDateTime', d.date)}${d.exempt ? el('IncludedNote', el('Content', NOTE19)) : ''}</rsm:ExchangedDocument>
<rsm:SupplyChainTradeTransaction>
${lines}
${el('ApplicableHeaderTradeAgreement', el('BuyerReference', x(d.ref)) + el('SellerTradeParty', /* BR-CO-26 asks for an identifier when there is no VAT ID */ (d.vat ? '' : el('ID', x(d.tax))) + el('Name', x(d.name)) + contact + post(d.street, ...d.city) + mailEl(d.email) + el('SpecifiedTaxRegistration', `<ram:ID schemeID="${d.vat ? 'VA' : 'FC'}">${x(d.vat || d.tax)}</ram:ID>`)) + el('BuyerTradeParty', el('Name', x(d.buyer)) + post(...d.buyerAddr) + mailEl(d.buyerMail) + (d.buyerVat ? el('SpecifiedTaxRegistration', `<ram:ID schemeID="VA">${d.buyerVat}</ram:ID>`) : '')))}
<ram:ApplicableHeaderTradeDelivery>${el('ActualDeliverySupplyChainEvent', dt('OccurrenceDateTime', d.period[1]))}</ram:ApplicableHeaderTradeDelivery>
${el('ApplicableHeaderTradeSettlement', el('PaymentReference', x(d.no)) + el('InvoiceCurrencyCode', 'EUR') + el('SpecifiedTradeSettlementPaymentMeans', el('TypeCode', '58') + el('PayeePartyCreditorFinancialAccount', el('IBANID', d.iban) + el('AccountName', x(d.holder))) + (d.bic ? el('PayeeSpecifiedCreditorFinancialInstitution', el('BICID', d.bic)) : ''))
    + el('ApplicableTradeTax', el('CalculatedAmount', m2(d.tx)) + el('TypeCode', 'VAT') + (d.exempt ? el('ExemptionReason', NOTE19) : '') + el('BasisAmount', m2(d.net)) + el('CategoryCode', cat) + el('RateApplicablePercent', m2(d.rate))) + (one ? '' : el('BillingSpecifiedPeriod', dt('StartDateTime', d.period[0]) + dt('EndDateTime', d.period[1]))) + el('SpecifiedTradePaymentTerms', dt('DueDateDateTime', d.due))
    + el('SpecifiedTradeSettlementHeaderMonetarySummation', el('LineTotalAmount', m2(d.net)) + el('TaxBasisTotalAmount', m2(d.net)) + `<ram:TaxTotalAmount currencyID="EUR">${m2(d.tx)}</ram:TaxTotalAmount>` + el('GrandTotalAmount', m2(d.total)) + el('DuePayableAmount', m2(d.total))))}
</rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>
`;
}

// Turns the PDF into PDF/A-3b with the XML inside. Used as the `finish` step of buildPdf.
export const zugferd = (xml, icc, title, now = new Date()) => async (pdf) => {
  now = new Date(Math.floor(now / 1000) * 1000); const c = pdf.context; const N = PDFName.of; const iso = now.toISOString().replace(/\.\d+Z/, '+00:00'); pdf.setCreationDate(now); pdf.setModificationDate(now);
  await pdf.attach(new TextEncoder().encode(xml), 'factur-x.xml', { mimeType: 'text/xml', description: 'Rechnungsdaten nach EN 16931', creationDate: now, modificationDate: now, afRelationship: AFRelationship.Alternative });
  const prof = c.register(c.flateStream(icc, { N: 3 })); pdf.catalog.set(N('OutputIntents'), c.obj([{ Type: 'OutputIntent', S: 'GTS_PDFA1', OutputConditionIdentifier: PDFString.of('sRGB'), Info: PDFString.of('sRGB'), DestOutputProfile: prof }]));
  const id = PDFHexString.of([...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')); c.trailerInfo.ID = c.obj([id, id]);
  const F = 'urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#'; const prop = (n, d) => `<rdf:li rdf:parseType="Resource"><pdfaProperty:name>${n}</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>${d}</pdfaProperty:description></rdf:li>`;
  const xmp = `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${x(title)}</rdf:li></rdf:Alt></dc:title></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>template.cool (pdf-lib)</pdf:Producer></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>template.cool</xmp:CreatorTool><xmp:CreateDate>${iso}</xmp:CreateDate><xmp:ModifyDate>${iso}</xmp:ModifyDate></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#"><pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>${F}</pdfaSchema:namespaceURI><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>${prop('DocumentFileName', 'name of the embedded XML invoice file')}${prop('DocumentType', 'INVOICE')}${prop('Version', 'The actual version of the Factur-X XML schema')}${prop('ConformanceLevel', 'The conformance level of the embedded Factur-X data')}</rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description>
<rdf:Description rdf:about="" xmlns:fx="${F}"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description>
</rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
  pdf.catalog.set(N('Metadata'), c.register(c.stream(new TextEncoder().encode(xmp), { Type: 'Metadata', Subtype: 'XML' })));
};
