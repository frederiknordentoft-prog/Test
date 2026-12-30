/** Hvilken dag er det i verdenen? Alt, der skifter fra dag til dag, regnes ud af datoen her. */
export type Fest = 'jul' | 'nytaar' | 'fastelavn' | 'paaske' | 'halloween';
export type Aarstid = 'foraar' | 'sommer' | 'efteraar' | 'vinter';
export type Vejr = 'sol' | 'regn' | 'blaest' | 'skyer' | 'sne';
export interface Dag { /** Dage siden 1970: bruges til at vælge dagens gæst og dagens ting. */ nr: number; aarstid: Aarstid; fest: Fest | null; /** 0 = grønt, 0.5 = pletter, 1 = alt er hvidt. */ sne: number; vejr: Vejr }

/** Påskesøndag (Gauss/Meeus). */
export function paaske(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
const VEJR: Vejr[] = ['sol', 'regn', 'sol', 'blaest', 'skyer', 'sol', 'regn', 'blaest'];
export function idag(d = new Date()): Dag {
  const m = d.getMonth() + 1, dag = d.getDate(), md = m * 100 + dag, nr = Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
  const p = paaske(d.getFullYear()), til = Math.round((new Date(d.getFullYear(), m - 1, dag).getTime() - p.getTime()) / 864e5);
  const fest: Fest | null = md >= 1230 || md <= 102 ? 'nytaar' : m === 12 ? 'jul' : til >= -52 && til <= -47 ? 'fastelavn' : til >= -7 && til <= 1 ? 'paaske' : md >= 1018 && md <= 1101 ? 'halloween' : null;
  const sne = md >= 1201 || md <= 131 ? 1 : m === 2 && dag <= 20 ? 0.5 : 0;
  return { nr, fest, sne, aarstid: m === 12 || m < 3 ? 'vinter' : m < 6 ? 'foraar' : m < 9 ? 'sommer' : 'efteraar', vejr: sne === 1 ? (nr % 3 ? 'sne' : 'sol') : VEJR[(nr * 5) % 8] };
}
