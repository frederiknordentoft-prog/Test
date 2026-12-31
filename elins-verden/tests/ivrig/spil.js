// Kører i siden: __play(spil, trin, frø, {kaos})
window.__play = async (g, lv, seed, { kaos = 0.5, max = 900, runder = 99, typer = null } = {}) => {
  let r = (seed * 7919 + 13) % 2147483647; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, P = (l) => l[Math.floor(R() * l.length)];
  Math.random = R; const st = __elin.store; st.level[g] = lv; st.plays[g] = R() < 0.5 ? 3 : 0; st.streak = {};
  const e0 = __cerr.length + __elin.stats.errors.length; __cerr.length = 0; __elin.stats.errors.length = 0; void e0;
  const old = __elin.scene; __elin.go(__elin.nav.game(g)); for (let i = 0; i < 200 && (__elin.scene === old || __elin.scene.leg !== g); i++) await __tick(1); await __tick(25);
  const S = __elin.scene; for (const k of ['down', 'move', 'up']) { const f = S[k].bind(S); S[k] = (...a) => { try { return f(...a); } catch (e) { __cerr.push(k + ': ' + (e.stack ?? e)); } }; } { const ex = S.exit.bind(S); S.exit = () => { L('EXIT ' + new Error().stack.split('\n').slice(2, 6).join('|')); ex(); }; } for (const n of S.nodes) if (n.tag === 'btn-home') n.enabled = false; const log = [], T = (n) => __tick(n), L = (m) => { log.push(S.t.toFixed(1) + ' ' + m); if (log.length > 14) log.shift(); };
  let lastDone = S.done, prog = S.t, galt = 0, galtI = 0, t0 = S.t, kun = false, moves = 0, maxN = 0, nulS = S.t;
  const farlig = (x, y) => x - S.camX < 170 && y < 170;
  const f = (n) => ({ x: Math.round(n.x), y: Math.round(n.y + n.hitY * n.scale) });
  const drags = () => S.nodes.filter((n) => n.drag && n.enabled && !n.dead && !/^btn|gear/.test(n.tag)), taps = () => S.nodes.filter((n) => (n.onDown || n.onTap) && n.enabled && !n.dead && n.hitW > 0 && !/btn-home|btn-again|gear/.test(n.tag) && !farlig(n.x, n.y + n.hitY * n.scale));
  const slide = async (id, a, b, k = 5) => { for (let i = 1; i <= k; i++) { S.move(id, a.x + ((b.x - a.x) * i) / k, a.y + ((b.y - a.y) * i) / k); await T(1); } };
  const drag = async (a, b, id = 1, hold = 2, up = true) => { S.down(id, a.x, a.y); await T(1); await slide(id, a, b); await T(hold); if (up) S.up(id, b.x, b.y); };
  const doMove = async (m, id = 1) => { if (m.tap) { S.down(id, m.tap.x, m.tap.y); await T(1); S.up(id, m.tap.x, m.tap.y); } else if (m.drag) await drag(...m.drag, id); else if (m.path) { S.down(id, m.path[0].x, m.path[0].y); for (const q of m.path) { S.move(id, q.x, q.y); await T(1); } const q = m.path.at(-1); S.up(id, q.x, q.y); } };
  const rp = () => { let x, y; do { x = R() * S.w; y = R() * S.h; } while (farlig(x, y)); return { x: x + S.camX, y }; };
  const K = {
    tapVilk: async () => { const q = rp(); L('tap ' + (q.x | 0) + ',' + (q.y | 0)); await doMove({ tap: q }); },
    tapNode: async () => { const n = P(taps()); if (!n) return; L('node ' + n.tag); await doMove({ tap: f(n) }); },
    hurtig: async () => { const n = P(taps()); if (!n) return; L('hurtig ' + n.tag); for (let i = 0; i < 6; i++) await doMove({ tap: f(n) }); },
    traekVilk: async () => { const n = P(drags()); if (!n) return; L('trækvilk ' + n.tag); await drag(f(n), rp()); },
    traekMaal: async () => { const n = P(drags()); if (!n) return; const t = P(n.drag.targets()); if (!t) return; L('trækmål ' + n.tag); await drag(f(n), t); },
    to: async () => { const l = drags(); if (l.length < 2) return; const a = P(l), b = P(l.filter((q) => q !== a)), t = P(a.drag.targets()), u = R() < 0.6 ? t : P(b.drag.targets()); if (!t || !u) return; L(`to ${a.tag}+${b.tag}`); const A = f(a), B = f(b); S.down(1, A.x, A.y); S.down(2, B.x, B.y); await T(1); for (let i = 1; i <= 5; i++) { S.move(1, A.x + ((t.x - A.x) * i) / 5, A.y + ((t.y - A.y) * i) / 5); S.move(2, B.x + ((u.x - B.x) * i) / 5, B.y + ((u.y - B.y) * i) / 5); await T(1); } await T(2); if (R() < 0.5) { S.up(1, t.x, t.y); if (R() < 0.5) await T(1 + R() * 12); S.up(2, u.x, u.y); } else { S.up(2, u.x, u.y); if (R() < 0.5) await T(1 + R() * 12); S.up(1, t.x, t.y); } },
    afbryd: async () => { const n = P(drags()); if (!n) return; L('afbryd ' + n.tag); const a = f(n), b = R() < 0.5 && n.drag.targets()[0] ? P(n.drag.targets()) : rp(); await drag(a, b, 3, 1, false); S.up(3, -9999, -9999, true); },
    holdBot: async () => { const n = P(drags()); if (!n) return; L('holder ' + n.tag); const q = rp(); await drag(f(n), q, 4, 2, false); for (let i = 0; i < 1 + R() * 4; i++) { const m = S.bot?.(); if (m) await doMove(m, 5); await T(4 + R() * 30); } const t = R() < 0.5 ? n.drag?.targets()[0] : null; if (t) await slide(4, q, t); S.up(4, (t ?? q).x, (t ?? q).y); },
    genTag: async () => { const n = P(drags()); if (!n) return; L('gentag ' + n.tag); const a = f(n); await drag(a, rp()); for (let i = 0; i < 4; i++) { await T(1 + R() * 4); const b = f(n); S.down(1, b.x, b.y); await T(1); if (R() < 0.5) { const q = rp(); await slide(1, b, q, 3); S.up(1, q.x, q.y); } else S.up(1, b.x, b.y); } },
    tapTap: async () => { const n = P(drags()); if (!n) return; L('taptap ' + n.tag); await doMove({ tap: f(n) }); await T(1 + R() * 8); const t = P(n.drag?.targets() ?? []) ?? rp(); await doMove({ tap: R() < 0.5 ? t : f(n) }); },
    botForkert: async () => { const m = S.bot?.(); if (m?.wrong) { L('forkert'); await doMove(m.wrong); } },
    sti: async () => { const l = Array.from({ length: 8 }, rp); L('sti'); await doMove({ path: l }, 2); },
    vent: async () => { await T(R() * 60); },
  };
  const navne = Object.keys(K);
  // Ivrig: prøver ting mod mål i ét væk, også mens opgaven bliver sagt
  const ivrig = async () => { const l = drags().filter((n) => !n.tag.startsWith('liv')); if (l.length && R() < 0.85) { const n = P(l), t = P(n.drag.targets().filter((q) => !q.open || q.open())); if (t) { L('ivrig ' + n.tag); await drag(f(n), t, 1, 1); return; } } const n = P(taps().filter((q) => !q.bag && !/host|figur/.test(q.tag))); if (n) { L('ivrigtap ' + n.tag); await doMove({ tap: f(n) }); } };
  while (S.t - t0 < max) {
    if (__elin.scene !== S) return { slut: S.finished ? 'ok' : 'andet', scene: __elin.scene.name, log, err: __cerr.slice(0, 2).concat(__elin.stats.errors.slice(0, 2)) };
    maxN = Math.max(maxN, S.nodes.length);
    if (S.finished) return { slut: 'ok', t: Math.round(S.t - t0), moves, maxN, galtI, err: __cerr.slice(0, 2).concat(__elin.stats.errors.slice(0, 2)) };
    if (S.done !== lastDone) { lastDone = S.done; prog = S.t; kun = false; galt = 0; if (S.done >= runder) return { slut: 'ok', t: Math.round(S.t - t0), moves, maxN, err: __cerr.slice(0, 2) }; }
    if (S.t - prog > 100) kun = true;
    if (S.t - prog > 330) { const ty = S.plan?.[S.done] ?? st.brugt[g + '.type']?.at(-1) ?? ''; let b = null; try { b = S.bot?.() ?? null; } catch (e) { b = 'fejl ' + e.message; } return { slut: 'HÆNGT', runde: S.done, type: JSON.stringify(ty), brugt: Object.fromEntries(Object.entries(st.brugt).filter(([k]) => k.startsWith(g)).map(([k, v]) => [k, v.at(-1)])), bot: JSON.stringify(b), nodes: S.nodes.filter((n) => n.tag && !n.tag.startsWith('liv:') && !n.dead).map((n) => `${n.tag}(${n.x | 0},${n.y | 0},s${n.scale.toFixed(2)},a${n.alpha.toFixed(1)},${n.enabled ? 'e' : '-'}${n.drag ? 'd' : ''}${n.onDown ? 't' : ''})`).slice(0, 30), prompt: S.prompt, log, err: __cerr.slice(0, 2).concat(__elin.stats.errors.slice(0, 2)) }; }
    if (kaos > 1) { const w = galt < 5 && S.bot?.()?.wrong; if (w) { galt++; galtI++; L('forkert ' + JSON.stringify(w).slice(0, 70)); await doMove(w); await T(12 + R() * 20); continue; } } else
    if (!kun && kaos < 0) { await ivrig(); await T(1 + R() * 3); if (R() < 0.7) continue; } else if (!kun && R() < kaos) { await K[P(navne)](); await T(1 + R() * 10); continue; }
    let m = null; try { m = S.bot?.(); } catch (e) { __cerr.push('bot: ' + e.message); }
    if (!m) { await T(3); continue; } L((kun ? 'BOT ' : 'bot ') + JSON.stringify(m).slice(0, 90)); moves++; await doMove(m); await T(3 + R() * 8);
  }
  return { slut: 'TID', done: S.done, log, err: __cerr.slice(0, 2) };
};
