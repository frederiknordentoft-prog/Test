import type { Puslespil } from '../games/puslespil';
import type { G, Node, Target } from '../engine/scene';
import type { BotMove } from '../scenes/game';
import { fx, starPath } from '../engine/particles';
import { sfx } from '../engine/audio';
import { PAL, blinkAt, box, cheeks, circle, clay, eyes, fill, gloss, line, mouth, oval, path, poly, shadow, sprite } from '../art/kit';
import { jig } from '../art/places';
import { TAU, clamp, dark, ease, light, pick, sample, shuffle } from '../engine/util';
import { MH, MW, hvile, type Motiv, type Ting } from './billede';
import { MOTIVER } from './motiver';
import { rammen } from './rum';

/** De små opgaver mellem de store puslespil. fra = det trin, hvor de begynder at komme. */
export type Slags = 'strimler' | 'felter' | 'drej' | 'ringe' | 'mangler' | 'spejl' | 'vaek' | 'fejl';
const trin = <T>(p: Puslespil, ...l: T[]) => l[clamp(p.level - 1, 0, l.length - 1)];

/** Strimler eller felter er byttet om. Træk den ene hen på den anden. */
async function bytte(p: Puslespil, nx: number, ny: number) {
  const m = p.motiv(), { K, bx, by } = p, W = MW * K, H = MH * K, pw = W / nx, ph = H / ny, N = nx * ny, l = p.laerred(m), ramme = await p.ramme(() => {});
  let ord = shuffle(Array.from({ length: N }, (_, i) => i)); while (ord.filter((v, i) => v === i).length > Math.max(0, N / 6 - 0.5)) ord = shuffle(ord);
  const mid = (i: number) => ({ x: bx - W / 2 + ((i % nx) + 0.5) * pw, y: by - H / 2 + (Math.floor(i / nx) + 0.5) * ph }), felt = Array.from({ length: N }, (_, i) => ({ ...mid(i), r: ny === 1 ? 420 : nx === 1 ? 460 : Math.min(pw, ph) * 0.7, i } as Target & { i: number }));
  const st = new Map<number, { n: Node; plads: number; las: boolean }>(); let bytter = 0, ok!: () => void; const slut = new Promise<void>((r) => (ok = r)), laes = p.level <= 4;
  for (let i = 0; i < N; i++) {
    const v = ord[i], s = { n: null as unknown as Node, plads: i, las: false }; st.set(v, s);
    s.n = p.add((g) => { const loes = !s.las, luft = loes ? 3 : 0; g.save(); g.beginPath(); g.roundRect(-pw / 2 + luft, -ph / 2 + luft, pw - luft * 2, ph - luft * 2, loes ? 9 : 0); if (loes) { g.fillStyle = 'rgba(46,31,71,.22)'; g.save(); g.translate(3, 6); g.fill(); g.restore(); } g.save(); g.clip(); const c = mid(v); g.translate(bx - c.x, by - c.y); l.tegn(g); g.restore(); if (loes) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.stroke(); } g.restore(); }, { ...mid(i), y: by - 900, z: 20, hitW: pw, hitH: ph, tag: 'strimmel' });
    s.n.drag = { home: { ...mid(i) }, targets: () => felt.filter((f) => ![...st.values()].some((o) => o.las && o.plads === f.i)), accepts: () => true, onAccept: (t) => void bytte2(v, (t as Target & { i: number }).i) };
    void p.tween(s.n, { y: mid(i).y }, 0.5, ease.back, 0.1 + i * 0.05);
  }
  const rigtig = (v: number) => st.get(v)!.plads === v;
  const tjek = () => { if (laes) for (const [v, s] of st) if (rigtig(v) && !s.las) { s.las = true; s.n.enabled = false; s.n.z = 6; p.right(s.n.drag!.home.x, by, '#ffd75e', v); } if ([...st.keys()].every(rigtig)) ok(); };
  const bytte2 = async (v: number, til: number) => {
    const s = st.get(v)!, fra = s.plads, a = [...st.entries()].find(([, o]) => o.plads === til)!; s.n.enabled = true; if (til === fra) { void p.sendHome(s.n, 0.2); return; }
    s.plads = til; a[1].plads = fra; sfx.slide(); for (const o of [s, a[1]]) { o.n.drag!.home = { ...mid(o.plads) }; o.n.z = 20; void p.sendHome(o.n, 0.28); } if (!laes) { const g = [v, a[0]].filter(rigtig).length; if (g) sfx.count(1 + g); }
    if (++bytter > N * 1.6 + 1) { bytter = 0; p.wrong('puslespil.kig'); } await p.wait(0.3); tjek();
  };
  void p.ask('puslespil.strimler'); await p.wait(0.6); tjek();
  const naeste = () => { for (const [v, s] of st) if (!rigtig(v) && !s.las) return { from: { x: s.n.x, y: s.n.y }, to: mid(v) }; return null; }; p.visHint(naeste); p.robot = () => { const q = naeste(); return q ? { drag: [q.from, q.to] } : null; };
  await slut; p.robot = null; p.visHint(null); for (const s of st.values()) { s.las = true; s.n.enabled = false; } fx.sparkle(bx, by, '#ffd75e', 22, 500); sfx.yes(4); await p.wait(0.5); await p.cheer(); for (const s of st.values()) s.n.dead = true; await p.leg(m, ramme, 4);
}

/** Alle brikker ligger det rigtige sted, men er drejet. Et tryk drejer en kvart gang. */
async function drej(p: Puslespil) {
  const [nx, ny, f] = trin(p, [2, 2, 300], [3, 2, 240], [3, 2, 240], [3, 3, 200], [4, 3, 180], [4, 3, 180], [4, 4, 150], [5, 4, 144]), m = p.motiv(['skov', 'hule', 'rum', 'sne']), { K, bx, by } = p, s = f * K, W = nx * s, H = ny * s, l = p.laerred(m), ramme = await p.ramme(() => {}, W, H), laes = p.level <= 6;
  // Forbilledet hænger ved siden af, så hun kan se, hvad der er op og ned
  const fk = (p.sk.w - 34) / W, forb = p.add((g) => { rammen(g, W * fk, H * fk); g.save(); g.beginPath(); g.rect((-W / 2) * fk, (-H / 2) * fk, W * fk, H * fk); g.clip(); g.scale(fk, fk); l.tegn(g); g.restore(); }, { x: p.sk.x + p.sk.w / 2 - 4, y: by - 40, z: 4, scale: 0, hitW: W * fk + 30, hitH: H * fk + 30, tag: 'forbillede' }); forb.onDown = () => { sfx.tap(); p.repeat(); }; if (p.level >= 3) void p.tween(forb, { scale: 1 }, 0.4, ease.back);
  const t: { n: Node; d: number; las: boolean; r: number }[] = []; let ok!: () => void; const slut = new Promise<void>((r) => (ok = r)), N = nx * ny; let tryk = 0, noed = 0; const vend = shuffle(Array.from({ length: N }, (_, i) => i)).slice(0, Math.max(2, Math.round(N * trin(p, 0.5, 0.67, 0.84, 0.8, 0.8, 0.9, 0.9, 0.95))));
  for (let i = 0; i < N; i++) {
    const x = bx - W / 2 + ((i % nx) + 0.5) * s, y = by - H / 2 + (Math.floor(i / nx) + 0.5) * s, q = { n: null as unknown as Node, d: vend.includes(i) ? pick([1, 2, 3]) : 0, las: false, r: 0 }; noed += (4 - q.d) % 4; q.r = (q.d * Math.PI) / 2;
    q.n = p.add((g) => { g.save(); g.rotate(q.r); const u = q.las ? 0 : 2.5; g.beginPath(); g.roundRect(-s / 2 + u, -s / 2 + u, s - 2 * u, s - 2 * u, q.las ? 0 : 10); g.save(); g.clip(); g.translate(bx - x, by - y); l.tegn(g); g.restore(); if (!q.las) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.stroke(); } g.restore(); }, { x, y, z: 20, scale: 0, hitW: s, hitH: s, tag: 'drej' });
    void p.tween(q.n, { scale: 1 }, 0.35, ease.back, i * 0.03); t.push(q);
    q.n.onDown = () => { if (q.las) return; q.d = (q.d + 1) % 4; q.n.z = 24; sfx.tap(); tryk++; const maal = Math.round(q.r / (Math.PI / 2)) + 1; void p.tween(q, { r: (maal * Math.PI) / 2 }, 0.22, ease.back).then(() => { q.n.z = 20; if (q.d === 0) { if (laes && !q.las) { q.las = true; p.right(x, y); } else sfx.tick(); } if (t.every((o) => o.d === 0)) ok(); }); if (tryk === noed + N * 2) p.wrong('puslespil.kig'); };
  }
  if (laes) for (const q of t) if (!q.d) q.las = true; void p.ask('puslespil.drej');
  const naeste = () => t.find((q) => q.d !== 0); p.visHint(() => { const q = naeste(); return q ? { from: q.n } : null; }); p.robot = () => { const q = naeste(); return q && q.n.scale > 0.9 ? { tap: { x: q.n.x, y: q.n.y } } : null; };
  await slut; p.robot = null; p.visHint(null); for (const q of t) { q.las = true; q.n.enabled = false; } fx.sparkle(bx, by, '#ffd75e', 22, 500); sfx.yes(4); void p.tween(forb, { scale: 0 }, 0.3, ease.in).then(() => { forb.dead = true; }); await p.wait(0.4); await p.cheer(); for (const q of t) q.n.dead = true; await p.leg(m, ramme, 4);
}

/** Et rundt billede i ringe, der er drejet hver for sig, som en lås. */
async function ringe(p: Puslespil) {
  const n = trin(p, 2, 2, 2, 3, 3, 3, 4, 4), step = TAU / trin(p, 4, 6, 6, 6, 8, 8, 8, 12), m = p.motiv(), { K, bx, by } = p, R = 290 * K, w = R / (n + 1), l = p.laerred(m), ramme = await p.ramme((g) => { fill(g, box(-MH * K / 2, -MH * K / 2, MH * K, MH * K, 4), '#8f7fd0'); sprite(g, 'puslespil-ringbag' + (K * 100 | 0), 620 * K, 620 * K, (q) => { for (let i = 0; i < 26; i++) { q.save(); q.rotate((i / 26) * TAU); fill(q, circle(0, -R - 14, 4), i % 2 ? '#ffd24a' : '#fff6e6'); q.restore(); } }); }, MH * K, MH * K);
  const q = Array.from({ length: n }, () => ({ d: 0, r: 0 })), dele = Math.round(TAU / step); let ok!: () => void, tryk = 0, noed = 0; const slut = new Promise<void>((r) => (ok = r)); for (const o of q) { o.d = 1 + Math.floor(Math.random() * (dele - 1)); o.r = o.d * step; noed += dele - o.d; }
  const skive = (g: G, r0: number, r1: number, a: number, las: boolean) => { g.save(); g.rotate(a); g.beginPath(); g.arc(0, 0, r1, 0, TAU); if (r0) g.arc(0, 0, r0, 0, TAU, true); g.save(); g.clip(); l.tegn(g); g.restore(); if (!las) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r1 - 2, 0, TAU); g.stroke(); } g.restore(); };
  const node = p.add((g) => { for (let i = n - 1; i >= 0; i--) skive(g, (i + 1) * w, (i + 2) * w, q[i].r, q[i].d === 0); skive(g, 0, w, 0, true); g.strokeStyle = 'rgba(255,203,58,.95)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.stroke(); }, { x: bx, y: by, z: 20, scale: 0, hitW: R * 2, hitH: R * 2, tag: 'ringe' });
  node.poke = () => {}; void p.tween(node, { scale: 1 }, 0.5, ease.back);
  node.onDown = () => { const f = p.finger!, i = Math.floor(Math.hypot(f.x - bx, f.y - by) / w) - 1; if (i < 0 || i >= n || q[i].d === 0) { sfx.tick(); return; } const o = q[i]; o.d = (o.d + 1) % dele; tryk++; sfx.slide(); const maal = Math.round(o.r / step) + 1; void p.tween(o, { r: maal * step }, 0.25, ease.back).then(() => { if (o.d === 0) p.right(bx, by - (i + 1.5) * w, '#ffd75e', i * 2); if (q.every((k) => k.d === 0)) ok(); }); if (tryk === noed + dele) p.wrong('puslespil.kig'); };
  void p.ask('puslespil.ringe'); const naeste = () => { const i = q.findIndex((o) => o.d !== 0); return i < 0 ? null : { x: bx, y: by - (i + 1.5) * w }; }; p.visHint(() => { const a = naeste(); return a ? { from: a } : null; }); p.robot = () => { const a = naeste(); return a && node.scale > 0.95 ? { tap: a } : null; };
  await slut; p.robot = null; p.visHint(null); node.enabled = false; fx.sparkle(bx, by, '#ffd75e', 22, 500); await p.wait(0.3); await p.cheer(); node.dead = true; await p.leg(m, ramme, 4);
}

/** Kort i skuffen, der kan trækkes til et mål. svar = det rigtige; grund siges ved de andre. */
async function vaelg(p: Puslespil, kort: { tegn: (g: G) => void; ret: boolean; grund: 'puslespil.tapper' | 'puslespil.formen' | 'puslespil.derer' | 'puslespil.ikkeder' | 'puslespil.halv' }[], kw: number, kh: number, maal: Target, fuld = 1, tapper = false) {
  const { p: pl, s } = p.pladser(kort.length, kw, kh, tapper), nodes: Node[] = []; const v = await new Promise<Node>((ok) => {
    kort.forEach((k, i) => {
      const n = p.add((g) => k.tegn(g), { x: p.w + 160, y: pl[i].y, z: 24, scale: s, hitW: Math.max(kw * 0.8, 92 / s), hitH: Math.max(kh * 0.8, 92 / s), tag: k.ret ? 'good' : 'bad' }); nodes.push(n);
      n.drag = { home: { ...pl[i], scale: s }, targets: () => [maal], accepts: () => k.ret, onAccept: async () => { await p.tween(n, { x: maal.x, y: maal.y, scale: fuld, rot: 0 }, 0.16); p.right(maal.x, maal.y); ok(n); }, onReject: () => p.wrong(k.grund) };
      void p.tween(n, { x: pl[i].x }, 0.45, ease.back, 0.05 + i * 0.07);
    });
    const god = () => nodes[kort.findIndex((k) => k.ret)], ond = () => nodes[kort.findIndex((k) => !k.ret)]; p.visHint(() => ({ from: god(), to: maal })); p.robot = () => (Math.abs(god().x - pl[kort.findIndex((k) => k.ret)].x) < 3 ? { drag: [{ x: god().x, y: god().y }, { x: maal.x, y: maal.y }], ...(ond() && { wrong: { drag: [{ x: ond().x, y: ond().y }, { x: maal.x, y: maal.y }] } }) } as BotMove : null);
  });
  p.robot = null; p.visHint(null); for (const n of nodes) if (n !== v) { n.enabled = false; void p.tween(n, { x: p.w + 200 }, 0.3, ease.in).then(() => { n.dead = true; }); } return v;
}

/** Hvilken brik mangler? De andre ligner: samme form med forkert billede, eller rigtigt billede med forkerte tapper. */
async function mangler(p: Puslespil) {
  const m = p.motiv(), { K, bx, by, level } = p, l = p.laerred(m), S = trin(p, 190, 180, 170, 165, 160, 155, 150, 150) * K, k = S * 0.17, antal = trin(p, 2, 2, 2, 3, 3, 3, 3, 3), W = MW * K, H = MH * K, dun = p.tegnSkuffe(() => 0);
  const gode = shuffle(m.ting.filter((t) => t.kendt && t.w)).map((t) => ({ x: clamp((t.x - MW / 2) * K, -W / 2 + S * 0.85, W / 2 - S * 0.85), y: clamp((t.y + (t.hy ?? 0) * (t.s ?? 1) - MH / 2) * K, -H / 2 + S * 0.85, H / 2 - S * 0.85) })), huller: { x: number; y: number }[] = [];
  for (const h of gode) if (huller.length < antal && huller.every((o) => Math.hypot(o.x - h.x, o.y - h.y) > S * 1.5)) huller.push(h); let hul: { x: number; y: number; f: Path2D } | null = null; const lagt: Node[] = [];
  const ramme = await p.ramme((g) => { l.tegn(g); if (hul) { g.save(); g.translate(hul.x, hul.y); fill(g, hul.f, '#fffaf0'); g.save(); g.clip(hul.f); fill(g, box(-S, -S, S * 2, S * 0.62, 0), 'rgba(59,47,74,.10)'); g.restore(); g.strokeStyle = 'rgba(59,47,74,.45)'; g.lineWidth = 2.5; g.stroke(hul.f); const a = 0.3 + Math.sin(p.t * 4) * 0.25; g.strokeStyle = `rgba(255,203,58,${a})`; g.lineWidth = 9; g.stroke(hul.f); g.restore(); } });
  for (const [i, h] of huller.entries()) {
    const t = Array.from({ length: 4 }, () => pick([1, -1])), form = (v: number[]) => jig(S, S, v[0], v[1], v[2], v[3], k), f = form(t); hul = { ...h, f }; sfx.plop(); fx.puff(bx + h.x, by + h.y, '#ffffff', 6);
    const brik = (f: Path2D, x: number, y: number, vendt = false) => (g: G) => { g.save(); g.translate(3, 6); fill(g, f, 'rgba(46,31,71,.2)'); g.restore(); g.save(); g.clip(f); if (vendt) { g.scale(-1, 1); } g.translate(-x, -y); l.tegn(g); g.restore(); g.save(); g.clip(f); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.stroke(f); g.restore(); g.strokeStyle = 'rgba(59,47,74,.4)'; g.lineWidth = 1.5; g.stroke(f); };
    const andre = gode.filter((o) => Math.hypot(o.x - h.x, o.y - h.y) > S * 0.7), sted = () => andre.splice(0, 1)[0] ?? { x: clamp(-h.x + 30, -W / 2 + S, W / 2 - S), y: clamp(-h.y, -H / 2 + S, H / 2 - S) }, skub = (d: number) => ({ x: clamp(h.x + d * S * 0.55, -W / 2 + S * 0.5, W / 2 - S * 0.5), y: clamp(h.y + (Math.abs(h.x + d * S * 0.55) > W / 2 - S * 0.5 ? S * 0.5 : S * 0.16), -H / 2 + S * 0.5, H / 2 - S * 0.5) });
    const vend = (j: number) => t.map((v, q) => (q === j ? -v : v)), F1 = 'puslespil.formen' as const, T1 = 'puslespil.tapper' as const, kort = [{ tegn: brik(f, h.x, h.y), ret: true, grund: F1 as typeof F1 | typeof T1 }];
    const a = sted(), b = sted(); kort.push({ tegn: brik(f, a.x, a.y), ret: false, grund: F1 }, level <= 3 ? { tegn: brik(f, b.x, b.y), ret: false, grund: F1 } : { tegn: brik(form(vend(pick([0, 1]))), h.x, h.y), ret: false, grund: T1 }); if (level >= 3) kort.push(level >= 6 ? { tegn: brik(f, h.x, h.y, true), ret: false, grund: F1 } : { tegn: brik(f, skub(1).x, skub(1).y), ret: false, grund: F1 }); if (level >= 5) kort.push({ tegn: brik(form(vend(pick([2, 3]))), h.x, h.y), ret: false, grund: T1 });
    void p.ask(i ? 'puslespil.mangler2' : 'puslespil.mangler'); const n = await vaelg(p, shuffle(kort), S + k * 3.4, S + k * 3.4, { x: bx + h.x, y: by + h.y, r: S * 0.75 }, 1, true); n.z = 6; lagt.push(n); hul = null; if (i < huller.length - 1) await p.cheer();
  }
  void p.tween(dun, { x: p.w + 300 }, 0.4, ease.in).then(() => { dun.dead = true; }); await p.cheer(); for (const n of lagt) n.dead = true; await p.leg(m, ramme, 4);
}

// ---- Halve væsner ----
interface Vaesen { c: string; krop: number; oere: number; oeje: number; mund: number; moenster: number; mc: string; arm: number; fod: number }
const FV = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue, PAL.purple, PAL.pink, '#4fc4b8'];
const nytVaesen = (): Vaesen => { const [c, mc] = sample(FV, 2); return { c, mc, krop: Math.floor(Math.random() * 4), oere: Math.floor(Math.random() * 5), oeje: Math.floor(Math.random() * 4), mund: Math.floor(Math.random() * 4), moenster: Math.floor(Math.random() * 5), arm: Math.floor(Math.random() * 3), fod: Math.floor(Math.random() * 3) }; };
/** Et helt symmetrisk væsen, ca. 340 × 470 om (0, 0). */
export function vaesen(g: G, v: Vaesen, t: number, glad = 0) {
  const s2 = (f: (s: number) => void) => { f(-1); f(1); }, b = path((q) => { if (v.krop === 0) { q.moveTo(0, -130); q.bezierCurveTo(130, -130, 150, 10, 130, 130); q.quadraticCurveTo(0, 190, -130, 130); q.bezierCurveTo(-150, 10, -130, -130, 0, -130); } else if (v.krop === 1) q.roundRect(-122, -126, 244, 290, 70); else if (v.krop === 2) { q.moveTo(0, -140); q.bezierCurveTo(70, -140, 84, -40, 140, 70); q.bezierCurveTo(170, 160, -170, 160, -140, 70); q.bezierCurveTo(-84, -40, -70, -140, 0, -140); } else { q.moveTo(0, -120); q.bezierCurveTo(170, -150, 150, 40, 96, 60); q.bezierCurveTo(130, 150, 60, 170, 0, 162); q.bezierCurveTo(-60, 170, -130, 150, -96, 60); q.bezierCurveTo(-150, 40, -170, -150, 0, -120); } });
  const top = v.krop === 2 ? 34 : 70, d = dark(v.c, 0.12), svaj = Math.sin(t * 3) * 0.05 + glad * Math.sin(t * 14) * 0.2;
  s2((s) => { g.save(); g.translate(s * 62, 150); if (v.fod === 0) clay(g, oval(s * 8, 22, 46, 25), d, -4, 48, 5); else if (v.fod === 1) { clay(g, box(-20, -10, 40, 62, 16), d, -10, 52, 4); clay(g, oval(s * 14, 50, 34, 14), PAL.red, 36, 64, 3); } else for (const x of [-20, 0, 20]) clay(g, oval(x + s * 6, 30, 13, 24), d, 6, 54, 3); g.restore(); });
  s2((s) => { g.save(); g.translate(s * (v.krop === 2 ? 92 : 122), 20); g.rotate(s * (-0.5 - glad * 1.4) + s * svaj); if (v.arm === 0) { clay(g, oval(s * 26, 34, 26, 54), v.c, -20, 88, 5); } else if (v.arm === 1) { line(g, d, 18, (q) => { q.moveTo(0, 0); q.quadraticCurveTo(s * 44, 20, s * 40, 74); }); clay(g, circle(s * 40, 82, 21), v.mc, 61, 103, 3); } else { clay(g, path((q) => { q.moveTo(0, -20); q.quadraticCurveTo(s * 84, -34, s * 66, 60); q.quadraticCurveTo(s * 46, 34, s * 36, 52); q.quadraticCurveTo(s * 22, 26, 0, 40); q.closePath(); }), v.mc, -30, 60, 4); } g.restore(); });
  s2((s) => { g.save(); g.translate(s * top, v.krop === 2 ? -112 : -104); g.rotate(s * (0.24 + svaj)); if (v.oere === 0) clay(g, path((q) => { q.moveTo(-26, 12); q.quadraticCurveTo(s * 6, -50, s * 34, -84); q.quadraticCurveTo(s * 44, -30, 26, 12); q.closePath(); }), '#fff6e6', -84, 12, 4); else if (v.oere === 1) { clay(g, circle(0, -22, 36), v.c, -58, 14, 5); fill(g, circle(0, -20, 20), v.mc); } else if (v.oere === 2) { line(g, d, 11, (q) => { q.moveTo(0, 8); q.quadraticCurveTo(s * 4, -40, s * 24, -74); }); clay(g, circle(s * 26, -80, 19), v.mc, -99, -61, 3); } else if (v.oere === 3) { clay(g, oval(0, -46, 21, 60), v.c, -106, 14, 5); fill(g, oval(0, -42, 10, 42), v.mc); } else for (const [x, h] of [[-22, 34], [4, 52], [28, 38]]) clay(g, poly(x * s - 13, 6, x * s + 13, 6, x * s + s * 5, -h), v.mc, -h, 6, 3); g.restore(); });
  clay(g, b, v.c, -140, 170, 11); g.save(); g.clip(b); if (v.moenster === 0) s2((s) => { for (const [x, y, r] of [[92, -40, 20], [70, 96, 24], [112, 60, 13], [40, 140, 12]]) fill(g, circle(s * x, y, r), v.mc); }); else if (v.moenster === 1) for (const y of [70, 104, 138]) fill(g, path((q) => { q.moveTo(-170, y); q.quadraticCurveTo(0, y + 20, 170, y); q.lineTo(170, y + 16); q.quadraticCurveTo(0, y + 36, -170, y + 16); q.closePath(); }), v.mc); else if (v.moenster === 2) fill(g, oval(0, 104, 74, 66), light(v.c, 0.6)); else if (v.moenster === 3) s2((s) => { for (const [x, y] of [[78, 60], [44, 116], [104, 112]]) { g.save(); g.translate(s * x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 8 : 17; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = v.mc; g.fill(); g.restore(); } }); else s2((s) => { for (let i = 0; i < 4; i++) fill(g, poly(s * 160, -60 + i * 52, s * 84, -36 + i * 52, s * 160, -12 + i * 52), v.mc); }); g.restore(); gloss(g, -40, -96, 30, 9, -0.3, 0.3);
  if (v.oeje === 0) eyes(g, 0, -34, 92, 21, { happy: glad > 0.2, blink: blinkAt(t) }, true); else if (v.oeje === 1) { eyes(g, 0, -34, 84, 13, { happy: glad > 0.2, blink: blinkAt(t) }); s2((s) => line(g, '#3b2f4a', 7, (q) => { q.moveTo(s * 26, -66); q.quadraticCurveTo(s * 44, -76, s * 60, -62); })); } else if (v.oeje === 2) { eyes(g, 0, -30, 104, 14, { happy: glad > 0.2 }, true); eyes(g, 0, -70, 52, 12, { happy: glad > 0.2 }, true); } else { s2((s) => { clay(g, circle(s * 44, -36, 36), v.mc, -72, 0, 4); }); line(g, v.mc, 8, (q) => { q.moveTo(-14, -36); q.lineTo(14, -36); }); eyes(g, 0, -36, 88, 16, { happy: glad > 0.2, blink: blinkAt(t) }, true); }
  const my = 26, aab = Math.max(glad, v.mund === 1 ? 0.7 : 0); if (v.mund === 2) { line(g, '#3b2f4a', 7, (q) => { q.moveTo(-40, my); q.quadraticCurveTo(-20, my + 26, 0, my + 4); q.quadraticCurveTo(20, my + 26, 40, my); }); } else { mouth(g, 0, my, v.mund === 3 ? 90 : 62, aab); if (v.mund === 3 || v.mund === 1) s2((s) => fill(g, poly(s * 14, my + (aab ? 4 : 13), s * 30, my + (aab ? 4 : 9), s * 22, my + 26), '#ffffff')); } cheeks(g, 0, 18, 150, 24);
}
const ens = (a: Vaesen, b: Vaesen) => JSON.stringify(a) === JSON.stringify(b);
/** En, der ligner. n = hvor mange træk, der er ændret. */
function ligner(v: Vaesen, n: number, kun?: (keyof Vaesen)[]): Vaesen { const u = { ...v }; for (const k of sample(kun ?? (['oere', 'oeje', 'mund', 'moenster', 'arm', 'fod', 'mc'] as (keyof Vaesen)[]), n)) { if (k === 'mc') u.mc = pick(FV.filter((c) => c !== v.c && c !== v.mc)); else if (k === 'c') u.c = pick(FV.filter((c) => c !== v.c && c !== v.mc)); else { const max = { krop: 4, oere: 5, oeje: 4, mund: 4, moenster: 5, arm: 3, fod: 3 }[k as 'oere']; (u[k] as number) = ((v[k] as number) + 1 + Math.floor(Math.random() * (max - 1))) % max; } } return u; }
/** Halvdelen mellem y0 og y1, tegnet småt, så to kort kan sammenlignes. */
function prikker(v: Vaesen, y0: number, y1: number) { const c = document.createElement('canvas'); c.width = 53; c.height = Math.ceil((y1 - y0) / 4); const g = c.getContext('2d', { willReadFrequently: true })!; g.scale(0.25, 0.25); g.translate(0, -y0); vaesen(g, v, 1); const d = g.getImageData(0, 0, c.width, c.height).data; c.width = 0; return d; }
/** Kan man se forskel i det udsnit, kortet viser? Ellers ville det være ren gætning. Målt i kortets egne mål. */
const synligForskel = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 90) n += 16; return n; };
/** Find den anden halvdel, så væsenet bliver helt. På de svære trin er halvdelen delt i top, midte og bund. */
async function spejl(p: Puslespil) {
  const { bx, by, level } = p, dun = p.tegnSkuffe(() => 0), H = MH * p.K, Z = (H * 0.86) / 480, dele = level >= 6 ? (level >= 8 ? 3 : 2) : 1, snit = dele === 1 ? [-260, 260] : dele === 2 ? [-260, 4, 260] : [-260, -76, 60, 260];
  for (let i = 0; i < 2; i++) {
    const v = nytVaesen(); if (level >= 5 && v.moenster === 2) v.moenster = 1; const fundet = dele === 1 ? [false] : snit.slice(1).map(() => false); let glad = 0, svaj = 0;
    const halv = (g: G, u: Vaesen, y0: number, y1: number) => { g.save(); g.beginPath(); g.rect(0, y0, 260, y1 - y0); g.clip(); vaesen(g, u, 1); g.restore(); };
    const ramme = await p.ramme((g) => {
      fill(g, box(-MH * p.K / 2, -H / 2, MH * p.K, H, 4), light(v.mc, 0.78)); g.scale(Z, Z); g.translate(0, 26); if (glad) { g.rotate(Math.sin(p.t * 6) * 0.06 * svaj); shadow(g, 0, 212, 150, 0.2); vaesen(g, v, p.t, glad); return; }
      sprite(g, `puslespil-halv${i}${JSON.stringify(v)}`, 560, 540, (q) => { q.save(); q.beginPath(); q.rect(-280, -270, 280, 540); q.clip(); vaesen(q, v, 1); q.restore(); }, Z);
      for (let d = 0; d < fundet.length; d++) if (!fundet[d]) { const y0 = Math.max(-214, snit[d]), y1 = Math.min(220, snit[d + 1]); g.setLineDash([12, 12]); g.lineDashOffset = -p.t * 14; line(g, 'rgba(59,47,74,.45)', 4, (q) => q.roundRect(8, y0 + 5, 196, y1 - y0 - 10, 18)); g.setLineDash([]); if (dele > 1 || Math.sin(p.t * 3) > -2) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(box(8, y0 + 5, 196, y1 - y0 - 10, 18)); } }
      line(g, 'rgba(255,255,255,.9)', 5, (q) => { q.moveTo(0, -216); q.lineTo(0, 224); });
    }, MH * p.K, H);
    const lagt: Node[] = [];
    for (let d = 0; d < dele; d++) {
      const y0 = snit[d], y1 = snit[d + 1], mid = (Math.max(-214, y0) + Math.min(220, y1)) / 2, kun = dele === 1 ? undefined : ([['oere', 'moenster', 'oeje'], ['oeje', 'mund', 'arm', 'moenster'], ['fod', 'moenster', 'mund']][dele === 2 ? (d ? 2 : 0) : d] as (keyof Vaesen)[]);
      const ud: Vaesen[] = [v], vil = trin(p, 3, 3, 4, 4, 4, 4, 5, 5); const Y0 = Math.max(-214, y0), Y1 = Math.min(220, y1), billeder = [prikker(v, Y0, Y1)];
      for (let k = 0; ud.length < vil && k < 90; k++) { const u = level <= 2 ? { ...nytVaesen(), krop: v.krop } : ligner(v, level <= 4 || k > 50 ? 2 : 1, k > 50 ? [...(kun ?? []), 'c', 'mc'] : kun); if (ud.some((o) => ens(o, u))) continue; const b = prikker(u, Y0, Y1); if (billeder.every((o) => synligForskel(o, b) > (level >= 7 ? 1300 : 1900))) { ud.push(u); billeder.push(b); } }
      void p.ask(dele > 1 ? (d ? 'puslespil.halv3' : 'puslespil.halv2') : 'puslespil.spejl'); const bw = 212, bh = Math.min(220, y1) - Math.max(-214, y0);
      const n = await vaelg(p, shuffle(ud.map((u, j) => ({ ret: j === 0, grund: 'puslespil.halv' as const, tegn: (g: G) => { sprite(g, `puslespil-hkort${i}${d}${JSON.stringify(u)}`, bw + 12, bh + 12, (q) => { fill(q, box(-bw / 2, -bh / 2, bw, bh, 16), light(v.mc, 0.78)); q.save(); q.clip(box(-bw / 2, -bh / 2, bw, bh, 16)); q.translate(-bw / 2 + 2, -mid); halv(q, u, y0, y1); q.restore(); }); } }))), bw, bh, { x: bx + (bw / 2) * Z, y: by + (26 + mid) * Z, r: 230 * p.K }, Z);
      fundet[d] = true; n.z = 5; lagt.push(n); if (d < dele - 1) await p.wait(0.3);
    }
    await p.wait(0.15); for (const n of lagt) n.dead = true; glad = 1; svaj = 1; sfx.magic(); fx.sparkle(bx, by, v.mc, 24, 460); void p.cheer();
    // Væsenet er helt og kan kildes
    let kild = 0; ramme.hitW = MH * p.K; ramme.hitH = H; ramme.onDown = () => { kild++; svaj = 3; glad = 1; [sfx.giggle, sfx.burp, sfx.boing, sfx.coo][kild % 4](); fx.hearts(p.finger!.x, p.finger!.y, 4); if (kild % 3 === 0) { v.c = pick(FV); } }; p.idle = 0; const t0 = p.t; while (p.t - t0 < 2.8 || (p.idle < 2.6 && p.t - t0 < 16)) { await p.wait(0.2); svaj += (1 - svaj) * 0.2; } ramme.onDown = undefined; ramme.hitW = 0; await p.vaek(ramme);
  }
  await p.tween(dun, { x: p.w + 300 }, 0.3, ease.in); dun.dead = true;
}

/** Kig godt efter. Så går tæppet for, og nogen er væk. */
async function vaek(p: Puslespil) {
  const m = p.motiv(), { K, bx, by, level } = p, W = MW * K, H = MH * K, antal = level >= 7 ? 2 : 1, kan = shuffle(m.ting.filter((t) => t.kendt && t.w && (t.w * (t.s ?? 1)) > 60)), ud = kan.slice(0, antal), dun = p.tegnSkuffe(() => 0);
  let l = p.laerred(m); const alt = l, taeppe = { v: 0 }; const ramme = await p.ramme((g) => { l.tegn(g); if (taeppe.v > 0.01) { g.save(); g.beginPath(); g.rect(-W / 2, -H / 2, W, H); g.clip(); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate((1 - taeppe.v) * W * 0.52, 0); sprite(g, 'puslespil-taeppe' + (W | 0), W * 0.56, H + 4, (q) => { const n = 7, b = (W * 0.52) / n; for (let i = 0; i < n; i++) clay(q, box(-W * 0.26 + i * b, -H / 2, b + 2, H, 0), i % 2 ? '#d8404f' : '#e85a62', -H / 2, H / 2, 0); fill(q, box(-W * 0.27, H / 2 - 22, W * 0.55, 10, 0), '#ffcb3a'); }); g.restore(); } g.restore(); } });
  ramme.draw = ((f) => (g: G, n: Node) => f(g, n))(ramme.draw); await p.ask('puslespil.husk'); await p.wait(trin(p, 2.5, 2.5, 2.5, 2.2, 2.5, 2.5, 3, 3)); sfx.whoosh(); await p.tween(taeppe, { v: 1 }, 0.6, ease.inOut); const uden = p.laerred(m, K, ud.map((t) => t.id)); l = uden; await p.wait(0.5); sfx.whoosh(); await p.tween(taeppe, { v: 0 }, 0.6, ease.inOut);
  // Kort med figurer: dem, der er der endnu (kig!), og på de svære trin nogle, der aldrig var der (husk!)
  const kort = (t: Ting) => (g: G) => { sprite(g, `puslespil-kort${m.id}${t.id}`, 190, 170, (q) => { shadow(q, 0, 78, 80, 0.2); clay(q, box(-84, -74, 168, 148, 18), '#fffaf0', -74, 74, 5); q.save(); q.clip(box(-78, -68, 156, 136, 14)); const s = Math.min(136 / (t.w! * 1.05), 124 / (t.h! * 1.12)); q.scale(s, s); q.translate(0, -(t.hy ?? 0)); t.tegn(q, hvile()); q.restore(); }); };
  const fremmed = shuffle(MOTIVER.filter((o) => o.id !== m.id).flatMap((o) => o.ting).filter((t) => t.kendt && t.w && t.flade && !m.ting.some((q) => q.id === t.id || q.id.replace(/\d/g, '') === t.id.replace(/\d/g, ''))));
  for (const [i, t] of ud.entries()) {
    const synlig = kan.slice(antal).slice(i * 2), n = trin(p, 3, 3, 4, 4, 4, 5, 5, 5), nf = level >= 5 ? Math.ceil((n - 1) / 2) : 0, valg = [{ tegn: kort(t), ret: true, grund: 'puslespil.derer' as 'puslespil.derer' | 'puslespil.ikkeder' }, ...synlig.slice(0, n - 1 - nf).map((q) => ({ tegn: kort(q), ret: false, grund: 'puslespil.derer' as const }))]; while (valg.length < n && fremmed.length) valg.push({ tegn: kort(fremmed.pop()!), ret: false, grund: 'puslespil.ikkeder' });
    void p.ask(i ? 'puslespil.vaek2' : 'puslespil.vaek'); const x = bx + (t.x - MW / 2) * K, y = by + (t.y + (t.hy ?? 0) * (t.s ?? 1) - MH / 2) * K, k = await vaelg(p, shuffle(valg), 176, 158, { x: bx, y: by, r: 330 * K }, 0.9); await p.tween(k, { x, y, scale: 0.3 }, 0.35, ease.in); k.dead = true; fx.sparkle(x, y, '#ffd75e', 18, 320); sfx.magic(); l = i === ud.length - 1 ? alt : p.laerred(m, K, ud.slice(i + 1).map((q) => q.id));
  }
  void p.tween(dun, { x: p.w + 300 }, 0.4, ease.in).then(() => { dun.dead = true; }); await p.wait(0.3); await p.cheer(); await p.leg(m, ramme, 4);
}

/** To billeder, der næsten er ens. Tryk på det, der er anderledes. */
async function fejl(p: Puslespil) {
  const m = p.motiv(), V = 134, gab = 22, B = (p.w - V - 24 - gab - 88) / 2, K = Math.min(B / MW, (p.h - 200) / MH), W = MW * K, H = MH * K, y = 82 + (p.h - 176) / 2, x1 = V + 12 + (p.w - V - 24) / 2 - W / 2 - 22 - gab / 2, x2 = x1 + W + 44 + gab, antal = trin(p, 3, 3, 3, 3, 3, 4, 4, 5);
  const kan = shuffle(m.ting.filter((t) => t.kendt && t.w && t.w * (t.s ?? 1) > 56)).slice(0, antal), maader = shuffle(['vaek', 'stor', 'lille', 'hoved', 'vendt', 'bytte']), aendr = new Map(kan.map((t, i) => [t.id, maader[i % 6]])), frem = kan.map(() => false), midt = (t: Ting) => ({ x: (t.x - MW / 2) * K, y: (t.y + (t.hy ?? 0) * (t.s ?? 1) - MH / 2) * K, r: clamp(Math.max(t.w!, t.h! * 0.8) * (t.s ?? 1) * 0.55 * K, 44, 78) });
  const andet: Motiv = { ...m, id: m.id + 'x', ting: m.ting.filter((t) => aendr.get(t.id) !== 'vaek').map((t) => { const a = aendr.get(t.id), hy = t.hy ?? 0; if (!a) return t; if (a === 'bytte') { const o = MOTIVER.filter((q) => q.id !== m.id).flatMap((q) => q.ting).filter((q) => q.kendt && q.w && q.flade && Math.abs((q.hy ?? 0) - hy) < 60 && !m.ting.some((z) => z.id === q.id)); const v = pick(o); if (v) { const s = ((t.s ?? 1) * t.h!) / v.h!; return { ...v, id: t.id, x: t.x, y: t.y + (hy * (t.s ?? 1)) - (v.hy ?? 0) * s, s }; } } return { ...t, tegn: (g: G, f) => { g.translate(0, hy); if (a === 'hoved') g.rotate(Math.PI); else if (a === 'vendt' ) g.rotate(Math.PI / 2); else { const k = a === 'stor' ? 1.4 : 0.6; g.scale(k, k); } g.translate(0, -hy); t.tegn(g, f); } }; }) };
  const l1 = p.laerred(m, K), l2 = p.laerred(andet, K), ringe = (g: G) => kan.forEach((t, i) => { if (!frem[i]) return; const c = midt(t); line(g, '#ffffff', 13, (q) => q.arc(c.x, c.y, c.r, 0, TAU)); line(g, PAL.green, 7, (q) => q.arc(c.x, c.y, c.r, 0, TAU)); });
  const lav = (x: number, l: typeof l1) => { const n = p.add((g) => { rammen(g, W, H); l.tegn(g); g.save(); g.beginPath(); g.rect(-W / 2, -H / 2, W, H); g.clip(); ringe(g); g.restore(); }, { x, y: y - 900, z: 3, hitW: W, hitH: H, tag: 'fejl' }); n.poke = () => {}; void p.tween(n, { y }, 0.6, ease.back); return n; }, a = lav(x1, l1), b = lav(x2, l2); await p.wait(0.6); sfx.snap(); let miss = 0;
  // Så mange skal findes: tomme prikker, der bliver til stjerner
  const tael = p.add((g) => kan.forEach((_, i) => { const x = (i - (antal - 1) / 2) * 62, ja = i < frem.filter((q) => q).length; g.save(); g.translate(x, 0); sprite(g, 'puslespil-tael' + ja, 60, 60, (q) => { clay(q, circle(0, 0, 23), ja ? PAL.yellow : '#fffaf0', -23, 23, 3); if (ja) { starPath(q, 13); q.fillStyle = '#fffaf0'; q.fill(); } else { q.setLineDash([6, 6]); line(q, 'rgba(59,47,74,.3)', 3, (r) => r.arc(0, 0, 14, 0, TAU)); } }); g.restore(); }), { x: (x1 + x2) / 2, y: y - H / 2 - 66, z: 3 });
  await new Promise<void>((ok) => {
    for (const n of [a, b]) n.onDown = () => { const f = p.finger!, X = f.x - n.x, Y = f.y - n.y; let bi = -1, bd = 1e9; kan.forEach((t, i) => { const c = midt(t), d = Math.hypot(c.x - X, c.y - Y); if (!frem[i] && d < c.r + 26 && d < bd) { bd = d; bi = i; } }); if (bi < 0) { sfx.tick(); fx.sparkle(f.x, f.y, '#fff3c4', 5, 130); if (++miss % 4 === 0) p.wrong('puslespil.begge'); return; } frem[bi] = true; const c = midt(kan[bi]); p.right(a.x + c.x, y + c.y, '#ffd75e', bi * 2); fx.sparkle(b.x + c.x, y + c.y, '#ffd75e', 14, 260); if (frem.every((q) => q)) ok(); };
    // Prikker foroven viser, hvor mange der er tilbage at finde
    p.visHint(() => { const i = frem.indexOf(false); return i < 0 ? null : { from: { x: b.x + midt(kan[i]).x, y: y + midt(kan[i]).y } }; }); p.robot = () => { const i = frem.indexOf(false); return i < 0 || Math.abs(b.y - y) > 2 ? null : { tap: { x: b.x + midt(kan[i]).x, y: y + midt(kan[i]).y } }; }; void p.ask('puslespil.fejl', (['n.3', 'n.3', 'n.3', 'n.3', 'n.4', 'n.5'] as const)[antal]);
  });
  p.robot = null; p.visHint(null); await p.wait(0.5); await p.cheer(); tael.dead = true; void p.vaek(b); await p.leg(m, a, 4); 
}

export const SMAA: Record<Slags, { fra: number; spil: (p: Puslespil) => Promise<void> }> = {
  strimler: { fra: 1, spil: (p) => { const n = trin(p, 3, 3, 4, 5, 5, 6, 7, 7), paa = p.level > 3 && Math.random() < 0.4; return paa ? bytte(p, 1, Math.min(6, n)) : bytte(p, n, 1); } },
  felter: { fra: 5, spil: (p) => { const [a, b] = trin(p, [2, 2], [2, 2], [3, 2], [3, 2], [3, 2], [3, 3], [4, 3], [4, 3]); return bytte(p, a, b); } },
  drej: { fra: 1, spil: drej }, ringe: { fra: 2, spil: ringe }, mangler: { fra: 1, spil: mangler }, spejl: { fra: 1, spil: spejl }, vaek: { fra: 2, spil: vaek }, fejl: { fra: 3, spil: fejl },
};
