import { Game, type BotMove, type Pt } from '../scenes/game';
import type { G, Node, Target } from '../engine/scene';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, fill, line, live, oval, path, poly, shadow, sprite } from '../art/kit';
import { crystal, glow, wash } from '../art/envs';
import { dyr } from '../art/dyr';
import { icon } from '../art/icons';
import { sprite2 } from '../art/places';
import { bell, hiss, say, sfx, speaking, tone, type Line } from '../engine/audio';
import { TAU, clamp, dark, ease, lerp, light, pick, rand, seeded, shuffle } from '../engine/util';
import { nyt, opgave, store, type Typer } from '../store';
import { letter, spell, word, type WordId } from '../words';
import { cardRow, hop, quiet } from './rim';
import { TILE_C, big, tile } from './lyd';

/** Ordene efter, hvor meget de staves, som de lyder. 1 = helt lige til, 3 = med en stum eller blød lyd. */
const LET: WordId[] = ['sol', 'kat', 'hat', 'mus', 'hus', 'bus', 'bil', 'pil', 'sok', 'kok', 'is', 'ko', 'te', 'fe', 'nat', 'aal', 'aeg'];
const MELLEM: WordId[] = ['sko', 'ost', 'ske', 'sky', 'bro', 'stol', 'fisk', 'hest', 'fest', 'vest', 'gris', 'baal', 'skat', 'rose', 'pose'], SVAER: WordId[] = ['kost', 'skaal', 'tog', 'bog', 'mand', 'tand', 'vand', 'and', 'lampe', 'krone', 'robot', 'banan'];
const nr = (w: WordId) => [...spell(w).toUpperCase()], VOKAL = 'AEIOUYÆØÅ', ALFABET = [...'ABDEFGHIKLMNOPRSTUVÆØÅ'];
const noegle = (ch: string) => ({ Æ: 'ae', Ø: 'oe', Å: 'aa' } as Record<string, string>)[ch] ?? ch.toLowerCase(), navn = (ch: string) => letter(noegle(ch)), iOrd = (t: string) => STAV.find((w) => nr(w).join('') === t);
export const STAV = [...LET, ...MELLEM, ...SVAER];
/** Rigtige danske ord, som ikke er på billederne. Et bogstav, der laver ét af dem, må ikke ligge som forkert svar. */
const LOVLIGE = new Set(`BID BIP BIS BIT BIN BOD BOR BOV BOB BON BOP BOA BOM BRY BRÅ BRU BUD BUE BUK BUM BUR BUT BUH BAG BIG BUG BØG BAL BUL BYL BEL BIO BAS BÅS BØS BÅD BÅT FEDT FELT FISE FINK FÅ FY FI FA FUSK FÆSK FAST FUST GRIB GRIN GRIM GRIL GRÆS GRUS GRØS GLIS HAD HAK HAL HAM HAN HAR HAV HAG HAS HESE HELT HEDT HENT HEFT HUD HUE HUG HUL HUN HUK HUM HUT HES HIS HOS HÅS HÆS HAST HOST HØST HIT HOT HET IL IH IN ID KAN KAM KAP KAR KAJ KAB KAS KOSE KOM KOP KOR KOG KOS KOB KOL KON KORT KØ KY KA KIK KUK KÆK KAK KAST KYST KIST KIT KUT KOT MANE MANI MANG MUR MUG MUM MUT MUD MUH MUND MIND MEND MAS MIS MOS MES MÅS NAP NAG NAR NAV NAS NET NIT NYT NUT NOT OSE ORT ODT PIP PIS PIK PIN PIT PIG PIB POST POLE POTE PORE PODE PÆL PAL POL PUL PUSE PISE PASE PESE ROSA ROST ROBE RODE ROTE ROLE RISE RUSE RASE RYSE SKAB SKAL SKAM SKAR SKAF SKAK SKAV SKI SKÅ SKU SKEL SKIL SKYL SKUL SKOL SKIT SKOT SKYT SKUT SKÅR SKÅN SKÅT SOM SOD SOV SOG SOT SOS STOP STOR STOD STOF STOK STIL STAL STEL STÅL SPAT STAT SLAT SVAT SNE SPE SLE SUK SÆK SIK SAL SUL SYL SÆL SIL SEL SNO SLO SPOL SPY SLY STY SNÅL TANG TANK TANT TOV TOM TOP TOR TOT TON TO TI TÅ TA TY TØ TAG TIG TYG TUG TØG TÅG TYND TÆND VANE VANT VANG VENT VEND VIND VUND VIST VÅST BAND LAND RAND SAND FAT MAT PAT RAT SAT TAT BAT GAT LAT VAT DAT AT BE DE HE LE NE SE VE GE ME RE BEST GEST PEST REST TEST LEST NEST MEST EG OG ÅG UG FIL HIL KIL MIL SIL TIL VIL DIL NIL DISK RISK PISK VISK MISK IKE ØKO AL EL ØL UL ÆL OL BO DO GO HO JO LO MO NO RO SO FO PO DOG LOG FOG SOG MOG ROG BOK DOK NOK ROK TOK HOK LOK OK MOK FOL GOL HOL JOL MOL TOL BOL NOL VOL DOSE HOSE NOSE MOSE LOSE TOSE MOST TOST LOST PRIS KRIS BRIS TRIS FRIS TRO FRO KRO PRO GRO OS ES AS US ÅS ØST IST EST AST LUS RUS PUS SUS DUS GUS KUS FUS KÅL MÅL NÅL PÅL TÅL ÅR ÅD ÅH ÅB ÅE ÆR ÆT ÆD ÆH ÆV ÆB ÆS ANE MÆND ÅND OND PØSE POPE RÆSE SÅL TV URO IRIS SKA SKÆL GRIF GRIP GRID GROS BRÆ BOT BOS BOB BIE PIF PIE POKE MUK HUB HIST ATOL STOA KAG FÆ END GOK MANA HAP PIV POG IT IO VRIS BEG LAMPER LAMPET KRONER BANAL STAND SPAND BLAND ROBE KRONE`.split(' '));

/** Et rigtigt ord, som der ikke er et billede til. */
export const lovligt = (t: string) => LOVLIGE.has(t) && !iOrd(t);
/** Fra ét ord til et andet: byt et bogstav, læg ét til, eller tag ét væk. */
export interface Trin { fra: WordId; til: WordId; k: 'byt' | 'til' | 'fra'; pos: number; ch: string }
const trin = (a: WordId, b: WordId): Trin | null => {
  const A = nr(a), B = nr(b); if (A.length === B.length) { const d = A.flatMap((c, i) => (c !== B[i] ? [i] : [])); return d.length === 1 ? { fra: a, til: b, k: 'byt', pos: d[0], ch: B[d[0]] } : null; }
  const [L, K] = A.length > B.length ? [A, B] : [B, A]; if (L.length - K.length !== 1) return null; const p = L.findIndex((_, i) => L.filter((__, j) => j !== i).join('') === K.join('')); return p < 0 ? null : { fra: a, til: b, k: A.length < B.length ? 'til' : 'fra', pos: p, ch: L[p] };
};
export const TRIN = STAV.flatMap((a) => STAV.flatMap((b) => { const t = a === b ? null : trin(a, b); return t ? [t] : []; }));

/** for/slut/vokal = ét bogstav mangler. hel = hele ordet. byt, til, fra = lav ordet om til et andet. kaede = flere trin i træk. */
export const TYPER = { for: [1, 3], slut: [1, 4], vokal: [2, 5], hel: [3, 8], byt: [4, 8], til: [5, 8], fra: [5, 8], kaede: [7, 8] } satisfies Typer<string>;
export type Slags = keyof typeof TYPER;
export interface Opg { ord: WordId; /** Pladserne, der er tomme fra starten. */ huller: number[]; brikker: string[]; trin: Trin[] }
/** Bogstaver, der gerne må ligge som forkerte svar i hullet. Ordene på billederne må godt blive til, for dem kan Dryp sige noget om. */
const lokke = (A: string[], pos: number, n: number, ord: boolean, sæt = true) => {
  const ret = A[pos], v = VOKAL.includes(ret), ud = (c: string) => { const t = A.map((x, i) => (i === pos ? c : x)).join(''); return c !== ret && !(sæt && LOVLIGE.has(t)) && (ord || !iOrd(t)); }, l = shuffle(ALFABET).filter(ud), ens = l.filter((c) => VOKAL.includes(c) === v), rigtige = ord ? ens.filter((c) => iOrd(A.map((x, i) => (i === pos ? c : x)).join(''))) : [];
  return [...new Set([...rigtige.slice(0, 1), ...ens, ...l])].slice(0, n);
};
/** Laver en opgave. Ren, så tests/opgaver.mjs kan prøve tusinder. */
export function lavStav(type: Slags, lv: number, vaelg: (navn: string, l: string[]) => string = (_, l) => pick(l)): Opg {
  if (type === 'byt' || type === 'til' || type === 'fra') { const a = vaelg('lyd.stav.' + type, TRIN.filter((t) => t.k === type && (lv > 5 || !SVAER.includes(t.til) || !SVAER.includes(t.fra))).map((t) => t.fra + '>' + t.til)), t = TRIN.find((x) => x.fra + '>' + x.til === a)!; return { ord: t.fra, huller: [], trin: [t], brikker: brikker(t, lv) }; }
  if (type === 'kaede') for (;;) { let w = vaelg('lyd.stav.kaede', [...new Set(TRIN.map((t) => t.fra))]) as WordId; const start = w, gaaet = [w], l: Trin[] = []; while (l.length < (lv < 8 ? 2 : 3)) { const m = shuffle(TRIN.filter((t) => t.fra === w && !gaaet.includes(t.til)))[0]; if (!m) break; l.push(m); w = m.til; gaaet.push(w); } if (l.length === (lv < 8 ? 2 : 3)) return { ord: start, huller: [], trin: l, brikker: brikker(l[0], lv) }; }
  const pulje = lv < 3 ? LET : lv < 5 ? [...LET, ...MELLEM] : [...MELLEM, ...LET.filter((w) => nr(w).length > 2), ...(lv > 5 ? SVAER : [])];
  if (type === 'hel') { const w = vaelg('lyd.stav', pulje.filter((x) => nr(x).length <= (lv < 5 ? 3 : 5) && (lv < 7 || nr(x).length > 3))) as WordId, A = nr(w), x = shuffle(ALFABET).filter((c) => !A.includes(c)).slice(0, lv < 5 ? 0 : lv < 7 ? 1 : 2); return { ord: w, huller: A.map((_, i) => i), trin: [], brikker: shuffle([...A, ...x]) }; }
  const w = vaelg('lyd.stav', pulje.filter((x) => { const A = nr(x); return A.length > 2 && A.length < 5 && (type !== 'vokal' || (VOKAL.includes(A[1]) && !VOKAL.includes(A[0])) || VOKAL.includes(A[2])) && (type !== 'for' || !VOKAL.includes(A[0])) && (type !== 'slut' || !VOKAL.includes(A.at(-1)!)); })) as WordId, A = nr(w), pos = type === 'for' ? 0 : type === 'slut' ? A.length - 1 : A.findIndex((c, i) => i > 0 && VOKAL.includes(c));
  return { ord: w, huller: [pos], trin: [], brikker: shuffle([A[pos], ...lokke(A, pos, lv < 2 ? 1 : lv < 4 ? 2 : 3, lv > 2)]) };
}
export function brikker(t: Trin, lv: number) { return t.k === 'fra' ? [] : shuffle([t.ch, ...lokke(nr(t.til), t.pos, lv < 6 ? 2 : 3, true)]); }

interface Brik { ch: string; n: Node }
interface Plads { ch: string | null; /** Stod der fra starten. */ fast: boolean; n: Node; t: Target; lys: number }

/** Skattekisten: når ordet er stavet rigtigt, springer låget op, og billedet hopper ud. */
export class LydStav extends Game {
  id = 'lyd' as const;
  maxLevel = 8; need = 2;
  private type: Slags = 'for'; private o!: Opg; private pl: Plads[] = []; private br: Brik[] = []; private busy = true; private vis: WordId | null = null; private maal: WordId | null = null; private skridt: Trin | null = null;
  private v = { laag: 0, ud: 0, bob: 0, ind: 0 }; private udT = 0; private miss = 0; private chat = 0; private loest: () => void = () => {}; private glad = 0; private guld: { x: number; y: number; r: number }[] = [];
  private get cx() { return this.w / 2 + 24; }
  private get top() { return this.h * 0.475; }
  private get py() { return this.h * 0.475 + 108; }

  setup() {
    this.add((g) => this.kiste(g), { x: this.cx, y: this.top, z: 5, hitW: 300, hitH: 190, hitY: -110, tag: 'kiste' }).onDown = () => { sfx.creak(); this.glad = 0.6; if (this.vis) void say(word(this.vis)); };
    const dy = this.add((g) => { g.translate(0, -90); live(g, 'stav-drage', 260, 260, (q) => { q.translate(0, 90); q.scale(0.98, 0.98); dyr(q, 'drage', { t: this.t, happy: this.glad > 0, open: speaking && this.glad > 0 ? 0.5 : 0, seed: 2, look: { x: -0.8, y: 0.2 } }); }); }, { x: Math.min(this.w - 92, this.cx + 404), y: this.h * 0.7, z: 6, hitW: 150, hitH: 170, hitY: -80, tag: 'drage' });
    dy.onDown = () => { this.glad = 1.4; sfx.giggle(); fx.puff(dy.x - 30, dy.y - 100, '#ffd9a0', 4); if (this.maal) void say(word(this.maal)); };
    this.add((g) => this.boble(g), { x: dy.x, y: this.h * 0.7 - 262, z: 7, hitW: 150, hitH: 140, tag: 'maal' }).onDown = () => { if (this.maal) void say(word(this.maal)); };
    this.add((g) => this.udeaf(g), { x: this.cx, y: this.top - 100, z: 60 });
  }

  async round(i: number) {
    const lv = this.level, plays = store.plays['lyd.stav'] ?? 1; this.type = !i && plays <= 1 ? 'for' : opgave('lyd.stav', TYPER, lv); const o = (this.o = lavStav(this.type, lv, (n, l) => nyt(n, l))); this.miss = 0; this.busy = true; this.skridt = null; this.maal = null; this.udT = 0; this.v.ud = 0;
    void this.tween(this.v, { laag: 0 }, 0.35, ease.bounce).then(() => tone(150, { to: 80, dur: 0.14, vol: 0.4 })); await this.wait(0.3); this.vis = o.ord; this.v.ind = 0; void this.tween(this.v, { ind: 1 }, 0.4, ease.back); const sidst = o.trin.at(-1)?.til ?? o.ord; this.treat = sidst; if (!store.stickers.includes(o.ord)) this.treat = o.ord;
    this.saetPladser(nr(o.ord).map((ch, k) => (o.huller.includes(k) ? null : ch))); const done = new Promise<void>((r) => (this.loest = r));
    if (!i && plays <= 2) { this.glad = 2.5; await this.after(say('stav.velkommen')); }
    if (o.trin.length) { for (const [k, t] of o.trin.entries()) { const f = new Promise<void>((r) => (this.loest = r)); this.nytTrin(t, k ? brikker(t, lv) : o.brikker, k > 0); await f; this.busy = true; if (k < o.trin.length - 1) await this.wait(0.35); } }
    else { this.deal(o.brikker); this.aaben(); void this.ask(...this.spoerg()); await done; }
    await this.lukOp();
  }
  private spoerg(): Line[] { const w = word(this.maal ?? this.o.ord), T = this.type; return this.skridt ? [`stav.${this.skridt.k}`, w] : T === 'hel' ? ['stav.hel', w] : [w, `stav.${T as 'for' | 'slut' | 'vokal'}`, w]; }
  private aaben() { this.busy = false; this.hint = () => { const m = this.next(); return m && { from: m[0], to: m[1] }; }; }
  /** Et ord skal laves om til et andet. */
  private nytTrin(t: Trin, br: string[], igen: boolean) {
    this.skridt = t; this.maal = t.til; this.miss = 0; this.v.bob = 0; void this.tween(this.v, { bob: 1 }, 0.4, ease.back); sfx.pop(); const A: (string | null)[] = nr(t.fra); if (t.k === 'til') A.splice(t.pos, 0, null); if (igen || t.k === 'til') this.saetPladser(A);
    for (const p of this.pl) p.fast = t.k === 'til' && p.ch !== null; this.deal(br); this.aaben(); void this.ask(...this.spoerg());
  }
  private saetPladser(l: (string | null)[]) {
    for (const p of this.pl) { p.n.enabled = false; p.n.dead = true; } const d = Math.min(118, 590 / l.length);
    this.pl = l.map((ch, i) => { const p: Plads = { ch, fast: ch !== null, lys: 0, t: null!, n: this.add((g) => this.tegnPlads(g, p), { x: this.cx + (i - (l.length - 1) / 2) * d, y: this.py, z: 12, scale: 0, hitW: 108, hitH: 116, tag: `plads:${i}:${ch ?? '_'}` }) }; p.t = { x: p.n.x, y: p.n.y, r: 82, node: p.n, open: () => (this.skridt?.k === 'byt' ? true : !p.ch) }; p.n.onDown = () => this.trykPlads(i); void this.tween(p.n, { scale: 1 }, 0.3, ease.back, i * 0.05); return p; });
  }
  private deal(l: string[]) {
    for (const b of this.br) { b.n.enabled = false; void this.tween(b.n, { y: this.h + 140 }, 0.3, ease.in).then(() => (b.n.dead = true)); } if (!l.length) { this.br = []; return; }
    const { s, y, x: at } = cardRow(this.w, this.h, this.cx, l.length), S = Math.min(s, 146);
    this.br = l.map((ch, k) => {
      const x = at(k), c = TILE_C[(k * 5 + ch.charCodeAt(0)) % 6], b: Brik = { ch, n: this.add((g) => tile(g, noegle(ch), S, c), { x, y: this.h + 130, z: 30 + k, hitW: Math.max(110, S), hitH: S + 12, tag: 'brik:' + ch }) };
      b.n.drag = { home: { x, y: y + (s - S) / 2 }, targets: () => (this.busy ? [] : this.pl.map((p) => p.t)), accepts: (t) => this.passer(b, t), onPick: () => { this.chat++; this.card(navn(ch)); }, onAccept: (t) => void this.laeg(b, this.pl.findIndex((p) => p.t.x === t.x)), onReject: (t) => void this.nej(b, this.pl.findIndex((p) => p.t.x === t.x)) };
      void this.tween(b.n, { y: b.n.drag.home.y }, 0.5, ease.back, 0.1 + k * 0.07).then(() => sfx.tick()); return b;
    });
  }
  private passer(b: Brik, t: Target) { const i = this.pl.findIndex((p) => p.t.x === t.x); if (i < 0) return false; const s = this.skridt; return s ? i === s.pos && b.ch === s.ch : !this.pl[i].ch && nr(this.o.ord)[i] === b.ch; }
  private trykPlads(i: number) {
    const p = this.pl[i]; if (!p) return; p.lys = 1; if (this.skridt?.k !== 'fra' || this.busy) { if (p.ch) void say(navn(p.ch)); return; }
    // Et bogstav skal væk. Ens naboer giver samme ord, så begge er rigtige
    const uden = this.pl.filter((_, k) => k !== i).map((q) => q.ch).join(''); if (uden === nr(this.maal!).join('')) { this.busy = true; this.chat++; sfx.snap(); void this.tween(p.n, { y: p.n.y - 130, rot: 0.8, alpha: 0 }, 0.45, ease.out); fx.puff(p.n.x, p.n.y, '#ffe9c0', 6); void this.wait(0.35).then(() => { this.right(p.n.x, p.n.y - 40, '#ffd75e'); this.saetPladser(nr(this.maal!)); return this.faerdigt(); }); return; }
    this.miss++; p.n.poke(8); const w = iOrd(uden); if (this.miss > 2) this.lys(this.skridt.pos); this.wrong(...((w ? ['stav.andet', word(w), 'stav.men', word(this.maal!)] : this.miss > 2 ? ['stav.detteher', navn(this.skridt.ch)] : [navn(p.ch!), 'stav.brug', word(this.maal!)]) as Line[]));
  }
  private lys(i: number) { const p = this.pl[i]; if (!p) return; p.lys = 2.4; void hop2(this, p.n); }

  private async laeg(b: Brik, i: number) {
    const p = this.pl[i], me = ++this.chat, gammel = p.ch; this.br = this.br.filter((x) => x !== b); b.n.z = 40; const slut = !!this.skridt || this.pl.every((q) => q === p || q.ch); if (slut) this.busy = true;
    void this.tween(b.n, { x: p.n.x, y: p.n.y, scale: 0.72, rot: 0 }, 0.14).then(() => { b.n.dead = true; p.ch = b.ch; p.lys = 1.2; p.n.poke(8); }); if (gammel) { fx.puff(p.n.x, p.n.y, '#ffe9c0', 5); } this.right(p.n.x, p.n.y, '#ffd75e', slut ? 0 : 5); this.glad = 1;
    if (!slut) { await quiet(this, 0.5); if (me === this.chat && !this.busy && !speaking) { this.idle = 0; } return; }
    await this.wait(0.45); await this.faerdigt();
  }
  /** Ordet er rigtigt. Ved et trin skifter billedet i ruden, ellers går kisten op. */
  private async faerdigt() {
    if (!this.skridt) { this.loest(); return; } const s = this.skridt; await quiet(this, 0.8); sfx.magic(); fx.sparkle(this.cx, this.top - 104, '#ffe38a', 18, 320); this.vis = s.til; this.v.ind = 0.2; void this.tween(this.v, { ind: 1 }, 0.5, ease.elastic); void this.tween(this.v, { bob: 0 }, 0.3, ease.in); for (const b of this.br) { b.n.enabled = false; void this.tween(b.n, { y: this.h + 140 }, 0.3, ease.in).then(() => (b.n.dead = true)); } this.br = [];
    await this.after(say('stav.staar', word(s.til))); this.loest();
  }
  private async nej(b: Brik, i: number) {
    const me = ++this.chat, p = this.pl[i], s = this.skridt, A = this.pl.map((q, k) => (k === i ? b.ch : q.ch)), nyt = A.includes(null) ? undefined : iOrd(A.join('')), maal = word(this.maal ?? this.o.ord), rigtig = nr(this.maal ?? this.o.ord); this.miss++; b.n.rot = 0.5; p.n.poke(6);
    // Bogstavet prøver pladsen et øjeblik, så hun kan se ordet, det blev til
    const var_ = p.ch; if (s && !p.fast) { p.ch = b.ch; b.n.alpha = 0; void this.wait(1.1).then(() => { if (p.ch === b.ch && !this.busy) p.ch = var_; b.n.alpha = 1; }); }
    if (this.miss > 1 && this.br.length > 2) { const vaek = this.br.filter((x) => (s ? x.ch !== s.ch : !this.pl.some((q, k) => !q.ch && rigtig[k] === x.ch))).slice(0, 1); this.br = this.br.filter((x) => !vaek.includes(x)); for (const x of vaek) { x.n.enabled = false; void this.wait(0.7).then(() => { sfx.whoosh(); return this.tween(x.n, { y: this.h + 150, rot: 0.5 }, 0.4, ease.in); }).then(() => (x.n.dead = true)); } }
    await quiet(this, 0.7); if (me !== this.chat) { this.mistakes++; return; } const pos = s ? s.pos : this.pl.findIndex((q) => !q.ch), ret = rigtig[pos];
    if (this.miss > 2) { this.lys(pos); const g = this.br.find((x) => x.ch === ret); if (g) hop(this, g.n); this.wrong(maal, 'stav.herskal', navn(ret)); return; }
    this.wrong(...((nyt ? ['stav.andet', word(nyt), 'stav.men', maal] : s ? (b.ch === s.ch ? ['stav.plads', ...this.spoerg()] : this.spoerg()) : rigtig.includes(b.ch) && this.type === 'hel' ? ['stav.plads', maal] : [navn(b.ch), 'stav.ikke', maal]) as Line[]));
  }
  /** Bogstaverne lyser ét for ét, ordet siges, og låget springer op. */
  private async lukOp() {
    this.busy = true; this.hint = null; await quiet(this, 1); const w = this.vis!; for (const b of this.br) { b.n.enabled = false; void this.tween(b.n, { y: this.h + 140 }, 0.3, ease.in).then(() => (b.n.dead = true)); } this.br = [];
    for (const p of this.pl) { p.lys = 1; p.n.poke(6); bell(523 * 2 ** ((this.pl.indexOf(p) * 2) / 12), 0.25); await this.after(say(navn(p.ch!))); }
    this.making = { k: 'ballon', letter: noegle(this.o.huller.length === 1 ? nr(w)[this.o.huller[0]] : this.skridt?.k === 'byt' ? this.skridt.ch : nr(w)[0]) }; this.glad = 3; sfx.creak(); void this.tween(this.v, { laag: 1 }, 0.5, ease.back); hiss(500, { to: 2600, dur: 0.4, vol: 0.2 }); await this.wait(0.22); sfx.fanfare(); this.udT = 0.01; void this.tween(this.v, { ud: 1 }, 0.55, ease.back);
    for (let k = 0; k < 26; k++) fx.emit({ x: this.cx + rand(160, -160), y: this.top - 20, vx: rand(260, -260), vy: rand(-260, -620), g: 900, life: rand(1.5, 0.9), size: rand(22, 12), color: pick(['#ffcb3a', '#ffdf73', '#ffe9a8', '#ff8fba', '#7fe0ff']), kind: k % 4 ? 'dot' : 'star' });
    await this.after(say(word(w))); if (this.done === this.rounds - 1 || Math.random() < 0.3) await this.after(say('stav.aaben')); await this.wait(1.1); void this.tween(this.v, { ud: 0 }, 0.3, ease.in); await this.wait(0.25); this.vis = null;
  }

  private next(): [Pt, Pt?] | null {
    if (this.busy) return null; const P = (n: Node): Pt => ({ x: n.x, y: n.y }); if (this.skridt?.k === 'fra') return [P(this.pl[this.skridt.pos].n)];
    for (const p of this.pl) for (const b of this.br) if (b.n.enabled && p.t.open!() && this.passer(b, p.t)) return [P(b.n), { x: p.t.x, y: p.t.y }]; return null;
  }
  bot(): BotMove | null {
    const m = this.next(); if (!m || this.finished || !this.br.every((b) => b.n.y < this.h) || this.pl.some((p) => p.n.scale < 0.8)) return null; const P = (n: Node): Pt => ({ x: n.x, y: n.y });
    if (!m[1]) { const x = this.pl.find((_, i) => this.pl.filter((__, k) => k !== i).map((q) => q.ch).join('') !== nr(this.maal!).join('')); return { tap: m[0], ...(x && { wrong: { tap: P(x.n) } }) }; }
    for (const b of this.br) for (const p of this.pl) if (b.n.enabled && p.t.open!() && !this.passer(b, p.t)) return { drag: [m[0], m[1]], wrong: { drag: [P(b.n), { x: p.t.x, y: p.t.y }] } }; return { drag: [m[0], m[1]] };
  }
  update(dt: number) { this.glad = Math.max(0, this.glad - dt); if (this.udT) this.udT += dt; for (const p of this.pl) p.lys = Math.max(0, p.lys - dt); }

  // ---- Tegning ----
  drawBack(g: G) {
    const { w, h, t } = this; sprite2(g, 'stav-bag', w, h, (q) => grotte(q, w, h, this.cx)); if (!this.guld.length) { const r = seeded(4); this.guld = Array.from({ length: 12 }, () => ({ x: r() * w, y: h * (0.12 + r() * 0.5), r: 7 + r() * 9 })); }
    this.guld.forEach((p, i) => { const a = Math.sin(t * 1.3 + i * 1.7); if (a < 0.2) return; g.save(); g.globalAlpha = (a - 0.2) * 0.8; g.translate(p.x, p.y); g.rotate(t * 0.4); starPath(g, p.r, 0.2, 4); g.fillStyle = '#d8fff4'; g.fill(); g.restore(); });
  }
  private kiste(g: G) {
    const k = clamp(this.v.laag, 0, 1.1), t = this.t; if (k > 0.02) glow(g, 0, -40, 330, '#ffe07a', 0.9 * clamp(k)); sprite(g, 'stav-kasse', 760, 330, (q) => { q.translate(0, -110); kasse(q); }); 
    // Låget vipper bagover: det bliver lavt og løfter sig
    g.save(); g.beginPath(); if (k > 0.02) { g.restore(); g.save(); g.translate(0, -26 * k); fill(g, box(-292, -46, 584, 56, 20), '#5a3226'); for (let i = 0; i < 17; i++) { const x = -262 + i * 33, y = -20 - Math.abs(Math.sin(i * 2.1)) * 18; clay(g, circle(x, y, 19), i % 5 === 2 ? '#7fe0ff' : i % 7 === 4 ? '#ff8fba' : i % 2 ? '#ffcb3a' : '#ffdf73', y - 19, y + 19, 3); } g.restore(); g.save(); }
    g.translate(0, -4 - k * 92); g.scale(1, 1 - k * 0.62); g.save(); g.translate(0, -100); sprite(g, 'stav-laag', 720, 270, (q) => { q.translate(0, 100); laag(q); }); g.restore();
    if (this.vis && k < 0.5) { g.save(); g.translate(0, -104); const s = 1.12 * (0.4 + 0.6 * this.v.ind) * (1 + Math.sin(t * 2.2) * 0.015); g.beginPath(); g.arc(0, 0, 79, 0, TAU); g.clip(); g.scale(s, s); sprite(g, 'lord' + this.vis, 134, 134, (z) => icon(z, this.vis!), 1.4); g.restore(); g.save(); g.translate(0, -104); sprite(g, 'stav-rude', 200, 200, rude); g.restore(); }
    g.restore();
  }
  /** Billedet springer ud af kisten og danser. */
  private udeaf(g: G) {
    const k = this.v.ud; if (k < 0.02 || !this.vis) return; const t = this.udT, y = lerp(60, -52, k) - Math.abs(Math.sin(t * 6)) * 24 * clamp(t - 0.4), s = lerp(0.6, 2.05, k); g.translate(0, y); glow(g, 0, 0, 210, '#fff6c9', 0.8 * clamp(k)); g.rotate(Math.sin(t * 5) * 0.12); g.scale(s, s); sprite(g, 'lord' + this.vis, 134, 134, (z) => icon(z, this.vis!), 1.4 + 0.6);
  }
  private boble(g: G) {
    const k = this.v.bob; if (!this.maal || k < 0.02) return; g.translate(0, Math.sin(this.t * 2) * 4); g.scale(k, k); sprite(g, 'stav-boble', 220, 220, (q) => { const f = (c: string) => { fill(q, box(-82, -80, 164, 148, 50), c); fill(q, poly(-18, 62, 22, 62, -6, 94), c); }; q.save(); q.globalAlpha = 0.2; q.translate(3, 8); f('#0f3a4a'); q.restore(); f('#fffdf8'); });
    g.save(); g.translate(0, -6); g.scale(1.06, 1.06); sprite(g, 'lord' + this.maal, 134, 134, (z) => icon(z, this.maal!), 1.4); g.restore();
  }
  private tegnPlads(g: G, p: Plads) {
    const near = p.t?.near || p.lys > 0; if (near) glow(g, 0, 0, 92, '#ffe38a', 0.9 * clamp(p.lys + (p.t?.near ? 1 : 0))); const fra = this.skridt?.k === 'fra' && !this.busy ? Math.sin(this.t * 3 + p.n.x) * 0.035 : 0; g.rotate(fra);
    if (p.ch) { const aktiv = this.skridt && this.skridt.k !== 'til'; sprite(g, `stav-p${p.ch}${p.fast}${!!aktiv}`, 126, 136, (q) => { clay(q, box(-51, -54, 102, 108, 22), aktiv ? '#ffb84d' : p.fast ? '#d9a066' : '#ffcb3a', -54, 54, 6); clay(q, box(-42, -46, 84, 88, 16), '#fffaf0', -46, 42, 2); q.translate(0, -2); big(q, noegle(p.ch!), 58, p.fast && !aktiv ? '#8a5a3b' : PAL.purple); }); return; }
    const u = 1 + Math.sin(this.t * 4) * 0.03; g.scale(u, u); sprite(g, 'stav-tom', 126, 136, (q) => { fill(q, box(-51, -54, 102, 108, 22), '#4a281f'); fill(q, box(-51, -48, 102, 102, 22), '#6b3c2c'); q.strokeStyle = '#ffd98a'; q.lineWidth = 5; q.lineCap = 'round'; q.setLineDash([13, 14]); q.stroke(box(-43, -45, 86, 90, 17)); });
  }
}
async function hop2(s: LydStav, n: Node) { const y = n.y; for (let i = 0; i < 2; i++) { await s.tween(n, { y: y - 20 }, 0.14); await s.tween(n, { y }, 0.22, ease.bounce); } }

// ---- Kisten ----
const TRAE = '#a9653c';
/** Kassen: overkanten ved y = 0, 600 bred og 190 høj. */
function kasse(g: G) {
  shadow(g, 0, 196, 350, 0.42); const p = box(-304, 0, 608, 194, [10, 10, 34, 34]); clay(g, p, TRAE, 0, 194, 10); g.save(); g.clip(p); for (const y of [64, 130]) line(g, 'rgba(70,35,30,.3)', 4, (q) => { q.moveTo(-310, y); q.lineTo(310, y); }); for (const [x, y] of [[-190, 30], [-80, 160], [120, 34], [210, 158], [20, 96]]) line(g, 'rgba(70,35,30,.2)', 3, (q) => { q.moveTo(x, y); q.quadraticCurveTo(x + 24, y - 7, x + 52, y); }); g.restore();
  clay(g, box(-268, 40, 536, 138, 30), dark(TRAE, 0.3), 40, 178, 4); for (const s of [-1, 1]) { clay(g, box(s * 284 - 20, -2, 40, 198, [6, 6, 18, 18]), '#ffc531', -2, 196, 5); for (const y of [22, 96, 172]) clay(g, circle(s * 284, y, 7.5), '#fff0b8', y - 8, y + 8, 2); } clay(g, box(-310, -8, 620, 24, 10), '#ffc531', -8, 16, 4);
}
function laag(g: G) {
  const p = path((q) => { q.moveTo(-304, 0); q.lineTo(-300, -76); q.bezierCurveTo(-292, -166, -206, -204, -120, -206); q.lineTo(120, -206); q.bezierCurveTo(206, -204, 292, -166, 300, -76); q.lineTo(304, 0); q.closePath(); }); clay(g, p, light(TRAE, 0.06), -206, 0, 10); g.save(); g.clip(p); for (const y of [-58, -116, -166]) line(g, 'rgba(70,35,30,.28)', 4, (q) => { q.moveTo(-310, y); q.lineTo(310, y); }); for (const s of [-1, 1]) { clay(g, box(s * 284 - 22, -210, 44, 214, 6), '#ffc531', -206, 0, 5); clay(g, box(s * 156 - 15, -210, 30, 214, 4), '#ffc531', -206, 0, 4); for (const y of [-26, -92, -158]) clay(g, circle(s * 156, y, 6), '#fff0b8', y - 6, y + 6, 1.5); } g.restore();
  clay(g, circle(0, -104, 94), '#ffc531', -198, -10, 7); fill(g, circle(0, -104, 80), '#fff7e4'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; fill(g, circle(Math.cos(a) * 87, -104 + Math.sin(a) * 87, 3.6), '#fff0b8'); }
}
/** Ruden med gitter foran: billedet er låst inde. */
function rude(g: G) { g.save(); g.beginPath(); g.arc(0, 0, 80, 0, TAU); g.clip(); fill(g, poly(-80, 30, 0, -90, 22, -90, -62, 60), 'rgba(255,255,255,.34)'); for (const x of [-44, 0, 44]) { line(g, 'rgba(120,75,30,.35)', 9, (q) => { q.moveTo(x + 2, -84); q.lineTo(x + 2, 84); }); line(g, '#e0a52c', 6.5, (q) => { q.moveTo(x, -84); q.lineTo(x, 84); }); } g.restore(); }
/** Grotten: turkise krystaller, en stille sø og guld langs kanten. */
function grotte(g: G, w: number, h: number, cx: number) {
  wash(g, w, 0, h, '#123f5c', '#1f6f7f', '#37a08f'); glow(g, cx, h * 0.36, 460, '#a5f5dc', 0.6); const r = seeded(6);
  for (let i = 0; i < 9; i++) { const x = (w * (i + 0.5)) / 9, L = 60 + r() * 110; clay(g, path((p) => { p.moveTo(x - 60, -10); p.quadraticCurveTo(x - 12, L * 0.4, x, L); p.quadraticCurveTo(x + 14, L * 0.4, x + 62, -10); p.closePath(); }), i % 2 ? '#1d5a70' : '#174c64', -10, L, 5); }
  for (const s of [0, 1]) clay(g, path((p) => { const X = (v: number) => (s ? w - v : v); p.moveTo(X(-20), -20); p.lineTo(X(150), -20); p.bezierCurveTo(X(96), h * 0.16, X(120), h * 0.3, X(70), h * 0.42); p.bezierCurveTo(X(40), h * 0.52, X(84), h * 0.6, X(58), h * 0.76); p.lineTo(X(-20), h * 0.76); p.closePath(); }), '#174860', 0, h * 0.76, 8);
  for (const [x, y, ww, hh, c, a] of [[0.13, 0.72, 40, 150, '#7fe3d2', -0.16], [0.165, 0.73, 30, 96, '#8fc7ff', 0.1], [0.095, 0.73, 26, 76, '#c5a7ff', -0.34], [0.985, 0.72, 44, 180, '#8fc7ff', 0.08], [0.945, 0.73, 28, 90, '#c5a7ff', -0.12]] as const) { glow(g, x * w, y * h - hh * 0.5, 100, c, 0.5); crystal(g, x * w, y * h, ww, hh, c, a); }
  wash(g, w, h * 0.72, h, '#2f8f86', '#1f6a78'); clay(g, path((p) => { p.moveTo(-20, h * 0.735); p.quadraticCurveTo(w * 0.5, h * 0.69, w + 20, h * 0.735); p.lineTo(w + 20, h + 20); p.lineTo(-20, h + 20); p.closePath(); }), '#3f9c8c', h * 0.7, h, 7); for (let i = 0; i < 20; i++) { g.globalAlpha = 0.3; fill(g, oval(r() * w, h * 0.78 + r() * h * 0.2, 24 + r() * 26, 8), i % 2 ? '#2f7f78' : '#6cc4ad'); } g.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = cx + s * (300 + r() * 120), y = h * 0.715 + r() * 26; clay(g, oval(x, y, 14, 8.5, r() - 0.5), i % 3 ? '#ffcb3a' : '#ffdf73', y - 9, y + 9, 2.5); }
}
/** Kortet i vælgeren: et bogstav falder på plads, og kisten åbner sig. */
export function kortStav(g: G, t: number) {
  const u = t % 5, k = ease.inOut(clamp((u - 0.8) / 0.5)), op = ease.back(clamp((u - 1.6) / 0.4)) * (1 - clamp((u - 4.6) / 0.3)); sprite(g, 'stav-k', 280, 280, (q) => { const gr = q.createRadialGradient(0, -10, 10, 0, 0, 190); gr.addColorStop(0, '#9fe9d2'); gr.addColorStop(1, '#1b5f74'); q.fillStyle = gr; q.fillRect(-140, -140, 280, 280); });
  g.save(); g.translate(0, 24); g.scale(0.4, 0.4); if (op > 0.05) glow(g, 0, -60, 300, '#ffe07a', 0.9); sprite(g, 'stav-kasse', 760, 330, (q) => { q.translate(0, -110); kasse(q); }); g.save(); g.translate(0, -4 - op * 92); g.scale(1, 1 - op * 0.62); g.save(); g.translate(0, -100); sprite(g, 'stav-laag', 720, 270, (q) => { q.translate(0, 100); laag(q); }); g.restore(); g.restore(); g.restore();
  g.save(); g.translate(0, lerp(-18, -62 - Math.abs(Math.sin(t * 6)) * 8 * op, op)); g.scale(lerp(0.44, 0.96, op), lerp(0.44, 0.96, op)); sprite(g, 'lordkat', 134, 134, (z) => icon(z, 'kat'), 1.4); g.restore();
  for (const [i, ch] of ['k', 'a', 't'].entries()) { const j = i === 0, x = (i - 1) * 58; g.save(); g.translate(j ? lerp(-86, x, k) : x, j ? lerp(118, 66, k) : 66); if (j) g.rotate((1 - k) * -0.2); g.scale(0.46, 0.46); tile(g, ch, 112, j ? PAL.purple : '#d9a066'); g.restore(); }
}
