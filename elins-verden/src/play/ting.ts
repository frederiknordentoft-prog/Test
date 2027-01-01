/** En ting i et rum: figur, pony, tegning, klistermærke, pynt, noget hjemmelavet eller et sted i kulissen. */
import type { G, Node } from '../engine/scene';
import type { Life } from '../art/critters';
import { box, clay, fill, path, shadow } from '../art/kit';
import { starPath } from '../engine/particles';
import { FIGS, type Fig, type FigId } from '../art/figures';
import { PONIES, SADDLE, pony, type PonyId } from '../art/pony';
import { MADE, drawMade, wearMade } from '../art/made';
import { motivNu } from '../art/motiv';
import { sfx } from '../engine/audio';
import { rand } from '../engine/util';
import { store, type Drawing, type Film, type Made, type PonySpec } from '../store';
import { WORDS, type WordId } from '../words';
import { billede } from './lager';
import { Live, PYNT, dieCut, sticker, thing, type Look, type Pynt } from './pynt';
import { STEDER } from './steder';
import type { Sted } from './steder/faelles';

export type Kind = 'fig' | 'pony' | 'tegn' | 'ord' | 'pynt' | 'lavet' | 'sted';
export type Act = '' | 'hop' | 'snur' | 'dans' | 'vink' | 'gys' | 'salto' | 'smelt' | 'vip';
/** Et udsnit af en film: Film fra store.ts plus det, der skal til for at vise alt, som det skete. */
export type Beat = Film['moves'][number] & { /** Tilstand som bits, se Ting.bits. */ p?: number; /** Sidder på nr. */ on?: number; slot?: number; l?: number; /** Stedets tal. */ n?: number; /** Lyd og reaktion, eller himlen og kameraet (i = -1). */ ev?: string };
export interface Paper { c: HTMLCanvasElement; w: number; h: number }
/** En tegning fra papiret som udklip med hvid kant. */
export async function cutout(d: Drawing): Promise<Paper | null> {
  const im = new Image(), url = URL.createObjectURL(new Blob([d.png], { type: 'image/png' })); im.src = url;
  try { await im.decode(); } catch { return null; } finally { URL.revokeObjectURL(url); }
  const k = 215 / Math.max(d.w, d.h, 1), w = d.w * k, h = d.h * k, c = document.createElement('canvas'); c.width = Math.ceil((w + 26) * 2); c.height = Math.ceil((h + 26) * 2);
  const g = c.getContext('2d')!; g.setTransform(2, 0, 0, 2, c.width / 2, c.height / 2); dieCut(g, 6, (q) => q.drawImage(im, -w / 2, -h / 2, w, h));
  return { c, w, h };
}
export const FOOD: Partial<Record<WordId, number>> = { is: 1, aeble: 1, banan: 1, broed: 1, groed: 1, rosin: 1, fisk: 1, svampe: 1 };
export const HATS: Partial<Record<WordId, number>> = { krone: 0.6, hat: 0.72 };
export const HUM: Partial<Record<WordId, () => void>> = { kat: () => sfx.meow(), gris: () => sfx.oink(), ko: () => sfx.moo(), hane: () => sfx.crow(), hest: () => sfx.neigh(), and: () => sfx.quack(), svane: () => sfx.quack(), ugle: () => sfx.hoot(), tog: () => sfx.toot(), bus: () => sfx.toot(), vand: () => sfx.splash(), baal: () => sfx.strike(), raev: () => sfx.woof(), fisk: () => sfx.gulp(), is: () => sfx.ice(), fest: () => sfx.fanfare(), stjerne: () => sfx.magic(), fe: () => sfx.magic(), ballon: () => sfx.boing(), kanin: () => sfx.boing(), kugle: () => sfx.ice(), noegle: () => sfx.ice() };
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

type Plads = { k: 'ryg' | 'hoved' | 'snor' | 'sæde' | 'hals'; x: number; y: number };

export class Ting {
  kind: Kind; id: string; F?: Fig; spec?: PonySpec; paper?: Paper; P?: Pynt; M?: Made; S?: Sted;
  w = 130; h = 124; node!: Node; live?: Live;
  x = 0; y = 0; s = 1; flip = false;
  /** Der, hvor barnet stillede den. Den går aldrig langt derfra. */
  hx = 0; hy = 0;
  lift = 0; vl = 0; vx = 0; rot = 0; spin = 0;
  fly = false; water = false; held = false;
  on: Ting | null = null; slot = 0; load: (Ting | null)[] = [];
  act: Act = ''; at = 0; ad = 1;
  route: { x: number; y: number }[] = []; pace = 60; walk = 0; back = false; tour = false;
  wait = rand(9, 3); rest = 0; calm = 0;
  open = 0; yum = 0; happy = 0; asleep = false; glow = 0;
  fall: '' | 'skaerm' | 'boble' | 'plop' = ''; vy = 0; to = 0;
  lit = false; wob = 0; wobV = 0; onT = 0;
  /** Steder i kulissen: v følger lit blødt (0 = lukket, 1 = åben), n er stedets eget tal (gulerødder, æg …), og front tegnes foran gæsterne. */
  v = 0; n = 0; front?: Node;
  /** Fri plads til stederne: hvor den var sidst, fart og små tal (klokker, svampe, strenge). */
  px = 0; rv = 0; q: number[] = [];
  /** Glider af sig selv ad en rutsjebane, en stang eller fra blad til blad. rail er punkterne, bue er hoppets højde, og railEnd sker til sidst. */
  glid = false; rail: { x: number; y: number }[] = []; bue = 0; railEnd: (() => void) | null = null;
  hero = false; /** Opløsningen, den sidst fik, og hvor længe den har været ude af syne. */ kv = 0.8; off = 0; /** Så meget lavere er hovedet lige nu, fordi den sidder eller sover. */ ned = 0;
  /** Livet, som det sidst blev tegnet, så rytteren følger ponyens ryg. */
  last: Life = { t: 0 };
  look = { x: 0, y: 0 }; mate: Ting | null = null; mateT = 0;
  // Mål under afspilning af en film
  tx = 0; ty = 0; ts = 1; tl = 0;
  readonly seed: number;
  constructor(public ref: string, papers?: Map<string, Paper>) {
    const [k, id] = ref.split(':'); this.kind = k as Kind; this.id = id; this.seed = hash(ref) % 97;
    if (k === 'fig') { this.F = FIGS[id as FigId]; this.h = this.F.h; this.w = this.F.kind === 'pony' ? 190 : this.F.kind === 'folk' ? 130 : 150; }
    else if (k === 'pony') { this.spec = store.ponies[+id]; this.h = 200; this.w = 190; }
    else if (k === 'tegn') { this.paper = papers?.get(id); if (this.paper) { this.w = this.paper.w; this.h = this.paper.h; } }
    else if (k === 'pynt') { this.P = (PYNT as Record<string, Pynt>)[id]; this.w = this.P.w; this.h = this.P.h; }
    else if (k === 'lavet') { this.M = store.made.find((m) => m.id === +id); if (this.M) { this.w = MADE[this.M.k].w; this.h = MADE[this.M.k].h; } }
    else if (k === 'sted') { this.S = STEDER[id]; this.w = this.S.w; this.h = this.S.h; }
    if (this.F || this.spec) { const W = this.pony ? 370 : this.F?.kind === 'folk' ? 330 : 290; this.live = new Live(W, this.h + 130, this.h + 92); }
    else if (this.M && ['kaede', 'skilt', 'kurv', 'foto', 'puslespil'].includes(this.M.k)) this.live = new Live(this.w + 90, this.h + 140, this.h + 60); // de andre lyser ud over deres egen kant
  }
  static ok(ref: string) { const [k, id] = ref.split(':'); return k === 'fig' ? !!FIGS[id as FigId] : k === 'pony' ? !!store.ponies[+id] : k === 'ord' ? WORDS.includes(id as WordId) : k === 'pynt' ? id in PYNT : k === 'lavet' ? store.made.some((m) => m.id === +id) : k === 'sted' ? id in STEDER : k === 'tegn'; }
  /** Figurer, ponyer og tegninger er i live. Klistermærker og pynt er ting. */
  get alive() { return this.kind === 'fig' || this.kind === 'pony' || this.kind === 'tegn'; }
  get pony() { return this.kind === 'pony' || this.F?.kind === 'pony'; }
  get folk() { return this.F?.kind === 'folk'; }
  get wings() { return this.F?.mode === 'flyv' || !!this.spec?.wings || this.hero; }
  get swims() { return this.F?.mode === 'svoem'; }
  get floats() { return !!this.P?.sky || this.kind === 'ord' || (!!this.M && !!MADE[this.M.k].sky); }
  get busy() { return this.held || !!this.act || !!this.route.length || !!this.fall || this.asleep || this.glid; }
  is(...ids: string[]) { return ids.includes(this.id); }
  get bits() { return (this.walk > 0.3 ? 1 : 0) | (this.fly ? 2 : 0) | (this.water ? 4 : 0) | (this.asleep ? 8 : 0) | (this.fall === 'skaerm' ? 16 : 0) | (this.fall === 'boble' ? 32 : 0) | (this.held ? 64 : 0) | (this.lit ? 128 : 0) | (this.yum > 0 ? 256 : 0) | (this.hero ? 512 : 0) | (this.glid ? 1024 : 0); }
  set bits(b: number) { this.walk = b & 1; this.fly = !!(b & 2); this.water = !!(b & 4); this.asleep = !!(b & 8); this.fall = b & 16 ? 'skaerm' : b & 32 ? 'boble' : ''; this.held = !!(b & 64); this.lit = !!(b & 128); this.yum = b & 256 ? 0.3 : 0; this.hero = !!(b & 512); this.glid = !!(b & 1024); }
  /** Pladser på tingen: rytter, hovedbeklædning, ballon, halskæde og sæder. */
  get slots(): Plads[] {
    if (this.alive) {
      const [hx, hy] = HEAD[this.id] ?? [0, 0], hd = { x: this.pony ? 48 : hx, y: headTop(this) + 6 + hy + this.ned }, hs = neck(this);
      return [...(this.pony ? [{ k: 'ryg' as const, x: SADDLE[0], y: SADDLE[1] }] : []), { k: 'hoved', ...hd }, { k: 'snor', x: this.pony ? -10 : this.w * 0.42, y: -this.h * (this.pony ? 1.02 : 0.72) }, { k: 'hals', ...hs, y: hs.y + this.ned }];
    }
    if (this.S) return (this.S.seats ?? []).map(({ x, y }) => ({ k: 'sæde' as const, x, y }));
    const s = this.M && MADE[this.M.k].seat; return [...(this.P?.seats ?? []), ...(s ? [s] : [])].map(([x, y]) => ({ k: 'sæde' as const, x, y }));
  }
  fits(k: string) { return k === 'hoved' ? this.kind === 'ord' && this.id in HATS : k === 'snor' ? this.id === 'ballon' || this.M?.k === 'ballon' : k === 'hals' ? !!this.M && !!MADE[this.M.k].worn : k === 'ryg' ? this.alive && !this.pony : this.alive || this.is('kage'); }
  react(a: Act, d: number) { this.act = a; this.at = 0; this.ad = d; }

  /** Kroppen med origo ved fødderne, uden lærred. */
  body(g: G, l: Life, o: Look) {
    const ko = this.hero && !this.pony; if (ko) cape(g, this, l);
    if (this.F) { if (this.hero && this.pony) pony(g, l, { ...PONIES[this.id as PonyId], cape: '#ff6258' }); else this.F.draw(g, l); } else if (this.spec) pony(g, l, this.hero ? { ...this.spec, cape: '#ff6258' } : this.spec);
    else if (this.P) this.P.draw(g, o); else if (this.S) this.S.draw(g, this, o);
    else if (this.M) { if (this.on && MADE[this.M.k].worn) wearMade(g, this.M, neck(this.on).w); else drawMade(g, this.M, { t: o.t, nat: o.nat, on: o.on }); }
    else if (this.kind === 'ord') { g.translate(0, -62); thing(g, this.id as WordId, o.zoom); }
    else if (this.paper) { const p = this.paper, w = p.c.width / 2, h = p.c.height / 2; g.drawImage(p.c, -w / 2, -p.h / 2 - h / 2, w, h); }
    if (ko && !l.air) { const n = neck(this); g.save(); g.translate(n.x, n.y + 34 + sunket(this, l)); g.rotate(-0.1); starPath(g, 15); g.fillStyle = '#ffcb3a'; g.fill(); g.restore(); }
  }
}
/** Superheltekappen fra telefonboksen, bag på hvem som helst. */
function cape(g: G, a: Ting, l: Life) {
  const m = neck(a), n = { ...m, y: m.y + sunket(a, l) }, w = n.w * 0.62, b = Math.sin(l.t * 3) * 6, dy = l.sit ? 60 : 0, p = path((q) => { q.moveTo(n.x - w, n.y - 4); q.quadraticCurveTo(n.x - w - 26, n.y * 0.5, n.x - w - 30 + b, -12 + dy); q.quadraticCurveTo(n.x - w * 0.4, 4 + dy, n.x + b * 0.4, -10 + dy); q.quadraticCurveTo(n.x + w * 0.6, 6 + dy, n.x + w + 30 + b, -12 + dy); q.quadraticCurveTo(n.x + w + 26, n.y * 0.5, n.x + w, n.y - 4); q.closePath(); });
  clay(g, p, '#ff6258', n.y, dy, 5);
}

/** Hvor toppen af hovedet er (lodret over midten), og hvor hele figuren ender med ører, gevir og hestehale. Måles én gang på figurens egen tegning. */
const tops = new Map<string, { head: number; all: number }>();
function measure(a: Ting, sit = false, asleep = false) {
  const key = a.ref + (a.id === 'guli' ? store.guli : '') + (sit ? '|s' : '') + (asleep ? '|z' : ''); let v = tops.get(key); if (v) return v; v = { head: -a.h * 0.92, all: -a.h };
  if (a.F || a.spec) {
    const c = document.createElement('canvas'), k = 0.4, W = 150, H = 150, hero = a.hero; a.hero = false; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(k, 0, 0, k, W / 2, H - 14); a.body(g, { t: 0.6, sit, asleep }, { t: 0, on: false, zoom: 1, nat: false, wob: 0 }); a.hero = hero;
    const mid = Math.round(W / 2 + (a.pony ? 48 : 0) * k), d = g.getImageData(0, 0, W, H).data, row = (y: number, x0: number, x1: number) => { let n = 0; for (let x = x0; x < x1; x++) if (d[(y * W + x) * 4 + 3] > 120) n++; return n; };
    const find = (x0: number, x1: number, n: number) => { for (let y = 0; y < H; y++) if (row(y, x0, x1) > n) return (y - (H - 14)) / k; return -a.h; };
    v = { head: find(mid - 3, mid + 3, 3), all: find(0, W, 1) }; c.width = 0;
  }
  tops.set(key, v); return v;
}
const headTop = (a: Ting) => measure(a).head;
/** Hvor meget lavere hovedet er i stillingen l, end når den står. */
export const sunket = (a: Ting, l: Pick<Life, 'sit' | 'asleep'>) => (l.sit || l.asleep ? measure(a, !!l.sit, !!l.asleep).head - headTop(a) : 0);
/** Elins hestehale sidder højere end hovedet, så hatten skal lidt ned og til siden. */
const HEAD: Record<string, [number, number]> = { elin: [-8, 12] };
const NECK: Record<string, [number, number]> = { elin: [0, -128], dryp: [0, -98], blomsterfe: [0, -94], stjernefe: [0, -94], svane: [52, -92], hane: [0, -88], faar: [0, -80], sael: [-4, -50], pindsvin: [0, -34], robot: [0, -84], rumvaesen: [0, -76], sneugle: [0, -62], spoegelse: [0, -62], pingvin: [0, -92] };
export function neck(a: Ting) { const n = NECK[a.id]; return { x: n?.[0] ?? (a.pony ? 25 : 0), y: n?.[1] ?? (a.pony ? -84 : a.folk ? -111 : a.kind === 'tegn' ? -a.h * 0.5 : -69), w: a.pony ? 56 : a.folk ? 52 : a.is('svane') ? 34 : 66 }; }

/** Den synlige højde med det hele, så små og store figurer kan stå pænt side om side i skuffen og bogen, og ingen ører klippes. */
export const bodyHeight = (a: Ting) => (a.F || a.spec ? Math.max(120, 14 - measure(a).all) : a.h);

/** Et stille billede af en ting til skuffe, plakater og miniaturer. Passer i en kasse på size × size med bunden i origo. */
export function mini(g: G, ref: string, size: number, papers?: Map<string, Paper>) {
  const a = new Ting(ref, papers), k = a.F || a.spec ? Math.min(size / bodyHeight(a), size / (a.pony ? 185 : 140)) : Math.min(size / (a.h + 8), size / Math.max(a.w, 90)), o: Look = { t: 0.6, on: false, zoom: 1, nat: false, wob: 0 };
  if (a.F || a.spec || a.M) { g.save(); g.translate(0, -size * 0.55); billede(g, `mini${ref}${size}${a.M?.k === 'puslespil' ? motivNu(a.M.motiv) : ''}`, size * 1.7, size * 1.45, (q) => { q.translate(0, size * 0.55); q.scale(k, k); a.body(q, { t: 0.6, seed: 1 }, o); }); g.restore(); }
  else { g.save(); g.scale(k, k); if (a.kind === 'tegn' && !a.paper) { shadow(g, 0, 0, 50); fill(g, box(-50, -120, 100, 120, 10), '#fffaf0'); } else if (a.kind === 'ord') { g.translate(0, -62); sticker(g, a.id as WordId); } else a.body(g, { t: 0.6 }, o); g.restore(); }
}
