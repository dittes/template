// Fetches the fonts for pdf.mjs when they are needed. esbuild turns these imports into addresses under /assets.
import sans from '../pdf-fonts/sans.ttf'; import sansBold from '../pdf-fonts/sans-bold.ttf'; import serif from '../pdf-fonts/serif.ttf'; import serifBold from '../pdf-fonts/serif-bold.ttf'; import times from '../pdf-fonts/times.ttf'; import timesBold from '../pdf-fonts/times-bold.ttf'; import icc from '../pdf-fonts/srgb.icc';
import { FACE } from './pdf.mjs';
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
export async function fontsFor(style) { const [a, b] = { serif: [serif, serifBold], times: [times, timesBold] }[FACE[style]] || [sans, sansBold]; const [regular, bold, s] = await Promise.all([get(a), get(b), a === sans ? null : get(sans)]); return { regular, bold, sans: s || regular }; }
export const profile = () => get(icc);
