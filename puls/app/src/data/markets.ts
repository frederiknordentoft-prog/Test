// Markets name real people and events; every price, volume, trade and comment is simulated.

export type Cat = 'Medier' | 'Politik' | 'Verden' | 'Kultur' | 'Tech og AI' | 'Samfund';

export interface MarketDef {
  id: string;
  cat: Cat;
  q: string; // question
  short: string; // label in lists, tickers and receipts
  outcomes: string[]; // binary markets: ['JA', 'NEJ']
  start: number[]; // probabilities now
  chg: number; // change in the first outcome's probability over 24 h, in points
  seed: number; // house seed q0 per outcome
  volume: number; // kr traded before the demo opens
  traders: number;
  closes: string;
  rule: string;
  source: string;
  hot?: boolean;
  tale?: { word: string; saidAt: number | null }; // New Year speech mention market
  serie?: string; // a round in a fixed series (data/series.ts)
  round?: number;
  label?: string; // what the round is about, e.g. »Torsdag 17. dec.«
  closeAt?: number; // a round's close, ms
}

export const SPEECH_SECONDS = 75; // the 15-minute speech replays in 75 s
export const SPEECH_MINUTES = 15;

const words: [string, number, number, number | null][] = [
  // word, probability, 24 h change, second it is said in the replay (null: never)
  ['Grønland', 0.64, 8, 31],
  ['Forsvar', 0.88, 2, 9],
  ['Europa', 0.77, -1, 19],
  ['Unge', 0.71, 3, 46],
  ['Tryghed', 0.58, -4, 58],
  ['AI', 0.46, 6, null],
  ['Trump', 0.22, -3, null],
  ['Klima', 0.49, -2, null],
];

const tale: MarketDef[] = words.map(([w, p, chg, saidAt]) => ({
  id: `tale-${w.toLowerCase().replace('ø', 'oe')}`,
  cat: 'Medier',
  q: `Siger Mette Frederiksen »${w}« i nytårstalen?`,
  short: `»${w}« i nytårstalen`,
  outcomes: ['JA', 'NEJ'],
  start: [p, 1 - p],
  chg,
  seed: w === 'Grønland' ? 100_000 : 50_000,
  volume: w === 'Grønland' ? 1_180_000 : 180_000 + Math.round(p * 300_000),
  traders: w === 'Grønland' ? 4_312 : 600 + Math.round(p * 900),
  closes: '1. jan. 2027',
  rule: `JA, hvis statsministeren siger »${w}« i nytårstalen 1. januar 2027. Bøjede former tæller (fx »${w}s«), men ikke ordet som del af et andet ord. NEJ, når talen er slut.`,
  source: 'DR’s transmission og Statsministeriets manuskript',
  hot: w === 'Grønland',
  tale: { word: w, saidAt },
}));

export const DEFS: MarketDef[] = [
  ...tale,
  {
    id: 'hvid-jul', cat: 'Samfund', q: 'Bliver det hvid jul i Danmark?', short: 'Hvid jul',
    outcomes: ['JA', 'NEJ'], start: [0.14, 0.86], chg: -11, seed: 200_000, volume: 1_840_000, traders: 9_204,
    closes: '24. dec. kl. 17', hot: true,
    rule: 'JA, hvis mindst 90 % af Danmark er dækket af mindst ½ cm sne om eftermiddagen den 24. december 2026, som DMI opgør det.',
    source: 'DMI',
  },
  {
    id: 'kongens-tale', cat: 'Medier', q: 'Hvor lang bliver Kongens nytårstale?', short: 'Kongens taletid',
    outcomes: ['Under 13 min.', '13–15 min.', 'Over 15 min.'], start: [0.31, 0.47, 0.22], chg: -2, seed: 100_000,
    volume: 640_000, traders: 2_877, closes: '31. dec. kl. 18',
    rule: 'Tiden måles fra Kongens første til sidste ord i transmissionen 31. december 2026.',
    source: 'DR’s transmission',
  },
  {
    id: 'regering-27', cat: 'Politik', q: 'Sidder regeringen Frederiksen III stadig ved udgangen af 2027?', short: 'Frederiksen III i 2027',
    outcomes: ['JA', 'NEJ'], start: [0.72, 0.28], chg: 1, seed: 150_000, volume: 2_310_000, traders: 6_120,
    closes: '31. dec. 2027',
    rule: 'JA, hvis Mette Frederiksen 31. december 2027 er statsminister for en regering af S, SF, M og RV.',
    source: 'Statsministeriet',
  },
  {
    id: 'parti-ud', cat: 'Politik', q: 'Forlader et regeringsparti regeringen før 1. juli 2027?', short: 'Parti forlader regeringen',
    outcomes: ['JA', 'NEJ'], start: [0.17, 0.83], chg: 3, seed: 100_000, volume: 870_000, traders: 3_015,
    closes: '1. jul. 2027',
    rule: 'JA, hvis S, SF, M eller RV træder ud af regeringen før 1. juli 2027.',
    source: 'Statsministeriet',
  },
  {
    id: 'groenland-afst', cat: 'Verden', q: 'Holder Grønland folkeafstemning om selvstændighed før 2029?', short: 'Grønlandsk folkeafstemning',
    outcomes: ['JA', 'NEJ'], start: [0.12, 0.88], chg: 1, seed: 150_000, volume: 1_420_000, traders: 4_880,
    closes: '31. dec. 2028',
    rule: 'JA, hvis der afholdes en folkeafstemning i Grønland om selvstændighed før 1. januar 2029.',
    source: 'Naalakkersuisut',
  },
  {
    id: 'dem-2028', cat: 'Verden', q: 'Hvem bliver Demokraternes præsidentkandidat i 2028?', short: 'Demokraternes kandidat 2028',
    outcomes: ['Gavin Newsom', 'Alexandria Ocasio-Cortez', 'Josh Shapiro', 'Pete Buttigieg', 'Andet'],
    start: [0.31, 0.17, 0.12, 0.08, 0.32], chg: 2, seed: 150_000, volume: 4_200_000, traders: 11_430,
    closes: 'aug. 2028',
    rule: 'Den kandidat, Demokraternes landskonvent nominerer til præsidentvalget i 2028.',
    source: 'Democratic National Committee',
  },
  {
    id: 'esc-27', cat: 'Kultur', q: 'Hvem vinder Eurovision 2027 i Burgas?', short: 'Eurovision 2027',
    outcomes: ['Sverige', 'Finland', 'Ukraine', 'Danmark', 'Andet'], start: [0.19, 0.11, 0.1, 0.06, 0.54], chg: 4,
    seed: 100_000, volume: 1_960_000, traders: 7_312, closes: '15. maj 2027', hot: true,
    rule: 'Det land, der vinder finalen i Burgas 15. maj 2027.',
    source: 'EBU',
  },
  {
    id: 'esc-dk', cat: 'Kultur', q: 'Kommer Danmark i finalen ved Eurovision 2027?', short: 'Danmark i ESC-finalen',
    outcomes: ['JA', 'NEJ'], start: [0.58, 0.42], chg: 0, seed: 100_000, volume: 520_000, traders: 2_204,
    closes: '13. maj 2027',
    rule: 'JA, hvis Danmarks bidrag er med i finalen 15. maj 2027.',
    source: 'EBU',
  },
  {
    id: 'last-christmas', cat: 'Kultur', q: 'Er »Last Christmas« nr. 1 på Spotify Danmark juleaften?', short: '»Last Christmas« nr. 1',
    outcomes: ['JA', 'NEJ'], start: [0.41, 0.59], chg: -5, seed: 100_000, volume: 760_000, traders: 3_390,
    closes: '25. dec.',
    rule: 'JA, hvis Wham!s »Last Christmas« er nr. 1 på Spotifys daglige top 50 for Danmark for 24. december 2026.',
    source: 'Spotify Charts',
  },
  {
    id: 'lmarena', cat: 'Tech og AI', q: 'Hvilket firma har den bedste AI-model på LMArena 31. januar?', short: 'AI nr. 1 på LMArena',
    outcomes: ['Google', 'OpenAI', 'Anthropic', 'xAI', 'Andet'], start: [0.38, 0.27, 0.21, 0.08, 0.06], chg: 6,
    seed: 100_000, volume: 2_050_000, traders: 5_640, closes: '31. jan. 2027', hot: true,
    rule: 'Firmaet bag modellen på førstepladsen i LMArenas tekst-rangliste 31. januar 2027 kl. 12.',
    source: 'LMArena',
  },
  {
    id: 'app-store', cat: 'Tech og AI', q: 'Hvilken app er nr. 1 gratis i App Store Danmark nytårsaften?', short: 'Nr. 1 i App Store',
    outcomes: ['ChatGPT', 'MobilePay', 'TV 2 Play', 'DR TV', 'Andet'], start: [0.34, 0.18, 0.14, 0.12, 0.22], chg: -3,
    seed: 100_000, volume: 410_000, traders: 1_870, closes: '31. dec. kl. 23.59',
    rule: 'Førstepladsen på App Stores danske top over gratis apps 31. december 2026 kl. 23.59.',
    source: 'App Store',
  },
  {
    id: 'oscar-navn', cat: 'Samfund', q: 'Er Oscar igen det mest populære drengenavn i 2026?', short: 'Oscar tre år i træk',
    outcomes: ['JA', 'NEJ'], start: [0.61, 0.39], chg: 1, seed: 100_000, volume: 340_000, traders: 1_502,
    closes: 'feb. 2027',
    rule: 'JA, hvis Oscar er nr. 1 blandt drengenavne til nyfødte i 2026. Oscar var nr. 1 i 2024 og 2025.',
    source: 'Danmarks Statistik',
  },
  {
    id: 'pigenavn', cat: 'Samfund', q: 'Hvilket pigenavn bliver nr. 1 blandt nyfødte i 2026?', short: 'Årets pigenavn',
    outcomes: ['Alma', 'Emma', 'Ida', 'Clara', 'Andet'], start: [0.44, 0.21, 0.11, 0.09, 0.15], chg: 2,
    seed: 100_000, volume: 290_000, traders: 1_288, closes: 'feb. 2027',
    rule: 'Nr. 1 blandt pigenavne til nyfødte i 2026. Alma var nr. 1 i 2025, Emma i 2024.',
    source: 'Danmarks Statistik',
  },
];

export const HERO = 'tale-groenland';

export const TRADERS = ['Sofie K.', 'Ahmad R.', 'Ida M.', 'Jonas P.', 'Freja L.', 'Mads H.', 'Nora S.', 'Emil B.', 'Laura T.', 'Malthe J.', 'Yasmin A.', 'Oliver D.', 'Clara V.', 'Rasmus N.'];

export const LEADERS: [string, number, string][] = [
  ['Sofie K.', 91, 'Politik'],
  ['Ahmad R.', 89, 'Tech og AI'],
  ['Ida M.', 88, 'Kultur'],
  ['Jonas P.', 86, 'Verden'],
  ['Freja L.', 83, 'Medier'],
];

export interface Comment { who: string; score: number; holds: string; text: string; ago: string }

export const COMMENTS: Record<string, Comment[]> = {
  'tale-groenland': [
    { who: 'Sofie K.', score: 91, holds: '1.940 JA', text: 'Grønland har fyldt hele året. Det vil kræve et bevidst fravalg at springe det over i talen.', ago: '2 t' },
    { who: 'Jonas P.', score: 86, holds: '620 NEJ', text: 'Talen kan holdes på rigsfællesskabet uden at sige ordet direkte. 64 % er for højt.', ago: '5 t' },
    { who: 'Nora S.', score: 74, holds: '210 JA', text: 'Steg fra 56 til 64 i dag. Nogen ved noget, eller også er det bare flokken.', ago: '6 t' },
  ],
  'hvid-jul': [
    { who: 'Ida M.', score: 88, holds: '2.300 NEJ', text: '90 %-kravet er brutalt. Selv et snedække i Jylland er ikke nok, hvis Sjælland er grønt.', ago: '1 t' },
    { who: 'Rasmus N.', score: 79, holds: '400 JA', text: 'Sneen fra søndag kan blive liggende i Nordjylland. Jeg holder en lille JA som forsikring.', ago: '3 t' },
  ],
  default: [
    { who: 'Ahmad R.', score: 89, holds: '780 JA', text: 'Prisen har ikke fanget den seneste udvikling endnu. Jeg køber mere under 40.', ago: '4 t' },
    { who: 'Freja L.', score: 83, holds: '300 NEJ', text: 'Kig på afgørelsesreglen. Den er strammere, end spørgsmålet lyder.', ago: '9 t' },
  ],
};

export const NEWS: Record<string, { ago: number; text: string }[]> = {
  'tale-groenland': [
    { ago: 20, text: 'Volumen tredoblet på en time' },
    { ago: 30 * 24, text: 'Markedet åbnet' },
  ],
  'hvid-jul': [
    { ago: 18, text: 'Største fald i dag: 11 point på to timer' },
    { ago: 5 * 24, text: 'DMI: sne mulig søndag' },
  ],
};
