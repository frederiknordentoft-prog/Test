// The questions name real people and events. Every price, volume, trade and trader is simulated.

export type Topic =
  'Medier' | 'Politik' | 'Verden' | 'Kultur' | 'Tech og AI' | 'Samfund' | 'Videnskab' | 'Krypto og aktier';

export interface Info {
  id: string;
  topic: Topic;
  q: string;
  short: string;
  p: number | Record<string, number>; // chance of JA, or of each named outcome
  day?: number; // change in the first outcome over the last 24 h, in points
  volume: number; // kr
  traders: number;
  closes: string; // local time, or only the month when the day is not set
  rule: string;
  source: string;
  event?: string; // questions that move together share an event; a combo takes one of them
  pool?: boolean; // asset prices may only be offered as pool bets
  clarify?: boolean; // weather and climate at a fixed price may count as derivatives (MiFID II, annex I, C 10)
  auto?: boolean; // the source can be read by a machine
  serie?: string; // the round belongs to a fixed series
  hot?: boolean;
}

// prettier-ignore
const BY_TOPIC: Record<Topic, Omit<Info, 'topic'>[]> = {
  Medier: [
    {
      id: 'kongens-tale', q: 'Hvor lang bliver Kongens nytårstale?', short: 'Kongens taletid',
      p: { 'Under 13 min.': 0.31, '13–15 min.': 0.47, 'Over 15 min.': 0.22 }, day: -2, volume: 640_000, traders: 2_877, closes: '2026-12-31T18:00', event: 'kongen',
      rule: 'Tiden måles fra Kongens første til sidste ord i transmissionen 31. december 2026.',
      source: 'DR’s transmission',
    },
    {
      id: 'kongen-groenland', q: 'Nævner Kongen »Grønland« i nytårstalen?', short: '»Grønland« hos Kongen',
      p: 0.9, day: 1, volume: 520_000, traders: 2_410, closes: '2026-12-31T18:00', event: 'kongen', auto: true,
      rule: 'JA, hvis Kong Frederik siger »Grønland« i nytårstalen 31. december 2026. Bøjede former tæller. Afgøres ud fra talen, som Kongehuset offentliggør den.',
      source: 'Kongehuset',
    },
    {
      id: 'kongen-ai', q: 'Nævner Kongen »kunstig intelligens« i nytårstalen?', short: '»Kunstig intelligens« hos Kongen',
      p: 0.5, day: 4, volume: 410_000, traders: 1_980, closes: '2026-12-31T18:00', event: 'kongen', auto: true, hot: true,
      rule: 'JA, hvis Kong Frederik siger »kunstig intelligens« i nytårstalen 31. december 2026. »AI« alene tæller ikke.',
      source: 'Kongehuset',
    },
    {
      id: 'kongen-zelenskyj', q: 'Nævner Kongen Zelenskyj i nytårstalen?', short: 'Zelenskyj hos Kongen',
      p: 0.64, day: -2, volume: 360_000, traders: 1_720, closes: '2026-12-31T18:00', event: 'kongen', auto: true,
      rule: 'JA, hvis Kong Frederik nævner Ukraines præsident ved navn i nytårstalen 31. december 2026.',
      source: 'Kongehuset',
    },
    {
      id: 'kongen-arktis', q: 'Nævner Kongen »Arktis« i nytårstalen?', short: '»Arktis« hos Kongen',
      p: 0.41, day: 2, volume: 190_000, traders: 940, closes: '2026-12-31T18:00', event: 'kongen', auto: true,
      rule: 'JA, hvis Kong Frederik siger »Arktis« eller »arktisk« i nytårstalen 31. december 2026.',
      source: 'Kongehuset',
    },
    {
      id: 'kongen-seere', q: 'Hvor mange ser Kongens nytårstale?', short: 'Seere til Kongens tale',
      p: { 'Under 1,8 mio.': 0.27, '1,8–2,2 mio.': 0.46, 'Over 2,2 mio.': 0.27 }, day: 1, volume: 280_000, traders: 1_330, closes: '2026-12-31T18:00', event: 'kongen',
      rule: 'Det samlede antal seere på DR1 og TV 2 under talen, som den officielle tv-måling opgør det.',
      source: 'Officiel tv-måling via DR og TV 2',
    },
    {
      id: 'tale-laengst', q: 'Bliver statsministerens nytårstale længere end Kongens?', short: 'Statsministeren taler længst',
      p: 0.74, day: 0, volume: 230_000, traders: 1_060, closes: '2026-12-31T18:00', event: 'kongen',
      rule: 'Taletid fra første til sidste ord i DR’s transmission af Kongens tale 31. december og statsministerens tale 1. januar.',
      source: 'DR’s transmissioner',
    },
    {
      id: 'julekalender', q: 'Ser over 900.000 i snit DR’s julekalender?', short: 'Julekalenderen over 900.000',
      p: 0.46, day: -3, volume: 150_000, traders: 820, closes: '2026-12-24',
      rule: 'JA, hvis DR opgør det gennemsnitlige antal seere på DR1 til årets 24 afsnit til over 900.000. Streaming tæller ikke med.',
      source: 'DR',
    },
    {
      id: 'podcast-dr', q: 'Er nr. 1 på Apple Podcasts i Danmark en DR-podcast nytårsaften?', short: 'DR nr. 1 på Apple Podcasts',
      p: 0.52, day: 1, volume: 120_000, traders: 610, closes: '2026-12-31T23:59', auto: true,
      rule: 'JA, hvis nr. 1 på Apple Podcasts’ danske top 100 er udgivet af DR 31. december 2026 kl. 23.59.',
      source: 'Apple Podcasts',
    },
    {
      id: 'mrbeast', q: 'Når MrBeast 500 mio. abonnenter på YouTube før 1. juli 2027?', short: 'MrBeast 500 mio.',
      p: 0.38, day: 2, volume: 690_000, traders: 3_240, closes: '2027-07-01', auto: true,
      rule: 'JA, hvis kanalen MrBeast viser mindst 500 mio. abonnenter på YouTube før 1. juli 2027.',
      source: 'YouTube',
    },
    {
      id: 'wiki-groenland', q: 'Er »Grønland« blandt de 10 mest læste artikler på dansk Wikipedia i januar?', short: '»Grønland« i Wikipedias top 10',
      p: 0.33, day: 5, volume: 140_000, traders: 700, closes: '2027-01-31', event: 'grønland', auto: true,
      rule: 'JA, hvis artiklen »Grønland« er blandt de 10 mest viste på da.wikipedia.org i januar 2027. Forsiden og specialsider tæller ikke.',
      source: 'Wikimedias sidevisninger',
    },
  ],
  Politik: [
    {
      id: 'regering-27', q: 'Sidder regeringen Frederiksen III stadig ved udgangen af 2027?', short: 'Frederiksen III i 2027',
      p: 0.72, day: 1, volume: 2_310_000, traders: 6_120, closes: '2027-12-31', event: 'regering',
      rule: 'JA, hvis Mette Frederiksen 31. december 2027 er statsminister for en regering af S, SF, M og RV.',
      source: 'Statsministeriet',
    },
    {
      id: 'parti-ud', q: 'Forlader et regeringsparti regeringen før 1. juli 2027?', short: 'Parti forlader regeringen',
      p: 0.17, day: 3, volume: 870_000, traders: 3_015, closes: '2027-07-01', event: 'regering',
      rule: 'JA, hvis S, SF, M eller RV træder ud af regeringen før 1. juli 2027.',
      source: 'Statsministeriet',
    },
    {
      id: 'rokade', q: 'Laver statsministeren en ministerrokade før 1. juli 2027?', short: 'Ministerrokade',
      p: 0.34, day: 2, volume: 480_000, traders: 2_050, closes: '2027-07-01', event: 'regering', auto: true,
      rule: 'JA, hvis mindst én minister udskiftes eller får nyt ministerområde før 1. juli 2027, som Statsministeriet meddeler det.',
      source: 'Statsministeriet',
    },
    {
      id: 'partiskift', q: 'Skifter et folketingsmedlem parti før 1. juli 2027?', short: 'Partiskift i Folketinget',
      p: 0.58, day: 1, volume: 310_000, traders: 1_480, closes: '2027-07-01', event: 'regering', auto: true,
      rule: 'JA, hvis et medlem af Folketinget melder sig ud af sit parti eller skifter parti før 1. juli 2027, som Folketingets medlemsliste viser det.',
      source: 'Folketingets åbne data',
    },
    {
      id: 'borgerforslag', q: 'Når et nyt borgerforslag 50.000 støtter i januar?', short: 'Borgerforslag når 50.000',
      p: 0.36, day: -1, volume: 160_000, traders: 780, closes: '2027-01-31', auto: true,
      rule: 'JA, hvis et borgerforslag, der er oprettet i januar 2027, får 50.000 støtteerklæringer på borgerforslag.dk inden 1. februar 2027.',
      source: 'Borgerforslag.dk',
    },
    {
      id: 'bededag', q: 'Bliver store bededag helligdag igen før 2028?', short: 'Store bededag tilbage',
      p: 0.07, day: 0, volume: 260_000, traders: 1_900, closes: '2027-12-31',
      rule: 'JA, hvis Folketinget før 1. januar 2028 vedtager en lov, der gør store bededag til helligdag igen.',
      source: 'Folketinget',
    },
    {
      id: 'maalinger', q: 'Er Socialdemokratiet største parti i alle januars målinger?', short: 'S størst i alle målinger',
      p: 0.62, day: -2, volume: 340_000, traders: 1_610, closes: '2027-01-31',
      rule: 'JA, hvis Socialdemokratiet står størst i hver måling fra Voxmeter, Epinion, Megafon og Verian, der offentliggøres i januar 2027.',
      source: 'Voxmeter, Epinion, Megafon og Verian',
    },
  ],
  Verden: [
    {
      id: 'groenland-afst', q: 'Holder Grønland folkeafstemning om selvstændighed før 2029?', short: 'Grønlandsk folkeafstemning',
      p: 0.12, day: 1, volume: 1_420_000, traders: 4_880, closes: '2028-12-31', event: 'grønland',
      rule: 'JA, hvis der afholdes en folkeafstemning i Grønland om selvstændighed før 1. januar 2029.',
      source: 'Naalakkersuisut',
    },
    {
      id: 'dem-2028', q: 'Hvem bliver Demokraternes præsidentkandidat i 2028?', short: 'Demokraternes kandidat 2028',
      p: { 'Gavin Newsom': 0.31, 'Alexandria Ocasio-Cortez': 0.17, 'Josh Shapiro': 0.12, 'Pete Buttigieg': 0.08, Andet: 0.32 }, day: 2, volume: 4_200_000, traders: 11_430, closes: '2028-08',
      rule: 'Den kandidat, Demokraternes landskonvent nominerer til præsidentvalget i 2028.',
      source: 'Democratic National Committee',
    },
    {
      id: 'trump-gl', q: 'Besøger Donald Trump Grønland før 2028?', short: 'Trump i Grønland',
      p: 0.11, day: 1, volume: 1_350_000, traders: 5_210, closes: '2027-12-31', event: 'grønland', hot: true,
      rule: 'JA, hvis Donald Trump som præsident sætter fod i Grønland før 1. januar 2028.',
      source: 'Det Hvide Hus og Naalakkersuisut',
    },
    {
      id: 'fr-valg', q: 'Hvem vinder det franske præsidentvalg i 2027?', short: 'Frankrigs præsident 2027',
      p: { 'Jordan Bardella': 0.36, 'Édouard Philippe': 0.2, 'Marine Le Pen': 0.07, 'Jean-Luc Mélenchon': 0.05, Andet: 0.32 }, day: 1, volume: 2_650_000, traders: 8_020, closes: '2027-05',
      rule: 'Den kandidat, der vinder anden valgrunde, som Frankrigs forfatningsråd bekendtgør det.',
      source: 'Conseil constitutionnel',
    },
    {
      id: 'uk-valg', q: 'Udskriver Storbritannien parlamentsvalg før 2028?', short: 'Britisk valg før 2028',
      p: 0.13, day: 0, volume: 420_000, traders: 1_740, closes: '2027-12-31',
      rule: 'JA, hvis der før 1. januar 2028 udskrives et valg til det britiske Underhus.',
      source: 'UK Parliament',
    },
    {
      id: 'nobel-org', q: 'Går Nobels fredspris 2027 til en organisation?', short: 'Fredsprisen til en organisation',
      p: 0.31, day: 0, volume: 210_000, traders: 990, closes: '2027-10', event: 'nobel', auto: true,
      rule: 'JA, hvis Den Norske Nobelkomité tildeler fredsprisen for 2027 til en eller flere organisationer og ingen enkeltpersoner.',
      source: 'Nobelprize.org',
    },
  ],
  Kultur: [
    {
      id: 'esc-27', q: 'Hvem vinder Eurovision 2027 i Burgas?', short: 'Eurovision 2027',
      p: { Sverige: 0.19, Finland: 0.11, Ukraine: 0.1, Danmark: 0.06, Andet: 0.54 }, day: 4, volume: 1_960_000, traders: 7_312, closes: '2027-05-15', event: 'eurovision', hot: true,
      rule: 'Det land, der vinder finalen i Burgas 15. maj 2027.',
      source: 'EBU',
    },
    {
      id: 'esc-dk', q: 'Kommer Danmark i finalen ved Eurovision 2027?', short: 'Danmark i ESC-finalen',
      p: 0.58, day: 0, volume: 520_000, traders: 2_204, closes: '2027-05-13', event: 'eurovision',
      rule: 'JA, hvis Danmarks bidrag er med i finalen 15. maj 2027.',
      source: 'EBU',
    },
    {
      id: 'last-christmas', q: 'Er »Last Christmas« nr. 1 på Spotify Danmark juleaften?', short: '»Last Christmas« nr. 1',
      p: 0.41, day: -5, volume: 760_000, traders: 3_390, closes: '2026-12-25',
      rule: 'JA, hvis Wham!s »Last Christmas« er nr. 1 på Spotifys daglige top 50 for Danmark for 24. december 2026.',
      source: 'Spotify Charts',
    },
    {
      id: 'mgp-kvinde', q: 'Vinder en kvindelig solist Dansk Melodi Grand Prix 2027?', short: 'Kvinde vinder MGP',
      p: 0.42, day: 1, volume: 330_000, traders: 1_660, closes: '2027-02', event: 'eurovision',
      rule: 'JA, hvis vinderen af Dansk Melodi Grand Prix 2027 er en kvinde, der optræder alene. Grupper og duoer tæller som NEJ.',
      source: 'DR',
    },
    {
      id: 'oscar-dk', q: 'Bliver Danmarks Oscar-bidrag nomineret?', short: 'Dansk Oscar-nominering',
      p: 0.28, day: 3, volume: 370_000, traders: 1_820, closes: '2027-01', auto: true,
      rule: 'JA, hvis filmen, Danmark har indsendt til Oscar 2027, er blandt de fem nominerede for bedste internationale film, når nomineringerne offentliggøres.',
      source: 'Academy of Motion Picture Arts and Sciences',
    },
    {
      id: 'roskilde', q: 'Bliver Roskilde Festival 2027 udsolgt før 1. april?', short: 'Roskilde udsolgt før april',
      p: 0.37, day: -1, volume: 290_000, traders: 1_470, closes: '2027-04-01',
      rule: 'JA, hvis Roskilde Festival melder udsolgt af partoutbilletter til 2027 før 1. april 2027.',
      source: 'Roskilde Festival',
    },
    {
      id: 'netflix-dk', q: 'Er en dansk serie nr. 1 på Netflix i Danmark i årets første uge?', short: 'Dansk serie nr. 1 på Netflix',
      p: 0.21, day: 0, volume: 180_000, traders: 900, closes: '2027-01-04', auto: true,
      rule: 'JA, hvis nr. 1 på Netflix’ danske top 10 for serier i ugen 4.–10. januar 2027 er en dansk produktion. Handlen lukker, når ugen begynder.',
      source: 'Netflix Top 10',
    },
  ],
  'Tech og AI': [
    {
      id: 'lmarena', q: 'Hvilket firma har den bedste AI-model på LMArena 31. januar?', short: 'AI nr. 1 på LMArena',
      p: { Google: 0.38, OpenAI: 0.27, Anthropic: 0.21, xAI: 0.08, Andet: 0.06 }, day: 6, volume: 2_050_000, traders: 5_640, closes: '2027-01-31', event: 'lmarena', hot: true,
      rule: 'Firmaet bag modellen på førstepladsen i LMArenas tekst-rangliste 31. januar 2027 kl. 12.',
      source: 'LMArena',
    },
    {
      id: 'app-store', q: 'Hvilken app er nr. 1 gratis i App Store Danmark nytårsaften?', short: 'Nr. 1 i App Store',
      p: { ChatGPT: 0.34, MobilePay: 0.18, 'TV 2 Play': 0.14, 'DR TV': 0.12, Andet: 0.22 }, day: -3, volume: 410_000, traders: 1_870, closes: '2026-12-31T23:59',
      rule: 'Førstepladsen på App Stores danske top over gratis apps 31. december 2026 kl. 23.59.',
      source: 'App Store',
    },
    {
      id: 'lmarena-kina', q: 'Topper en kinesisk AI-model LMArena før 1. juli 2027?', short: 'Kinesisk AI nr. 1',
      p: 0.14, day: 2, volume: 880_000, traders: 3_370, closes: '2027-07-01', event: 'lmarena', auto: true,
      rule: 'JA, hvis en model fra et kinesisk firma alene står øverst i LMArenas tekst-rangliste ved en af de daglige aflæsninger kl. 12 før 1. juli 2027.',
      source: 'LMArena',
    },
    {
      id: 'lmarena-open', q: 'Er den bedste åbne AI-model kinesisk 31. januar?', short: 'Bedste åbne model kinesisk',
      p: 0.78, day: 1, volume: 260_000, traders: 1_120, closes: '2027-01-31', event: 'lmarena', auto: true,
      rule: 'JA, hvis den højest placerede model med åbne vægte i LMArenas tekst-rangliste 31. januar 2027 kl. 12 er fra et kinesisk firma.',
      source: 'LMArena',
    },
    {
      id: 'steam', q: 'Slår Steam rekorden for samtidige brugere før 1. april?', short: 'Steam-rekord før april',
      p: 0.55, day: 3, volume: 310_000, traders: 1_590, closes: '2027-04-01', auto: true,
      rule: 'JA, hvis Steams officielle statistik viser flere samtidige brugere end den hidtidige rekord på et tidspunkt før 1. april 2027.',
      source: 'Steam',
    },
    {
      id: 'optimus', q: 'Leverer Tesla Optimus-robotter til kunder før 2028?', short: 'Optimus hos kunder',
      p: 0.22, day: -1, volume: 540_000, traders: 2_210, closes: '2027-12-31',
      rule: 'JA, hvis Tesla officielt oplyser, at humanoide Optimus-robotter er leveret til mindst én kunde uden for Tesla før 1. januar 2028.',
      source: 'Tesla',
    },
  ],
  Samfund: [
    {
      id: 'hvid-jul', q: 'Bliver det hvid jul i Danmark?', short: 'Hvid jul',
      p: 0.14, day: -11, volume: 1_840_000, traders: 9_204, closes: '2026-12-24T17:00', event: 'vejr', hot: true, clarify: true,
      rule: 'JA, hvis mindst 90 % af Danmark er dækket af mindst ½ cm sne om eftermiddagen den 24. december 2026, som DMI opgør det.',
      source: 'DMI',
    },
    {
      id: 'oscar-navn', q: 'Er Oscar igen det mest populære drengenavn i 2026?', short: 'Oscar tre år i træk',
      p: 0.61, day: 1, volume: 340_000, traders: 1_502, closes: '2027-02',
      rule: 'JA, hvis Oscar er nr. 1 blandt drengenavne til nyfødte i 2026. Oscar var nr. 1 i 2024 og 2025.',
      source: 'Danmarks Statistik',
    },
    {
      id: 'pigenavn', q: 'Hvilket pigenavn bliver nr. 1 blandt nyfødte i 2026?', short: 'Årets pigenavn',
      p: { Alma: 0.44, Emma: 0.21, Ida: 0.11, Clara: 0.09, Andet: 0.15 }, day: 2, volume: 290_000, traders: 1_288, closes: '2027-02',
      rule: 'Nr. 1 blandt pigenavne til nyfødte i 2026. Alma var nr. 1 i 2025, Emma i 2024.',
      source: 'Danmarks Statistik',
    },
    {
      id: 'dsb', q: 'Kører over 90 % af DSB’s tog til tiden i januar?', short: 'DSB over 90 % til tiden',
      p: 0.41, day: -2, volume: 170_000, traders: 960, closes: '2026-12-31T23:59', auto: true,
      rule: 'JA, hvis DSB’s opgjorte kundepunktlighed for fjern- og regionaltog i januar 2027 er over 90,0 %. Handlen lukker, før måneden begynder.',
      source: 'DSB',
    },
    {
      id: 'lufthavn', q: 'Får Københavns Lufthavn flere passagerer i januar end sidste år?', short: 'Flere fly-passagerer i januar',
      p: 0.71, day: 0, volume: 110_000, traders: 540, closes: '2026-12-31T23:59', auto: true,
      rule: 'JA, hvis Københavns Lufthavn opgør antallet af passagerer i januar 2027 højere end i januar 2026.',
      source: 'Københavns Lufthavn',
    },
    {
      id: 'storebaelt', q: 'Kører flere biler over Storebælt i januar end sidste år?', short: 'Mere trafik over Storebælt',
      p: 0.63, day: 1, volume: 90_000, traders: 480, closes: '2026-12-31T23:59', auto: true,
      rule: 'JA, hvis Sund & Bælt opgør antallet af personbiler over Storebæltsbroen i januar 2027 højere end i januar 2026.',
      source: 'Sund & Bælt',
    },
    {
      id: 'foedsler', q: 'Fødes der flere børn i 1. kvartal 2027 end året før?', short: 'Flere fødsler i 1. kvartal',
      p: 0.49, day: 0, volume: 130_000, traders: 650, closes: '2026-12-31T23:59', auto: true,
      rule: 'JA, hvis Danmarks Statistik opgør antallet af levendefødte i 1. kvartal 2027 højere end i 1. kvartal 2026.',
      source: 'Danmarks Statistik',
    },
    {
      id: 'femern', q: 'Åbner Femern-tunnelen før 2030?', short: 'Femern åbner før 2030',
      p: 0.18, day: -1, volume: 250_000, traders: 1_270, closes: '2029-12-31',
      rule: 'JA, hvis tunnelen under Femern Bælt åbner for almindelig trafik før 1. januar 2030.',
      source: 'Femern A/S',
    },
    {
      id: 'tivoli', q: 'Får Tivolis julesæson flere gæster end sidste år?', short: 'Rekordjul i Tivoli',
      p: 0.55, day: 1, volume: 100_000, traders: 520, closes: '2026-12-24',
      rule: 'JA, hvis Tivoli opgør gæstetallet for julesæsonen 2026 højere end for julesæsonen 2025.',
      source: 'Tivoli',
    },
    {
      id: 'frost-nytaar', q: 'Er det frost i København ved midnat nytårsaften?', short: 'Frost ved midnat',
      p: 0.3, day: 4, volume: 210_000, traders: 1_180, closes: '2026-12-31T12:00', event: 'vejr', auto: true, clarify: true,
      rule: 'JA, hvis DMI måler under 0,0 °C i København kl. 24 nytårsaften. Handlen lukker kl. 12.',
      source: 'DMI',
    },
    {
      id: 'storm', q: 'Navngiver DMI en storm i januar?', short: 'Navngiven storm i januar',
      p: 0.42, day: 2, volume: 160_000, traders: 830, closes: '2027-01-01', auto: true, clarify: true,
      rule: 'JA, hvis DMI navngiver en storm, der rammer Danmark, i januar 2027.',
      source: 'DMI',
    },
  ],
  Videnskab: [
    {
      id: 'varmere-2027', q: 'Bliver 2027 varmere end 2026 på kloden?', short: '2027 varmere end 2026',
      p: 0.56, day: 1, volume: 380_000, traders: 1_590, closes: '2026-12-31', auto: true, clarify: true,
      rule: 'JA, hvis Copernicus opgør den globale gennemsnitstemperatur for 2027 højere end for 2026. Handlen lukker, før året begynder.',
      source: 'Copernicus (C3S)',
    },
    {
      id: 'havis', q: 'Bliver vinterens havis i Arktis den mindste, der er målt?', short: 'Rekordlav havis i Arktis',
      p: 0.28, day: 3, volume: 190_000, traders: 870, closes: '2027-03-01', auto: true, clarify: true,
      rule: 'JA, hvis NSIDC opgør vinterens største udbredelse af havis i Arktis i 2027 som den laveste, siden satellitmålingerne begyndte.',
      source: 'NSIDC',
    },
    {
      id: 'maane', q: 'Lander mennesker på Månen før 2029?', short: 'Mennesker på Månen før 2029',
      p: 0.15, day: -1, volume: 720_000, traders: 3_050, closes: '2028-12-31',
      rule: 'JA, hvis astronauter fra et hvilket som helst land lander på Månens overflade før 1. januar 2029.',
      source: 'NASA og CNSA',
    },
    {
      id: 'mogensen', q: 'Kommer Andreas Mogensen i rummet igen før 2030?', short: 'Mogensen i rummet igen',
      p: 0.14, day: 0, volume: 140_000, traders: 760, closes: '2029-12-31',
      rule: 'JA, hvis Andreas Mogensen bliver opsendt i rummet før 1. januar 2030.',
      source: 'ESA',
    },
    {
      id: 'exoplaneter', q: 'Runder NASA 7.000 bekræftede exoplaneter før 2028?', short: '7.000 exoplaneter',
      p: 0.3, day: 0, volume: 120_000, traders: 610, closes: '2027-12-31', auto: true,
      rule: 'JA, hvis NASA Exoplanet Archive viser mindst 7.000 bekræftede exoplaneter før 1. januar 2028.',
      source: 'NASA Exoplanet Archive',
    },
    {
      id: 'nobel-dansker', q: 'Får en dansker en Nobelpris i 2027?', short: 'Dansk Nobelpris 2027',
      p: 0.06, day: 0, volume: 210_000, traders: 1_090, closes: '2027-10', event: 'nobel', auto: true,
      rule: 'JA, hvis en dansk statsborger tildeles en af Nobelpriserne for 2027.',
      source: 'Nobelprize.org',
    },
    {
      id: 'co2', q: 'Topper CO₂ over 435 ppm på Mauna Loa i maj?', short: 'CO₂ over 435 ppm',
      p: 0.6, day: 1, volume: 90_000, traders: 450, closes: '2027-04-30', auto: true, clarify: true,
      rule: 'JA, hvis NOAA’s månedsgennemsnit for CO₂ på Mauna Loa i maj 2027 er over 435,0 ppm. Handlen lukker, før måneden begynder.',
      source: 'NOAA',
    },
  ],
  'Krypto og aktier': [
    {
      id: 'btc-eth', q: 'Stiger bitcoin mere end ether i januar?', short: 'Bitcoin mod ether i januar',
      p: 0.48, day: -2, volume: 1_240_000, traders: 4_720, closes: '2026-12-31T23:59', pool: true, auto: true, hot: true,
      rule: 'JA, hvis bitcoins kursudvikling i procent fra 1. januar kl. 00 til 31. januar 2027 kl. 23.59 (UTC) er større end ethers. Puljen lukker, før perioden begynder.',
      source: 'CoinGecko',
    },
    {
      id: 'krypto-top', q: 'Hvilken af de fire stiger mest i januar?', short: 'Månedens krypto-vinder',
      p: { Bitcoin: 0.25, Ether: 0.23, Solana: 0.29, XRP: 0.23 }, day: 2, volume: 960_000, traders: 3_880, closes: '2026-12-31T23:59', pool: true, auto: true,
      rule: 'Den af de fire, hvis kurs stiger mest i procent fra 1. januar kl. 00 til 31. januar 2027 kl. 23.59 (UTC). Puljen lukker, før perioden begynder.',
      source: 'CoinGecko',
    },
    {
      id: 'btc-jan', q: 'Slutter bitcoin januar højere, end den startede?', short: 'Bitcoin op i januar',
      p: 0.54, day: 1, volume: 820_000, traders: 3_510, closes: '2026-12-31T23:59', pool: true, auto: true,
      rule: 'JA, hvis bitcoins kurs 31. januar 2027 kl. 23.59 er højere end 1. januar kl. 00 (UTC). Puljen lukker, før perioden begynder.',
      source: 'CoinGecko',
    },
    {
      id: 'novo-maersk', q: 'Stiger Novo Nordisk mere end Mærsk i 1. kvartal?', short: 'Novo mod Mærsk',
      p: 0.47, day: -1, volume: 690_000, traders: 2_940, closes: '2026-12-30T17:00', pool: true, auto: true,
      rule: 'JA, hvis Novo Nordisk B stiger mere i procent end A.P. Møller-Mærsk B fra lukkekursen på årets sidste handelsdag til lukkekursen 31. marts 2027.',
      source: 'Nasdaq Copenhagen',
    },
    {
      id: 'c25-bedst', q: 'Hvilken C25-aktie stiger mest i 1. kvartal?', short: 'Kvartalets C25-vinder',
      p: { Ørsted: 0.14, 'Novo Nordisk': 0.12, Mærsk: 0.1, DSV: 0.09, Andet: 0.55 }, day: 1, volume: 540_000, traders: 2_310, closes: '2026-12-30T17:00', pool: true, auto: true,
      rule: 'Den C25-aktie, der stiger mest i procent fra lukkekursen på årets sidste handelsdag til lukkekursen 31. marts 2027. »Andet« dækker de øvrige aktier i indekset.',
      source: 'Nasdaq Copenhagen',
    },
    {
      id: 'digital-euro', q: 'Udsteder ECB den digitale euro før 2030?', short: 'Digital euro før 2030',
      p: 0.32, day: 0, volume: 300_000, traders: 1_240, closes: '2029-12-31',
      rule: 'JA, hvis Den Europæiske Centralbank sætter den digitale euro i omløb for borgere før 1. januar 2030.',
      source: 'Den Europæiske Centralbank',
    },
    {
      id: 'btc-lov', q: 'Vedtager USA en lov om en statslig bitcoinreserve før 2029?', short: 'Bitcoinreserve ved lov',
      p: 0.14, day: 1, volume: 610_000, traders: 2_480, closes: '2028-12-31', auto: true,
      rule: 'JA, hvis Kongressen vedtager, og præsidenten underskriver, en lov, der opretter en statslig bitcoinreserve før 1. januar 2029. En præsidentiel ordre tæller ikke.',
      source: 'Congress.gov',
    },
    {
      id: 'halvering', q: 'Sker den næste bitcoin-halvering før 15. april 2028?', short: 'Halvering før 15. april 2028',
      p: 0.52, day: 0, volume: 230_000, traders: 980, closes: '2028-01-01', auto: true,
      rule: 'JA, hvis blok 1.050.000 bliver udvundet før 15. april 2028 kl. 00 (UTC), som blokkæden viser det.',
      source: 'Bitcoins blokkæde',
    },
    {
      id: 'dk-bank-krypto', q: 'Kan man købe bitcoin i en af de tre største danske banker før 2028?', short: 'Bitcoin i storbankerne',
      p: 0.2, day: 1, volume: 190_000, traders: 870, closes: '2027-12-31',
      rule: 'JA, hvis Danske Bank, Nordea eller Jyske Bank før 1. januar 2028 lader private kunder i Danmark købe bitcoin direkte i bankens app. Fonde og ETP’er tæller ikke.',
      source: 'Bankernes egne meddelelser',
    },
  ],
};

export const MARKETS: Info[] = Object.entries(BY_TOPIC).flatMap(([topic, list]) =>
  list.map((m) => ({ ...m, topic: topic as Topic })),
);
export const TOPICS = Object.keys(BY_TOPIC) as Topic[];

/** The prime minister's New Year speech: 15 minutes, replayed in 75 seconds. */
export const SPEECH = { minutes: 15, seconds: 75, starts: '2027-01-01T19:00' };

/** Word, chance, change over 24 h, and the second it is said in the replay, if it is. */
const WORDS: [word: string, p: number, day: number, said?: number][] = [
  ['Grønland', 0.64, 8, 31],
  ['Forsvar', 0.88, 2, 9],
  ['Europa', 0.77, -1, 19],
  ['Unge', 0.71, 3, 46],
  ['Tryghed', 0.58, -4, 58],
  ['AI', 0.46, 6],
  ['Trump', 0.22, -3],
  ['Klima', 0.49, -2],
];

export const SAID: Record<string, number | undefined> = Object.fromEntries(
  WORDS.map(([w, , , said]) => [`tale-${w}`, said]),
);

export const WORD_MARKETS: Info[] = WORDS.map(([w, p, day], k) => ({
  id: `tale-${w}`,
  topic: 'Medier',
  q: `Siger Mette Frederiksen »${w}« i nytårstalen?`,
  short: `»${w}« i nytårstalen`,
  p,
  day,
  volume: k ? 180_000 + p * 300_000 : 1_180_000,
  traders: k ? 600 + Math.round(p * 900) : 4_312,
  closes: SPEECH.starts,
  rule: `JA, hvis statsministeren siger »${w}« i nytårstalen 1. januar 2027. Bøjede former tæller, men ikke ordet som del af et andet ord.`,
  source: 'DR’s transmission og Statsministeriets manuskript',
  event: 'nytårstalen',
  hot: !k,
}));

export const TRADERS = [
  'Sofie K.',
  'Ahmad R.',
  'Ida M.',
  'Jonas P.',
  'Freja L.',
  'Mads H.',
  'Nora S.',
  'Emil B.',
  'Laura T.',
  'Malthe J.',
  'Yasmin A.',
  'Oliver D.',
  'Clara V.',
  'Rasmus N.',
];
