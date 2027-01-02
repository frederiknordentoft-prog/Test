// Everything she has done, on this device only.
import { SET } from './engine.js';
const KEY = 'fem.v1';
const fresh = () => ({
  v: 1, sets: 0,
  level: { ord: 1, byg: 1, saet: 1 }, placing: { ord: true, byg: true, saet: true }, hist: { ord: [], byg: [], saet: [] },
  rec: { ord: {}, byg: {}, saet: {} }, got: [], toys: {}, days: {}, open: { ord: null, byg: null, saet: null }, owed: null, bag: [], last: '', toy: '',
  set: { name: '', caps: false, split: 'auto', play: 10, volume: 0.9, voice: '', rate: 0.85 },
});

function merge(base, data) {
  if (!data || typeof data !== 'object') return base;
  for (const k of Object.keys(base)) {
    const b = base[k], d = data[k];
    if (d === undefined || d === null) continue;
    if (b === null) { base[k] = d; continue; }
    if (Array.isArray(b)) { if (Array.isArray(d)) base[k] = d; }
    else if (typeof b === 'object') { if (typeof d === 'object') base[k] = Object.keys(b).length ? merge(b, d) : d; }
    else if (typeof d === typeof b) base[k] = d;
  }
  return base;
}

export let S = fresh();
export function load(from = localStorage.getItem(KEY)) {
  try { S = merge(fresh(), JSON.parse(from)); } catch { S = fresh(); }
  for (const m of ['ord', 'byg', 'saet']) S.level[m] = Math.min(m === 'saet' ? 6 : 8, Math.max(1, Math.round(S.level[m]) || 1));
  const good = (o) => Array.isArray(o?.keys) && o.keys.length === SET && Array.isArray(o.res) && o.res.length < SET;
  for (const m of ['ord', 'byg', 'saet']) if (!good(S.open[m])) S.open[m] = null;
  if (!(Array.isArray(S.owed) && S.owed.length > 0 && S.owed.length <= SET && S.owed.every((v) => v >= 0 && v <= 1) && S.owed.some((v) => v > 0.05))) S.owed = null;
  return S;
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
/** Her progress as text, to carry over to another iPad or a new icon. What lies in the toys stays behind: it is big. */
export const pack = () => JSON.stringify({ ...S, toys: {}, bag: [], owed: null, toy: '' });
export function unpack(text) {
  let d; try { d = JSON.parse(text.trim()); } catch { return false; }
  if (d?.v !== 1 || !Array.isArray(d.got) || typeof d.rec?.ord !== 'object') return false;
  load(JSON.stringify(d)); save(); return true;
}
export function reset() { S = fresh(); save(); }

export function today() {
  const d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return (S.days[k] ||= { n: 0, ok: 0, read: 0, play: 0 });
}
