import type { G, Node, Target } from '../engine/scene';
import type { Pt } from '../scenes/game';
import { fx } from '../engine/particles';
import { sfx, type Line } from '../engine/audio';
import { ease, light, pick, sample, shuffle } from '../engine/util';
import { PAL, box, circle, clay, fill, gloss, line, oval, path, poly, shadow } from '../art/kit';
import { tree } from '../art/places';
import { dyret } from '../liv';
import type { DyrId } from '../art/dyr';
import type { Tog } from '../games/tog';
import { GAESTER } from './opgaver';
import { VOGN, VOGNFARVER, gaestevogn, minitog, skinnebrik, still } from './tegn';
import { Stamme } from './stamme';

/** Retninger: 0 op, 1 højre, 2 ned, 3 venstre. Et ret stykke forbinder venstre og højre; en bue venstre og ned (uden drejning). */
type Slags = 'ret' | 'bue';
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const ender = (k: Slags, r: number): [number, number] => (k === 'ret' ? (r % 2 ? [0, 2] : [1, 3]) : [(3 + r) % 4, (2 + r) % 4]);
interface Stykke { k: Slags; r: number; v: number; fast: boolean; node: Node; celle: number }
interface Bane { c: number; r: number; ind: number; ud: number; vej: number[]; krav: Map<number, [Slags, number]>; spaer: Set<number>; dyr: number[] }

/** Laver en bane med en vej, der snor sig, og med dyrene lagt der, hvor den lige vej ikke kommer forbi. */
function lavBane(lv: number): Bane {
  const [c, r] = lv < 4 ? [4, 3] : lv < 6 ? [5, 3] : lv < 7 ? [5, 3] : [5, 4], [mi, ma] = lv < 4 ? [6, 7] : lv < 6 ? [7, 10] : lv < 7 ? [8, 10] : [9, 13], nd = lv < 5 ? 0 : lv < 8 ? 1 : 2;
  for (;;) {
    const ind = Math.floor(Math.random() * r) * c, ud = Math.floor(Math.random() * r) * c + c - 1, vej = [ind], set = new Set(vej); let at = ind;
    while (at !== ud && vej.length < ma) { const m = shuffle([0, 1, 2, 3]).map((d) => { const x = (at % c) + DX[d], y = Math.floor(at / c) + DY[d]; return x < 0 || y < 0 || x >= c || y >= r ? -1 : y * c + x; }).find((q) => q >= 0 && !set.has(q)); if (m === undefined) break; at = m; vej.push(at); set.add(at); }
    if (at !== ud || vej.length < mi) continue;
    const ret = (a: number, b: number) => (b - a === 1 ? 1 : b - a === -1 ? 3 : b > a ? 2 : 0), krav = new Map<number, [Slags, number]>(); let buer = 0;
    vej.forEach((q, i) => { const fra = i ? (ret(vej[i - 1], q) + 2) % 4 : 3, til = i < vej.length - 1 ? ret(q, vej[i + 1]) : 1, k: Slags = (fra + til) % 2 ? 'bue' : 'ret'; if (k === 'bue') buer++; for (let v = 0; v < 4; v++) { const e = ender(k, v); if (e.includes(fra) && e.includes(til)) { krav.set(q, [k, v]); break; } } });
    if (buer < 2) continue; const rest = shuffle(Array.from({ length: c * r }, (_, i) => i).filter((q) => !set.has(q)));
    return { c, r, ind, ud, vej, krav, spaer: new Set(rest.slice(0, Math.min(rest.length, lv < 4 ? 2 : 3 + (lv > 6 ? 1 : 0)))), dyr: sample(vej.slice(2, -1), nd) };
  }
}

/** Legetæppet med skinner. Til og med trin 5 skal stykkerne drejes; derefter mangler der nogle, som skal lægges. */
export async function skinnespil(s: Tog) {
  const lv = s.level, b = lavBane(lv), S = Math.min(118, (s.T + 6 - 104) / b.r, (s.w - 330) / b.c), X0 = s.w * 0.52 - (S * b.c) / 2, Y0 = 96 + (s.T - 96 - S * b.r) / 2 - 2, midt = (q: number): Pt => ({ x: X0 + ((q % b.c) + 0.5) * S, y: Y0 + (Math.floor(q / b.c) + 0.5) * S });
  const laegges = lv >= 6, st = { y: -s.h * 0.8 }, dyr = b.dyr.map((q) => ({ q, id: pick(GAESTER) as DyrId, med: false })); if (dyr[1] && dyr[1].id === dyr[0].id) dyr[1].id = GAESTER[(GAESTER.indexOf(dyr[0].id) + 3) % GAESTER.length];
  let lys = new Set<number>(), faerdig = false, tryk = 0, noedvendig = 0; const stk: Stykke[] = [], pynt = [...b.spaer].map((q, i) => [q, i % 4] as const);
  const taeppe = s.add((g) => {
    const W = S * b.c, H = S * b.r; g.save(); g.translate(X0 + W / 2, Y0 + H / 2);
    still(g, `taeppe${b.c}${b.r}${Math.round(S)}`, W + 90, H + 90, (q) => { fill(q, box(-W / 2 - 26, -H / 2 - 18, W + 52, H + 54, 34), 'rgba(46,31,71,.2)'); clay(q, box(-W / 2 - 26, -H / 2 - 26, W + 52, H + 52, 32), '#c98a55', -H / 2 - 26, H / 2 + 26, 8); fill(q, box(-W / 2 - 8, -H / 2 - 8, W + 16, H + 16, 18), '#8fd67d'); for (let y = 0; y < b.r; y++) for (let x = 0; x < b.c; x++) if ((x + y) % 2) fill(q, box(-W / 2 + x * S, -H / 2 + y * S, S, S, 8), '#9fe08c'); }, (H + 90) / 2);
    g.restore();
    for (const [q, i] of pynt) { const m = midt(q); g.save(); g.translate(m.x, m.y); g.scale(S / 118, S / 118); still(g, 'tpynt' + i, 130, 130, (p) => { if (i === 0) { tree(p, -20, 42, 0.72, '#4f9f74', true); tree(p, 24, 44, 0.6, '#5cb865'); } else if (i === 1) { fill(p, oval(0, 4, 46, 32), '#ecd6a0'); fill(p, oval(0, 2, 38, 25), '#7fd3f0'); line(p, '#ffffff', 3, (c) => { c.moveTo(-18, -4); c.lineTo(-2, -4); c.moveTo(4, 10); c.lineTo(20, 10); }); } else if (i === 2) { shadow(p, 0, 34, 44); clay(p, path((c) => { c.moveTo(-44, 34); c.bezierCurveTo(-46, -8, -16, -30, 4, -28); c.bezierCurveTo(34, -28, 46, 4, 42, 34); c.closePath(); }), '#b9b4c6', -30, 34, 5); gloss(p, -14, -8, 10, 6); } else { shadow(p, 0, 36, 44); clay(p, box(-34, -4, 68, 40, 5), '#ffe0a8', -4, 36, 3); clay(p, poly(-44, 0, 0, -38, 44, 0), PAL.red, -38, 0, 4); fill(p, box(-9, 12, 18, 24, 3), '#8a5a3b'); } }, 65); g.restore(); }
    // Remisen til venstre og stationen til højre
    const a = midt(b.ind), z = midt(b.ud); g.save(); g.translate(a.x - S * 0.5 - 40, a.y + 34); g.scale(0.95, 0.95); still(g, 'remise', 110, 130, (p) => { shadow(p, 0, 0, 44); clay(p, box(-40, -78, 80, 78, [36, 36, 5, 5]), '#8f86c8', -78, 0, 5); fill(p, box(-26, -56, 66, 56, [26, 0, 0, 0]), '#3b2f5a'); }); g.restore();
    g.save(); g.translate(z.x + S * 0.5 + 46, z.y + 36); g.scale(0.95, 0.95); still(g, 'maalst', 120, 160, (p) => { shadow(p, 0, 0, 46); clay(p, box(-38, -66, 76, 66, 6), '#fff0cf', -66, 0, 4); clay(p, poly(-50, -60, 0, -100, 50, -60), PAL.blue, -100, -60, 4); clay(p, circle(0, -44, 13), '#fffaf0', -57, -31, 2); line(p, '#5a4a63', 3, (c) => { c.moveTo(0, -44); c.lineTo(0, -52); c.moveTo(0, -44); c.lineTo(6, -42); }); fill(p, box(-13, -26, 26, 26, [8, 8, 0, 0]), '#8a5a3b'); line(p, '#8d86a8', 4, (c) => { c.moveTo(34, -62); c.lineTo(34, -122); }); clay(p, poly(35, -122, 58, -112, 35, -101), PAL.pink, -122, -101, 1); }); g.restore();
  }, { y: st.y, z: 13 });
  const flag = (g: G) => { for (const d of dyr) if (!d.med) { const m = midt(d.q); g.save(); g.translate(m.x + S * 0.02, m.y + S * 0.16 + Math.sin(s.t * 3) * 3); fill(g, circle(0, -S * 0.2, S * 0.36), 'rgba(255,250,240,.92)'); g.strokeStyle = PAL.pink; g.lineWidth = 4; g.stroke(circle(0, -S * 0.2, S * 0.36)); g.scale(0.36 * S / 118, 0.36 * S / 118); dyret(g, 'tog.s' + d.id, d.id, { t: s.t, happy: true }, 0.4); g.restore(); } };
  const oven = s.add(flag, { y: st.y, z: 16 }); oven.enabled = false;

  /** Hvor langt kommer toget lige nu? */
  const koer = () => { const ud: number[] = []; let at = b.ind, fra = 3; for (let i = 0; i < 40; i++) { const p = stk.find((q) => q.celle === at); if (!p || p.node === undefined) break; const e = ender(p.k, p.r); if (!e.includes(fra)) break; ud.push(at); const til = e[0] === fra ? e[1] : e[0]; if (at === b.ud && til === 1) return { ud, hjem: true }; const x = (at % b.c) + DX[til], y = Math.floor(at / b.c) + DY[til]; if (x < 0 || y < 0 || x >= b.c || y >= b.r) break; at = y * b.c + x; fra = (til + 2) % 4; } return { ud, hjem: false }; };
  let loest: (() => void) | null = null;
  const tjek = () => { const k = koer(), foer = lys.size; lys = new Set(k.ud); if (lys.size > foer) { sfx.count(Math.min(5, 1 + Math.floor(lys.size / 2))); } if (k.hjem) { if (dyr.every((d) => k.ud.includes(d.q))) { faerdig = true; loest?.(); } else { s.wrong('tog.skin.dyr'); oven.poke(4); } } };
  const drej = (p: Stykke) => { if (faerdig || p.fast) { p.node.poke(4); sfx.tap(); return; } p.r = (p.r + 1) % 4; tryk++; const v = p.v + 1; p.v = v; sfx.snap(); void s.tween(p as unknown as { vis: number }, { vis: v }, 0.2, ease.back); if (p.celle >= 0) tjek(); };
  const lav = (k: Slags, r: number, celle: number, hjem: Pt, fast: boolean) => {
    const p = { k, r, v: r, vis: r, fast, celle, node: null! } as Stykke & { vis: number };
    p.node = s.add((g) => { const on = lys.has(p.celle); g.rotate((p.vis * Math.PI) / 2); const z = p.celle >= 0 || p.node.scale > 1.02 ? S / 100 : 1; g.scale(z, z); still(g, `sk${k}${on}`, 112, 112, (q) => skinnebrik(q, k, on), 56); }, { x: hjem.x, y: hjem.y, z: 14.5, hitW: Math.max(S, 100), hitH: Math.max(S, 100), tag: fast ? '' : 'skinne' }); stk.push(p); return p;
  };
  // Stykkerne
  const mangler = laegges ? shuffle(b.vej).slice(0, lv < 7 ? 4 : Math.min(7, b.vej.length - 2)) : [];
  for (const q of b.vej) { if (mangler.includes(q)) continue; const [k, r] = b.krav.get(q)!; lav(k, r, q, midt(q), laegges); }
  if (!laegges) { const n = lv < 4 ? 3 : 5, M = sample(stk, Math.min(n, stk.length)); for (const p of M) { const d = p.k === 'ret' ? 1 : 1 + Math.floor(Math.random() * 3); p.r = (p.r + d) % 4; p.v = p.r; (p as unknown as { vis: number }).vis = p.r; noedvendig += p.k === 'ret' ? 1 : 4 - d; } for (const p of stk) p.node.onDown = () => drej(p); }
  for (const p of stk) { const y = p.node.y; p.node.y = st.y + y; void s.tween(p.node, { y }, 0.9, ease.back); } void s.tween(taeppe, { y: 0 }, 0.9, ease.back); await s.tween(oven, { y: 0 }, 0.9, ease.back); sfx.snap();
  const lager = laegges ? shuffle([...mangler.map((q) => b.krav.get(q)![0]), ...(lv >= 7 ? (['ret', 'bue'] as Slags[]) : [pick(['ret', 'bue'] as Slags[])])]) : [], P = s.pladser(lager.length);
  lager.forEach((k, i) => {
    const p = lav(k, Math.floor(Math.random() * (k === 'ret' ? 2 : 4)), -1, { x: P[i].x, y: s.h + 120 }, false), n = p.node, tomme = (): Target[] => Array.from({ length: b.c * b.r }, (_, q) => q).filter((q) => !b.spaer.has(q) && !stk.some((x) => x.celle === q)).map((q) => ({ ...midt(q), r: S * 0.62, q }) as Target); n.z = 40 + i; s.drejer.set(n, () => drej(p));
    n.drag = { home: { ...P[i] }, targets: tomme, accepts: () => true, onPick: () => { if (p.celle >= 0) { p.celle = -1; tjek(); } }, onAccept: (t) => { const m = { x: t.x, y: t.y }; p.celle = (t as unknown as { q: number }).q; n.drag!.home = m; n.enabled = true; n.z = 14.6; void s.tween(n, { ...m, scale: 1, rot: 0 }, 0.14); sfx.snap(); n.poke(5); tjek(); } };
    void s.tween(n, { y: P[i].y }, 0.5, ease.back, i * 0.07);
  });
  // Tages et stykke op fra tæppet uden at blive lagt et nyt sted, går det tilbage, hvor det lå
  const tilbage = () => { for (const p of stk) if (!p.fast && laegges && p.celle < 0 && !s.drags.size && p.node.drag) { const h = p.node.drag.home, q = b.krav.size && Array.from({ length: b.c * b.r }, (_, i) => i).find((i) => Math.hypot(midt(i).x - h.x, midt(i).y - h.y) < 4); if (typeof q === 'number' && Math.hypot(p.node.x - h.x, p.node.y - h.y) < 6 && !stk.some((x) => x.celle === q)) { p.celle = q; tjek(); } } };
  oven.update = tilbage; void s.ask(...([laegges ? 'tog.skin.laeg' : 'tog.skin.drej', ...(dyr.length ? ['tog.skin.hent'] : [])] as Line[])); tjek();
  const fejl = (): { p: Stykke; q?: number } | null => { // hvad mangler? En forkert skinne på vejen skal først væk
    for (const q of b.vej) { const [k, r] = b.krav.get(q)!, p = stk.find((x) => x.celle === q), rigtig = (x: Stykke) => (k === 'ret' ? x.r % 2 === r % 2 : x.r === r); if (p && p.k === k) { if (!rigtig(p)) return { p }; continue; } if (p && !p.fast) { const fri = Array.from({ length: b.c * b.r }, (_, i) => i).find((i) => !b.spaer.has(i) && !b.vej.includes(i) && !stk.some((x) => x.celle === i)); if (fri !== undefined) return { p, q: fri }; } const l = stk.find((x) => !x.fast && x.k === k && (x.celle < 0 || !b.vej.includes(x.celle) || b.krav.get(x.celle)![0] !== k)); if (!l) return null; return rigtig(l) ? { p: l, q } : { p: l }; } return null;
  };
  s.hint = () => { const f = fejl(); return f && { from: f.p.node, ...(f.q !== undefined && { to: midt(f.q) }) }; };
  s.robot = () => { const f = fejl(); if (!f || faerdig || s.drags.size || !f.p.node.enabled || Math.abs((f.p as unknown as { vis: number }).vis - f.p.v) > 0.05) return null; const h = f.p.node.drag?.home; if (h && Math.hypot(h.x - f.p.node.x, h.y - f.p.node.y) > 6) return null; const fra = { x: f.p.node.x, y: f.p.node.y }; return f.q === undefined ? { tap: fra } : { drag: [fra, midt(f.q)] }; };
  await new Promise<void>((ok) => { loest = ok; if (faerdig) ok(); });
  s.hint = null; s.robot = () => null; for (const p of stk) { p.node.onDown = undefined; p.node.drag = undefined; p.node.enabled = false; if (p.celle < 0) void s.tween(p.node, { y: s.h + 160 }, 0.4, ease.in); } if (!laegges && tryk > noedvendig * 3 + 4) s.mistakes = Math.max(1, s.mistakes); // meget prøven sig frem tæller som en hjælpende hånd
  s.right(midt(b.ud).x, midt(b.ud).y); await koerselen(s, b, midt, S, dyr); void s.cheer();
  for (const n of [taeppe, oven, ...stk.map((p) => p.node)]) void s.tween(n, { y: n.y - s.h }, 0.7, ease.in, 0.5).then(() => { n.dead = true; });
  const med: DyrId[] = dyr.length ? dyr.map((d) => d.id) : [pick(GAESTER)], F = pick(VOGNFARVER), vogn = (g: G, a: number, t: number, glad: boolean) => gaestevogn(g, F, a, (q) => med.forEach((k, i) => { q.save(); q.translate(med.length > 1 ? (i ? 44 : -44) : 0, -88); q.scale(med.length > 1 ? 0.68 : 0.86, med.length > 1 ? 0.68 : 0.86); dyret(q, 'tog.p' + k, k, { t, sit: true, happy: glad, open: glad ? 0.5 : 0 }, 0.6); q.restore(); }));
  const t = (s.tog = new Stamme(s, s.T, [VOGN], (g, _j, a) => vogn(g, a, s.t, t.glad))); s.last.push({ b: VOGN, tegn: vogn }); await t.ind(); await s.wait(0.4); await s.afgang(t, 'tog.go1');
}
/** Det lille tog kører hele vejen, henter dyrene og fløjter ved stationen. */
async function koerselen(s: Tog, b: Bane, midt: (q: number) => Pt, S: number, dyr: { q: number; med: boolean }[]) {
  const st = { v: -0.7 }, n = b.vej.length; let a = 0;
  /** Punktet på vejen: gennem kanten mellem to felter og rundt i buerne. */
  const punkt = (v: number): Pt => {
    const i = Math.max(0, Math.min(n - 1, Math.floor(v + 0.5))), f = v + 0.5 - i, m = midt(b.vej[i]), kant = (d: number) => ({ x: m.x + DX[d] * S * 0.5, y: m.y + DY[d] * S * 0.5 }), ret = (p: number, q: number) => (q - p === 1 ? 1 : q - p === -1 ? 3 : q > p ? 2 : 0);
    const A = kant(i ? (ret(b.vej[i - 1], b.vej[i]) + 2) % 4 : 3), C = kant(i < n - 1 ? ret(b.vej[i], b.vej[i + 1]) : 1), u = f; if (v < -0.5) return { x: A.x + (v + 0.5) * S, y: A.y }; if (v > n - 0.5) return { x: C.x + (v - n + 0.5) * S, y: C.y };
    return { x: (1 - u) ** 2 * A.x + 2 * u * (1 - u) * m.x + u * u * C.x, y: (1 - u) ** 2 * A.y + 2 * u * (1 - u) * m.y + u * u * C.y };
  };
  const tog = s.add((g) => { const d = punkt(st.v + 0.2).x - punkt(st.v - 0.2).x; g.translate(0, 14); if (d < -4) g.scale(-1, 1); minitog(g, a); }, { z: 17, scale: S / 92 }); let pust = 0;
  tog.update = (dt) => { const p = punkt(st.v); tog.x = p.x; tog.y = p.y; a += dt * 9; if ((pust -= dt) < 0) { pust = 0.16; sfx.chug(); fx.emit({ x: p.x + 14, y: p.y - 40, vy: -50, life: 0.7, size: 13, color: '#ffffff', kind: 'smoke' }); } for (const d of dyr) if (!d.med && Math.hypot(midt(d.q).x - p.x, midt(d.q).y - p.y) < S * 0.3) { d.med = true; sfx.giggle(); fx.hearts(p.x, p.y - 50, 5); } };
  await s.tween(st, { v: n - 0.1 }, 0.8 + n * 0.32, ease.lin); sfx.toot(); fx.sparkle(tog.x, tog.y, light(PAL.yellow, 0.2), 16, 260); await s.tween(tog, { scale: 0 }, 0.3, ease.in); tog.dead = true;
}
