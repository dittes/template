// Checks the arithmetic of the online forms: node build/test-calc.mjs
import assert from 'node:assert/strict';
import { calcOf, calculate, CALC, cents, money, num, removeRow } from '../src/calc.mjs';
import { parse, toText } from '../src/blocks.mjs';
import { load } from './content.mjs';
const T = load(); const doc = (id, l) => T.find((t) => t.id === id)[l].doc; const run = (id, l, v, rows, ex) => calculate(doc(id, l), calcOf(id, l), v, rows, ex); const text = (r) => toText(parse(r.doc), r.values);
for (const [s, l, n] of [['1.200,50 €', 'de', 1200.5], ['1.200', 'de', 1200], ['12.5', 'de', 12.5], ['0,085', 'de', 0.085], ['1,200.50', 'en', 1200.5], ['1,200', 'en', 1200], ['12,5', 'en', 12.5], ['$90', 'en', 90], ['2 h', 'en', 2], ['6 Std.', 'de', 6], ['-2', 'de', -2], ['1 200,00', 'de', 1200], ['1/2', 'de', null], ['auf Anfrage', 'de', null], ['1.2.3', 'de', null], ['12.34,5', 'de', null], ['2 3', 'de', null], ['', 'de', null], [',5', 'de', 0.5], ['1.234.567,89', 'de', 1234567.89]]) assert.equal(num(s, l).n, n, `${s} (${l})`);
assert.equal(cents(1.005), 1.01); assert.equal(cents(-1.005), -1.01); assert.equal(cents(0.285), 0.29); assert.equal(money(1234.5, '', 'de'), '1.234,50 €'); assert.equal(money(-90, '$', 'en'), '-$90.00');
// Untouched forms print exactly what the page and the files show.
for (const id of Object.keys(CALC)) for (const l of ['en', 'de']) { const r = run(id, l); assert.equal(text(r), toText(parse(doc(id, l))), `${id} ${l} changed without input`); assert.deepEqual(r.bad, []); }
let r = run('invoice', 'de', { 'Menge 1': '10' }); assert.equal(r.sum.net, 9000); assert.equal(r.sum.total, 10710); assert.match(text(r), /9\.000,00 €/); assert.doesNotMatch(text(r), /Bildbearbeitung/); assert.equal(r.sample, true); assert.equal(r.values['Betrag 1'], undefined);
r = run('invoice', 'de', { 'Position 1': 'Beratung', 'Preis 1': '80', 'Menge 1': '7,5', 'Position 3': 'Fahrt', 'Preis 3': '12,30' }); assert.equal(r.sum.net, 612.3); assert.equal(r.sum.tax, 116.34); assert.equal(r.values.Gesamtbetrag, '728,64 €'); assert.equal(r.sample, false); assert.match(text(r), /Fahrt\t1\t12,30 €\t12,30 €/);
r = run('invoice', 'de', { 'Position 4': 'Vierte', 'Preis 4': '5' }, [1, 2, 3, 0]); assert.equal(r.sum.total, 5.95); assert.match(text(r), /Vierte\t1\t5,00 €\t5,00 €/);
r = run('invoice', 'de', { 'Preis 1': '100' }, null, true); assert.equal(r.sum.total, 100); assert.match(text(r), /§ 19 UStG/); assert.doesNotMatch(text(r), /zzgl\.|Nettobetrag/);
r = run('invoice', 'de', { 'Preis 1': 'nach Absprache' }); assert.deepEqual(r.bad, ['Preis 1']); assert.equal(r.values.Gesamtbetrag, undefined); assert.match(text(r), /\[Gesamtbetrag\]/);
r = run('invoice', 'de', { 'Preis 1': '100', Steuersatz: '7' }); assert.equal(r.sum.total, 107); assert.match(text(r), /zzgl\. 7 % USt\./);
r = run('invoice', 'en', { 'Price 1': '£100', 'Qty 1': '3', 'Tax rate': '0' }); assert.equal(r.values.Total, '£300.00');
r = run('credit-note', 'de', { 'Preis 1': '45', 'Menge 1': '2' }); assert.equal(r.sum.total, -107.1); r = run('credit-note', 'en', { 'Price 1': '45', 'Qty 1': '-2' }); assert.equal(r.sum.total, -108);
r = run('small-invoice', 'de', { 'Betrag 1': '10', 'Menge 1': '3' }); assert.equal(r.values.Gesamtbetrag, '10,00 €');
r = run('proforma-invoice', 'en', { 'Unit value 1': '10', 'Qty 1': '2', Shipping: '5' }); assert.equal(r.values['Total value'], '25.00'); r = run('proforma-invoice', 'en', { 'Unit value 1': '10', 'Qty 1': '2' }); assert.equal(r.values['Total value'], '20.00'); assert.doesNotMatch(text(r), /Shipping/);
r = run('purchase-order', 'de', { 'Bezeichnung 1': 'Holz', 'Menge 1': '4', 'Preis 1': '2,5', Versandkosten: '4,90' }); assert.equal(r.values.Gesamt, '14,90 €'); r = run('quote', 'en', { 'Price 1': '100', 'Qty 1': '2' }); assert.equal(r.values.Total, '200.00');
r = run('invoice', 'de', { 'Position 2': 'Versand' }); assert.equal(r.ok, false); assert.match(text(r), /\[Gesamtbetrag\]/); assert.doesNotMatch(text(r), /45,00/);
{ const c = calcOf('invoice', 'de'); const [v, rows] = removeRow(doc('invoice', 'de'), c, { 'Position 1': 'a', 'Preis 1': '1', 'Position 2': 'b', 'Preis 2': '2', Kunde: 'x' }, [1, 2, 3], 0); assert.deepEqual(v, { 'Position 1': 'b', 'Preis 1': '2', Kunde: 'x' }); assert.deepEqual(rows, [2, 3]); assert.equal(run('invoice', 'de', v, rows).sum.net, 2); }
{ const g = run('invoice', 'de', {}, [2, 3]); assert.equal(g.sum.net, 270); assert.match(text(g), /Bildbearbeitung/); assert.doesNotMatch(text(g), /Gestaltung/); }
console.log('calc: all checks passed');
