const nf = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const kr = (n: number) => `${nf.format(Math.round(n))} kr`;
export const signedKr = (n: number) => `${n >= 0 ? '+' : '−'}${kr(Math.abs(n))}`;
export const ore = (p: number) => `${nf.format(Math.round(p * 100))} øre`;
export const ore1 = (p: number) => `${nf1.format(p * 100)} øre`;
export const pct = (p: number) => (p < 0.005 ? '<1 %' : p > 0.995 ? '>99 %' : `${Math.round(p * 100)} %`);
const nf2 = new Intl.NumberFormat('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Pool odds: what 1 kr pays back, »×1,92«. */
export const mult = (x: number) => `×${nf2.format(x)}`;
export const pct1 = (p: number) => `${nf1.format(p * 100)} %`;
export const num = (n: number) => nf.format(Math.round(n));
export const mio = (n: number) => (n >= 1e6 ? `${nf1.format(n / 1e6)} mio. kr` : kr(n));
export const pts = (n: number) => (n === 0 ? '± 0' : `${n > 0 ? '▲' : '▼'} ${Math.abs(n)}`);
export const ago = (t: number) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return `${s} sek.`;
  if (s < 3600) return `${Math.round(s / 60)} min.`;
  return `${Math.round(s / 3600)} t`;
};
export const clock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** Countdown: »8:16:22« or »0:36:32« under a day, »3 d 4 t« beyond. */
export const until = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p2 = (n: number) => String(n).padStart(2, '0');
  if (d >= 1) return `${d} d ${h} t`;
  return `${h}:${p2(m)}:${p2(sec)}`;
};
