const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/(a|o|u)e/g, '$1');
// Small typo tolerance: one wrong, missing or extra letter in words of five letters or more.
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i); const y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
export function search(list, q) {
  const words = fold(q).split(/[^a-z0-9]+/).filter((w) => w && !['template', 'templates', 'vorlage', 'vorlagen', 'free', 'kostenlos', 'the', 'a', 'for'].includes(w));
  if (!words.length) return list;
  return list.map((o, n) => {
    const title = fold(o.t); const keys = fold(o.k); const tk = `${title} ${keys}`.split(/[^a-z0-9]+/); let s = 0;
    for (const w of words) {
      const p = title.split(/[^a-z0-9]+/).includes(w) ? 12 : title.startsWith(w) ? 11 : title.includes(w) ? 8 : keys.split(/[^a-z0-9]+/).some((k) => k.startsWith(w)) ? 5 : keys.includes(w) ? 3 : w.length > 4 && tk.some((k) => near(w, k)) ? 2 : 0;
      if (!p) return null; s += p;
    }
    return [o, s * 1000 - n];
  }).filter(Boolean).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
