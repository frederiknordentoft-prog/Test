import { clock, dec, longDate, monthName, shortDate } from './format';
import type { Info, Topic } from './markets';
import { gauss, seeded } from './random';

/**
 * The fixed rhythm: the same question every day, week or month, and a new round when the last one closes.
 * A round closes before its source can show the answer. The house is the counterparty,
 * so an open round with a known result would be free money.
 */
export interface Serie {
  id: string;
  topic: Topic;
  q: string;
  short: string;
  every: 'dag' | 'uge' | 'måned';
  at: [day: number, hour: number]; // weekday (0 = Sunday) or day of the month; ignored for daily rounds
  about: 'next day' | 'same day' | 'last month'; // what the round measures, seen from its close
  line: number; // JA if the measured value is above it
  spread: number; // of the simulated values
  digits: number;
  unit: string;
  p: number;
  volume: number;
  traders: number;
  rule: string;
  source: string;
  pool?: boolean;
  clarify?: boolean;
}

// prettier-ignore
export const SERIES: Serie[] = [
  {
    id: 'vejr', topic: 'Samfund', q: 'Bliver det over 5\u00a0°C i København?', short: 'Over 5\u00a0°C i København',
    every: 'dag', at: [0, 22], about: 'next day', line: 5, spread: 2.2, digits: 1, unit: '\u00a0°C', p: 0.38, volume: 90_000, traders: 1_240, clarify: true,
    rule: 'JA, hvis DMI’s højeste målte temperatur i København den dag er over 5,0\u00a0°C. Lukker aftenen før, så ingen kan handle på dagens målinger.',
    source: 'DMI, døgnets højeste temperatur',
  },
  {
    id: 'el', topic: 'Samfund', q: 'Topper elprisen over 2\u00a0kr. pr. kWh i Østdanmark?', short: 'Elpris over 2\u00a0kr.',
    every: 'dag', at: [0, 12], about: 'next day', line: 2, spread: 0.55, digits: 2, unit: '\u00a0kr.', p: 0.57, volume: 70_000, traders: 980, pool: true,
    rule: 'JA, hvis den højeste spotpris i DK2 det døgn er over 2,00\u00a0kr. pr. kWh uden afgifter og moms. Lukker kl. 12, før Nord Pool offentliggør priserne.',
    source: 'Nord Pool via Energinets Energi Data Service',
  },
  {
    id: 'vind', topic: 'Samfund', q: 'Dækker vindmøllerne over halvdelen af elforbruget?', short: 'Vindstrøm over 50\u00a0%',
    every: 'dag', at: [0, 20], about: 'next day', line: 50, spread: 20, digits: 0, unit: '\u00a0%', p: 0.62, volume: 40_000, traders: 760, clarify: true,
    rule: 'JA, hvis danske vindmøller det døgn producerer strøm svarende til mere end 50\u00a0% af Danmarks elforbrug. Lukker aftenen før.',
    source: 'Energinet, Energi Data Service',
  },
  {
    id: 'voxmeter', topic: 'Politik', q: 'Får Socialdemokratiet over 20\u00a0% i ugens Voxmeter?', short: 'S over 20\u00a0% hos Voxmeter',
    every: 'uge', at: [0, 20], about: 'next day', line: 20, spread: 0.9, digits: 1, unit: '\u00a0%', p: 0.46, volume: 260_000, traders: 2_310,
    rule: 'JA, hvis Socialdemokratiet står til over 20,0\u00a0% i Voxmeters ugentlige måling for Ritzau. Lukker aftenen før målingen.',
    source: 'Voxmeter for Ritzau',
  },
  {
    id: 'hitlisten', topic: 'Kultur', q: 'Er over halvdelen af Hitlistens top 40 danske numre?', short: 'Danske numre på Hitlisten',
    every: 'uge', at: [5, 0], about: 'same day', line: 20, spread: 3, digits: 0, unit: '\u00a0af 40', p: 0.55, volume: 120_000, traders: 1_050,
    rule: 'JA, hvis over 20 af de 40 numre på Hitlistens singleliste er af danske kunstnere. Lukker, når tælleugen begynder.',
    source: 'Hitlisten (IFPI Danmark)',
  },
  {
    id: 'elbiler', topic: 'Samfund', q: 'Er over 75\u00a0% af nye personbiler elbiler?', short: 'Elbiler over 75\u00a0%',
    every: 'måned', at: [1, 0], about: 'same day', line: 75, spread: 4, digits: 1, unit: '\u00a0%', p: 0.47, volume: 210_000, traders: 1_400,
    rule: 'JA, hvis elbiler udgør over 75,0\u00a0% af månedens nyregistrerede personbiler. Lukker, når måneden begynder, fordi indregistreringerne kan følges dag for dag.',
    source: 'Mobility Denmark',
  },
  {
    id: 'inflation', topic: 'Samfund', q: 'Bliver inflationen over 2,0\u00a0%?', short: 'Inflation over 2,0\u00a0%',
    every: 'måned', at: [9, 20], about: 'last month', line: 2, spread: 0.3, digits: 1, unit: '\u00a0%', p: 0.41, volume: 380_000, traders: 3_120, clarify: true,
    rule: 'JA, hvis Danmarks Statistik opgør den årlige stigning i forbrugerprisindekset til over 2,0\u00a0%. Lukker aftenen før offentliggørelsen.',
    source: 'Danmarks Statistik, forbrugerprisindekset',
  },
];

/** The close `k` rounds from the first one after `now`; 0 is the open round, -1 the last that closed. */
export function closing({ every, at: [day, hour] }: Serie, now: number, k = 0) {
  const d = new Date(now);
  d.setHours(hour, 0, 0, 0);
  if (every === 'uge') d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7));
  if (every === 'måned') d.setDate(day);
  const step = (n: number) =>
    every === 'måned' ? d.setMonth(d.getMonth() + n) : d.setDate(d.getDate() + n * (every === 'uge' ? 7 : 1));
  if (+d <= now) step(1);
  step(k);
  return +d;
}

const subject = ({ about }: Serie, close: number) => {
  const d = new Date(close);
  if (about === 'next day') d.setDate(d.getDate() + 1);
  if (about === 'last month') d.setMonth(d.getMonth() - 1);
  return d;
};

export const roundName = (s: Serie, close: number) => (s.every === 'måned' ? monthName : longDate)(subject(s, close));
export const roundTick = (s: Serie, close: number) =>
  s.every === 'måned' ? monthName(subject(s, close)).slice(0, 3) : shortDate(subject(s, close));
export const reading = (s: Serie, value: number) => dec(value, s.digits) + s.unit;

/** What the source will report. Simulated, but the same every time it is asked, so history and settlement agree. */
export function measured(s: Serie, close: number) {
  const bias = Math.log(s.p / (1 - s.p)) / 1.7; // puts about p of the rounds above the line
  const value = Math.max(0, s.line + s.spread * (bias + gauss(seeded(s.id + close))));
  return Number(value.toFixed(s.digits));
}

export const roundOf = (s: Serie, now: number): Info => {
  const close = closing(s, now),
    d = new Date(close);
  const { id, topic, q, short, p, volume, traders, rule, source, pool, clarify } = s;
  const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  return {
    id: `${id}-${day}`,
    topic,
    q,
    short,
    p,
    volume,
    traders,
    rule,
    source,
    pool,
    clarify,
    serie: id,
    event: id,
    auto: true,
    closes: `${day}T${clock(close).replace('.', ':')}`,
  };
};
