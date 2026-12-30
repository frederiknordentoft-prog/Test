import type { G, Node } from '../engine/scene';
import type { Musik, Plads, Tone } from '../games/musik';
import { fx, starPath } from '../engine/particles';
import { PAL, box, circle, clay, eyes, fill, line, mouth, oval, path, shadow, sprite } from '../art/kit';
import type { DyrId } from '../art/dyr';
import { sfx } from '../engine/audio';
import { dyret } from '../liv';
import { nyt } from '../store';
import { TAU, clamp, dark, ease, light, pick, rand, sample, shuffle } from '../engine/util';
import { lyd, mine, type Klang, type Lag } from './lyd';
import { FARVER, ikon } from './instrumenter';
import { SANGE, STUMPER } from './sange';

/** Opgaverne på spillestedet. Hver af dem får scenen m og resolver, når den er løst. fra = det laveste trin, den bruges på. */
export type OpgaveId = 'eko' | 'sang' | 'hoejest' | 'orden' | 'gaet' | 'rytme' | 'slut' | 'mangler';
export const OPGAVER: Record<OpgaveId, { fra: number; spil: (m: Musik) => Promise<void> }> = {
  eko: { fra: 1, spil: eko }, sang: { fra: 1, spil: sang }, hoejest: { fra: 1, spil: hoejest }, gaet: { fra: 1, spil: gaet }, rytme: { fra: 1, spil: rytme }, slut: { fra: 2, spil: slut }, mangler: { fra: 4, spil: mangler }, orden: { fra: 5, spil: orden },
};
const L = <T>(m: Musik, a: T[]) => a[clamp(m.level, 1, 8) - 1];
/** Et instrument med rigtige toner, helst et, hun ikke lige har haft. */
const toneklang = () => nyt('musik.klang', mine().filter((k) => k !== 'trommer'), 3);
const plads = (t: Tone[], vis: Plads['vis'] | ((k: number) => Plads['vis'])): Plads[] => t.map((n, k) => ({ i: n.i, vis: typeof vis === 'string' ? vis : vis(k), hop: 0, stor: n.d > 0.6 }));

// ---- Eko: hør, husk, gentag ----
async function eko(m: Musik) {
  const n = L(m, [2, 2, 3, 4, 4, 5, 6, 6]), k = L(m, [4, 4, 5, 6, 8, 8, 8, 8]), lav = Math.floor(rand(9 - k)), med = ((1 << k) - 1) << lav;
  await m.klar({ instr: toneklang(), med });
  for (const [r, l] of [Math.max(2, n - 1), n].entries()) {
    // En lille melodi: mest små skridt, aldrig den samme tone tre gange
    const t: Tone[] = []; let i = lav + Math.floor(rand(k)); for (let q = 0; q < l; q++) { t.push({ i, d: 0.52 }); let v = i; while (v === i || v < lav || v >= lav + k || (q && v === t[q - 1]?.i && t.length > 2 && Math.random() < 0.6)) v = i + pick([-1, 1, -1, 1, -2, 2, m.level > 4 ? 4 : 1, m.level > 4 ? -4 : -1]); i = v; }
    // På de sværeste trin er de sidste toner uden lys: dem må øret klare
    const blind = L(m, [0, 0, 0, 0, 0, 0, 1, 2]); if (r) for (let q = 0; q < blind; q++) t[l - 1 - q].blind = true;
    m.baand = plads(t, 'tom'); await m.sig(r ? 'musik.eko.2' : 'musik.eko.1');
    let p = 0, fejl = 0; const vis = async () => { if (fejl < 2) p = 0; m.baand.forEach((q, k) => { q.faerdig = k < p; if (fejl > 1) q.vis = 'farve'; }); m.peg(null); await m.fremfoer(t); }; // anden gang det driller, vises farverne, og hun fortsætter, hvor hun er
    await vis(); let omgang = 0; const pege = () => { const id = ++omgang; m.igen(() => { void vis().then(() => { if (id === omgang) m.peg(hen, galt); }); }); m.peg(hen, galt); }, hen = () => m.midt(t[p].i), galt = () => m.midt(t[p].i > lav ? t[p].i - 1 : t[p].i + 1);
    void m.sig('musik.eko.tur'); m.huskSig(['musik.eko.1']); pege();
    while (p < l) {
      const i = await m.naesteTast(); if (i === t[p].i) { const q = m.baand[p]; q.faerdig = true; q.hop = 1; p++; continue; }
      fejl++; await m.wait(0.35); m.wrong('musik.eko.nej'); for (const q of t) q.blind = false; m.stop(); await m.wait(1.5); await vis(); pege();
    }
    m.peg(null); m.igen(null); m.stop(); const s = m.midt(t[l - 1].i); m.right(s.x, s.y - 60, '#ffd75e', r * 2); await m.wait(1);
  }
  await m.cheer();
}

// ---- Følg sangen ----
async function sang(m: Musik) {
  const let_ = L(m, [1, 1, 2, 2, 3, 3, 3, 3]), id = nyt('musik.sang', SANGE.filter((q) => q.let <= let_).map((q) => q.id)), s = SANGE.find((q) => q.id === id)!, lav = s.lav ?? 0, gemt = L(m, [0, 0, 0, 0, 0, 0, 0.34, 0.5]), stjerne = m.level <= 4;
  const fraser = s.m.slice(0, L(m, [1, 2, 2, 3, 3, 4, 4, 4])); await m.klar({ instr: toneklang(), lav }); void m.sig(stjerne ? 'musik.sang.1' : gemt ? 'musik.sang.3' : 'musik.sang.2');
  for (const [f, fr] of fraser.entries()) {
    const t: Tone[] = fr.map(([n, d]) => ({ i: n - lav, d: d * s.u })), skjult = new Set(gemt ? sample(t.map((_, k) => k).slice(1), Math.round(t.length * gemt)) : []);
    m.baand = plads(t, (k) => (skjult.has(k) ? 'gemt' : 'farve')); if (f === 0) await m.wait(1.4);
    if (!stjerne || f === 0) { await m.fremfoer(t, { v: 0.7 }); if (f === 0) m.igen(() => void m.fremfoer(t.slice(m.baand.filter((q) => q.faerdig).length), { v: 0.7, fra: m.baand.filter((q) => q.faerdig).length })); }
    let skaev = 0; for (let k = 0; k < t.length; k++) {
      const i = t[k].i; if (stjerne) m.stjernePaa(i); m.peg(() => m.midt(i), () => m.midt(i ? i - 1 : 1)); let her = 0;
      while ((await m.naesteTast()) !== i) { her++; skaev++; if (m.baand[k]) m.baand[k].hop = 1; if (her === 2) { m.stjernePaa(i); if (m.baand[k]) m.baand[k].vis = 'farve'; } if (skaev % 3 === 0) m.wrong(skjult.has(k) ? 'musik.sang.gemt' : 'musik.sang.farve'); else sfx.tick(); }
      m.baand[k].faerdig = true; m.baand[k].hop = 1; const p = m.midt(i); fx.sparkle(p.x, m.f.y + 10, '#ffd75e', 5, 160); if (!stjerne) m.stjernePaa(-1);
    }
    m.peg(null); m.stjernePaa(-1); sfx.yes(f * 2); await m.wait(0.7);
  }
  // Belønningen: hele bandet spiller sangen
  m.igen(null); m.baand = []; await m.sig('musik.sang.band'); const N = { vals: 12, seks: 12, pop: 16, rolig: 16, samba: 16 }[s.stil], s16 = (s.u * s.takt) / N, noter: { at: number; i: number; d: number }[] = []; let at = 0;
  for (const fr of s.m) { if (at > 11) break; for (const [n, d] of fr) { noter.push({ at, i: n - lav, d: d * s.u * 0.95 }); at += d * s.u; } } await m.koncert(noter, s.stil, s16, s.a, (s.op ?? 0) * s.u, at); m.band.stop(); await m.sig(s.navn);
}

// ---- Højest eller dybest ----
const SANGERE: DyrId[] = ['spoegelse', 'froe', 'killing', 'hund', 'sael', 'guli', 'kanin', 'sneugle'];
interface Sanger { n: Node; trin: number; syng: number; glad: number }
/** Ens figurer, så kun øret kan høre forskel. */
function saenger(m: Musik, id: DyrId, k: number, trin: number, x: number, y: number, skala: number, sokkel: boolean): Sanger {
  const s: Sanger = { n: null!, trin, syng: 0, glad: 0 }, c = FARVER[(k * 2 + 1) % 8];
  s.n = m.add((g) => {
    if (sokkel) sprite(g, 'musik-sokkel' + k, 210, 110, (q) => { shadow(q, 0, 46, 92, 0.22); clay(q, path((p) => { p.moveTo(-80, 0); p.lineTo(80, 0); p.lineTo(90, 44); p.quadraticCurveTo(0, 56, -90, 44); p.closePath(); }), c, 0, 50, 6); clay(q, oval(0, 0, 80, 16), light(c, 0.3), -16, 16, 3); });
    g.save(); g.scale(1 - s.syng * 0.05, 1 + s.syng * 0.09); dyret(g, 'musik-sanger' + k, id, { t: m.t, seed: k, open: s.syng > 0.05 ? 0.3 + s.syng * 0.7 : 0, happy: s.glad > 0, sit: sokkel }, 0.8); clay(g, path((p) => { p.moveTo(0, -78); p.lineTo(-22, -90); p.lineTo(-22, -66); p.closePath(); p.moveTo(0, -78); p.lineTo(22, -90); p.lineTo(22, -66); p.closePath(); }), c, -90, -66, 2); clay(g, circle(0, -78, 6), dark(c, 0.15), -84, -72, 1); g.restore();
    if (s.syng > 0.05) { g.save(); g.globalAlpha *= s.syng; g.translate(48, -170 - (1 - s.syng) * 30); fill(g, oval(-6, 10, 10, 8, -0.4), c); fill(g, box(2, -20, 4.5, 32, 2), c); g.restore(); }
  }, { x, y, z: 14, scale: skala, hitW: 172 / Math.max(0.8, skala), hitH: 230, hitY: -80, tag: 'sanger:' + k });
  s.n.update = (dt) => { s.syng = Math.max(0, s.syng - dt * 1.7); s.glad -= dt; }; return s;
}
const syng = (s: Sanger, klang: Klang, t?: number) => { s.syng = 1; lyd()?.spil(klang, s.trin, 2, t, 1, 0.6); };
/** En trappe med en pil og en stor eller lille node: billedet af spørgsmålet. */
function skilt(m: Musik, op: boolean) { const n = m.ting(m.add((g) => { sprite(g, 'musik-skilt', 270, 180, (q) => { shadow(q, 0, 78, 108, 0.22); clay(q, box(-112, -72, 224, 144, 28), '#fffaf0', -72, 72, 7); for (let i = 0; i < 4; i++) clay(q, box(-88 + i * 44, 52 - (i + 1) * 24, 44, (i + 1) * 24, 5), FARVER[i * 2], 52 - (i + 1) * 24, 52, 3); }); const x = op ? 66 : -66, y = op ? -44 : 28; g.translate(x, y - 22 - Math.abs(Math.sin(m.t * 4)) * 14); g.scale(op ? 0.95 : 1.4, op ? 0.95 : 1.4); fill(g, oval(-5, 8, 9, 7, -0.4), '#3b2f4a'); fill(g, box(2, -16, 4, 26, 2), '#3b2f4a'); fill(g, path((p) => { p.moveTo(5, -16); p.quadraticCurveTo(18, -10, 13, 2); p.quadraticCurveTo(11, -5, 5, -7); }), '#3b2f4a'); }, { x: m.w / 2, y: 236, z: 12, scale: 0 })); void m.tween(n, { scale: 1 }, 0.4, ease.back); }
let sidst = false;
async function hoejest(m: Musik) {
  const antal = L(m, [2, 2, 3, 3, 4, 4, 4, 5]), afstand = L(m, [5, 4, 3, 2, 2, 1, 1, 1]), klang = pick(['glas', 'xylofon', 'trut', 'klaver'] as Klang[]);
  await m.klar({ frem: 0, luk: 1 });
  for (let r = 0; r < 2; r++) {
    const op = r ? !sidst : Math.random() < 0.5; sidst = op; const id = nyt('musik.sanger', SANGERE), start = Math.floor(rand(9 - Math.min(8, (antal - 1) * afstand) || 1)), toner = shuffle(Array.from({ length: antal }, (_, k) => start + k * afstand)), b = m.f.w / antal, svar = toner.indexOf(op ? Math.max(...toner) : Math.min(...toner));
    const S = toner.map((t, k) => { const s = saenger(m, id, k, t, m.f.x + b * (k + 0.5), m.kant - 74, 0, true); void m.tween(s.n, { scale: Math.min(1.24, b / 178) }, 0.4, ease.back, k * 0.06); return s; }); skilt(m, op);
    const alle = async () => { let at = m.ur.pos + 0.2; for (const s of S) { m.plan.laeg({ at, lyd: (l, t) => l.spil(klang, s.trin, 2, t, 1, 0.6), vis: () => { s.syng = 1; s.n.poke(-3); } }); at += 0.78; } await m.paa(at + 0.1); };
    await m.sig(op ? 'musik.hoej.hoej' : 'musik.hoej.dyb'); await alle(); m.igen(() => void alle());
    await new Promise<void>((ok) => { let fri = true; for (const [k, s] of S.entries()) s.n.onDown = () => { if (!fri) return; syng(s, klang); if (k === svar) { fri = false; s.glad = 3; m.peg(null); void m.wait(0.35).then(() => { m.right(s.n.x, s.n.y - 120); ok(); }); return; } fri = false; void m.wait(0.7).then(() => { m.wrong(op ? 'musik.hoej.nejhoej' : 'musik.hoej.nejdyb'); return m.wait(2.6); }).then(() => alle()).then(() => { fri = true; }); }; m.peg(() => (fri ? { x: S[svar].n.x, y: S[svar].n.y - 90 } : null), () => { const q = S[(svar + 1) % S.length].n; return { x: q.x, y: q.y - 90 }; }); });
    m.igen(null); // Til sidst synger de op ad skalaen, så forskellen kan høres én gang til
    await m.wait(0.7); [...S].sort((a, b) => a.trin - b.trin).forEach((s, k) => void m.wait(k * 0.24).then(() => { syng(s, klang); s.glad = 1; s.n.poke(-5); })); await m.wait(0.24 * antal + 0.6);
    for (const s of S) { s.n.enabled = false; void m.tween(s.n, { scale: 0 }, 0.25, ease.in).then(() => { s.n.dead = true; }); } m.ryd(); if (r === 0) await m.wait(0.35);
  }
  await m.cheer();
}

// ---- Stil dem op fra dybest til højest ----
async function orden(m: Musik) {
  const antal = L(m, [3, 3, 3, 3, 3, 3, 4, 4]), afstand = L(m, [3, 3, 3, 3, 3, 2, 2, 1]), klang = pick(['glas', 'xylofon', 'trut'] as Klang[]), id = nyt('musik.sanger', SANGERE), start = Math.floor(rand(8 - (antal - 1) * afstand));
  await m.klar({ frem: 0, luk: 1 }); let toner = Array.from({ length: antal }, (_, k) => start + k * afstand); const rigtig = [...toner]; while (toner.every((t, k) => t === rigtig[k])) toner = shuffle(toner);
  const b = m.f.w / antal, bund = m.kant - 8, hoej = (k: number) => 44 + k * (antal > 3 ? 40 : 52), plads = rigtig.map((t, k) => ({ x: m.f.x + b * (k + 0.5), y: bund - hoej(k) - 60, r: Math.min(105, b * 0.5), trin: t, hvem: null as Sanger | null, open() { return !this.hvem; } }));
  m.ting(m.add((g) => { sprite(g, 'musik-trappe' + antal, m.f.w + 20, 260, (q) => { q.translate(0, 126); for (let k = 0; k < antal; k++) { const x = -m.f.w / 2 + b * k; clay(q, box(x + 3, -hoej(k), b - 6, hoej(k), [14, 14, 4, 4]), FARVER[k * 2], -hoej(k), 0, 7); fill(q, box(x + 14, -hoej(k) + 7, b - 28, 8, 4), 'rgba(255,255,255,.35)'); } }); }, { x: m.f.x + m.f.w / 2, y: bund - 126, z: 11 }));
  m.ting(m.add((g) => { for (const [k, p] of plads.entries()) if (!p.hvem) { g.save(); g.translate(p.x, bund - hoej(k) - 6); g.globalAlpha = 0.5 + 0.2 * Math.sin(m.t * 3 + k); g.setLineDash([9, 10]); g.strokeStyle = '#fffaf0'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, 58, 15, 0, 0, TAU); g.stroke(); g.setLineDash([]); const s = 0.7 + (antal - k) * 0.16; g.scale(s, s); fill(g, oval(-5, -22, 10, 8, -0.4), '#fffaf0'); fill(g, box(2.5, -50, 4.5, 30, 2), '#fffaf0'); g.restore(); } }, { z: 11.5 }));
  let klar = () => {}; const S = toner.map((t, k) => {
    const x = m.w / 2 + (k - (antal - 1) / 2) * 172 - 20, y = m.gulv, s = saenger(m, id, k, t, x, y, 0, false); m.ting(s.n); void m.tween(s.n, { scale: 0.86 }, 0.4, ease.back, k * 0.08);
    s.n.drag = { home: { x, y, scale: 0.86 }, targets: () => plads, accepts: (p) => (p as (typeof plads)[0]).trin === t, onPick: () => syng(s, klang), onReject: () => { syng(s, klang); m.wrong('musik.orden.nej'); }, onAccept: (p) => { const q = p as (typeof plads)[0]; q.hvem = s; s.n.enabled = false; const i = plads.indexOf(q); void m.tween(s.n, { x: q.x, y: bund - hoej(i) - 4, scale: 0.86, rot: 0 }, 0.3, ease.back); syng(s, klang); m.right(q.x, q.y); klar(); } }; return s;
  });
  const alle = async () => { let at = m.ur.pos + 0.2; for (const s of S) { m.plan.laeg({ at, lyd: (l, t) => l.spil(klang, s.trin, 2, t, 1, 0.6), vis: () => { s.syng = 1; } }); at += 0.75; } await m.paa(at); };
  await m.sig('musik.orden.1'); await alle(); m.igen(() => void alle());
  m.pegTraek(() => { const s = S.find((q) => q.n.enabled); if (!s) return null; const p = plads.find((q) => q.trin === s.trin)!; return [{ x: s.n.x, y: s.n.y - 50 }, { x: p.x, y: p.y }]; });
  await new Promise<void>((ok) => { klar = () => { if (plads.every((p) => p.hvem)) ok(); }; klar(); }); m.pegTraek(null); // hun kan være færdig, før de har sunget for m.igen(null); await m.wait(0.5); void m.sig('musik.orden.ja'); await m.wait(1);
  for (const o of [[0, 1, 2, 3], [3, 2, 1, 0], [0, 1, 2, 3]]) for (const k of o) if (plads[k]) { const s = plads[k].hvem!; syng(s, klang); s.glad = 1; void m.tween(s.n, { y: bund - hoej(k) - 44 }, 0.12).then(() => m.tween(s.n, { y: bund - hoej(k) - 4 }, 0.16, ease.in)); await m.wait(0.26); }
  await m.wait(0.4);
}

// ---- Hvem spiller bag tæppet? ----
/** En stump melodi på et instrument. Trommer får en rytme i stedet. */
function stump(m: Musik, k: Klang, at: number): number { if (k === 'trommer') { [[0, 0], [0.24, 4], [0.36, 4], [0.48, 3], [0.72, 0], [0.84, 0], [0.96, 3], [1.2, 1], [1.32, 2], [1.44, 7]].forEach(([d, i]) => m.plan.laeg({ at: at + d, lyd: (l, t) => l.slag(i, t, 0.9) })); return 1.9; } const f = pick([[0, 2, 4, 2, 4, 7], [4, 2, 0, 2, 4, 4], [0, 1, 2, 3, 4, 2, 0], [7, 5, 4, 2, 0]]); f.forEach((i, n) => m.plan.laeg({ at: at + n * 0.27, lyd: (l, t) => l.spil(k, i, k === 'kor' ? 2 : i, t, 0.95, 0.24) })); return f.length * 0.27 + 0.35; }
async function gaet(m: Musik) {
  const n = L(m, [2, 2, 3, 4, 4, 4, 4, 5]), art = m.level >= 7 ? 'to' : m.level === 6 ? 'foerst' : 'en', valg = sample(mine(), Math.min(n, mine().length)), svar = art === 'en' ? [nyt('musik.gaet', valg, 2)] : sample(valg, 2);
  await m.klar({ frem: 0, luk: 1 }); for (const b of m.bandet.values()) void m.tween(b, { alpha: 0 }, 0.2);
  const b = m.f.w / n, fundet = new Set<Klang>(), kort = valg.map((k, i) => { const q = m.ting(m.add((g) => { const ok = fundet.has(k); sprite(g, 'musik-gaetkort' + ok, 200, 220, (o) => { shadow(o, 0, 88, 80, 0.22); clay(o, box(-82, -86, 164, 172, 32), ok ? '#d6f5c8' : '#fffaf0', -86, 86, 8); }); g.save(); g.scale(1.15, 1.15); ikon(g, k); g.restore(); }, { x: m.f.x + b * (i + 0.5), y: m.f.y + m.f.h * 0.52, z: 14, scale: 0, hitW: 168, hitH: 180, tag: 'kort:' + k })); void m.tween(q, { scale: Math.min(1.15, b / 178) }, 0.4, ease.back, i * 0.06); return q; });
  const spil = async () => { m.st.bul = 1; let at = m.ur.pos + 0.2, slut_ = at; if (art === 'to') for (const k of svar) slut_ = Math.max(slut_, at + stump(m, k, at)); else for (const k of svar) { at += stump(m, k, at) + 0.45; slut_ = at; } let t = m.ur.pos + 0.2; while (t < slut_) { m.plan.laeg({ at: t, vis: () => { fx.emit({ x: m.w / 2 + rand(130, -130), y: m.gulv - 90, vx: rand(80, -80), vy: rand(-120, -200), life: 1.3, size: 34, color: pick(FARVER), kind: 'note', drag: 0.5 }); } }); t += 0.27; } await m.paa(slut_); m.st.bul = 0; };
  await m.sig(art === 'to' ? 'musik.gaet.to' : art === 'foerst' ? 'musik.gaet.foerst' : 'musik.gaet.1'); await spil(); m.igen(() => void spil());
  const rest = () => (art === 'foerst' ? [svar[0]] : svar).filter((k) => !fundet.has(k)); await new Promise<void>((ok) => {
    let fri = true; m.peg(() => (fri && rest().length ? kort[valg.indexOf(rest()[0])] : null), () => kort[valg.findIndex((k) => !rest().includes(k) && !fundet.has(k))] ?? null);
    kort.forEach((q, i) => { q.onDown = () => { const k = valg[i]; if (!fri || fundet.has(k)) { sfx.tick(); return; }
      if (rest().includes(k)) { fundet.add(k); m.right(q.x, q.y); if (!rest().length) { fri = false; void m.wait(0.7).then(ok); } else void m.sig('musik.gaet.een'); return; }
      fri = false; const nr2 = svar.includes(k); m.wrong(nr2 ? 'musik.gaet.sidst' : 'musik.gaet.nej'); void m.wait(nr2 ? 2.8 : 1.7).then(async () => { if (!nr2) { q.poke(8); await m.paa(m.ur.pos + stump(m, k, m.ur.pos + 0.1) + 0.5); } await spil(); fri = true; }); }; });
  }); m.igen(null); m.peg(null);
  // Tæppet går, og der står musikeren
  const id = pick(['hund', 'ko', 'sneugle', 'isbjoern', 'drage'] as DyrId[]); svar.forEach((k, i) => { const x = m.w / 2 + (svar.length > 1 ? (i - 0.5) * 260 : 0), q = m.ting(m.add((g) => { const h = Math.abs(Math.sin(m.t * 7 + i)); g.translate(0, -h * 12); dyret(g, 'musik-gaetdyr' + i, i ? 'faar' : id, { t: m.t, happy: true, open: 0.6, sit: true }, 0.6); g.save(); g.translate(0, -36); g.scale(0.95, 0.95); ikon(g, k); g.restore(); }, { x, y: m.gulv - 6, z: 4, scale: 0.95, bag: true, hitW: 170, hitH: 200, hitY: -90 })); q.onDown = () => { q.poke(9); stump(m, k, m.ur.pos + 0.05); }; });
  sfx.whoosh(); await m.tween(m.st, { luk: 0 }, 0.6, ease.inOut); let at = m.ur.pos + 0.1, s2 = at; for (const k of svar) { const d = stump(m, k, at); if (art === 'foerst') at += d; s2 = Math.max(s2, art === 'foerst' ? at : at + d); } await m.paa(s2); await m.cheer(); for (const q of m.bandet.values()) void m.tween(q, { alpha: 1 }, 0.4);
}

// ---- Rytme på tromme ----
async function rytme(m: Musik) {
  const to = m.level >= 6, n = L(m, [2, 3, 4, 4, 5, 4, 5, 6]), kort_ = 0.36, lang = 0.76; await m.klar({ frem: 0, luk: 0 });
  const slag: number[] = [0, 0]; const R = Math.min(m.f.h * 0.45, to ? m.f.w * 0.22 : 200);
  const lav = (i: number) => { const r = R * (to && i ? 0.72 : 1), x = m.f.x + m.f.w * (to ? (i ? 0.75 : 0.29) : 0.5), c = i ? PAL.blue : PAL.red, q = m.ting(m.add((g) => { const s = slag[i]; g.scale(1 + s * 0.05, 1 - s * 0.06); if (s > 0.02) { g.save(); g.globalAlpha *= s * 0.8; g.strokeStyle = '#fff6c8'; g.lineWidth = 9; g.beginPath(); g.ellipse(0, -r * 0.2, r * (1.1 + (1 - s) * 0.3), r * (0.55 + (1 - s) * 0.2), 0, 0, TAU); g.stroke(); g.restore(); } sprite(g, 'musik-storetromme' + i + to, r * 2.4, r * 2.5, (o) => tromme(o, r, c)); eyes(g, 0, -r * 0.26, r * 0.46, r * 0.075, { happy: s > 0.1 }); mouth(g, 0, -r * 0.12, r * 0.22, s); }, { x, y: m.f.y + m.f.h * (to && i ? 0.6 : 0.52), z: 14, scale: 0, hitW: r * 2.2, hitH: r * 1.9, tag: 'tromme:' + i })); q.update = (dt) => { slag[i] = Math.max(0, slag[i] - dt * 4); }; void m.tween(q, { scale: 1 }, 0.4, ease.back, i * 0.1); return q; };
  const tr = to ? [lav(0), lav(1)] : [lav(0)]; const dunk = (i: number) => { slag[i] = 1; tr[i].poke(4); lyd()?.slag(to ? (i ? 2 : 0) : 1); };
  for (let r = 0; r < 2; r++) {
    const antal = Math.max(2, r ? n : n - 1), d = Array.from({ length: antal }, () => kort_); if (m.level >= 3) { const h = Math.max(1, Math.floor(antal / 3)); for (const k of sample(d.map((_, k) => k).slice(0, -1), h)) d[k] = lang; } else d.fill(0.5);
    const hvem = d.map(() => (to ? Math.floor(rand(2)) : 0)); if (to && hvem.every((v) => v === hvem[0])) hvem[1 + Math.floor(rand(antal - 1))] ^= 1;
    // Nodebåndet viser slagene; en lang pause giver en stor prik. Fra trin 6 skal de huskes
    m.baand = hvem.map((v, k) => ({ i: v ? 5 : 0, vis: m.level >= 6 ? 'gemt' : 'farve', hop: 0, stor: d[k] === lang }));
    const vis = async () => { for (const q of m.baand) q.faerdig = false; let at = m.ur.pos + 0.3; hvem.forEach((v, k) => { m.plan.laeg({ at, lyd: (l, t) => l.slag(to ? (v ? 2 : 0) : 1, t), vis: () => { slag[v] = 1; tr[v].poke(4); if (m.baand[k]) m.baand[k].hop = 1; } }); at += d[k]; }); await m.paa(at + 0.3); };
    await m.sig(to ? 'musik.rytme.3' : m.level <= 2 ? 'musik.rytme.1' : 'musik.rytme.2'); await vis();
    let proev = 0; for (;;) {
      const tid: number[] = [], fejl = await new Promise<string>((ok) => {
        let faerdig = false; const slut_ = (f: string) => { if (faerdig) return; faerdig = true; m.peg(null); for (const q of tr) q.onDown = undefined; ok(f); }; m.igen(() => { tid.length = 0; void vis(); });
        m.peg(() => { const k = tid.length; if (k >= antal || (k && m.ur.pos < tid[k - 1] + d[k - 1] * 0.9)) return null; const q = tr[hvem[k]]; return { x: q.x, y: q.y }; }, to ? () => { const q = tr[1 - (hvem[tid.length] ?? 0)]; return { x: q.x, y: q.y }; } : undefined);
        tr.forEach((q, i) => { q.onDown = () => { dunk(i); if (faerdig) return; const k = tid.length; if (k >= antal) { slut_('mange'); return; } if (to && hvem[k] !== i) { slut_('nej'); return; } tid.push(m.ur.pos); m.baand[k].faerdig = true; m.baand[k].hop = 1; const nr = tid.length;
          if (nr === antal) void m.wait(m.level >= 3 ? 0.55 : 0.3).then(() => { if (tid.length === nr) slut_(passer(tid, d, to || proev > 1) ? '' : 'pause'); }); else void m.wait(2.6).then(() => { if (tid.length === nr) slut_('faa'); }); }; });
      });
      if (!fejl) break; proev++; await m.wait(0.3); m.wrong(`musik.rytme.${fejl}` as 'musik.rytme.faa'); await m.wait(2.2); await vis();
    }
    m.igen(null); m.right(tr[0].x, tr[0].y - 60, '#ffd75e', r * 2); await m.wait(1.1);
  }
  // Så spiller bandet med på trommen
  m.baand = []; m.band.start('samba'); for (const k of ['trommer', 'rasler', 'bas'] as Lag[]) m.band.taend(k); m.st.sal = 1; tr.forEach((q, i) => { q.onDown = () => dunk(i); }); await m.cheer(); await m.wait(4); m.band.stop();
}
/** Var de lange pauser længst? Rundhåndet: kun hvis lange og korte er byttet om, siger vi noget. */
function passer(t: number[], d: number[], altid: boolean) { if (altid || t.length < 3) return true; const g = t.slice(1).map((v, k) => [v - t[k], d[k]]), snit = (l: boolean) => { const q = g.filter(([, x]) => (x > 0.6) === l); return q.length ? q.reduce((s, [v]) => s + v, 0) / q.length : NaN; }, a = snit(true), b = snit(false); return !(a < b * 1.02); }
function tromme(o: G, r: number, c: string) {
  shadow(o, 0, r * 0.86, r * 1.05, 0.28); const sh = path((p) => { p.moveTo(-r, -r * 0.22); p.lineTo(-r * 0.9, r * 0.6); p.quadraticCurveTo(0, r * 1.02, r * 0.9, r * 0.6); p.lineTo(r, -r * 0.22); p.closePath(); }); clay(o, sh, c, -r * 0.3, r * 0.9, 10);
  o.save(); o.clip(sh); for (let n = -3; n <= 3; n++) { line(o, light(c, 0.55), 7, (p) => { p.moveTo((n - 0.5) * r * 0.32, r * 0.14); p.lineTo(n * r * 0.3, r * 0.82); p.lineTo((n + 0.5) * r * 0.32, r * 0.14); }); o.save(); o.translate(n * r * 0.3 + r * 0.15, r * 0.5); starPath(o, r * 0.05); o.fillStyle = PAL.yellow; o.fill(); o.restore(); } o.restore();
  clay(o, oval(0, -r * 0.2, r * 1.04, r * 0.46), dark(c, 0.12), -r * 0.66, r * 0.26, 5); clay(o, oval(0, -r * 0.23, r * 0.94, r * 0.39), '#fff6e6', -r * 0.62, r * 0.16, 4);
}

// ---- Slut melodien færdig ----
async function slut(m: Musik) {
  for (let r = 0; r < 2; r++) {
    const S = STUMPER.filter((q) => q.svaer <= m.level && q.svaer >= m.level - 4), v = S[+nyt('musik.stump', S.map((_, i) => String(i)))] ?? S[0], mangler_ = m.level >= 7 ? 2 : 1, t: Tone[] = v.m.map((i) => ({ i, d: 0.44 })), n = t.length, brugt = new Set(v.m);
    // Få tangenter i begyndelsen: den rigtige og et par, der ikke passer
    const antal = L(m, [3, 3, 4, 5, 6, 8, 8, 8]), med = [...new Set([...v.m.slice(-mangler_), ...shuffle([...brugt]), ...shuffle([0, 1, 2, 3, 4, 5, 6, 7])])].slice(0, antal).reduce((s, i) => s | (1 << i), 0);
    await m.klar({ instr: r ? m.instr : toneklang(), med }); m.baand = plads(t, (k) => (k >= n - mangler_ ? 'gemt' : 'farve')); for (const [k, q] of m.baand.entries()) q.givet = k < n - mangler_; const hoer = () => m.fremfoer(t.map((q, k) => (k >= n - mangler_ ? { ...q, i: -1 } : q)), { pause: 0 });
    await m.sig(mangler_ > 1 ? 'musik.slut.2' : 'musik.slut.1'); await hoer(); let p = n - mangler_; const bord = (k: number) => m.midt([0, 1, 2, 3, 4, 5, 6, 7].find((i) => i !== v.m[k] && med >> i & 1)!); m.igen(() => void hoer()); const pege = () => m.peg(() => m.midt(v.m[p]), () => bord(p)); pege();
    while (p < n) { const i = await m.naesteTast(); if (i === v.m[p]) { m.baand[p].faerdig = true; m.baand[p].hop = 1; p++; continue; } m.peg(null); await m.wait(0.4); m.wrong('musik.slut.nej'); await m.wait(2.1); await hoer(); pege(); }
    m.peg(null); m.igen(null); const q = m.midt(v.m[n - 1]); m.right(q.x, q.y - 60); await m.wait(0.9); m.med = 255; for (const b of m.baand) b.faerdig = false; await m.fremfoer(t); for (const b of m.baand) b.hop = 1; await m.wait(0.3);
  }
  await m.cheer();
}

// ---- Hvem holdt op? ----
async function mangler(m: Musik) {
  const n = L(m, [3, 3, 3, 3, 4, 4, 5, 5]), alle = [...m.bandet.keys()], hold = m.level < 6 ? sample(alle.filter((k) => k !== 'rasler' || m.level > 4), n) : sample(alle, Math.min(n, alle.length)), svar = nyt('musik.mangler', hold, 1);
  await m.klar({ frem: 0, luk: 0 }); m.frem(true, hold); await m.wait(0.7); const stil = pick(['pop', 'samba', 'rolig'] as const); m.band.start(stil); for (const k of hold) m.band.taend(k); void m.sig('musik.mangler.1'); await m.wait(4.6); await m.paa(m.band.at + Math.ceil(m.band.takt + 1) * m.band.s16 * m.band.trinPrTakt);
  m.band.fra(svar); m.lader = svar; m.igen(null); await m.wait(1.6); void m.sig('musik.mangler.2');
  await new Promise<void>((ok) => {
    let fri = true; for (const k of hold) { const b = m.bandet.get(k)!, q = m.ting(m.add((g) => { g.globalAlpha *= 0.35 + 0.2 * Math.sin(m.t * 4); g.strokeStyle = '#fff6c8'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 106, 82, 19, 0, 0, TAU); g.stroke(); }, { x: b.x, y: b.y - 102, z: 12.9, hitW: (m.f.w / n) * 0.96, hitH: 230, tag: 'spiller:' + k }));
      q.onDown = () => { if (!fri) return; b.glad = 0.8; if (k === svar) { fri = false; m.peg(null); m.lader = null; m.right(b.x, b.y - 130); void m.wait(0.8).then(() => { m.band.taend(k); return m.sig('musik.mangler.ja'); }).then(ok); return; } fri = false; for (const o of hold) if (o !== k) m.band.fra(o); m.wrong('musik.mangler.nej'); void m.wait(3.2).then(() => { for (const o of hold) if (o !== svar) m.band.taend(o); fri = true; }); }; }
    const p = (k: Lag) => { const b = m.bandet.get(k)!; return { x: b.x, y: b.y - 100 }; }; m.peg(() => (fri ? p(svar) : null), () => p(hold.find((k) => k !== svar)!));
  });
  await m.wait(2.2); m.band.stop(); m.frem(false);
}
