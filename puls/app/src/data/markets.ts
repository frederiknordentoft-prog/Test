// Markets name real people and events; every price, volume, trade and comment is simulated.

export type Cat = 'Medier' | 'Politik' | 'Verden' | 'Kultur' | 'Tech og AI' | 'Samfund' | 'Videnskab' | 'Krypto og aktier';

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
  pool?: boolean; // a pool bet: stakes share the pot, no fixed price. Required for bets on prices (krypto, aktier, el).
  auto?: boolean; // settled automatically from a public, machine-readable source
}

type New = Omit<MarketDef, 'outcomes' | 'start' | 'seed'> & { p?: number; outcomes?: string[]; start?: number[]; seed?: number };
const mk = (d: New): MarketDef => ({ outcomes: ['JA', 'NEJ'], start: d.start ?? [d.p!, 1 - d.p!], seed: d.seed ?? 100_000, ...d });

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

  /* Medier: Kongens nytårstale, seertal og det, folk følger på nettet */
  mk({ id: 'kongen-groenland', cat: 'Medier', q: 'Nævner Kongen »Grønland« i nytårstalen?', short: '»Grønland« hos Kongen', p: 0.9, chg: 1, volume: 520_000, traders: 2_410, closes: '31. dec. kl. 18', auto: true,
    rule: 'JA, hvis Kong Frederik siger »Grønland« i nytårstalen 31. december 2026. Bøjede former tæller. Afgøres ud fra talen, som Kongehuset offentliggør den.', source: 'Kongehuset' }),
  mk({ id: 'kongen-ai', cat: 'Medier', q: 'Nævner Kongen »kunstig intelligens« i nytårstalen?', short: '»Kunstig intelligens« hos Kongen', p: 0.5, chg: 4, volume: 410_000, traders: 1_980, closes: '31. dec. kl. 18', auto: true, hot: true,
    rule: 'JA, hvis Kong Frederik siger »kunstig intelligens« i nytårstalen 31. december 2026. »AI« alene tæller ikke.', source: 'Kongehuset' }),
  mk({ id: 'kongen-zelenskyj', cat: 'Medier', q: 'Nævner Kongen Zelenskyj i nytårstalen?', short: 'Zelenskyj hos Kongen', p: 0.64, chg: -2, volume: 360_000, traders: 1_720, closes: '31. dec. kl. 18', auto: true,
    rule: 'JA, hvis Kong Frederik nævner Ukraines præsident ved navn i nytårstalen 31. december 2026.', source: 'Kongehuset' }),
  mk({ id: 'kongen-arktis', cat: 'Medier', q: 'Nævner Kongen »Arktis« i nytårstalen?', short: '»Arktis« hos Kongen', p: 0.41, chg: 2, volume: 190_000, traders: 940, closes: '31. dec. kl. 18', auto: true,
    rule: 'JA, hvis Kong Frederik siger »Arktis« eller »arktisk« i nytårstalen 31. december 2026.', source: 'Kongehuset' }),
  mk({ id: 'kongen-seere', cat: 'Medier', q: 'Hvor mange ser Kongens nytårstale?', short: 'Seere til Kongens tale', outcomes: ['Under 1,8 mio.', '1,8–2,2 mio.', 'Over 2,2 mio.'], start: [0.27, 0.46, 0.27], chg: 1,
    volume: 280_000, traders: 1_330, closes: '31. dec. kl. 18',
    rule: 'Det samlede antal seere på DR1 og TV 2 under talen, som den officielle tv-måling opgør det.', source: 'Officiel tv-måling via DR og TV 2' }),
  mk({ id: 'tale-laengst', cat: 'Medier', q: 'Bliver statsministerens nytårstale længere end Kongens?', short: 'Statsministeren taler længst', p: 0.74, chg: 0, volume: 230_000, traders: 1_060, closes: '31. dec. kl. 18',
    rule: 'Taletid fra første til sidste ord i DR’s transmission af Kongens tale 31. december og statsministerens tale 1. januar.', source: 'DR’s transmissioner' }),
  mk({ id: 'julekalender', cat: 'Medier', q: 'Ser over 900.000 i snit DR’s julekalender?', short: 'Julekalenderen over 900.000', p: 0.46, chg: -3, volume: 150_000, traders: 820, closes: '24. dec.',
    rule: 'JA, hvis DR opgør det gennemsnitlige antal seere på DR1 til årets 24 afsnit til over 900.000. Streaming tæller ikke med.', source: 'DR' }),
  mk({ id: 'podcast-dr', cat: 'Medier', q: 'Er nr. 1 på Apple Podcasts i Danmark en DR-podcast nytårsaften?', short: 'DR nr. 1 på Apple Podcasts', p: 0.52, chg: 1, volume: 120_000, traders: 610, closes: '31. dec. kl. 23.59', auto: true,
    rule: 'JA, hvis nr. 1 på Apple Podcasts’ danske top 100 er udgivet af DR 31. december 2026 kl. 23.59.', source: 'Apple Podcasts' }),
  mk({ id: 'mrbeast', cat: 'Medier', q: 'Når MrBeast 500 mio. abonnenter på YouTube før 1. juli 2027?', short: 'MrBeast 500 mio.', p: 0.38, chg: 2, volume: 690_000, traders: 3_240, closes: '1. jul. 2027', auto: true,
    rule: 'JA, hvis kanalen MrBeast viser mindst 500 mio. abonnenter på YouTube før 1. juli 2027.', source: 'YouTube' }),
  mk({ id: 'wiki-groenland', cat: 'Medier', q: 'Er »Grønland« blandt de 10 mest læste artikler på dansk Wikipedia i januar?', short: '»Grønland« i Wikipedias top 10', p: 0.33, chg: 5, volume: 140_000, traders: 700, closes: '31. jan. 2027', auto: true,
    rule: 'JA, hvis artiklen »Grønland« er blandt de 10 mest viste på da.wikipedia.org i januar 2027. Forsiden og specialsider tæller ikke.', source: 'Wikimedias sidevisninger' }),

  /* Politik */
  mk({ id: 'rokade', cat: 'Politik', q: 'Laver statsministeren en ministerrokade før 1. juli 2027?', short: 'Ministerrokade', p: 0.34, chg: 2, volume: 480_000, traders: 2_050, closes: '1. jul. 2027', auto: true,
    rule: 'JA, hvis mindst én minister udskiftes eller får nyt ministerområde før 1. juli 2027, som Statsministeriet meddeler det.', source: 'Statsministeriet' }),
  mk({ id: 'partiskift', cat: 'Politik', q: 'Skifter et folketingsmedlem parti før 1. juli 2027?', short: 'Partiskift i Folketinget', p: 0.58, chg: 1, volume: 310_000, traders: 1_480, closes: '1. jul. 2027', auto: true,
    rule: 'JA, hvis et medlem af Folketinget melder sig ud af sit parti eller skifter parti før 1. juli 2027, som Folketingets medlemsliste viser det.', source: 'Folketingets åbne data' }),
  mk({ id: 'borgerforslag', cat: 'Politik', q: 'Når et nyt borgerforslag 50.000 støtter i januar?', short: 'Borgerforslag når 50.000', p: 0.36, chg: -1, volume: 160_000, traders: 780, closes: '31. jan. 2027', auto: true,
    rule: 'JA, hvis et borgerforslag, der er oprettet i januar 2027, får 50.000 støtteerklæringer på borgerforslag.dk inden 1. februar 2027.', source: 'Borgerforslag.dk' }),
  mk({ id: 'bededag', cat: 'Politik', q: 'Bliver store bededag helligdag igen før 2028?', short: 'Store bededag tilbage', p: 0.07, chg: 0, volume: 260_000, traders: 1_900, closes: '31. dec. 2027',
    rule: 'JA, hvis Folketinget før 1. januar 2028 vedtager en lov, der gør store bededag til helligdag igen.', source: 'Folketinget' }),
  mk({ id: 'maalinger', cat: 'Politik', q: 'Er Socialdemokratiet største parti i alle januars målinger?', short: 'S størst i alle målinger', p: 0.62, chg: -2, volume: 340_000, traders: 1_610, closes: '31. jan. 2027',
    rule: 'JA, hvis Socialdemokratiet står størst i hver måling fra Voxmeter, Epinion, Megafon og Verian, der offentliggøres i januar 2027.', source: 'Voxmeter, Epinion, Megafon og Verian' }),

  /* Verden */
  mk({ id: 'trump-gl', cat: 'Verden', q: 'Besøger Donald Trump Grønland før 2028?', short: 'Trump i Grønland', p: 0.11, chg: 1, volume: 1_350_000, traders: 5_210, closes: '31. dec. 2027', hot: true,
    rule: 'JA, hvis Donald Trump som præsident sætter fod i Grønland før 1. januar 2028.', source: 'Det Hvide Hus og Naalakkersuisut' }),
  mk({ id: 'fr-valg', cat: 'Verden', q: 'Hvem vinder det franske præsidentvalg i 2027?', short: 'Frankrigs præsident 2027',
    outcomes: ['Jordan Bardella', 'Édouard Philippe', 'Marine Le Pen', 'Jean-Luc Mélenchon', 'Andet'], start: [0.36, 0.2, 0.07, 0.05, 0.32], chg: 1, seed: 150_000,
    volume: 2_650_000, traders: 8_020, closes: 'maj 2027',
    rule: 'Den kandidat, der vinder anden valgrunde, som Frankrigs forfatningsråd bekendtgør det.', source: 'Conseil constitutionnel' }),
  mk({ id: 'uk-valg', cat: 'Verden', q: 'Udskriver Storbritannien parlamentsvalg før 2028?', short: 'Britisk valg før 2028', p: 0.13, chg: 0, volume: 420_000, traders: 1_740, closes: '31. dec. 2027',
    rule: 'JA, hvis der før 1. januar 2028 udskrives et valg til det britiske Underhus.', source: 'UK Parliament' }),
  mk({ id: 'nobel-org', cat: 'Verden', q: 'Går Nobels fredspris 2027 til en organisation?', short: 'Fredsprisen til en organisation', p: 0.31, chg: 0, volume: 210_000, traders: 990, closes: 'okt. 2027', auto: true,
    rule: 'JA, hvis Den Norske Nobelkomité tildeler fredsprisen for 2027 til en eller flere organisationer og ingen enkeltpersoner.', source: 'Nobelprize.org' }),

  /* Kultur */
  mk({ id: 'mgp-kvinde', cat: 'Kultur', q: 'Vinder en kvindelig solist Dansk Melodi Grand Prix 2027?', short: 'Kvinde vinder MGP', p: 0.42, chg: 1, volume: 330_000, traders: 1_660, closes: 'feb. 2027',
    rule: 'JA, hvis vinderen af Dansk Melodi Grand Prix 2027 er en kvinde, der optræder alene. Grupper og duoer tæller som NEJ.', source: 'DR' }),
  mk({ id: 'oscar-dk', cat: 'Kultur', q: 'Bliver Danmarks Oscar-bidrag nomineret?', short: 'Dansk Oscar-nominering', p: 0.28, chg: 3, volume: 370_000, traders: 1_820, closes: 'jan. 2027', auto: true,
    rule: 'JA, hvis filmen, Danmark har indsendt til Oscar 2027, er blandt de fem nominerede for bedste internationale film, når nomineringerne offentliggøres.', source: 'Academy of Motion Picture Arts and Sciences' }),
  mk({ id: 'hitlisten-jul', cat: 'Kultur', q: 'Er en julesang nr. 1 på Hitlisten i uge 52?', short: 'Julesang nr. 1 i uge 52', p: 0.66, chg: 2, volume: 240_000, traders: 1_150, closes: '18. dec.', auto: true,
    rule: 'JA, hvis nr. 1 på Hitlistens single-liste for uge 52 er en julesang. Handlen lukker, før tælleugen begynder.', source: 'Hitlisten (IFPI Danmark)' }),
  mk({ id: 'roskilde', cat: 'Kultur', q: 'Bliver Roskilde Festival 2027 udsolgt før 1. april?', short: 'Roskilde udsolgt før april', p: 0.37, chg: -1, volume: 290_000, traders: 1_470, closes: '1. apr. 2027',
    rule: 'JA, hvis Roskilde Festival melder udsolgt af partoutbilletter til 2027 før 1. april 2027.', source: 'Roskilde Festival' }),
  mk({ id: 'netflix-dk', cat: 'Kultur', q: 'Er en dansk serie nr. 1 på Netflix i Danmark i årets første uge?', short: 'Dansk serie nr. 1 på Netflix', p: 0.21, chg: 0, volume: 180_000, traders: 900, closes: '4. jan. 2027', auto: true,
    rule: 'JA, hvis nr. 1 på Netflix’ danske top 10 for serier i ugen 4.–10. januar 2027 er en dansk produktion. Handlen lukker, når ugen begynder.', source: 'Netflix Top 10' }),

  /* Tech og AI */
  mk({ id: 'lmarena-kina', cat: 'Tech og AI', q: 'Topper en kinesisk AI-model LMArena før 1. juli 2027?', short: 'Kinesisk AI nr. 1', p: 0.14, chg: 2, volume: 880_000, traders: 3_370, closes: '1. jul. 2027', auto: true,
    rule: 'JA, hvis en model fra et kinesisk firma alene står øverst i LMArenas tekst-rangliste ved en af de daglige aflæsninger kl. 12 før 1. juli 2027.', source: 'LMArena' }),
  mk({ id: 'lmarena-open', cat: 'Tech og AI', q: 'Er den bedste åbne AI-model kinesisk 31. januar?', short: 'Bedste åbne model kinesisk', p: 0.78, chg: 1, volume: 260_000, traders: 1_120, closes: '31. jan. 2027', auto: true,
    rule: 'JA, hvis den højest placerede model med åbne vægte i LMArenas tekst-rangliste 31. januar 2027 kl. 12 er fra et kinesisk firma.', source: 'LMArena' }),
  mk({ id: 'steam', cat: 'Tech og AI', q: 'Slår Steam rekorden for samtidige brugere før 1. april?', short: 'Steam-rekord før april', p: 0.55, chg: 3, volume: 310_000, traders: 1_590, closes: '1. apr. 2027', auto: true,
    rule: 'JA, hvis Steams officielle statistik viser flere samtidige brugere end den hidtidige rekord på et tidspunkt før 1. april 2027.', source: 'Steam' }),
  mk({ id: 'optimus', cat: 'Tech og AI', q: 'Leverer Tesla Optimus-robotter til kunder før 2028?', short: 'Optimus hos kunder', p: 0.22, chg: -1, volume: 540_000, traders: 2_210, closes: '31. dec. 2027',
    rule: 'JA, hvis Tesla officielt oplyser, at humanoide Optimus-robotter er leveret til mindst én kunde uden for Tesla før 1. januar 2028.', source: 'Tesla' }),

  /* Samfund */
  mk({ id: 'dsb', cat: 'Samfund', q: 'Kører over 90 % af DSB’s tog til tiden i januar?', short: 'DSB over 90 % til tiden', p: 0.41, chg: -2, volume: 170_000, traders: 960, closes: '31. dec. kl. 23.59', auto: true,
    rule: 'JA, hvis DSB’s opgjorte kundepunktlighed for fjern- og regionaltog i januar 2027 er over 90,0 %. Handlen lukker, før måneden begynder.', source: 'DSB' }),
  mk({ id: 'lufthavn', cat: 'Samfund', q: 'Får Københavns Lufthavn flere passagerer i januar end sidste år?', short: 'Flere fly-passagerer i januar', p: 0.71, chg: 0, volume: 110_000, traders: 540, closes: '31. dec. kl. 23.59', auto: true,
    rule: 'JA, hvis Københavns Lufthavn opgør antallet af passagerer i januar 2027 højere end i januar 2026.', source: 'Københavns Lufthavn' }),
  mk({ id: 'storebaelt', cat: 'Samfund', q: 'Kører flere biler over Storebælt i januar end sidste år?', short: 'Mere trafik over Storebælt', p: 0.63, chg: 1, volume: 90_000, traders: 480, closes: '31. dec. kl. 23.59', auto: true,
    rule: 'JA, hvis Sund & Bælt opgør antallet af personbiler over Storebæltsbroen i januar 2027 højere end i januar 2026.', source: 'Sund & Bælt' }),
  mk({ id: 'foedsler', cat: 'Samfund', q: 'Fødes der flere børn i 1. kvartal 2027 end året før?', short: 'Flere fødsler i 1. kvartal', p: 0.49, chg: 0, volume: 130_000, traders: 650, closes: '31. dec. kl. 23.59', auto: true,
    rule: 'JA, hvis Danmarks Statistik opgør antallet af levendefødte i 1. kvartal 2027 højere end i 1. kvartal 2026.', source: 'Danmarks Statistik' }),
  mk({ id: 'femern', cat: 'Samfund', q: 'Åbner Femern-tunnelen før 2030?', short: 'Femern åbner før 2030', p: 0.18, chg: -1, volume: 250_000, traders: 1_270, closes: '31. dec. 2029',
    rule: 'JA, hvis tunnelen under Femern Bælt åbner for almindelig trafik før 1. januar 2030.', source: 'Femern A/S' }),
  mk({ id: 'tivoli', cat: 'Samfund', q: 'Får Tivolis julesæson flere gæster end sidste år?', short: 'Rekordjul i Tivoli', p: 0.55, chg: 1, volume: 100_000, traders: 520, closes: '24. dec.',
    rule: 'JA, hvis Tivoli opgør gæstetallet for julesæsonen 2026 højere end for julesæsonen 2025.', source: 'Tivoli' }),
  mk({ id: 'frost-nytaar', cat: 'Samfund', q: 'Er det frost i København ved midnat nytårsaften?', short: 'Frost ved midnat', p: 0.3, chg: 4, volume: 210_000, traders: 1_180, closes: '31. dec. kl. 12', auto: true,
    rule: 'JA, hvis DMI måler under 0,0 °C i København kl. 24 nytårsaften. Handlen lukker kl. 12.', source: 'DMI' }),
  mk({ id: 'storm', cat: 'Samfund', q: 'Navngiver DMI en storm i januar?', short: 'Navngiven storm i januar', p: 0.42, chg: 2, volume: 160_000, traders: 830, closes: '1. jan. 2027', auto: true,
    rule: 'JA, hvis DMI navngiver en storm, der rammer Danmark, i januar 2027.', source: 'DMI' }),

  /* Videnskab: rummet, klimadata og priser */
  mk({ id: 'varmere-2027', cat: 'Videnskab', q: 'Bliver 2027 varmere end 2026 på kloden?', short: '2027 varmere end 2026', p: 0.56, chg: 1, volume: 380_000, traders: 1_590, closes: '31. dec. 2026', auto: true,
    rule: 'JA, hvis Copernicus opgør den globale gennemsnitstemperatur for 2027 højere end for 2026. Handlen lukker, før året begynder.', source: 'Copernicus (C3S)' }),
  mk({ id: 'havis', cat: 'Videnskab', q: 'Bliver vinterens havis i Arktis den mindste, der er målt?', short: 'Rekordlav havis i Arktis', p: 0.28, chg: 3, volume: 190_000, traders: 870, closes: '1. mar. 2027', auto: true,
    rule: 'JA, hvis NSIDC opgør vinterens største udbredelse af havis i Arktis i 2027 som den laveste, siden satellitmålingerne begyndte.', source: 'NSIDC' }),
  mk({ id: 'maane', cat: 'Videnskab', q: 'Lander mennesker på Månen før 2029?', short: 'Mennesker på Månen før 2029', p: 0.15, chg: -1, volume: 720_000, traders: 3_050, closes: '31. dec. 2028',
    rule: 'JA, hvis astronauter fra et hvilket som helst land lander på Månens overflade før 1. januar 2029.', source: 'NASA og CNSA' }),
  mk({ id: 'mogensen', cat: 'Videnskab', q: 'Kommer Andreas Mogensen i rummet igen før 2030?', short: 'Mogensen i rummet igen', p: 0.14, chg: 0, volume: 140_000, traders: 760, closes: '31. dec. 2029',
    rule: 'JA, hvis Andreas Mogensen bliver opsendt i rummet før 1. januar 2030.', source: 'ESA' }),
  mk({ id: 'exoplaneter', cat: 'Videnskab', q: 'Runder NASA 7.000 bekræftede exoplaneter før 2028?', short: '7.000 exoplaneter', p: 0.3, chg: 0, volume: 120_000, traders: 610, closes: '31. dec. 2027', auto: true,
    rule: 'JA, hvis NASA Exoplanet Archive viser mindst 7.000 bekræftede exoplaneter før 1. januar 2028.', source: 'NASA Exoplanet Archive' }),
  mk({ id: 'nobel-dansker', cat: 'Videnskab', q: 'Får en dansker en Nobelpris i 2027?', short: 'Dansk Nobelpris 2027', p: 0.06, chg: 0, volume: 210_000, traders: 1_090, closes: 'okt. 2027', auto: true,
    rule: 'JA, hvis en dansk statsborger tildeles en af Nobelpriserne for 2027.', source: 'Nobelprize.org' }),
  mk({ id: 'co2', cat: 'Videnskab', q: 'Topper CO₂ over 435 ppm på Mauna Loa i maj?', short: 'CO₂ over 435 ppm', p: 0.6, chg: 1, volume: 90_000, traders: 450, closes: '30. apr. 2027', auto: true,
    rule: 'JA, hvis NOAA’s månedsgennemsnit for CO₂ på Mauna Loa i maj 2027 er over 435,0 ppm. Handlen lukker, før måneden begynder.', source: 'NOAA' }),

  /* Krypto og aktier: kurser kun som puljer, alt andet som begivenheder */
  mk({ id: 'btc-eth', cat: 'Krypto og aktier', q: 'Stiger bitcoin mere end ether i januar?', short: 'Bitcoin mod ether i januar', p: 0.48, chg: -2, volume: 1_240_000, traders: 4_720, closes: '31. dec. kl. 23.59', pool: true, auto: true, hot: true,
    rule: 'Pulje. JA, hvis bitcoins kursudvikling i procent fra 1. januar kl. 00 til 31. januar 2027 kl. 23.59 (UTC) er større end ethers. Puljen lukker, før perioden begynder.', source: 'CoinGecko' }),
  mk({ id: 'krypto-top', cat: 'Krypto og aktier', q: 'Hvilken af de fire stiger mest i januar?', short: 'Månedens krypto-vinder', outcomes: ['Bitcoin', 'Ether', 'Solana', 'XRP'], start: [0.25, 0.23, 0.29, 0.23], chg: 2,
    volume: 960_000, traders: 3_880, closes: '31. dec. kl. 23.59', pool: true, auto: true,
    rule: 'Pulje. Den af de fire, hvis kurs stiger mest i procent fra 1. januar kl. 00 til 31. januar 2027 kl. 23.59 (UTC). Puljen lukker, før perioden begynder.', source: 'CoinGecko' }),
  mk({ id: 'btc-jan', cat: 'Krypto og aktier', q: 'Slutter bitcoin januar højere, end den startede?', short: 'Bitcoin op i januar', p: 0.54, chg: 1, volume: 820_000, traders: 3_510, closes: '31. dec. kl. 23.59', pool: true, auto: true,
    rule: 'Pulje. JA, hvis bitcoins kurs 31. januar 2027 kl. 23.59 er højere end 1. januar kl. 00 (UTC). Puljen lukker, før perioden begynder.', source: 'CoinGecko' }),
  mk({ id: 'novo-maersk', cat: 'Krypto og aktier', q: 'Stiger Novo Nordisk mere end Mærsk i 1. kvartal?', short: 'Novo mod Mærsk', p: 0.47, chg: -1, volume: 690_000, traders: 2_940, closes: '30. dec. kl. 17', pool: true, auto: true,
    rule: 'Pulje. JA, hvis Novo Nordisk B stiger mere i procent end A.P. Møller-Mærsk B fra lukkekursen på årets sidste handelsdag til lukkekursen 31. marts 2027.', source: 'Nasdaq Copenhagen' }),
  mk({ id: 'c25-bedst', cat: 'Krypto og aktier', q: 'Hvilken C25-aktie stiger mest i 1. kvartal?', short: 'Kvartalets C25-vinder', outcomes: ['Ørsted', 'Novo Nordisk', 'Mærsk', 'DSV', 'Andet'], start: [0.14, 0.12, 0.1, 0.09, 0.55], chg: 1,
    volume: 540_000, traders: 2_310, closes: '30. dec. kl. 17', pool: true, auto: true,
    rule: 'Pulje. Den C25-aktie, der stiger mest i procent fra lukkekursen på årets sidste handelsdag til lukkekursen 31. marts 2027. »Andet« dækker de øvrige aktier i indekset.', source: 'Nasdaq Copenhagen' }),
  mk({ id: 'digital-euro', cat: 'Krypto og aktier', q: 'Udsteder ECB den digitale euro før 2030?', short: 'Digital euro før 2030', p: 0.32, chg: 0, volume: 300_000, traders: 1_240, closes: '31. dec. 2029',
    rule: 'JA, hvis Den Europæiske Centralbank sætter den digitale euro i omløb for borgere før 1. januar 2030.', source: 'Den Europæiske Centralbank' }),
  mk({ id: 'btc-lov', cat: 'Krypto og aktier', q: 'Vedtager USA en lov om en statslig bitcoinreserve før 2029?', short: 'Bitcoinreserve ved lov', p: 0.14, chg: 1, volume: 610_000, traders: 2_480, closes: '31. dec. 2028', auto: true,
    rule: 'JA, hvis Kongressen vedtager, og præsidenten underskriver, en lov, der opretter en statslig bitcoinreserve før 1. januar 2029. En præsidentiel ordre tæller ikke.', source: 'Congress.gov' }),
  mk({ id: 'halvering', cat: 'Krypto og aktier', q: 'Sker den næste bitcoin-halvering før 15. april 2028?', short: 'Halvering før 15. april 2028', p: 0.52, chg: 0, volume: 230_000, traders: 980, closes: '1. jan. 2028', auto: true,
    rule: 'JA, hvis blok 1.050.000 bliver udvundet før 15. april 2028 kl. 00 (UTC), som blokkæden viser det.', source: 'Bitcoins blokkæde' }),
  mk({ id: 'dk-bank-krypto', cat: 'Krypto og aktier', q: 'Kan man købe bitcoin i en af de tre største danske banker før 2028?', short: 'Bitcoin i storbankerne', p: 0.2, chg: 1, volume: 190_000, traders: 870, closes: '31. dec. 2027',
    rule: 'JA, hvis Danske Bank, Nordea eller Jyske Bank før 1. januar 2028 lader private kunder i Danmark købe bitcoin direkte i bankens app. Fonde og ETP’er tæller ikke.', source: 'Bankernes egne meddelelser' }),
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

/** Weather, climate and inflation at a fixed price: MiFID II annex I C(10) names derivatives on climatic variables and official economic statistics. Allowed in practice (Danske Spil offers white Christmas), but they need a legal opinion. Ids of markets and series. */
export const AMBER = new Set(['hvid-jul', 'frost-nytaar', 'storm', 'varmere-2027', 'havis', 'co2', 'vejr', 'vind', 'inflation']);
