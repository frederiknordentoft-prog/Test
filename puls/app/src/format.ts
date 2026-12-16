const nf = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const kr = (n: number) => `${nf.format(Math.round(n))} kr`;
export const signedKr = (n: number) => `${n >= 0 ? '+' : '−'}${kr(Math.abs(n))}`;
export const ore = (p: number) => `${nf.format(Math.round(p * 100))} øre`;
export const ore1 = (p: number) => `${nf1.format(p * 100)} øre`;
export const pct = (p: number) => (p < 0.005 ? '<1 %' : p > 0.995 ? '>99 %' : `${Math.round(p * 100)} %`);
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
