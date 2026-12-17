import type { Cat } from './markets';

/*
 * Fixed series: the same question on a schedule, a new round as soon as the last one closes.
 * Each round closes before its source can show the answer. The house is the counterparty,
 * so a round still open while DMI or Nord Pool already shows the result would be free money
 * for anyone watching the source.
 */

export type Cadence = 'Dag' | 'Uge' | 'Måned';
export const CADENCE: Record<Cadence, string> = { Dag: 'Hver dag', Uge: 'Hver uge', Måned: 'Hver måned' };
export const PER_YEAR: Record<Cadence, number> = { Dag: 365, Uge: 52, Måned: 12 };

export interface SerieDef {
  id: string;
  cat: Cat;
  cadence: Cadence;
  glyph: string;
  q: string;
  short: string;
  line: number; // JA if the measured value is above the line
  dp: number; // decimals the source reports
  unit: string;
  sd: number; // spread of simulated past values around the line
  lo?: number;
  first: (now: Date) => Date; // the first close after now
  about: (close: Date) => Date; // the day or month the round is about
  label: (about: Date) => string;
  rule: (label: string) => string;
  source: string;
  volume: number; // kr per round: an assumption, used for the open round and the yearly sum in the panel
  traders: number;
  p: number; // chance of JA in the open round
  pool?: boolean; // the rounds are pool bets (a price, such as electricity, can only be bet on as a pool)
}

const daily = (h: number) => (d: Date) => { const x = new Date(d); x.setHours(h, 0, 0, 0); if (x <= d) x.setDate(x.getDate() + 1); return x; };
const weekly = (dow: number, h: number) => (d: Date) => {
  const x = new Date(d);
  x.setHours(h, 0, 0, 0);
  x.setDate(x.getDate() + ((dow - x.getDay() + 7) % 7));
  if (x <= d) x.setDate(x.getDate() + 7);
  return x;
};
const monthly = (day: number, h: number) => (d: Date) => { const x = new Date(d.getFullYear(), d.getMonth(), day, h); if (x <= d) x.setMonth(x.getMonth() + 1); return x; };
const nextDay = (d: Date) => { const x = new Date(d); x.setDate(x.getDate() + 1); return x; };
const prevMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() - 1, 1);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const day = (d: Date) => cap(d.toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'short' }));
const month = (d: Date) => d.toLocaleDateString('da-DK', { month: 'long' });

export const shift = (d: Date, c: Cadence, k: number) => {
  const x = new Date(d);
  if (c === 'Måned') x.setMonth(x.getMonth() + k);
  else x.setDate(x.getDate() + k * (c === 'Uge' ? 7 : 1));
  return x;
};

/** Short axis label for a round. */
export const tickOf = (sd: SerieDef, close: Date) => {
  const a = sd.about(close);
  return a.toLocaleDateString('da-DK', sd.cadence === 'Måned' ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
};

export const fmtVal = (sd: SerieDef, v: number) =>
  `${new Intl.NumberFormat('da-DK', { minimumFractionDigits: sd.dp, maximumFractionDigits: sd.dp }).format(v)}${sd.unit}`;

export const SERIES: SerieDef[] = [
  {
    id: 'vejr', cat: 'Samfund', cadence: 'Dag', glyph: 'thermo',
    q: 'Bliver det over 5\u00a0°C i København?', short: 'Over 5\u00a0°C i København',
    line: 5, dp: 1, unit: '\u00a0°C', sd: 2.2,
    first: daily(22), about: nextDay, label: day,
    rule: (l) => `JA, hvis DMI’s højeste målte temperatur i København ${l.toLowerCase()} er over 5,0\u00a0°C. Handlen lukker kl. 22 aftenen før, så ingen kan handle på dagens målinger.`,
    source: 'DMI, døgnets højeste temperatur', volume: 90_000, traders: 1_240, p: 0.38,
  },
  {
    id: 'el', cat: 'Samfund', cadence: 'Dag', glyph: 'bolt',
    q: 'Topper elprisen over 2\u00a0kr. pr. kWh i Østdanmark?', short: 'Elpris over 2\u00a0kr.',
    line: 2, dp: 2, unit: '\u00a0kr.', sd: 0.55,
    first: daily(12), about: nextDay, label: day,
    rule: (l) => `Pulje. JA, hvis den højeste spotpris i DK2 ${l.toLowerCase()} er over 2,00\u00a0kr. pr. kWh uden afgifter og moms. Puljen lukker kl. 12, før Nord Pool offentliggør priserne for næste døgn.`,
    source: 'Nord Pool via Energinets Energi Data Service', volume: 70_000, traders: 980, p: 0.57, pool: true,
  },
  {
    id: 'vind', cat: 'Samfund', cadence: 'Dag', glyph: 'wind',
    q: 'Dækker vindmøllerne over halvdelen af elforbruget?', short: 'Vindstrøm over 50\u00a0%',
    line: 50, dp: 0, unit: '\u00a0%', sd: 20, lo: 3,
    first: daily(20), about: nextDay, label: day,
    rule: (l) => `JA, hvis danske vindmøller ${l.toLowerCase()} producerer strøm svarende til mere end 50\u00a0% af Danmarks elforbrug samme døgn. Handlen lukker kl. 20 aftenen før.`,
    source: 'Energinet, Energi Data Service', volume: 40_000, traders: 760, p: 0.62,
  },
  {
    id: 'voxmeter', cat: 'Politik', cadence: 'Uge', glyph: 'poll',
    q: 'Får Socialdemokratiet over 20\u00a0% i ugens Voxmeter?', short: 'S over 20\u00a0% hos Voxmeter',
    line: 20, dp: 1, unit: '\u00a0%', sd: 0.9,
    first: weekly(0, 20), about: nextDay, label: (d) => `Måling ${day(d).toLowerCase()}`,
    rule: (l) => `JA, hvis Socialdemokratiet står til over 20,0\u00a0% i Voxmeters ugentlige måling for Ritzau (${l.toLowerCase()}). Handlen lukker søndag kl. 20.`,
    source: 'Voxmeter for Ritzau', volume: 260_000, traders: 2_310, p: 0.46,
  },
  {
    id: 'hitlisten', cat: 'Kultur', cadence: 'Uge', glyph: 'note',
    q: 'Er over halvdelen af Hitlistens top 40 danske numre?', short: 'Danske numre på Hitlisten',
    line: 20, dp: 0, unit: '\u00a0af 40', sd: 3,
    first: weekly(5, 0), about: (d) => d, label: (d) => `Ugen fra ${day(d).toLowerCase()}`,
    rule: (l) => `JA, hvis over 20 af de 40 numre på Hitlistens single-liste for ${l.toLowerCase()} er af danske kunstnere. Handlen lukker, når tælleugen begynder.`,
    source: 'Hitlisten (IFPI Danmark)', volume: 120_000, traders: 1_050, p: 0.55,
  },
  {
    id: 'elbiler', cat: 'Samfund', cadence: 'Måned', glyph: 'car',
    q: 'Er over 75\u00a0% af nye personbiler elbiler?', short: 'Elbiler over 75\u00a0%',
    line: 75, dp: 1, unit: '\u00a0%', sd: 4,
    first: monthly(1, 0), about: (d) => d, label: (d) => `Salget i ${month(d)}`,
    rule: (l) => `JA, hvis elbiler udgør over 75,0\u00a0% af de nyregistrerede personbiler (${l.toLowerCase()}), som Mobility Denmark opgør det. Handlen lukker, når måneden begynder, fordi indregistreringerne kan følges dag for dag.`,
    source: 'Mobility Denmark', volume: 210_000, traders: 1_400, p: 0.47,
  },
  {
    id: 'inflation', cat: 'Samfund', cadence: 'Måned', glyph: 'percent',
    q: 'Bliver inflationen over 2,0\u00a0%?', short: 'Inflation over 2,0\u00a0%',
    line: 2, dp: 1, unit: '\u00a0%', sd: 0.3,
    first: monthly(9, 20), about: prevMonth, label: (d) => `Tal for ${month(d)}`,
    rule: (l) => `JA, hvis Danmarks Statistik opgør den årlige stigning i forbrugerprisindekset til over 2,0\u00a0% (${l.toLowerCase()}). Handlen lukker aftenen før offentliggørelsen.`,
    source: 'Danmarks Statistik, forbrugerprisindekset', volume: 380_000, traders: 3_120, p: 0.41,
  },
];
