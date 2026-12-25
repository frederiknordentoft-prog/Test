export const meta = {
  name: 'loesoere-genstande',
  description: 'Bygger genstande parallelt, hver bygger i sin egen kopi, og gentager, til hver enkelt kan bruges og genkendes',
  phases: [{ title: 'Byg' }, { title: 'Genkend' }, { title: 'Ret' }, { title: 'Genkend igen' }],
}
// args: { hold: [[id, ...], ...], kopier: '/sti/byg' (kopi nr. i er <kopier><i>), alle: ['id  dansk navn', ...], grunde: {id: tekst} }
const { hold, kopier, alle, grunde = {} } = args
const BYGGET = { type: 'object', required: ['ark', 'facit', 'groenne', 'roede'], properties: {
  ark: { type: 'string', description: 'absolute path of the numbered sheet' },
  facit: { type: 'array', items: { type: 'string' }, description: 'ids in the order of the numbers, from facit.json' },
  groenne: { type: 'array', items: { type: 'string' }, description: 'ids green in T1 and T11' },
  roede: { type: 'array', items: { type: 'object', required: ['id', 'grund'], properties: { id: { type: 'string' }, grund: { type: 'string' } } } },
  rester: { type: 'array', items: { type: 'string' }, description: 'ids of leftovers of your own' },
  faelles: { type: 'array', items: { type: 'string' }, description: 'what is wrong or missing in shared code, exact; you did not change it' } } }
const SET = { type: 'object', required: ['ting'], properties: { ting: { type: 'array', items: { type: 'object', required: ['nr', 'id', 'paent', 'mangler'], properties: {
  nr: { type: 'integer' }, id: { type: 'string', description: 'best guess, from the list' }, andet: { type: 'string', description: 'second guess, from the list' },
  paent: { type: 'integer', description: '1 crude blocks .. 3 clear and decent .. 5 a well made low-detail model' }, mangler: { type: 'string', description: 'what keeps it from being clearer or better looking, concrete, one sentence' } } } } } }

const regler = i => `Løsøre is a top-down brawler in Godot 4.8 where everything in the room is a weapon. Work ONLY in your private copy of the project: ${kopier}${i}. Read docs/TING.md there first (the guide, in Danish; follow it closely), then game/tools/prop_kit.gd and three finished things. The rows are in game/data/objects.csv, what each trait does is in docs/TRAEK.md.
From the root of your copy:
  tools/byg id id ...                                   imports and builds (say every id, leftovers too)
  tools/vis ${kopier}${i}/se id id ...                  pictures: beside a man, close, worn, in pieces, carried, on its place; ark_N.png, four things each. Look at them with the Read tool
  T11_IDS=id,id timeout 500 tools/test t11 t01 | grep -E "GRØN|RØD|!|DUMPET"     can be taken, struck with, thrown, both traits show, breaks on the right blow
The machine has 4 cores and is shared with seven others: build all your things first, then run these for all of them at once; never in a loop, never without a timeout.
Write only in game/props/<your ids>/ and your own leftovers. Never touch shared code, tests or objects.csv; T1 complains about nothing but your own things that matter to you. No git. English code, Danish names. A thing that fails because of its own shape, grips or missing parts you fix; if shared code is at fault, say exactly what in "faelles".`

const byg = (ids, i) => agent(`${regler(i)}
Build these things: ${ids.join(', ')}.
${ids.filter(id => grunde[id]).map(id => `${id} was turned down before: ${grunde[id]}`).join('\n')}
What decides it: a stranger who sees only two small pictures from above must name it at once among 125 things, many of them alike. Think about what makes each one itself before you write it: real proportions, the one or two features nobody can mistake, strong colour contrast between the parts. Use enough shapes that it looks made and not stacked (some 12-40 simple shapes; rounded, tapered and leaning parts where the real thing has them, a second material, a label or stripe where there is one), but nothing under 2 cm. No real brands. Look at your sheets and improve until you would be content to sell it as a clean low-detail model: also the worn and broken versions, how it sits in his hands (no part through his head or body, the right end forward), and its place on the wall.
When all are done and tested, run: tools/vis --genkend ${kopier}${i}/gaet1 ${ids.join(' ')}   and return the sheet (ark_1.png) and the order of ids from facit.json.`,
  { label: `byg ${i}: ${ids[0]} …`, phase: 'Byg', schema: BYGGET })

const genkend = (r, i, nr) => r && agent(`Open ${r.ark} with the Read tool and nothing else: no other file, no search. It shows numbered things, each in two pictures from a game's camera: standing on the floor beside a yellow man about 1.8 m tall (often small), and close (long things lie down). For each number say which thing it is. Choose only ids from this list; no id twice on the sheet:
${alle.join('\n')}
Judge also how well it is made, strictly, and what keeps it from being clearer or better looking.`, { label: `gæt ${i}.${nr}`, phase: nr === 1 ? 'Genkend' : 'Genkend igen', schema: SET })

const doem = (r, g) => r.facit.map((id, j) => {
  const v = g && g.ting.find(t => t.nr === j + 1)
  return { id, ramt: !!v && v.id === id, gaet: v ? v.id : 'intet', paent: v ? v.paent : 0, mangler: v ? v.mangler : 'blev ikke bedømt' }
})

const ud = await pipeline(hold.map((ids, k) => ({ ids, i: k + 1 })),
  ({ ids, i }) => byg(ids, i),
  async (r, { i }) => r && { r, dom: doem(r, await genkend(r, i, 1)) },
  async (x, { ids, i }) => {
    if (!x) return null
    const ret = x.dom.filter(d => !d.ramt || d.paent < 4)
    if (!ret.length && !x.r.roede.length) return { ...x, dom2: x.dom }
    const r2 = await agent(`${regler(i)}
Somebody else built ${ids.join(', ')} there. A stranger who saw only two small pictures of each, without names, was asked what they were. Improve these; what he misses is what he saw, so look at the pictures yourself and decide what will really help. One that was taken for another thing needs a clearer shape, not only details:
${ret.map(d => `${d.id}: ${d.ramt ? 'recognised' : `taken for ${d.gaet}`}, looks ${d.paent} of 5. ${d.mangler}`).join('\n')}
${x.r.roede.length ? `Red in the tests: ${x.r.roede.map(f => `${f.id}: ${f.grund}`).join('; ')}` : ''}
Then test all of ${ids.join(', ')} again and run: tools/vis --genkend ${kopier}${i}/gaet2 ${ids.join(' ')}   and return the sheet (ark_1.png) and the order of ids from facit.json. Leftovers built before: ${(x.r.rester || []).join(', ') || 'none'}.`,
      { label: `ret ${i}: ${ret.length} ting`, phase: 'Ret', schema: BYGGET })
    return r2 ? { r: { ...r2, rester: [...new Set([...(x.r.rester || []), ...(r2.rester || [])])], faelles: [...(x.r.faelles || []), ...(r2.faelles || [])] }, dom: x.dom, ny: r2 } : { ...x, dom2: x.dom }
  },
  async (x, { i }) => {
    if (!x || !x.ny) return x
    return { ...x, dom2: doem(x.ny, await genkend(x.ny, i, 2)) }
  })

const f = ud.filter(Boolean)
const d1 = f.flatMap(x => x.dom), d2 = f.flatMap(x => x.dom2 || x.dom)
log(`Genkendt i 1. omgang ${d1.filter(d => d.ramt).length} af ${d1.length}, efter rettelse ${d2.filter(d => d.ramt).length} af ${d2.length}`)
return {
  foerste: d1.filter(d => d.ramt).length, anden: d2.filter(d => d.ramt).length, af: d1.length,
  mangler: d2.filter(d => !d.ramt || d.paent < 3),
  roede: f.flatMap(x => x.r.roede), rester: f.flatMap(x => x.r.rester || []), faelles: f.flatMap(x => x.r.faelles || []),
  tabt: hold.map((_, k) => k + 1).filter((_, k) => !ud[k]),
}
