// Køkkenets egen prøve: hver ingrediens hakkes, steges og gives væk, alle gæster smager alt og bliver aet.
//   URL=http://localhost:4331/ node tests/koekken.mjs            alt
//   URL=… node tests/koekken.mjs maden gaester                    kun nogle dele
const { open, assert, browser, sleep, OUT } = await import('./lib.mjs');
const only = process.argv.slice(2); let fejl = 0; const FACIT = [];
const test = async (n, f) => { if (only.length && !only.includes(n)) return; const t = Date.now(); try { const r = await f(); console.log('✓', n, '–', r, `(${((Date.now() - t) / 1000).toFixed(0)} s)`); } catch (e) { fejl++; console.log('✗', n, '–', e.message.split('\n')[0]); } };
const GAVER = ['drage', 'robot', 'pirat', 'regnbue', 'tyggegummi', 'stjernedrys'].map((g) => 'koekken.' + g), HEM = ['loft', 'blender', 'pingvin', 'regnbuesuppe', 'taarn', 'kor'].map((g) => 'koekken.' + g);
const GAESTER = ['monster', 'prinsesse', 'enhjoerning', 'trold', 'mus', 'snemand', 'drage', 'robot', 'pirat'];
/** Åbner køkkenet med alt pakket ud og hjælpere, der peger i skærmkoordinater. */
const koekken = async ({ speed = 1, alt = true, inde = GAESTER.slice(0, 3), hem = HEM, ...o } = {}) => {
  const s = await open(`?test&speed=${speed}&spil=koekken`, { ls: { ver: 2, ting: alt ? GAVER : [], hem, eget: alt ? { koekken: { inde, ring: 3, ialt: 30 } } : {} }, ...o }); await sleep(700);
  await s.A(() => { const K = __agnes.scene, f = K.serveret.bind(K); P = K.gaester[0].constructor.prototype, sp = P.spis; window.domme = []; P.spis = function (r, oe) { this.spiser = r; return sp.call(this, r, oe); }; K.serveret = (g, grad) => { const r = g.spiser; window.domme.push({ hvem: g.id, hvad: r.dele.map((d) => d.id), grad, steg: r.dele[0]?.steg, snit: r.dele[0]?.snit, i: r.i }); f(g, grad); }; });
  const pt = (f, a) => s.A(`(() => { const K = __agnes.scene, q = (${f})(K, ${JSON.stringify(a ?? null)}); return q ? __agnes.toScreen(q.x, q.y) : null; })()`);
  s.frem = async (id) => { const f = (K, id) => { const i = K.rk.indexOf(id); K.rul = K.fart = 0; K.off = i * 106 - 260; return { x: K.baandX(i), y: K.plan.by + 50 }; }; await pt(f, id); await sleep(90); return pt(f, id); };
  s.sted = (n) => pt((K, n) => K.maal[n], n); s.mund = (i) => pt((K, i) => K.gaester[i].mund, i); s.paa = (st, i = 0) => pt((K, [st, i]) => K.paa(st)[i], [st, i]); s.pt = pt;
  s.til = async (id, n) => s.drag(await s.frem(id), typeof n === 'number' ? await s.mund(n) : await s.sted(n)); s.antal = (st) => s.A((st) => __agnes.scene.paa(st).length, st);
  s.vent = (f, a, ms = 20000) => s.p.waitForFunction(f, a, { timeout: ms }).catch(() => { throw new Error('ventede forgæves på ' + String(f).slice(6, 130)); }); s.ledig = (i) => s.vent((i) => !__agnes.scene.gaester[i].optaget && !__agnes.scene.fester && !__agnes.scene.nodes.some((n) => n.tag === 'gave'), i, 25000).catch(() => {});
  return s;
};

await test('maden', async () => { // rigtige fingre: bånd → bræt → hak, hak → pande → gæst
  const s = await koekken({ speed: 3, hem: HEM }); await s.A(() => { __agnes.scene.graense = 1e9; }); const ids = await s.A(() => __agnes.scene.rk.slice()); let n = 0;
  for (const [j, id] of ids.entries()) {
    const g = j % 3; await s.til(id, 'braet'); await s.vent(() => __agnes.scene.paa('braet').length === 1).catch(() => { throw new Error(id + ' kom ikke på brættet'); }); await sleep(120);
    await s.tap(await s.paa('braet')); await sleep(140); const b = await s.sted('braet'); if (j % 2) await s.path([{ x: b.x, y: b.y - 60 }, { x: b.x, y: b.y - 20 }, { x: b.x, y: b.y + 30 }]); else await s.tap(await s.paa('braet')); await sleep(140);
    const snit = await s.A(() => __agnes.scene.paa('braet')[0]?.ret.dele[0].snit); assert(id === 'sodavand' ? snit === 0 : snit >= 2, `${id} blev ikke skåret (${snit})`);
    await s.drag(await s.paa('braet'), await s.sted('pande')); await s.vent(() => __agnes.scene.paa('pande')[0]?.ret.dele[0].steg >= 1).catch(() => { throw new Error(id + ' blev ikke stegt'); });
    if (j < 2) await s.shot('koekken-pande-' + id); await s.ledig(g); const foer = await s.A(() => domme.length); await s.drag(await s.paa('pande'), await s.mund(g)); await s.vent((k) => domme.length > k, foer).catch(() => { throw new Error(`${id} blev ikke spist af ${GAESTER[g]}`); });
    const d = await s.A(() => domme.at(-1)); assert(d.hvad[0] === id && d.hvem === GAESTER[g] && d.steg >= 1, 'forkert dom: ' + JSON.stringify(d)); n++;
  }
  await s.check(); await s.ctx.close(); return `${n} ingredienser skåret, stegt og spist`;
});

await test('gaester', async () => { // alle smager alt, og smagen er deres egen
  const alle = {}; for (let k = 0; k < 3; k++) {
    const s = await koekken({ speed: 8, inde: GAESTER.slice(k * 3, k * 3 + 3) }); await s.A(() => { __agnes.scene.graense = 1e9; });
    for (const id of await s.A(() => __agnes.scene.rk.slice())) await s.A(async (id) => { const K = __agnes.scene; await Promise.all(K.gaester.map(async (g) => { const a = domme.length; g.optaget = true; await g.spis({ dele: [{ id, snit: 0, steg: 0, kog: 0 }], sovs: {}, i: '' }, false); for (let i = 0; i < 200 && g.optaget; i++) await new Promise((r) => setTimeout(r, 20)); if (g.optaget || domme.length === a) throw new Error(`${g.id} blev aldrig færdig med ${id}`); })); }, id);
    for (const d of await s.A(() => domme)) (alle[d.hvem] ??= {})[d.hvad[0]] = d.grad; if (!k) await s.shot('koekken-gaester'); await s.check(); await s.ctx.close();
  }
  const ud = []; for (const g of GAESTER) { const v = Object.values(alle[g] ?? {}), t = (q) => v.filter((x) => x === q).length; assert(v.length >= 32, `${g} smagte kun ${v.length}`); assert(t('elsker') >= 3 && t('braek') >= 3 && new Set(v).size >= 4, `${g} er for ensidig: ${JSON.stringify({ e: t('elsker'), b: t('braek') })}`); ud.push(`${g} ${t('elsker')}/${t('god')}/${t('sjov')}/${t('blandet')}/${t('braek')}`); }
  for (const [g, m, r] of [['monster', 'orm', 'elsker'], ['prinsesse', 'orm', 'braek'], ['prinsesse', 'kage', 'elsker'], ['monster', 'jordbaer', 'braek'], ['enhjoerning', 'aeble', 'elsker'], ['enhjoerning', 'sok', 'braek'], ['snemand', 'is', 'elsker'], ['mus', 'ost', 'elsker'], ['drage', 'boef', 'elsker']]) if (alle[g][m] !== r) FACIT.push(`${g}+${m}=${alle[g][m]}`);
  assert(!FACIT.length, 'uventet smag: ' + FACIT.join(', ')); return 'elsker/god/sjov/blandet/bræk: ' + ud.join(', ');
});

await test('kael', async () => { // strøg gør dem salige, prik har hvert sit svar
  let n = 0; for (let k = 0; k < 3; k++) {
    const s = await koekken({ speed: 2, inde: GAESTER.slice(k * 3, k * 3 + 3) });
    for (let i = 0; i < 3; i++) {
      const q = await s.mund(i), P = Array.from({ length: 90 }, (_, j) => ({ x: q.x + Math.sin(j * 0.55) * 62, y: q.y - 80 + Math.cos(j * 0.2) * 14 })); await s.path(P); assert(await s.A((i) => __agnes.scene.gaester[i].salig > 0, i), GAESTER[k * 3 + i] + ' blev ikke salig'); if (i === 1) await s.shot('koekken-kael-' + k);
      const pr = await s.A((i) => { const g = __agnes.scene.gaester[i], f = []; for (let x = -90; x <= 90; x += 45) for (let y = -330; y <= -20; y += 62) f.push(__agnes.toScreen(g.node.x + x * g.k, g.node.y + y * g.k)); return f; }, i); for (const p of pr) { await s.tap(p); n++; }
    }
    await sleep(500); await s.check(); await s.ctx.close();
  }
  return `9 salige gæster, ${n} prik`;
});

await test('redskaber', async () => { // suppe, saft, burger, sovs, vask, kat og alle seks hemmeligheder
  const s = await koekken({ speed: 2, hem: [] }), hem = (id) => s.vent((id) => __agnes.store.hem.includes('koekken.' + id), id).catch(() => { throw new Error(id + ' blev ikke fundet'); }); await s.A(() => { __agnes.scene.graense = 1e9; });
  for (const m of ['tomat', 'gulerod', 'citron', 'agurk']) { await s.til(m, 'gryde'); await sleep(200); } await hem('regnbuesuppe'); await s.vent(() => __agnes.scene.suppe.ret.dele.every((d) => d.kog > 0.5)); await s.drag(await s.sted('gryde'), await s.sted('tallerken')); await sleep(250); assert(await s.A(() => { const r = __agnes.scene.paa('tallerken')[0]?.ret; return r?.i === 'skaal' && r.dele.length === 4; }), 'ingen suppe'); await s.shot('koekken-suppe');
  await s.drag(await s.paa('tallerken'), await s.mund(2)); await s.vent(() => domme.some((d) => d.i === 'skaal'));
  for (const m of ['banan', 'jordbaer', 'is']) { await s.til(m, 'blender'); await sleep(200); } await s.tap(await s.sted('blender')); await sleep(1100); await s.drag(await s.sted('blender'), await s.mund(1)); await s.vent(() => domme.some((d) => d.i === 'glas'));
  for (const m of ['bolle', 'boef', 'ost', 'tomat', 'agurk', 'aeg', 'fisk']) { await s.til(m, 'tallerken'); await sleep(260); } await hem('taarn'); await sleep(500); await s.shot('koekken-taarn');
  const fl = await s.pt((K) => K.flasker[0]), ta = await s.pt((K) => { const n = K.paa('tallerken')[0]; return { x: n.x - 34, y: n.y - 230 }; }); await s.down(1, fl); for (let i = 1; i <= 8; i++) { await s.move(1, { x: fl.x + ((ta.x - fl.x) * i) / 8, y: fl.y + ((ta.y - fl.y) * i) / 8 }); await sleep(12); } await sleep(900); await s.shot('koekken-sovs'); await s.up(1); assert(await s.A(() => __agnes.scene.paa('tallerken')[0].ret.sovs.ketchup > 0.2), 'ingen ketchup');
  await sleep(700); await s.drag(await s.pt((K) => { const n = K.paa('tallerken')[0]; return { x: n.x, y: n.y }; }), await s.mund(0)); await s.vent(() => domme.some((d) => d.hvad.length === 7));
  await s.til('ost', 'tallerken'); await sleep(250); await s.A(() => { __agnes.scene.paa('tallerken')[0].ret.sovs.slim = 1; }); await s.drag(await s.paa('tallerken'), await s.sted('vask')); await s.vent(() => __agnes.scene.paa('bord').some((n) => n.ret.dele[0].id === 'ost' && !n.ret.sovs.slim)); await s.til('fisk', 'kat'); await s.vent(() => __agnes.scene.kat.u === 'elsker');
  await s.til('sok', 'blender'); await sleep(300); for (let i = 0; i < 5; i++) { await s.tap(await s.sted('blender')); await sleep(60); } await hem('blender'); await sleep(500); await s.shot('koekken-splat');
  await s.til('aeg', 'pande'); await sleep(500); for (let i = 0; i < 5; i++) { await s.tap(await s.paa('pande')); await sleep(330); } await hem('loft');
  const k = await s.pt((K) => K.nodes.find((n) => n.tag === 'liv:koeleskab')); for (let i = 0; i < 5; i++) { await s.tap(k); await sleep(70); } await hem('pingvin');
  await sleep(2500); for (let i = 0; i < 3; i++) { await s.A((i) => { __agnes.scene.gaester[i].velv = 0.8; }, i); const q = await s.mund(i); await s.path(Array.from({ length: 34 }, (_, j) => ({ x: q.x + Math.sin(j * 0.7) * 70, y: q.y - 80 }))); } await hem('kor'); await sleep(300); await s.shot('koekken-kor');
  await s.check(); await s.ctx.close(); return 'suppe, saft, tårn, sovs, vask, kat og seks hemmeligheder';
});

await test('fest', async () => { // efter otte retter: blomst og gave, og legen går bare videre
  const s = await koekken({ speed: 4, alt: false }), M = ['orm', 'kage', 'aeble', 'boef', 'jordbaer', 'gulerod', 'ostetaa', 'banan', 'graes']; for (const [i, m] of [...M, ...M, ...M].entries()) { if (await s.A(() => __agnes.scene.fester)) break; await s.vent((i) => !__agnes.scene.gaester[i].optaget, i % 3); await s.til(m, i % 3); await sleep(150); }
  await s.vent(() => __agnes.nodes().some((n) => n.tag === 'gave' && n.y > 200), null, 25000).catch(() => { throw new Error('ingen gave'); }); await s.shot('koekken-gave'); await s.tap(await s.pt((K) => K.nodes.find((n) => n.tag === 'gave'))); await s.vent(() => __agnes.store.ting.length === 1 && !__agnes.scene.fester, null, 25000);
  assert(await s.A(() => __agnes.store.flowers === 1), 'ingen blomst'); assert(await s.A(() => __agnes.scene.eget.ring >= 1), 'trolden ringede ikke på'); await s.tap(await s.pt((K) => K.rammer.get('trold'))); await s.vent(() => __agnes.scene.gaester.some((g) => g.id === 'trold')); await sleep(400); await s.til('agurk', 0); await sleep(300); await s.shot('koekken-efter-gave'); await s.check();
  await s.tap(await s.pt((K) => K.nodes.find((n) => n.tag === 'btn-home'))); await s.vent(() => __agnes.scene.name === 'hub'); await s.ctx.close(); return 'blomst, gave, trold, og hjem igen';
});

await test('fingre', async () => { // tryk-tryk, to ting på én gang, saven, båndet der rulles, og ting der bliver tabt
  const s = await koekken(), n = (st) => s.antal(st); await s.A(() => { __agnes.scene.graense = 1e9; });
  await s.tap(await s.frem('aeble')); await sleep(250); await s.tap(await s.mund(2)); await s.vent(() => domme.some((d) => d.hvem === 'enhjoerning' && d.hvad[0] === 'aeble'));
  await s.tap(await s.frem('boef')); await sleep(250); await s.tap(await s.sted('pande')); await sleep(800); await s.tap(await s.frem('fisk')); await sleep(250); await s.tap(await s.paa('pande')); await sleep(900); assert(await n('pande') === 2, 'tryk-tryk lagde ikke fisken til bøffen: ' + await n('pande'));
  const a = await s.frem('aeg'), b = await s.pt((K) => K.maden.find((n) => n.tag === 'baand:banan')), A = await s.mund(0), B = await s.mund(1); await s.down(1, a); await s.down(2, b); for (let i = 1; i <= 10; i++) { await s.move(1, { x: a.x + ((A.x - a.x) * i) / 10, y: a.y + ((A.y - a.y) * i) / 10 }); await s.move(2, { x: b.x + ((B.x - b.x) * i) / 10, y: b.y + ((B.y - b.y) * i) / 10 }); await sleep(16); } await s.shot('koekken-to-fingre'); await s.up(1); await s.up(2);
  await s.vent(() => domme.some((d) => d.hvem === 'monster' && d.hvad[0] === 'aeg') && domme.some((d) => d.hvem === 'prinsesse' && d.hvad[0] === 'banan'));
  await s.til('gulerod', 'braet'); await sleep(500); const g = await s.paa('braet'); await s.down(1, g); for (let i = 0; i < 40; i++) { await s.move(1, { x: g.x, y: g.y + Math.sin(i * 0.7) * 38 }); await sleep(16); } await s.up(1); await sleep(200); assert(await s.A(() => __agnes.scene.paa('braet')[0]?.ret.dele[0].snit) >= 3, 'saven skar ikke');
  const o = await s.A(() => __agnes.scene.off), q = await s.pt((K) => ({ x: K.w * 0.7, y: K.plan.by + 50 })); await s.path(Array.from({ length: 14 }, (_, i) => ({ x: q.x - i * 24, y: q.y + (i % 2) * 3 }))); await sleep(300); assert(await s.A((o) => __agnes.scene.off - o, o) > 150, 'båndet rullede ikke'); assert(await s.A(() => __agnes.scene.drags.size) === 0, 'båndet slap ikke maden');
  await s.drag(await s.frem('tomat'), await s.pt((K) => ({ x: K.gaester[0].node.x + 190, y: 130 }))); await sleep(900); assert(await s.A(() => __agnes.scene.paa('bord').some((n) => n.ret.dele[0].id === 'tomat' && n.y > __agnes.scene.plan.cy)) || await s.A(() => domme.some((d) => d.hvad[0] === 'tomat')) || await s.A(() => __agnes.scene.gaester.some((g) => g.optaget)), 'tomaten faldt ikke ned på bordet');
  for (let i = 0; i < 14; i++) { await s.drag(await s.frem(['aeble', 'loeg', 'citron'][i % 3]), await s.pt((K, i) => ({ x: K.w * 0.49 + (i % 4) * 8, y: K.plan.cy + 90 + (i % 5) * 20 }), i)); await sleep(120); } await sleep(1500); assert(await n('bord') <= 10, 'bordet blev ikke ryddet: ' + await n('bord')); await s.shot('koekken-rod');
  await s.check(); await s.ctx.close(); return 'tryk-tryk, to fingre, sav, bånd, tabt mad og et ryddet bord';
});

await test('kulisser', async () => { // alt svarer på hvert tryk
  const s = await koekken({ speed: 2 }), set = await s.A(async () => { const K = __agnes.scene, L = K.nodes.filter((n) => n.bag && n.tag.startsWith('liv:')), ud = []; for (const n of L) for (let i = 0; i < 6 && !n.dead; i++) { const p = n.tryk; n.onDown(); if (n.tryk <= p) throw new Error(n.tag + ' svarede ikke'); if (!i) ud.push(n.tag.slice(4)); await new Promise((r) => setTimeout(r, 70)); } return ud; });
  await sleep(600); await s.check(); await s.ctx.close(); assert(new Set(set).size >= 8, 'kun ' + set); return `${set.length} levende ting: ${[...new Set(set)].join(', ')}`;
});

await test('tumling', async () => { // op til fem vilkårlige fingre på hele skærmen, også dem, der slipper udenfor
  const s = await koekken({ speed: 3 }); let r = 7, c = 0; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, at = () => ({ x: 190 + R() * 980, y: 130 + R() * 680 });
  for (let i = 0; i < 700; i++) { const id = 1 + Math.floor(R() * 5), k = R(); if (k < 0.35) await s.down(id, at()); else if (k < 0.75) await s.move(id, at()).catch(() => {}); else await s.up(id); if (i % 6 === 0) await sleep(30); c++; } for (let id = 1; id <= 5; id++) await s.up(id);
  await sleep(500); const st = await s.A(() => ({ n: __agnes.scene.name, noder: __agnes.scene.nodes.length, drag: __agnes.scene.drags.size })); assert(st.drag === 0 && st.n === 'koekken', 'en ting hænger fast, eller hun røg ud: ' + st.n); await s.shot('koekken-tumling'); await s.check(); await s.ctx.close(); return `${c} vilkårlige berøringer, ${st.noder} ting på bordet bagefter (${st.n})`;
});

await test('maal', async () => { // trykmål i centimeter, og alt inde på skærmen
  const ud = []; for (const [w, h, mini] of [[1024, 768, 0], [1133, 744, 1], [1180, 820, 0], [1366, 1024, 0]]) {
    const s = await koekken({ w, h }), cm = mini ? 2.54 / 163 : 2.54 / 132, k = await s.A(() => { const a = __agnes.toScreen(0, 0), b = __agnes.toScreen(100, 0); return Math.hypot(a.x - b.x, a.y - b.y) / 100; }); let min = 99, hvad = '';
    for (const n of await s.nodes()) { if (n.tag.startsWith('liv:') || n.tag === 'titut' || !n.w || n.x < -20 || n.x > w + 20) continue; const m = (Math.min(n.w, n.h) + 44) * k * cm; if (m < min) { min = m; hvad = n.tag; } assert(n.y > -10 && n.y < h + 10, `${n.tag} ligger uden for skærmen ved ${w}`); }
    await s.shot('koekken-' + w); await s.ctx.close(); ud.push(`${w}: ${min.toFixed(1)} cm (${hvad})`); assert(min >= 1.8, 'for lille ved ' + ud.at(-1));
  }
  return ud.join(', ');
});
console.log('Billeder:', OUT); await browser.close(); process.exit(fejl ? 1 : 0);
