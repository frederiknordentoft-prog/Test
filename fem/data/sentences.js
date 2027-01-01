// Sentence bank. Format: see FORMAT.md; scenes: see js/core/scene.js.
// Ids are level * 100 + number. Saved progress may refer to them, so add new sentences at the END of a level.
//
// Pictures by name: [file, left, top, right, bottom of what is actually visible, in % of the picture]
const N = {
  bil: ['1f697', 6, 31, 94, 91], jeep: ['1f699', 6, 22, 94, 94], taxi: ['1f695', 6, 26, 94, 92], cykel: ['1f6b2', 6, 28, 94, 94], fisk: ['1f41f', 6, 18, 93, 94],
  and: ['1f986', 6, 6, 94, 94], aeg: ['1f95a', 19, 6, 83, 94], rodaeble: ['1f34e', 6, 6, 94, 94], gronaeble: ['1f34f', 6, 6, 94, 94], gronbog: ['1f4d7', 16, 6, 84, 94],
  rodbog: ['1f4d5', 16, 6, 84, 94], blaabog: ['1f4d8', 16, 6, 84, 94], boger: ['1f4da', 7, 12, 95, 94], aabenbog: ['1f4d6', 7, 25, 94, 96], paere: ['1f350', 9, 6, 89, 94],
  hat: ['1f3a9', 7, 12, 93, 94], solhat: ['1f452', 6, 31, 93, 93], kasket: ['1f9e2', 6, 6, 94, 93], krone: ['1f451', 7, 18, 94, 89],
  sortkat: ['1f408-200d-2b1b', 6, 9, 94, 93], sortfugl: ['1f426-200d-2b1b', 9, 6, 91, 94], rodfugl: ['1f426', 9, 6, 93, 94], kylling: ['1f424', 6, 12, 94, 94],
  due: ['1f54a-fe0f', 6, 6, 94, 94], kjole: ['1f457', 12, 6, 88, 94], stjerne: ['2b50', 6, 6, 94, 94], gulthjerte: ['1f49b', 6, 16, 93, 92], gronthjerte: ['1f49a', 6, 16, 94, 92],
  blaathjerte: ['1f499', 6, 16, 94, 92], rodthjerte: ['2764-fe0f', 7, 16, 94, 92], rodsko: ['1f460', 6, 12, 94, 94], blaasko: ['1f97f', 6, 66, 94, 94], sko: ['1f45e', 7, 53, 94, 94],
  stovle: ['1f462', 7, 6, 93, 94], froh: ['1f438', 6, 9, 94, 91], snegl: ['1f40c', 6, 6, 94, 94], solsikke: ['1f33b', 16, 6, 84, 94], rose: ['1f339', 26, 6, 76, 94],
  citron: ['1f34b', 6, 6, 94, 94], hvidblomst: ['1f33c', 15, 6, 85, 93], tulipan: ['1f337', 22, 7, 78, 93], mus: ['1f401', 4, 8, 93, 96], hus: ['1f3e0', 7, 9, 94, 94],
  is: ['1f366', 18, 8, 81, 94], ost: ['1f9c0', 12, 6, 91, 94], brod: ['1f35e', 6, 9, 94, 94], rygsaek: ['1f392', 15, 6, 84, 94], bruntaske: ['1f45c', 7, 7, 94, 95],
  surpige: ['1f64e-200d-2640-fe0f', 16, 7, 84, 93], surdreng: ['1f64e-200d-2642-fe0f', 16, 6, 84, 94], gladpige: ['1f64b-200d-2640-fe0f', 11, 8, 91, 94],
  gladdreng: ['1f64b-200d-2642-fe0f', 10, 7, 90, 93], gammelmand: ['1f474', 13, 14, 88, 94], gammeldame: ['1f475', 13, 6, 88, 94], ungmand: ['1f468', 13, 6, 88, 94],
  baby: ['1f476', 10, 6, 90, 94], bi: ['1f41d', 6, 10, 93, 91], mariehone: ['1f41e', 6, 6, 94, 92], stol: ['1fa91', 21, 9, 79, 94], saede: ['1f4ba', 20, 9, 83, 94],
  dor: ['1f6aa', 25, 7, 75, 94], hest: ['1f40e', 6, 6, 94, 94], kat: ['1f408', 6, 9, 94, 93], edderkop: ['1f577-fe0f', 6, 5, 94, 93], halvmaane: ['1f313', 7, 7, 95, 95],
  maane: ['1f315', 6, 6, 94, 94], avocado: ['1f951', 6, 6, 91, 94], sol: ['2600-fe0f', 6, 7, 91, 95], aabenlaas: ['1f513', 8, 7, 96, 94], fodbold: ['26bd', 8, 9, 91, 91],
  ballon: ['1f388', 20, 6, 84, 94], gronnebukser: ['1fa73', 6, 15, 93, 92], blaabukser: ['1f456', 19, 6, 81, 94], grontroje: ['1f455', 7, 28, 93, 93], gronnesokker: ['1f9e6', 12, 7, 88, 93],
  banan: ['1f34c', 6, 6, 94, 94], maelk: ['1f95b', 12, 6, 88, 94], krukke: ['1fad9', 15, 6, 85, 94], saft: ['1f379', 22, 6, 75, 94], kaffe: ['2615', 9, 9, 91, 94],
  hjul: ['1f6de', 6, 6, 94, 94], regn: ['1f327-fe0f', 6, 6, 94, 84], snesky: ['1f328-fe0f', 7, 7, 95, 93], lyn: ['1f329-fe0f', 7, 6, 94, 87], sky: ['2601-fe0f', 6, 22, 94, 78],
  pigelober: ['1f3c3-200d-2640-fe0f', 11, 6, 89, 94], drenglober: ['1f3c3-200d-2642-fe0f', 11, 7, 89, 93], pigegaar: ['1f6b6-200d-2640-fe0f', 24, 6, 75, 94],
  drenggaar: ['1f6b6-200d-2642-fe0f', 24, 6, 75, 94], pigecykler: ['1f6b4-200d-2640-fe0f', 6, 8, 94, 96], drengcykler: ['1f6b4-200d-2642-fe0f', 6, 8, 94, 96], bader: ['1f6c0', 8, 6, 96, 93],
  sover: ['1f6cc', 8, 25, 95, 93], badekar: ['1f6c1', 7, 6, 93, 94], bruser: ['1f6bf', 7, 6, 94, 94], hund: ['1f415', 6, 12, 93, 90], kage: ['1f370', 6, 3, 94, 93],
  nogle: ['1f511', 7, 6, 94, 94], abe: ['1f412', 7, 16, 94, 92], gulerod: ['1f955', 6, 7, 94, 93], kanin: ['1f407', 6, 5, 95, 93], orn: ['1f985', 6, 19, 95, 81],
  drage: ['1fa81', 7, 6, 95, 94], helikopter: ['1f681', 6, 15, 91, 94], fly: ['1f6e9-fe0f', 7, 7, 93, 93], trae: ['1f333', 14, 6, 86, 95], palme: ['1f334', 13, 6, 88, 94],
  gran: ['1f332', 22, 20, 78, 94], juletrae: ['1f384', 22, 6, 78, 94], damedanser: ['1f483', 12, 6, 88, 94], manddanser: ['1f57a', 26, 6, 74, 94],
  dame: ['1f9cd-200d-2640-fe0f', 36, 6, 64, 94], mand: ['1f9cd-200d-2642-fe0f', 36, 6, 64, 94], drengror: ['1f6a3-200d-2642-fe0f', 6, 13, 94, 93],
  pigeror: ['1f6a3-200d-2640-fe0f', 4, 12, 92, 93], drengsurfer: ['1f3c4-200d-2642-fe0f', 6, 7, 94, 93], drengsvommer: ['1f3ca-200d-2642-fe0f', 6, 9, 94, 90],
  kok: ['1f9d1-200d-1f373', 15, 6, 87, 94], betjent: ['1f46e', 12, 6, 88, 94], pizza: ['1f355', 10, 6, 88, 93],
  ko: ['1f404', 5, 8, 93, 91], ild: ['1f525', 17, 7, 83, 94], redeaeg: ['1faba', 6, 8, 94, 94], rede: ['1fab9', 6, 8, 94, 94], kurv: ['1f9fa', 7, 7, 94, 95], spand: ['1faa3', 6, 18, 91, 91],
  raket: ['1f680', 6, 7, 94, 93], saks: ['2702-fe0f', 5, 9, 93, 93], pigeklippes: ['1f487-200d-2640-fe0f', 11, 12, 89, 95], borste: ['1f58c-fe0f', 17, 6, 85, 94],
  bjornh: ['1f43b', 5, 15, 95, 93], grish: ['1f437', 8, 16, 94, 94], koh: ['1f42e', 6, 6, 94, 94], hundh: ['1f436', 7, 13, 93, 94], loveh: ['1f981', 6, 6, 94, 94],
  abeh: ['1f435', 3, 17, 97, 92], kath: ['1f431', 7, 15, 94, 94], raevh: ['1f98a', 7, 6, 92, 94], ulvh: ['1f43a', 6, 6, 94, 94], briller: ['1f453', 6, 31, 94, 65],
  solbriller: ['1f576-fe0f', 6, 33, 94, 67], sav: ['1fa9a', 10, 7, 91, 94], guitar: ['1f3b8', 7, 9, 95, 94], tromme: ['1f941', 6, 8, 93, 95], trompet: ['1f3ba', 6, 5, 94, 92],
  pigekaster: ['1f93e-200d-2640-fe0f', 13, 6, 87, 94], drengkaster: ['1f93e-200d-2642-fe0f', 13, 6, 87, 94],
  pigevejr: ['1f938-200d-2640-fe0f', 5, 6, 95, 94], zzz: ['1f4a4', 6, 13, 93, 80], seng: ['1f6cf-fe0f', 6, 31, 94, 94], sofa: ['1f6cb-fe0f', 8, 7, 95, 95],
  paraply: ['2602-fe0f', 6, 6, 94, 94], hane: ['1f413', 9, 6, 94, 94], myre: ['1f41c', 5, 5, 92, 92], slot: ['1f3f0', 9, 6, 91, 94], bus: ['1f68c', 6, 25, 94, 94],
  traktor: ['1f69c', 6, 19, 94, 91], kirke: ['26ea', 6, 6, 94, 94], gris: ['1f416', 6, 27, 94, 92], ugle: ['1f989', 16, 6, 85, 94], pingvin: ['1f427', 13, 19, 87, 93],
  ged: ['1f410', 6, 9, 94, 90], slange: ['1f40d', 6, 6, 94, 94], sten: ['1faa8', 6, 6, 93, 94], krabbe: ['1f980', 6, 16, 94, 94], toilet: ['1f6bd', 9, 7, 89, 96],
  flamingo: ['1f9a9', 16, 6, 84, 94], papegoje: ['1f99c', 12, 6, 88, 94], gaas: ['1fabf', 18, 6, 82, 94], faar: ['1f411', 6, 6, 94, 94], elefant: ['1f418', 6, 16, 94, 85],
  planet: ['1fa90', 13, 13, 88, 87], kaktus: ['1f335', 9, 6, 91, 95], snemand: ['26c4', 11, 6, 86, 94], isklods: ['1f9ca', 6, 6, 94, 94], haj: ['1f988', 6, 6, 94, 94],
  blaeksprutte: ['1f419', 6, 10, 94, 94], hval: ['1f40b', 7, 5, 91, 94], ske: ['1f944', 5, 4, 92, 94], lampe: ['1f4a1', 23, 6, 77, 93], regnbue: ['1f308', 6, 6, 94, 94],
  giraf: ['1f992', 10, 6, 93, 94], svane: ['1f9a2', 6, 12, 94, 94], leopard: ['1f406', 6, 25, 94, 94], zebra: ['1f993', 5, 8, 92, 95], orm: ['1fab1', 9, 6, 88, 94],
  halstorklaede: ['1f9e3', 6, 7, 93, 94], handsker: ['1f9e4', 11, 7, 88, 95], slips: ['1f454', 6, 7, 93, 94], badedragt: ['1fa71', 22, 7, 78, 93], motorcykel: ['1f3cd-fe0f', 7, 35, 94, 93],
  snefnug: ['2744-fe0f', 9, 6, 94, 94], telt: ['26fa', 6, 17, 93, 93], kam: ['1faae', 12, 6, 88, 94], krokodille: ['1f40a', 7, 7, 94, 93], ur: ['231a', 12, 6, 91, 94],
  klokke: ['1f514', 9, 6, 91, 94], kalender: ['1f4c5', 6, 6, 94, 94], kompas: ['1f9ed', 6, 6, 94, 94], kikkert: ['1f52d', 8, 6, 95, 93], mikroskop: ['1f52c', 7, 7, 94, 93],
  spejl: ['1fa9e', 18, 6, 82, 93], tandborste: ['1faa5', 9, 6, 91, 94], slik: ['1f36c', 6, 6, 94, 94], kost: ['1f9f9', 13, 7, 85, 93], svamp: ['1f9fd', 12, 6, 89, 93],
  telefon: ['260e-fe0f', 6, 22, 94, 94], mobil: ['1f4f1', 19, 6, 81, 94], fjer: ['1fab6', 7, 6, 95, 94], naesehorn: ['1f98f', 5, 18, 93, 82], mammut: ['1f9a3', 6, 10, 94, 91],
  jordbaer: ['1f353', 19, 6, 81, 94], graeskar: ['1f383', 6, 13, 94, 94], radio: ['1f4fb', 6, 14, 94, 93], sanger: ['1f9d1-200d-1f3a4', 10, 11, 90, 89], skib: ['1f6a2', 6, 12, 94, 94],
  anker: ['2693', 9, 6, 91, 94], vindue: ['1fa9f', 6, 6, 94, 94], tog: ['1f686', 19, 7, 82, 94], kuffert: ['1f9f3', 22, 6, 78, 94], kl3: ['1f552', 6, 6, 94, 94],
  kl6: ['1f555', 7, 6, 94, 94], kl9: ['1f558', 6, 6, 94, 94], puddel: ['1f429', 5, 7, 93, 92], kaelk: ['1f6f7', 6, 34, 93, 91],
  knusthjerte: ['1f494', 7, 16, 95, 91], klaekket: ['1f423', 6, 6, 94, 95], sorthjerte: ['1f5a4', 7, 16, 94, 90], aubergine: ['1f346', 6, 6, 94, 94], bangekat: ['1f640', 7, 15, 94, 94],
  gladkat: ['1f63a', 7, 15, 94, 94], tristkat: ['1f63f', 7, 15, 94, 94], skraek: ['1f631', 3, 6, 97, 96], pigeklatrer: ['1f9d7-200d-2640-fe0f', 7, 6, 88, 94], drengklatrer: ['1f9d7-200d-2642-fe0f', 7, 6, 88, 94],
  pigeloefter: ['1f3cb-fe0f-200d-2640-fe0f', 6, 6, 94, 94], drengloefter: ['1f3cb-fe0f-200d-2642-fe0f', 7, 6, 95, 94], pigeyoga: ['1f9d8-200d-2640-fe0f', 11, 6, 89, 94], ninja: ['1f977', 11, 6, 89, 94],
  pigesurfer: ['1f3c4-200d-2640-fe0f', 6, 7, 94, 93], pigesvommer: ['1f3ca-200d-2640-fe0f', 6, 13, 94, 94], trold: ['1f9cc', 13, 6, 94, 93], vampyr: ['1f9db', 15, 7, 84, 95], spoegelse: ['1f47b', 6, 6, 94, 94],
  robot: ['1f916', 6, 6, 94, 94], ufo: ['1f6f8', 5, 20, 93, 94], skole: ['1f3eb', 6, 6, 94, 93], klovn: ['1f921', 3, 6, 97, 97], flagermus: ['1f987', 6, 6, 94, 94], dovendyr: ['1f9a5', 6, 12, 94, 94],
  sommerfugl: ['1f98b', 6, 6, 94, 94], mund: ['1f444', 6, 25, 94, 87], lys: ['1f56f-fe0f', 31, 6, 69, 94], lommelygte: ['1f526', 5, 7, 93, 94], tomtbatteri: ['1faab', 25, 6, 75, 94],
  fuldtbatteri: ['1f50b', 25, 6, 75, 94], flaske: ['1f37c', 6, 6, 94, 94],
};
// Where things sit on something: [u, v] in the picture, 0..1
const SEAT = {
  seng: [0.42, 0.57], sofa: [0.36, 0.68], stol: [0.5, 0.52], bil: [0.56, 0.33], jeep: [0.6, 0.25], taxi: [0.45, 0.35], hest: [0.62, 0.41], ko: [0.68, 0.29],
  gris: [0.58, 0.24], hus: [0.5, 0.14], palme: [0.5, 0.12], paraply: [0.5, 0.09], rodbog: [0.55, 0.08], blaabog: [0.55, 0.08], ost: [0.55, 0.2], brod: [0.55, 0.16],
  elefant: [0.68, 0.19], traktor: [0.62, 0.22], mand: [0.5, 0.1], dame: [0.5, 0.1], hat: [0.5, 0.16], stovle: [0.33, 0.1], sko: [0.25, 0.56], isklods: [0.5, 0.14],
  abe: [0.42, 0.2], sten: [0.5, 0.12],
};
// Heads: [hat u, v, width] and [glasses u, v, width]
const HEAD = {
  bjornh: [0.5, 0.27, 0.62, 0.5, 0.51, 0.66], grish: [0.5, 0.24, 0.55, 0.51, 0.5, 0.64], koh: [0.5, 0.2, 0.52, 0.5, 0.45, 0.64], hundh: [0.5, 0.2, 0.6, 0.5, 0.47, 0.58],
  loveh: [0.5, 0.2, 0.62, 0.5, 0.47, 0.6], abeh: [0.5, 0.22, 0.62, 0.5, 0.46, 0.52], kath: [0.5, 0.3, 0.55, 0.5, 0.59, 0.66], froh: [0.5, 0.26, 0.5, 0.5, 0.17, 0.7],
};

// at: middle x, foot y (bottom of the visible part). mid: middle of the visible part. Both in % of the scene.
const mk = (n, X, Y, s, o) => ({ n, X, Y, s, o });
const at = (n, x, foot, s, o) => { const [, l, , r, b] = N[n]; return mk(n, x - ((l + r) / 200 - 0.5) * s * (o?.f ? -1 : 1), foot - (b / 100 - 0.5) * s, s, o); };
const mid = (n, x, y, s, o) => { const [, l, t, r, b] = N[n]; return o?.r ? mk(n, x, y, s, o) : mk(n, x - ((l + r) / 200 - 0.5) * s * (o?.f ? -1 : 1), y - ((t + b) / 200 - 0.5) * s, s, o); };
const on = (n, s, P, u = SEAT[P.n][0], v = SEAT[P.n][1], o) => at(n, P.X + (u - 0.5) * P.s * (P.o?.f ? -1 : 1), P.Y + (v - 0.5) * P.s, s, o);
const sc = (bg, ...q) => ({ bg, p: q.flat().map(({ n, X, Y, s, o }) => [N[n][0], ...[X, Y, s].map((v) => Math.round(v * 10) / 10), ...(o ? [o] : [])]) });
// a head with things on it
const head = (n, x = 50, y = 62, s = 66, ...w) => { const h = mid(n, x, y, s), k = HEAD[n]; return [h, ...w.map((a) => a === 'briller' || a === 'solbriller' ? mid(a, h.X + (k[3] - 0.5) * s, h.Y + (k[4] - 0.5) * s, s * k[5]) : on(a, s * k[2], h, k[0], k[1]))]; };
// a standing person (dame, mand) holding something in the hand (k: -1 left, 1 right)
const ihaand = (P, n, s, k = -1) => mid(n, P.X + k * 0.15 * P.s, P.Y + 0.07 * P.s, s);
// up in a tree: in front of the crown, with a smaller crown in front of the feet
const itrae = (n, s, T) => [T, at(n, T.X - 0.08 * T.s, T.Y + 0.05 * T.s, s), at('trae', T.X + 0.02 * T.s, T.Y + 0.45 * T.s, T.s * 0.66)];
// counting: a tidy group
const GRID = { 1: [[50, 52]], 2: [[28, 52], [72, 52]], 3: [[50, 29], [27, 72], [73, 72]], 4: [[28, 29], [72, 29], [28, 73], [72, 73]], 5: [[24, 24], [76, 24], [50, 50], [24, 76], [76, 76]] };
const mange = (n, c, s = { 1: 56, 2: 44, 3: 42, 4: 42, 5: 34 }[c], bg = 'tom') => sc(bg, GRID[c].map(([x, y]) => mid(n, x, y, s)));
const row = (bg, foot, s, ...ns) => sc(bg, ns.map((n, i) => at(n, 50 + (i - (ns.length - 1) / 2) * (96 / ns.length), foot, s)));
const en = (n, bg = 'tom', s = 68, o) => bg === 'tom' ? sc(bg, mid(n, 50, 50, s, o)) : sc(bg, at(n, 50, 88, s, o));
// weather in the corner
const sol = mid('sol', 82, 17, 28), regn = mid('regn', 78, 19, 36), sne = mid('snesky', 78, 19, 36), maane = mid('maane', 82, 17, 22), lyn = mid('lyn', 78, 19, 36);
const stj = [mid('stjerne', 14, 16, 8), mid('stjerne', 38, 10, 6), mid('stjerne', 60, 20, 7)];

const L = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
const add = (l, t, ok, ...no) => L[l].push({ id: `s${l * 100 + L[l].length + 1}`, l, t, ok, no });

// ---------- 1: two or three words ----------
add(1, 'En rød bil.', en('bil', 'vej', 74), en('jeep', 'vej', 74), en('cykel', 'vej', 74), en('taxi', 'vej', 74));
add(1, 'To fisk.', row('vand', 95, 42, 'fisk', 'fisk'), row('vand', 95, 42, 'fisk'), row('vand', 92, 35, 'fisk', 'fisk', 'fisk'), row('vand', 74, 46, 'and', 'and'));
add(1, 'Tre æg.', mange('aeg', 3), mange('aeg', 2), mange('aeg', 4), mange('rodaeble', 3));
add(1, 'Et grønt æble.', en('gronaeble'), en('rodaeble'), en('gronbog'), en('paere'));
add(1, 'En sort hat.', en('hat', 'rum', 64), en('solhat', 'rum', 64), en('edderkop', 'rum', 60), sc('rum', mid('sorthjerte', 50, 56, 60)));
add(1, 'En blå bog.', en('blaabog', 'rum', 64), en('rodbog', 'rum', 64), en('kjole', 'rum', 64), en('gronbog', 'rum', 64));
add(1, 'Fem stjerner.', mange('stjerne', 5, 32, 'nat'), mange('stjerne', 4, 34, 'nat'), mange('gulthjerte', 5, 32, 'nat'), mange('stjerne', 3, 36, 'nat'));
add(1, 'To røde sko.', row('rum', 86, 42, 'rodsko', 'rodsko'), row('rum', 86, 42, 'rodsko'), row('rum', 86, 42, 'blaasko', 'blaasko'), row('rum', 86, 42, 'rodbog', 'rodbog'));
add(1, 'Et knust hjerte.', en('knusthjerte'), en('rodthjerte'), en('klaekket'), en('blaathjerte'));
add(1, 'To frøer.', mange('froh', 2), mange('froh', 1), mange('froh', 3), mange('snegl', 2));
add(1, 'En gul blomst.', en('solsikke', 'dag', 70), en('rose', 'dag', 70), en('citron', 'dag', 50), en('hvidblomst', 'dag', 70));
add(1, 'Tre mus.', mange('mus', 3), mange('mus', 2), mange('hus', 3), mange('mus', 4));
add(1, 'To is.', mange('is', 2, 50), mange('is', 1), mange('is', 3), mange('ost', 2, 46));
add(1, 'Et gult hjerte.', en('gulthjerte'), en('gronthjerte'), en('stjerne'), en('blaathjerte'));
add(1, 'En pink taske.', en('rygsaek', 'rum', 66), en('bruntaske', 'rum', 66), en('badedragt', 'rum', 66), en('stovle', 'rum', 66));
add(1, 'En sur pige.', en('surpige', 'rum', 78), en('surdreng', 'rum', 78), en('gladpige', 'rum', 78), en('gladdreng', 'rum', 78));
add(1, 'En gammel mand.', en('gammelmand'), en('gammeldame'), en('ungmand'), en('baby'));
add(1, 'Fire bier.', mange('bi', 4, 38), mange('bi', 3, 38), mange('bil', 4, 38), mange('mariehone', 4, 36));
add(1, 'En brun stol.', en('stol', 'rum', 74), en('saede', 'rum', 74), en('dor', 'rum', 74), en('hest', 'rum', 74));
add(1, 'En lilla kat.', en('sortkat', 'rum', 64), en('kat', 'rum', 64), en('aubergine', 'rum', 60), en('puddel', 'rum', 64));
add(1, 'En halv måne.', sc('nat', mid('halvmaane', 50, 40, 54)), sc('nat', mid('maane', 50, 40, 54)), sc('nat', mid('avocado', 50, 40, 54)), sc('nat', mid('sol', 50, 40, 54)));
add(1, 'En åben bog.', en('aabenbog', 'rum', 68), en('rodbog', 'rum', 60), en('aabenlaas', 'rum', 60), en('boger', 'rum', 64));
add(1, 'En bange kat.', en('bangekat'), en('gladkat'), en('skraek'), en('tristkat'));
add(1, 'Grønne bukser.', en('gronnebukser'), en('blaabukser'), en('grontroje'), en('gronnesokker'));
add(1, 'En blå sko.', en('blaasko', 'rum', 70), en('rodsko', 'rum', 64), en('kasket', 'rum', 64), en('sko', 'rum', 68));
add(1, 'En gul fugl.', en('kylling', 'dag', 60), en('rodfugl', 'dag', 60), en('banan', 'dag', 60), en('sortfugl', 'dag', 60));
add(1, 'Et glas mælk.', en('maelk', 'rum', 62), en('flaske', 'rum', 62), en('saft', 'rum', 64), en('kaffe', 'rum', 60));
add(1, 'En tom rede.', en('rede', 'dag', 74), en('redeaeg', 'dag', 74), en('kurv', 'dag', 66), sc('dag', (() => { const k = at('rede', 50, 88, 74); return [k, on('rodfugl', 34, k, 0.5, 0.46)]; })()));

// ---------- 2: a short sentence where something happens ----------
const ppl = (n, bg = 'dag', s = 76) => sc(bg, at(n, 50, 88, s));
add(2, 'Pigen løber.', ppl('pigelober'), ppl('drenglober'), ppl('pigegaar'), ppl('pigecykler'));
add(2, 'Drengen cykler.', ppl('drengcykler', 'vej'), ppl('pigecykler', 'vej'), ppl('drenglober', 'vej'), ppl('drenggaar', 'vej'));
add(2, 'Han er i bad.', sc('rum', at('bader', 50, 90, 82)), sc('rum', at('sover', 50, 90, 82)), sc('rum', at('badekar', 50, 90, 82)), sc('rum', at('bruser', 50, 84, 62)));
const ved = (a, b, bg = 'dag', sa = 58, sb = 38) => sc(bg, at(a, 69, 88, sa), at(b, 22, 88, sb));
add(2, 'Hunden vil have kage.', ved('hund', 'kage'), ved('sortkat', 'kage'), ved('hund', 'ost'), ved('hund', 'tulipan'));
add(2, 'Musen har en ost.', ved('mus', 'ost', 'rum'), ved('kat', 'ost', 'rum'), ved('mus', 'brod', 'rum'), ved('mus', 'nogle', 'rum'));
const klat = (n) => sc('dag', mk(n, 49, 50.2, 114));
add(2, 'Pigen klatrer.', klat('pigeklatrer'), klat('drengklatrer'), ppl('pigevejr'), ppl('pigegaar'));
add(2, 'Fuglen flyver.', sc('dag', mid('orn', 50, 32, 60)), sc('dag', at('kylling', 50, 90, 54)), sc('dag', mid('drage', 50, 38, 60)), sc('dag', mid('helikopter', 50, 34, 60)));
const vejr = (w, ...t) => sc('dag', ...t, mid(w, 70, 21, 44));
const hj = at('hus', 38, 88, 58), bi = at('bil', 42, 88, 60);
add(2, 'Det regner på huset.', vejr('regn', hj), vejr('snesky', hj), vejr('regn', bi), vejr('sol', hj));
add(2, 'Damen er stærk.', ppl('pigeloefter', 'rum', 84), ppl('drengloefter', 'rum', 84), ppl('pigeyoga', 'rum', 80), ppl('dame', 'rum', 80));
add(2, 'Hun danser.', ppl('damedanser', 'rum', 80), ppl('manddanser', 'rum', 80), ppl('pigelober', 'rum', 76), ppl('dame', 'rum', 80));
const vandp = (n) => sc('vand', at(n, 50, 86, 80));
add(2, 'Drengen ror.', vandp('drengror'), vandp('pigeror'), vandp('drengsurfer'), vandp('drengsvommer'));
add(2, 'Kokken har en kage.', ved('kok', 'kage', 'rum', 62, 40), ved('betjent', 'kage', 'rum', 62, 40), ved('kok', 'fisk', 'rum', 62, 40), ved('kok', 'pizza', 'rum', 62, 40));
const gem = (n) => sc('strand', at(n, 60, 76, 52), at('sten', 50, 96, 60));
add(2, 'Ninjaen gemmer sig.', gem('ninja'), sc('strand', at('ninja', 28, 90, 58), at('sten', 78, 90, 42)), gem('betjent'), gem('kok'));
add(2, 'Koen ser på en blomst.', ved('ko', 'tulipan'), ved('hest', 'tulipan'), ved('ko', 'rodaeble'), ved('ko', 'snegl'));
add(2, 'Der er ild i huset.', sc('dag', at('ild', 52, 46, 40), at('hus', 50, 90, 70), mid('ild', 64, 66, 24)), sc('dag', at('ild', 52, 48, 40), at('bil', 50, 88, 74), mid('ild', 60, 66, 24)), sc('dag', at('hus', 50, 90, 70), sol), sc('dag', at('trae', 50, 90, 76), mid('ild', 42, 48, 30), mid('ild', 62, 42, 26)));
add(2, 'Der er æg i reden.', en('redeaeg', 'dag', 74), en('rede', 'dag', 74), sc('dag', (() => { const k = at('kurv', 50, 88, 66); return [at('aeg', 38, 62, 30), at('aeg', 61, 62, 30), k]; })()), sc('dag', (() => { const k = at('rede', 50, 88, 74); return [k, on('rodfugl', 34, k, 0.5, 0.46)]; })()));
const skin = (bg, h, m) => sc(bg, at(h, 40, 90, 64), mid(m, 80, 20, m === 'sol' ? 32 : 28));
add(2, 'Månen skinner på skibet.', skin('nat', 'skib', 'maane'), skin('vand', 'skib', 'sol'), skin('nat', 'hus', 'maane'), skin('nat', 'skib', 'raket'));
const klip = (d, n, o, x = 74, y = 32) => sc('rum', at(d, 42, 90, 68), mid(n, x, y, 32, o));
add(2, 'Hunden bliver klippet.', klip('puddel', 'saks', { r: -40 }), sc('rum', at('pigeklippes', 50, 92, 76)), klip('sortkat', 'saks', { r: -40 }), klip('puddel', 'borste'));
add(2, 'Bjørnen har hat på.', sc('dag', head('bjornh', 50, 60, 66, 'hat')), sc('dag', head('bjornh', 50, 60, 66, 'krone')), sc('dag', head('grish', 50, 60, 66, 'hat')), sc('dag', head('bjornh', 50, 60, 66, 'briller')));
add(2, 'Grisen har briller på.', sc('dag', head('grish', 50, 60, 66, 'briller')), sc('dag', head('hundh', 50, 60, 66, 'briller')), sc('dag', head('grish', 50, 60, 66, 'krone')), sc('dag', head('grish', 50, 60, 66)));
const lynd = (h, w, bg = 'aften') => sc(bg, at(h, 50, 92, 62), w === 'lyn' ? mid('lyn', 50, 20, 46) : mid(w, 50, 17, 34));
add(2, 'Lynet rammer træet.', lynd('trae', 'lyn'), lynd('trae', 'regn'), lynd('hus', 'lyn'), lynd('trae', 'sol', 'dag'));
const hold = (p, b, s) => { const P = at(p, 50, 92, 90); return sc('rum', P, ihaand(P, b, s)); };
add(2, 'Pigen har en bog.', hold('dame', 'rodbog', 28), hold('mand', 'rodbog', 28), hold('dame', 'fodbold', 26), hold('dame', 'sav', 34));
const spil = (p, i) => { const m = at(p, 50, 92, 90); return sc('rum', m, mid(i, 50, 56, 40)); };
add(2, 'Han spiller guitar.', spil('mand', 'guitar'), spil('dame', 'guitar'), spil('mand', 'tromme'), spil('mand', 'trompet'));
const bolge = (n) => sc('vand', at(n, 50, 86, 80));
add(2, 'Pigen surfer.', bolge('pigesurfer'), bolge('drengsurfer'), bolge('pigesvommer'), bolge('pigeror'));
add(2, 'Pigen kaster en bold.', ppl('pigekaster'), ppl('drengkaster'), ppl('pigevejr'), ppl('pigelober'));
const to = (a, b, bg = 'rum', s = 62) => sc(bg, at(a, 25, 90, s), at(b, 73, 90, s));
add(2, 'Manden og damen danser.', to('manddanser', 'damedanser'), to('manddanser', 'manddanser'), to('mand', 'dame'), to('damedanser', 'damedanser'));
add(2, 'Katten ser en fugl.', ved('sortkat', 'rodfugl'), ved('hund', 'rodfugl'), ved('sortkat', 'mus'), ved('sortkat', 'fisk'));
add(2, 'Han sover.', sc('rum', at('sover', 50, 90, 82), mid('zzz', 70, 28, 26)), sc('rum', at('bader', 50, 90, 82)), sc('rum', at('seng', 50, 90, 82)), sc('rum', at('seng', 36, 84, 66), at('mand', 82, 94, 72)));
const spis = (p, m, s = 30) => sc('dag', at(p, 50, 100, 86), mid(m, 31, 80, s));
add(2, 'Trolden spiser is.', spis('trold', 'is', 38), spis('vampyr', 'is', 38), spis('trold', 'pizza'), spis('trold', 'rodaeble', 26));

// ---------- 3: where is it ----------
const seng = at('seng', 50, 92, 90), stol = at('stol', 50, 96, 92), sofa = at('sofa', 46, 92, 92);
add(3, 'Katten er på sengen.', sc('rum', seng, on('kat', 46, seng)), sc('rum', at('seng', 50, 76, 76), at('kat', 46, 96, 46)), sc('rum', seng, on('puddel', 48, seng)), sc('rum', stol, on('kat', 46, stol)));
const skaerm = at('paraply', 50, 92, 98), lav = at('paraply', 50, 94, 70);
add(3, 'Pingvinen står under paraplyen.', sc('dag', skaerm, at('pingvin', 29, 92, 42)), sc('dag', lav, on('pingvin', 38, lav)), sc('dag', skaerm, at('puddel', 30, 92, 42)), sc('dag', at('paraply', 66, 90, 64), at('pingvin', 18, 92, 38)));
const bilr = at('bil', 50, 88, 78);
add(3, 'Hanen står på bilen.', sc('vej', bilr, on('hane', 38, bilr)), sc('vej', at('bil', 50, 82, 78), at('hane', 44, 97, 42)), sc('vej', bilr, on('kat', 38, bilr)), sc('vej', at('hus', 50, 92, 72), on('hane', 34, at('hus', 50, 92, 72))));
const ost = at('ost', 50, 92, 62);
add(3, 'Musen er bag osten.', sc('rum', at('mus', 24, 84, 48), at('ost', 58, 92, 60)), sc('rum', at('ost', 58, 84, 60), at('mus', 40, 95, 42)), sc('rum', ost, on('mus', 42, ost)), sc('rum', at('kat', 22, 84, 52), at('ost', 58, 92, 60)));
const ned = (b, n, s, o = {}) => { const k = at(b, 50, 92, o.b || 66); return [on(n, s, k, o.u ?? 0.5, o.v ?? 0.6, o.r && { r: o.r }), k]; };
add(3, 'Katten sidder i kurven.', sc('rum', ned('kurv', 'kat', 58, { b: 70, v: 0.7 })), sc('rum', at('kurv', 70, 90, 54), at('kat', 24, 90, 44)), sc('rum', ned('kurv', 'kanin', 58, { b: 70, v: 0.7 })), sc('rum', ned('spand', 'kat', 58, { v: 0.6 })));
const stol2 = at('stol', 50, 97, 100);
add(3, 'Bolden er under stolen.', sc('rum', stol2, at('fodbold', 50, 97, 27)), sc('rum', stol, on('fodbold', 34, stol)), sc('rum', at('stol', 64, 94, 74), at('fodbold', 18, 94, 30)), sc('rum', stol2, at('rodbog', 50, 97, 27)));
add(3, 'Flyet er over huset.', sc('dag', at('hus', 50, 92, 54), mid('fly', 50, 22, 42)), sc('dag', at('hus', 50, 92, 54), mid('helikopter', 50, 22, 40)), sc('dag', at('hus', 64, 82, 62), at('fly', 30, 97, 42)), sc('dag', at('trae', 50, 92, 56), mid('fly', 50, 20, 42)));
add(3, 'Fisken er i badekarret.', sc('rum', ned('badekar', 'fisk', 50, { b: 88, u: 0.34, v: 0.56 })), sc('rum', at('badekar', 62, 90, 70), at('fisk', 16, 94, 30)), sc('rum', ned('badekar', 'and', 42, { b: 88, u: 0.34, v: 0.55 })), sc('rum', ned('spand', 'fisk', 54, { v: 0.5 })));
add(3, 'Koen står foran huset.', sc('dag', at('hus', 56, 82, 76), at('ko', 36, 97, 46)), sc('dag', at('ko', 26, 82, 56), at('hus', 64, 90, 70)), sc('dag', at('hus', 56, 82, 76), at('hest', 36, 97, 46)), sc('dag', at('trae', 58, 82, 78), at('ko', 34, 97, 46)));
const hat = at('hat', 50, 92, 64);
add(3, 'Edderkoppen sidder på hatten.', sc('rum', hat, on('edderkop', 32, hat, 0.5, 0.2)), sc('rum', at('hat', 66, 90, 56), at('edderkop', 20, 92, 32)), sc('rum', hat, on('mus', 34, hat)), sc('rum', at('edderkop', 50, 94, 40), mid('hat', 50, 40, 60)));
const iglas = (n, s = 38) => { const k = at('krukke', 50, 92, 78); return [k, mid(n, 50, 58, s), { ...k, o: { o: 0.18 } }]; };
add(3, 'Nøglen ligger i glasset.', sc('rum', iglas('nogle')), sc('rum', at('krukke', 66, 90, 62), at('nogle', 22, 92, 36)), sc('rum', iglas('myre')), sc('rum', ned('spand', 'nogle', 46, { v: 0.42 })));
add(3, 'Musen er mellem to katte.', sc('rum', at('sortkat', 81, 90, 44), at('sortkat', 19, 90, 44, { f: 1 }), at('mus', 50, 95, 28)), sc('rum', at('hund', 81, 90, 44), at('hund', 19, 90, 44, { f: 1 }), at('mus', 50, 95, 28)), sc('rum', at('mus', 82, 92, 32), at('mus', 18, 92, 32, { f: 1 }), at('sortkat', 50, 92, 38)), sc('rum', at('sortkat', 82, 90, 38), at('sortkat', 45, 90, 38), at('mus', 12, 94, 25)));
add(3, 'Bussen holder foran slottet.', sc('vej', at('slot', 50, 78, 76), at('bus', 50, 97, 50)), sc('vej', at('bus', 20, 82, 56), at('slot', 60, 88, 74)), sc('vej', at('slot', 50, 78, 76), at('traktor', 50, 97, 50)), sc('vej', at('kirke', 50, 78, 76), at('bus', 50, 97, 50)));
const hestr = at('hest', 52, 92, 74), kor = at('ko', 52, 92, 74);
add(3, 'Fuglen sidder på hesten.', sc('dag', hestr, on('rodfugl', 30, hestr)), sc('dag', at('hest', 64, 86, 66), at('rodfugl', 20, 95, 32)), sc('dag', hestr, on('abe', 34, hestr)), sc('dag', kor, on('rodfugl', 30, kor)));
const palme = at('palme', 50, 90, 96);
add(3, 'Der står en stol under palmen.', sc('strand', palme, at('stol', 26, 92, 40)), sc('strand', palme, at('seng', 27, 92, 44)), sc('strand', at('palme', 50, 94, 70), on('stol', 36, at('palme', 50, 94, 70))), sc('strand', skaerm, at('stol', 27, 92, 42)));
const sko = at('sko', 52, 92, 74);
add(3, 'Sneglen er ved siden af skoen.', sc('dag', at('sko', 66, 90, 60), at('snegl', 20, 90, 32)), sc('dag', sko, on('snegl', 32, sko)), sc('dag', at('sko', 66, 90, 60), at('mus', 20, 90, 32)), sc('dag', at('hat', 66, 90, 58), at('snegl', 20, 90, 32)));
add(3, 'Solen er bag skyen.', sc('dag', mid('sol', 38, 32, 50), mid('sky', 58, 46, 62)), sc('dag', mid('sky', 42, 34, 66), mid('sol', 62, 48, 40)), sc('dag', mid('maane', 38, 32, 44), mid('sky', 58, 46, 62)), sc('dag', mid('sol', 30, 36, 46), at('trae', 58, 92, 80)));
const mand = at('mand', 50, 96, 76), dame = at('dame', 50, 96, 76);
add(3, 'Manden har en kat på hovedet.', sc('rum', mand, on('kat', 36, mand)), sc('rum', dame, on('kat', 36, dame)), sc('rum', mand, on('hane', 34, mand)), sc('rum', at('mand', 66, 92, 80), at('kat', 26, 94, 42)));
const over = (bg, h, m) => sc(bg, at(h, 50, 92, 62), mid(m, 50, 20, 40));
add(3, 'Ufoen er over skolen.', over('nat', 'skole', 'ufo'), over('nat', 'skole', 'helikopter'), over('nat', 'kirke', 'ufo'), sc('nat', at('skole', 62, 84, 66), at('ufo', 26, 97, 44)));
add(3, 'Ræven er bag træet.', sc('dag', mid('raevh', 74, 74, 38), at('trae', 46, 90, 86)), sc('dag', at('trae', 46, 86, 84), mid('raevh', 58, 82, 32)), sc('dag', mid('ulvh', 74, 74, 38), at('trae', 46, 90, 86)), sc('dag', mid('raevh', 84, 74, 40), at('hus', 46, 90, 74)));
const traer = at('trae', 50, 94, 92);
add(3, 'Grisen er oppe i træet.', sc('dag', itrae('gris', 40, traer)), sc('dag', at('trae', 62, 84, 78), at('gris', 30, 96, 36)), sc('dag', itrae('kat', 40, traer)), sc('dag', at('hus', 50, 94, 70), on('gris', 36, at('hus', 50, 94, 70))));
add(3, 'En ugle er gået i seng.', sc('rum', seng, on('ugle', 42, seng, 0.33), mid('zzz', 74, 26, 24)), sc('rum', at('seng', 42, 78, 74), at('ugle', 78, 95, 40)), sc('rum', seng, on('pingvin', 42, seng, 0.33), mid('zzz', 74, 26, 24)), sc('rum', stol, on('ugle', 42, stol), mid('zzz', 84, 26, 24)));
add(3, 'Geden står på sofaen.', sc('rum', sofa, on('ged', 44, sofa)), sc('rum', at('sofa', 46, 78, 78), at('ged', 42, 97, 42)), sc('rum', sofa, on('gris', 42, sofa)), sc('rum', ned('badekar', 'ged', 50, { b: 88, u: 0.34, v: 0.66 })));
add(3, 'Hunden er mellem bilen og huset.', sc('dag', at('hus', 80, 84, 48), at('bil', 19, 86, 42), at('hund', 50, 94, 32)), sc('dag', at('hus', 80, 84, 48), at('bil', 19, 86, 42), at('sortkat', 50, 94, 32)), sc('dag', at('hus', 80, 84, 48), at('bil', 46, 88, 42), at('hund', 14, 94, 30)), sc('dag', at('trae', 82, 86, 50), at('bil', 19, 86, 42), at('hund', 50, 94, 32)));
const bagd = (n, d) => sc('rum', at(n, 68, 88, 50), at(d, 40, 92, 84));
add(3, 'Spøgelset er bag døren.', bagd('spoegelse', 'dor'), sc('rum', at('dor', 56, 86, 80), at('spoegelse', 34, 97, 42)), bagd('trold', 'dor'), sc('dag', at('spoegelse', 74, 88, 48), at('trae', 42, 92, 84)));
const husr = at('hus', 50, 94, 68);
add(3, 'Der står en ko på taget.', sc('dag', husr, on('ko', 40, husr)), sc('dag', at('hus', 60, 82, 70), at('ko', 30, 96, 42)), sc('dag', husr, on('hane', 36, husr)), sc('dag', bilr, on('ko', 42, bilr)));
add(3, 'Bananen ligger i støvlen.', sc('rum', ned('stovle', 'banan', 38, { b: 72, u: 0.33, v: 0.24 })), sc('rum', at('stovle', 64, 92, 62), at('banan', 18, 94, 32)), sc('rum', ned('stovle', 'gulerod', 36, { b: 72, u: 0.33, v: 0.24 })), sc('rum', ned('spand', 'banan', 54, { v: 0.44 })));
add(3, 'Flamingoen er på toilettet.', sc('rum', at('toilet', 54, 92, 72), on('flamingo', 46, at('toilet', 54, 92, 72), 0.28, 0.5)), sc('rum', at('toilet', 64, 92, 66), at('flamingo', 20, 94, 44)), sc('rum', at('toilet', 54, 92, 72), on('papegoje', 42, at('toilet', 54, 92, 72), 0.28, 0.5)), sc('rum', ned('badekar', 'flamingo', 54, { b: 84, u: 0.34, v: 0.6 })));

// ---------- 4: two things that must both be right ----------
add(4, 'Den lilla kat er under palmen, og det regner.', sc('strand', at('palme', 42, 90, 88), at('sortkat', 22, 94, 36), mid('regn', 82, 22, 36)), sc('strand', at('palme', 42, 90, 88), at('kat', 22, 94, 36), mid('regn', 82, 22, 36)), sc('strand', at('palme', 42, 90, 88), at('sortkat', 22, 94, 36), mid('sol', 84, 20, 30)), sc('strand', at('stol', 32, 92, 62), on('sortkat', 36, at('stol', 32, 92, 62)), mid('regn', 82, 22, 36)));
const par = (a, b) => sc('dag', at('dame', 26, 80, 66), at('mand', 74, 80, 66), at(a, 26, 97, 32), at(b, 74, 97, 32));
add(4, 'Pigen har en hund, og drengen har en kat.', par('hund', 'sortkat'), par('sortkat', 'hund'), par('hund', 'hund'), par('sortkat', 'sortkat'));
add(4, 'Koen har både hat og briller på.', sc('dag', head('koh', 50, 62, 66, 'hat', 'briller')), sc('dag', head('koh', 50, 62, 66, 'hat')), sc('dag', head('koh', 50, 62, 66, 'briller')), sc('dag', head('grish', 50, 62, 66, 'hat', 'briller')));
const bh = (b, h, w) => sc('dag', at(h, 32, 82, 58), at(b, 66, 96, 48), mid(w, 80, 18, w === 'sol' ? 28 : 34));
add(4, 'Den røde bil holder ved huset, og solen skinner.', bh('bil', 'hus', 'sol'), bh('jeep', 'hus', 'sol'), bh('bil', 'trae', 'sol'), bh('bil', 'hus', 'regn'));
const kh = (k, a, h, b) => sc('dag', at(k, 27, 90, a), at(h, 74, 90, b));
add(4, 'Katten er stor, og hunden er lille.', kh('sortkat', 56, 'hund', 28), kh('sortkat', 28, 'hund', 56), kh('sortkat', 56, 'mus', 28), kh('sortkat', 49, 'hund', 47));
const jagt = (p, b, w) => sc('vej', at(p, 78, 94, 46), at(b, 32, 90, 58), mid(w, 78, 20, w === 'sol' ? 28 : 36));
add(4, 'Manden løber efter bussen, og det sner.', jagt('drenglober', 'bus', 'snesky'), jagt('pigelober', 'bus', 'snesky'), jagt('drenglober', 'taxi', 'snesky'), jagt('drenglober', 'bus', 'regn'));
const aegst = (a, b, n = 'aeg') => sc('rum', stol2, [...Array(a)].map((_, i) => at(n, 50 + (i - (a - 1) / 2) * 21, 54, 26)), [...Array(b)].map((_, i) => at(n, 50 + (i - (b - 1) / 2) * 16, 97, 20)));
add(4, 'Der er to æg på stolen og et æg under den.', aegst(2, 1), aegst(1, 2), aegst(2, 1, 'rodaeble'), aegst(2, 2));
const senghj = (a, b) => sc('rum', at('seng', 50, 80, 80), on(a, 38, at('seng', 50, 80, 80), 0.45), at(b, 74, 98, 34));
add(4, 'Hunden er på sengen, og katten er på gulvet.', senghj('puddel', 'kat'), senghj('kat', 'puddel'), senghj('puddel', 'kanin'), senghj('puddel', 'puddel'));
const nt = (bg, a, h, w) => sc(bg, itrae(a, 40, at(h, 40, 94, 84)), w);
const nh = at('hus', 44, 94, 70);
add(4, 'Det er nat, og uglen sidder i træet.', nt('nat', 'ugle', 'trae', mid('maane', 86, 18, 20)), nt('dag', 'ugle', 'trae', mid('sol', 86, 18, 24)), sc('nat', nh, on('ugle', 32, nh), mid('maane', 86, 18, 20)), nt('nat', 'kat', 'trae', mid('maane', 86, 18, 20)));
const bogf = (f, b) => { const k = at(b, 50, 94, 58); return sc('rum', k, on(f, 40, k)); };
add(4, 'Den gule fugl sidder på en rød bog.', bogf('kylling', 'rodbog'), bogf('rodfugl', 'rodbog'), bogf('kylling', 'blaabog'), sc('rum', at('rodbog', 66, 92, 56), at('kylling', 22, 94, 38)));
const krm = (a, k, b, u = 0.34, v = 0.18) => { const B = at(b, 52, 94, 62), m = on(a, 44, B); return sc('rum', B, m, k ? on('krone', 18, m, u, v) : []); };
add(4, 'En mus med krone på hovedet sidder på en ost.', krm('mus', 1, 'ost', 0.24, 0.3), krm('mus', 0, 'ost'), krm('kat', 1, 'ost', 0.26, 0.24), krm('mus', 1, 'brod', 0.24, 0.3));
const cyk = (p, d, f) => f ? sc('vej', at(p, 70, 88, 56), at(d, 20, 92, 38)) : sc('vej', at(p, 34, 88, 60), at(d, 80, 92, 38));
add(4, 'Pigen cykler, og en gås løber efter hende.', cyk('pigecykler', 'gaas'), cyk('drengcykler', 'gaas'), cyk('pigecykler', 'hund'), cyk('pigecykler', 'gaas', 1));
const tre = (a, b, c) => sc('dag', at(a, 18, 90, 42), at(b, 50, 92, 32), at(c, 82, 90, 42));
add(4, 'Der er to træer med et lille hus imellem.', tre('trae', 'hus', 'trae'), tre('hus', 'trae', 'hus'), tre('trae', 'bil', 'trae'), sc('dag', at('hus', 15, 92, 32), at('trae', 47, 90, 42), at('trae', 82, 90, 42)));
const ba = (p, a, b) => { const P = at(p, 48, 94, 90); return sc('dag', P, a === 'ballon' ? mid(a, 74, 38, 46) : mid(a, 77, 42, 42), ihaand(P, b, 28)); };
add(4, 'Drengen har en ballon og en is.', ba('mand', 'ballon', 'is'), ba('dame', 'ballon', 'is'), ba('mand', 'ballon', 'kage'), ba('mand', 'drage', 'is'));
const badh = (d, a, b) => { const k = at('badekar', 36, 92, 68), s = at('stol', 84, 92, 42), h = on(d, 42, k, 0.34, 0.56); return sc('rum', h, a ? on(a, 24, h, 0.5, 0.26) : [], k, s, b ? on(b, 25, s) : []); };
add(4, 'Bjørnen er i bad, og hatten ligger på stolen.', badh('bjornh', 0, 'hat'), badh('bjornh', 'hat', 0), badh('grish', 0, 'hat'), badh('bjornh', 0, 'krone'));
const paabil = (b, h, ...w) => { const k = at(b, 50, 94, 78), q = on(h, 42, k, 0.56, 0.36); return sc('vej', q, w.map((a) => mid(a, q.X + (HEAD[h][3] - 0.5) * 42, q.Y + (HEAD[h][4] - 0.5) * 42, 42 * HEAD[h][5])), k); };
add(4, 'En gris med solbriller kører i en rød bil.', paabil('bil', 'grish', 'solbriller'), paabil('bil', 'grish'), paabil('bil', 'hundh', 'solbriller'), paabil('jeep', 'grish', 'solbriller'));
const mark = (n, c, d) => sc('dag', [...Array(c)].map((_, i) => at(n, 50 + (i - (c - 1) / 2) * 31, 74, 32)), at(d, 50, 97, 34));
add(4, 'Der er tre får og en hund på marken.', mark('faar', 3, 'hund'), mark('faar', 2, 'hund'), mark('ko', 3, 'hund'), mark('faar', 3, 'sortkat'));
const stak = (a, b, c) => { const A = at(a, 50, 97, 50), B = on(b, 40, A), C = on(c, 30, B); return sc('dag', A, B, C); };
add(4, 'Hanen står på grisen, og grisen står på koen.', stak('ko', 'gris', 'hane'), stak('gris', 'ko', 'hane'), stak('ko', 'gris', 'kat'), stak('hest', 'gris', 'hane'));
const ryg = (a, sa, b, sb) => { const A = at(a, 52, 94, sa); return sc('dag', A, on(b, sb, A)); };
add(4, 'En lille abe sidder på en stor elefant.', ryg('elefant', 80, 'abe', 32), ryg('abe', 62, 'elefant', 32), ryg('elefant', 80, 'papegoje', 32), sc('dag', at('elefant', 64, 88, 72), at('abe', 18, 94, 34)));
const ind = (k, a, b) => { const K = at(k, 50, 94, 74), v = k === 'kurv' ? 0.5 : 0.36; return sc('rum', on(a, 32, K, 0.33, v), b ? on(b, 32, K, 0.68, v) : [], K); };
add(4, 'Der ligger en gulerod og et æble i kurven.', ind('kurv', 'gulerod', 'rodaeble'), ind('kurv', 'gulerod', 'banan'), ind('kurv', 'fisk', 'rodaeble'), ind('spand', 'gulerod', 'rodaeble'));
const spog = (a, m, b) => sc('nat', at(a, 34, 100, 72), mid(m, 20, 82, 30), at(b, 82, 92, 36), maane);
add(4, 'Vampyren spiser pizza, og spøgelset vil smage.', spog('vampyr', 'pizza', 'spoegelse'), spog('vampyr', 'is', 'spoegelse'), spog('trold', 'pizza', 'spoegelse'), spog('vampyr', 'pizza', 'robot'));
const rak = (r, m, k) => sc('nat', mid(m, 80, 20, 26), mid(r, 48, 40, 34), at(k, 22, 95, 36), stj[0], at('sten', 78, 95, 22));
add(4, 'Raketten flyver op til månen, og en ko ser på.', rak('raket', 'maane', 'ko'), rak('helikopter', 'maane', 'ko'), rak('raket', 'planet', 'ko'), rak('raket', 'maane', 'hest'));
const tur = (bg, p, d) => sc(bg, at(p, 66, 90, 74), at(d, 24, 94, 40));
add(4, 'Pigen går tur med sin hund i sneen.', tur('sne', 'pigegaar', 'hund'), tur('strand', 'pigegaar', 'hund'), tur('sne', 'drenggaar', 'hund'), tur('sne', 'pigegaar', 'gaas'));
const dk = (p, k, s) => sc('rum', at(p, 34, 88, 64), at(k, 74, 86, 50), at(s, 54, 98, 24));
add(4, 'Manden danser med en kaktus, og en kat ser på.', dk('manddanser', 'kaktus', 'kat'), dk('damedanser', 'kaktus', 'kat'), dk('manddanser', 'snemand', 'kat'), dk('manddanser', 'kaktus', 'and'));
const klods = (a, b) => { const K = at('isklods', 34, 78, 48); return sc('vand', K, on(a, 38, K), at(b, 76, 94, 42)); };
add(4, 'Pingvinen står på isen, og der er en haj i vandet.', klods('pingvin', 'haj'), klods('kanin', 'haj'), klods('pingvin', 'krabbe'), klods('haj', 'pingvin'));
add(4, 'Kokken har tre æg, men kun ét brød.', sc('rum', at('kok', 50, 73, 60), at('brod', 84, 95, 28), [14, 33, 52].map((x) => at('aeg', x, 95, 25))), sc('rum', at('kok', 50, 73, 60), at('aeg', 84, 95, 25), [14, 36, 58].map((x) => at('brod', x, 95, 25))), sc('rum', at('kok', 50, 73, 60), at('brod', 84, 95, 28), [22, 46].map((x) => at('aeg', x, 95, 25))), sc('rum', at('betjent', 50, 73, 60), at('brod', 84, 95, 28), [14, 33, 52].map((x) => at('aeg', x, 95, 25))));
add(4, 'Hesten står på bilen, og manden står ved siden af.', sc('vej', at('bil', 38, 92, 66), on('hest', 40, at('bil', 38, 92, 66)), at('mand', 86, 94, 60)), sc('vej', at('bil', 38, 92, 66), on('mand', 48, at('bil', 38, 92, 66)), at('hest', 84, 94, 34)), sc('vej', at('bil', 38, 92, 66), on('hest', 40, at('bil', 38, 92, 66)), at('dame', 86, 94, 60)), sc('vej', at('bil', 38, 92, 66), on('ko', 40, at('bil', 38, 92, 66)), at('mand', 86, 94, 60)));
const snem = (n, p, bg, w) => sc(bg, at(n, 36, 94, 66), p ? at('paraply', 62, 72, 56) : [], mid(w, 85, 16, w === 'sol' ? 24 : 30));
add(4, 'Snemanden har en paraply, for solen skinner.', snem('snemand', 1, 'dag', 'sol'), snem('snemand', 0, 'dag', 'sol'), snem('pingvin', 1, 'dag', 'sol'), snem('snemand', 1, 'dag', 'snesky'));

// ---------- 5: riddles ----------
const gaade = (t, ...n) => add(5, t, ...n.map((k) => en(k, 'tom', 70)));
gaade('Det er gult, og det er surt.', 'citron', 'banan', 'rodaeble', 'ost');
gaade('Den har otte ben, og den laver et net.', 'edderkop', 'bi', 'krabbe', 'myre');
gaade('Den bor i havet og har otte arme.', 'blaeksprutte', 'haj', 'hval', 'edderkop');
gaade('Man kan låse en dør op med den.', 'nogle', 'aabenlaas', 'dor', 'ske');
gaade('Man drikker den, og den er varm.', 'kaffe', 'saft', 'ild', 'maelk');
gaade('Man ser den på himlen, når det er nat.', 'maane', 'sol', 'lampe', 'regnbue');
gaade('Den har en lang hals og mange pletter.', 'giraf', 'svane', 'leopard', 'zebra');
gaade('Den er langsom og har sit hus på ryggen.', 'snegl', 'orm', 'hus', 'hest');
gaade('Man har den om halsen, når det er koldt.', 'halstorklaede', 'handsker', 'slips', 'stovle');
gaade('Den kan flyve, men den er ikke et dyr.', 'fly', 'orn', 'bi', 'bus');
gaade('Man bruger den, når det regner.', 'paraply', 'solbriller', 'solhat', 'badedragt');
gaade('Den har to hjul og ingen motor.', 'cykel', 'motorcykel', 'bil', 'kaelk');
gaade('Han er lavet af sne og har hat på.', 'snemand', 'hat', 'snefnug', 'pingvin');
gaade('Man sover i det, når man er på tur.', 'telt', 'seng', 'kompas', 'rygsaek');
gaade('Den har mange tænder, men den kan ikke bide.', 'kam', 'krokodille', 'haj', 'ske');
gaade('Den viser, hvad klokken er.', 'ur', 'klokke', 'kalender', 'kompas');
gaade('Den gør, når der er nogen ved døren.', 'hundh', 'kath', 'klokke', 'dor');
gaade('Med den kan man se ud til stjernerne.', 'kikkert', 'mikroskop', 'spejl', 'stjerne');
gaade('Den skal i munden, men man må ikke spise den.', 'tandborste', 'slik', 'gulerod', 'kost');
gaade('Den er fuld af huller, men den kan godt holde på vand.', 'svamp', 'ost', 'spand', 'kurv');
gaade('Det er hvidt, og det kommer fra en ko.', 'maelk', 'ost', 'aeg', 'faar');
gaade('Den er rød, og man kan ringe med den.', 'telefon', 'mobil', 'klokke', 'rodaeble');
gaade('Det ligger i en rede, og der er en unge i det.', 'aeg', 'fjer', 'sten', 'due');
gaade('Den er stor og grå og har en snabel.', 'elefant', 'naesehorn', 'mammut', 'mus');
gaade('Den er rød med sorte prikker, og den kan flyve.', 'mariehone', 'jordbaer', 'bi', 'rodfugl');
gaade('Det står i stuen til jul, og så bliver det smidt ud.', 'juletrae', 'sofa', 'graeskar', 'snemand');
gaade('Den kan både tale og synge, men den har ingen mund.', 'radio', 'papegoje', 'sanger', 'tromme');
gaade('Det er meget tungt, men det flyder på vandet.', 'skib', 'anker', 'fjer', 'sten');
gaade('Den flyver om natten og sover med hovedet nedad.', 'flagermus', 'ugle', 'dovendyr', 'sommerfugl');
gaade('Den bliver til en prins, hvis man kysser den.', 'froh', 'krone', 'mund', 'snegl');
gaade('Det bliver mindre og mindre, mens det lyser.', 'lys', 'lampe', 'lommelygte', 'sol');
gaade('Den har fire ben, men den kan ikke gå.', 'stol', 'hest', 'kat', 'slange');

// ---------- 6: think first ----------
const ud = (p, w, u = 1) => sc('dag', at(p, 40, 94, 70), u ? at('paraply', 52, 62, 54) : [], mid(w, 84, 17, w === 'sol' ? 26 : 32));
add(6, 'Drengen har en paraply med, men det regner ikke.', ud('mand', 'sol'), ud('mand', 'regn'), ud('dame', 'sol'), ud('mand', 'sol', 0));
const sjov = (a, b) => sc('rum', at(a, 24, 88, 46), at(b, 76, 96, 52));
add(6, 'Pigen synes ikke, at klovnen er sjov.', sjov('klovn', 'surpige'), sjov('klovn', 'gladpige'), sjov('klovn', 'surdreng'), sjov('trold', 'surpige'));
const aebl = (d, c) => sc('rum', at(d, 50, 70, 54), [...Array(c)].map((_, i) => at('rodaeble', 50 + (i - (c - 1) / 2) * 30, 96, 25)));
add(6, 'Der var tre æbler. Nu har hunden spist det ene.', aebl('hund', 2), aebl('hund', 3), aebl('hund', 1), aebl('sortkat', 2));
const tag = (a, b, n = 'rodfugl') => { const k = at('hus', 46, 92, 74), u = a === 3 ? [0.26, 0.5, 0.74] : a === 2 ? [0.32, 0.68] : [0.5]; return sc('dag', k, u.map((q) => on(n, 24, k, q, 0.1 + Math.abs(q - 0.5) * 0.8 + 0.03)), b ? [...Array(b)].map((_, i) => at(n, 86 - i * 64, 97, 24)) : []); };
add(6, 'Fuglene sad på taget. Kun én er hoppet ned.', tag(2, 1), tag(3, 0), tag(1, 2), tag(2, 1, 'kat'));
const opst = (a, b) => { const s = at('stol', 32, 92, 72); return sc('rum', s, a ? on(a, 38, s) : [], b ? at(b, 80, 95, 38) : []); };
add(6, 'Katten ville op på stolen, men hunden stod der allerede.', opst('hund', 'sortkat'), opst('sortkat', 'hund'), opst(0, 'sortkat'), opst('hund', 'mus'));
add(6, 'Det er ikke rødt, og det er ikke grønt. Men man kan spise det.', en('banan'), en('rodaeble'), en('gronaeble'), en('stjerne'));
const bri = (p, d, a) => { const P = at(p, 76, 92, 80), K = at('spand', 30, 95, 52), D = mid(d, 30, 50, 44), k = HEAD[d]; return sc('rum', P, D, K, a === 'p' ? mid('briller', P.X, P.Y - 0.335 * 80, 18) : mid('briller', D.X + (k[3] - 0.5) * 44, D.Y + (k[4] - 0.5) * 44, 44 * k[5])); };
add(6, 'Hun leder efter sine briller. Det er hunden, der har dem på.', bri('dame', 'hundh', 'd'), bri('dame', 'hundh', 'p'), bri('mand', 'hundh', 'd'), bri('dame', 'kath', 'd'));
add(6, 'Mus kan godt lide ost. Men den her mus vil hellere have en bog.', ved('mus', 'rodbog', 'rum'), ved('mus', 'ost', 'rum'), ved('kat', 'rodbog', 'rum'), ved('mus', 'kage', 'rum'));
const kor2 = (k, d) => { const T = at(k, 50, 94, 84); return sc('dag', on(d, 42, T, k === 'traktor' ? 0.6 : 0.56, k === 'traktor' ? 0.25 : 0.36), T); };
add(6, 'I dag er det koen, der skal køre traktoren.', kor2('traktor', 'koh'), kor2('traktor', 'grish'), sc('dag', at('traktor', 62, 84, 66), at('ko', 24, 96, 42)), kor2('bil', 'koh'));
const lige = (a, b) => sc('rum', a.map((n, i) => at(n, a.length > 1 ? 50 + (i - (a.length - 1) / 2) * 44 : 50, 52, 38)), b.map((n, i) => at(n, 50 + (i - (b.length - 1) / 2) * 44, 94, 38)));
add(6, 'Der er lige så mange hunde, som der er katte.', lige(['hund', 'sortkat'], ['sortkat', 'hund']), lige(['hund', 'sortkat'], ['sortkat', 'sortkat']), lige(['hund', 'hund'], ['sortkat', 'hund']), lige(['hund'], ['sortkat', 'hund']));
add(6, 'Snemanden er taget på ferie, hvor der er varmt.', sc('strand', at('palme', 74, 84, 66), at('snemand', 34, 94, 56), mid('sol', 20, 16, 26)), sc('sne', at('gran', 74, 84, 66), at('snemand', 34, 94, 56), mid('snesky', 22, 18, 34)), sc('strand', at('palme', 74, 84, 66), at('pingvin', 34, 94, 52), mid('sol', 20, 16, 26)), sc('sne', at('gran', 74, 84, 66), at('pingvin', 34, 94, 52), mid('snesky', 22, 18, 34)));
const lob = (...n) => sc('dag', n.map((k, i) => at(k, 18 + i * 32, 88, 35)));
add(6, 'Hesten går først, og grisen går sidst.', lob('hest', 'ko', 'gris'), lob('gris', 'ko', 'hest'), lob('ko', 'hest', 'gris'), lob('hest', 'gris', 'ko'));
const ude = (k, w) => sc('dag', at('hus', 32, 80, 54), at(k, 70, 94, 46), mid(w, 78, 18, w === 'sol' ? 28 : 36));
add(6, 'Katten går aldrig ud, når det regner. Nu er den ude.', ude('sortkat', 'sol'), ude('sortkat', 'regn'), ude('hund', 'sol'), sc('rum', mid('vindue', 72, 30, 34), at('sortkat', 36, 92, 52)));
const hjer = (a, b, x = 'rodthjerte', y = 'blaathjerte') => sc('tom', GRID[4].map(([h, v], i) => mid(i < a ? x : y, h, v, 42)));
add(6, 'To af hjerterne er røde. Resten er blå.', hjer(2), hjer(1), hjer(3), hjer(2, 0, 'rodthjerte', 'gronthjerte'));
const tyv = (a, b, x = 'pizza') => sc('rum', at(a, 28, 72, 48), at(x, 28, 96, 30), at(b, 76, 76, 48, { f: 1 }));
add(6, 'Det var ikke hunden, der tog pizzaen. Det var katten.', tyv('sortkat', 'hund'), tyv('hund', 'sortkat'), tyv('mus', 'hund'), tyv('sortkat', 'hund', 'fisk'));
const skr = (a, b) => sc('rum', at(a, 27, 88, 46), at(b, 74, 88, 46));
add(6, 'Den ene sko er blå, men det er den anden ikke.', skr('blaasko', 'rodsko'), skr('blaasko', 'blaasko'), skr('rodsko', 'sko'), skr('blaabog', 'rodsko'));
const tohov = (a, b, ca, cb) => sc('dag', head(a, 27, 64, 46, ...ca), head(b, 74, 64, 46, ...cb));
add(6, 'Ingen af dyrene har hat på.', tohov('koh', 'grish', [], []), tohov('koh', 'grish', ['hat'], []), tohov('koh', 'grish', [], ['hat']), tohov('koh', 'grish', ['hat'], ['hat']));
add(6, 'Kun ét af dyrene har krone på, og det er ikke løven.', tohov('loveh', 'abeh', [], ['krone']), tohov('loveh', 'abeh', ['krone'], []), tohov('loveh', 'abeh', ['krone'], ['krone']), tohov('loveh', 'abeh', [], ['hat']));
add(6, 'Bilen er væk. Kun huset og træet er her endnu.', sc('dag', at('hus', 28, 86, 50), at('trae', 76, 86, 50)), sc('dag', at('hus', 28, 86, 50), at('bil', 74, 90, 48)), sc('dag', at('bil', 28, 90, 48), at('trae', 76, 86, 50)), sc('dag', at('hus', 28, 80, 50), at('trae', 76, 80, 50), at('bil', 50, 97, 36)));
const perr = (p, t, k) => sc('vej', t ? at('tog', 30, 84, 58) : [], at(p, t ? 76 : 62, 94, 66), at(k, t ? 54 : 32, 96, t ? 28 : 34));
add(6, 'Toget er kørt, og damen står der stadig med sin kuffert.', perr('dame', 0, 'kuffert'), perr('dame', 1, 'kuffert'), perr('mand', 0, 'kuffert'), perr('dame', 0, 'hund'));
const isd = (a, n) => { const P = a.map((p, i) => at(p, a.length > 1 ? 30 + i * 44 : 50, 92, 84)); return sc('strand', P, P.slice(0, n).map((q) => ihaand(q, 'is', 27))); };
add(6, 'Der er to børn, men kun én is.', isd(['dame', 'mand'], 1), isd(['dame', 'mand'], 2), isd(['mand'], 1), isd(['dame', 'mand'], 0));
add(6, 'Elefanten tror, at ingen kan se den bag blomsten.', sc('dag', at('elefant', 54, 90, 78), at('tulipan', 30, 96, 42)), sc('dag', at('mus', 64, 90, 40), at('tulipan', 48, 92, 72)), sc('dag', at('elefant', 70, 86, 62), at('hus', 36, 92, 70)), sc('dag', at('giraf', 54, 90, 80), at('tulipan', 30, 96, 42)));
const bange = (a, b) => { const s = at('stol', 64, 92, 74); return sc('rum', s, on(a, 40, s), at(b, 18, 95, 28)); };
add(6, 'Hunden er bange for musen, så den er hoppet op på stolen.', bange('hund', 'mus'), bange('mus', 'hund'), bange('hund', 'snegl'), bange('sortkat', 'mus'));
const kl = (u, bg, w) => sc(bg, mid(u, 42, 56, 62), w);
add(6, 'Klokken er tre, og det er midt om natten.', kl('kl3', 'nat', [maane, stj[0]]), kl('kl3', 'dag', sol), kl('kl9', 'nat', [maane, stj[0]]), kl('kl6', 'nat', [maane, stj[0]]));
const rest = (p, ...m) => sc('rum', at(p, 74, 92, 80), m.map((x, i) => at(x, m.length > 1 ? 18 + i * 31 : 27, 94, m.length > 1 ? 33 : 38)));
add(6, 'Først spiste han pizzaen. Nu er der kun kagen tilbage.', rest('mand', 'kage'), rest('mand', 'pizza'), rest('mand', 'kage', 'pizza'), rest('dame', 'kage'));
const dr = (a, sa, b, sb) => sc('aften', at(a, sa > sb ? 34 : 18, 90, sa), at(b, sa > sb ? 82 : 64, 90, sb));
add(6, 'I min drøm var musen større end huset.', dr('mus', 66, 'hus', 28), dr('mus', 28, 'hus', 66), dr('kat', 66, 'hus', 28), dr('mus', 66, 'trae', 28));
const hoj = (a, b, c, p = 'dame') => sc('strand', at('kaktus', a > 60 ? 33 : 20, 88, a), at(p, a > 60 ? (b < 30 ? 60 : 67) : 52, 93, b), at('hund', c > 30 ? 80 : 87, 95, c));
add(6, 'Kaktussen er højere end pigen, og hunden er mindst.', hoj(80, 54, 24), hoj(40, 86, 24), hoj(80, 28, 40), hoj(80, 54, 24, 'mand'));
add(6, 'Der er en hat til hver, og der er én til overs.', sc('rum', at('hund', 27, 56, 40), at('sortkat', 73, 56, 40), [20, 50, 80].map((x) => at('hat', x, 92, 27))), sc('rum', at('hund', 27, 56, 40), at('sortkat', 73, 56, 40), [30, 70].map((x) => at('hat', x, 92, 27))), sc('rum', at('hund', 27, 56, 40), at('sortkat', 73, 56, 40), at('hat', 50, 92, 27)), sc('rum', at('hund', 27, 56, 40), at('sortkat', 73, 56, 40), [20, 50, 80].map((x) => at('krone', x, 92, 27))));
const strom = (a, b) => sc('rum', at(a, 36, 88, 62), mid(b, 82, 62, 40));
add(6, 'Robotten står helt stille, for den mangler strøm.', strom('robot', 'tomtbatteri'), strom('robot', 'fuldtbatteri'), strom('trold', 'tomtbatteri'), strom('robot', 'pizza'));
const ulv = (m, h) => sc('nat', mid(m, 76, 24, 36), at(h, 38, 94, 58), stj[0], stj[1]);
add(6, 'Månen er fuld, og manden er blevet til en ulv.', ulv('maane', 'ulvh'), ulv('halvmaane', 'ulvh'), ulv('maane', 'ungmand'), ulv('maane', 'raevh'));

export const SENTENCES = Object.values(L).flat();
