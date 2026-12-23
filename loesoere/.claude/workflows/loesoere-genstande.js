export const meta = {
  name: 'loesoere-genstande',
  description: 'Bygger genstande parallelt og gentager, til hver enkelt kan bruges og genkendes',
}

const del = (xs, n) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n))
let rest = args.ids
const grunde = {}
const godkendt = []

for (let omgang = 1; omgang <= 4 && rest.length; omgang++) {
  phase(`Byg, omgang ${omgang}`)
  await pipeline(del(rest, 4), ids =>
    agent(`Læs afsnit 6 og 11 i LOESOERE-BUILD-PLAN.md. Byg disse genstande: ${ids.join(', ')}.
Data står i data/objects.csv. Skriv kun i game/props/<id>/ og game/data/props/<id>.tres. Kør ikke Godot: andre arbejder samtidig.
Hver genstand skal have rigtige mål, tydelig silhuet oppefra, grebspunkter, knækket udgave og synligt slid før bruddet.
${ids.filter(i => grunde[i]).map(i => `${i} blev afvist: ${grunde[i]}`).join('\n')}`,
    { label: ids.join(', ') }))

  phase(`Kontrol, omgang ${omgang}`)
  const k = await agent(`Importér projektet, og kør T1 og T11 for: ${rest.join(', ')}. Ret intet.
Lav derefter ark med 12 af dem, der bestod, set fra spillets kamera og nummereret 1-12 i blandet rækkefølge, uden navne, i loop/genkend/.
Returnér fejl pr. id, og for hvert ark filnavn og id'er i nummerorden.`,
  { label: 'import og test', schema: {
    type: 'object', required: ['fejl', 'ark'], properties: {
      fejl: { type: 'array', items: { type: 'object', required: ['id', 'grund'], properties: { id: { type: 'string' }, grund: { type: 'string' } } } },
      ark: { type: 'array', items: { type: 'object', required: ['fil', 'ids'], properties: { fil: { type: 'string' }, ids: { type: 'array', items: { type: 'string' } } } } },
    } } })
  if (!k) continue
  for (const f of k.fejl) grunde[f.id] = f.grund

  phase(`Genkend, omgang ${omgang}`)
  const svar = await pipeline(k.ark, a =>
    agent(`Åbn ${a.fil}. Åbn intet andet. Skriv for hvert nummer, hvilken genstand det er. Vælg kun id'er fra denne liste: ${[...args.alle].sort().join(', ')}.`,
    { label: `genkend ${a.fil}`, schema: { type: 'object', required: ['gaet'], properties: { gaet: { type: 'array', items: { type: 'object', required: ['nr', 'id'], properties: { nr: { type: 'integer' }, id: { type: 'string' } } } } } } }))
  k.ark.forEach((a, i) => a.ids.forEach((id, j) => {
    const g = svar[i] && svar[i].gaet.find(v => v.nr === j + 1)
    if (g && g.id === id) { godkendt.push(id); delete grunde[id] }
    else grunde[id] = g ? `blev forvekslet med ${g.id}` : 'blev ikke genkendt'
  }))
  rest = rest.filter(id => !godkendt.includes(id))
  log(`Godkendt ${godkendt.length} af ${args.ids.length}. Mangler ${rest.length}.`)
}

return { godkendt: godkendt.length, mangler: rest.map(id => ({ id, grund: grunde[id] })) }
