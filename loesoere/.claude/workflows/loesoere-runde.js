export const meta = {
  name: 'loesoere-runde',
  description: 'Én forbedringsrunde: bedøm, ret, afprøv, blind A/B, behold eller rul tilbage',
}

// gengangere: problemer, som panelet har nævnt i mange tidligere runder, uden at de er blevet valgt. De tæller `tillaeg` mere, når panelet selv nævner dem igen.
const { fase, runde, spring = false, gengangere = [], tillaeg = 2 } = args
const AKSER = ['kontrol', 'vaegt', 'animation', 'rummet', 'variation', 'laesbarhed']
const FAELLES = `Projektets regler står i LOESOERE-BUILD-PLAN.md. Læs afsnit 3 (låste beslutninger) og 10 (loopet). Fase ${fase}, runde ${runde}.
Projektmappen er /home/user/Test/loesoere; alle stier regnes herfra. Den ligger i et repo med andre projekter: rør intet uden for loesoere/, og push aldrig.`
// Til dem, der arbejder i koden. Paneldeltagere og dommere får det ikke.
const TEKNIK = `Værktøjer: tools/test (alle tests, 3-9 min; kør den i baggrunden og vent; tools/test t05 t03 for enkelte), tools/maal (fodglid, greb, retning, ryk og ting inde i kroppen pr. bevægelse, 5 s; kør den før og efter: ingen linje med flag må blive værre, og rører du et scenarie med flag, så ret også flaget), tools/optag <mappe> [navn ...] (billedark, ca. 20 s stykket; tools/optag <mappe> loop tager hele loopets faste sæt fra loop/ark.txt, 4-7 min), tools/spilmaal <fil> 10 --rum legerum (tre bots i 10 minutters spil i Legerummet, 2-4 min), tools/g --import efter nye scripts med class_name. DECISIONS.md forklarer de valg, der er truffet; skriv nye valg dér på én linje. Giv tunge kommandoer en grænse på 10 minutter, kør kun én af dem ad gangen, og stop kun programmer, du selv har startet. Skriv engelsk kode og engelske commits, og lad commits slutte med de to linjer, tidligere commits på grenen slutter med. Ret ikke i, hvad eller hvornår arkene optager (game/tools/scenario*.gd, room_scenarios.gd, room_run.gd, loop/ark.txt): de gamle ark er optaget på den gamle måde, og så sammenligner dommerne optagelser i stedet for spil. Ret aldrig i game/tests/god_nok.gd, loop/config.json eller gamle linjer i loop/scores.jsonl.`
const RAMME = [
  'Fase 0 er et gråt rum med én modstander og fem ting. Grafik og mængde tæller ikke. Variation betyder her: hvor forskelligt opfører de fem ting sig?',
  'Fase 1 er et lagerrum med over 100 ting. Grafik tæller lidt. Variation betyder: føles tingene forskellige i brug? Bruger botten FASTEST i maaling.json færre end 25 ting på 10 minutter, eller står én ting for over 10 % af dens træf, gives højst 60 på variation. Arkene rum_*, ting_* og folk_* er fra lagerrummet: øverst hele skærmen, nederst de samme øjeblikke tæt på.',
  'Fase 2 er en færdig bane. Alt tæller.',
][fase]
const tal = { type: 'number', minimum: 0, maximum: 100 }
const KRITIK = {
  type: 'object',
  required: ['akser', 'problemer'],
  properties: {
    akser: { type: 'object', required: AKSER, properties: Object.fromEntries(AKSER.map(a => [a, tal])) },
    problemer: {
      type: 'array',
      maxItems: 4,
      items: {
        type: 'object',
        required: ['akse', 'alvor', 'bevis', 'problem'],
        properties: {
          akse: { type: 'string', enum: AKSER },
          alvor: { type: 'integer', minimum: 1, maximum: 5 },
          bevis: { type: 'string' },
          problem: { type: 'string' },
        },
      },
    },
  },
}

phase('Bedøm')
const linser = [
  { id: 'krop', blik: 'Du er animator på kampspil. Se på vægt, optræk, hofter, fødder og fald.' },
  { id: 'rum', blik: 'Du er banedesigner. Se på, om inventaret inviterer til at blive brugt, og om rummet svarer igen.' },
  { id: 'spiller', blik: 'Du er en utålmodig spiller, der har set alt før. Se på gentagelser, døde sekunder og uklare træf.' },
]
const panel = (await pipeline(linser, l =>
  agent(`${FAELLES} ${l.blik} Du har ikke lavet spillet og må ikke læse kode eller tidligere bedømmelser.
Åbn alle ark i loop/bedst/ og loop/maaling.json. loop/anker/ er fasens første build og er pr. definition 40 på alle akser.
${RAMME}
Giv point 0-100 på hver akse. 80 betyder "ville ikke skille sig negativt ud i et købt spil". Uden bevis i et bestemt ark eller tal gives højst 60.
Nævn højst fire problemer, de værste først, hver med filnavn og billednummer eller måltal som bevis.`,
  { label: `panel ${l.id}`, schema: KRITIK }))).filter(Boolean)
if (panel.length < 2) return { status: 'AFBRUDT', grund: 'panelet svarede ikke' }

const median = xs => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const akser = Object.fromEntries(AKSER.map(a => [a, median(panel.map(p => p.akser[a]))]))
const svagest = [...AKSER].sort((a, b) => akser[a] - akser[b])
// Det samme problem set af flere vejer tungere end et, kun én har set: alvor plus én for hver ekstra paneldeltager.
const alle = panel.flatMap((p, hvem) => p.problemer.map(o => ({ ...o, hvem })))
const samlet = await agent(`Her er ${alle.length} problemer fra ${panel.length} bedømmere af det samme kampspil. Saml dem, der handler om præcis samme fejl i spillet, så én rettelse ville løse dem alle. Samme akse eller samme scenarie er ikke nok; er du i tvivl, så hold dem adskilt. Bedøm dem ikke, og læs ingen filer. Hvert nummer skal stå i netop én gruppe.${gengangere.length ? `
Returnér også i gengangere numrene på de problemer, der handler om et af disse, og lad listen være tom, hvis ingen gør:\n- ${gengangere.join('\n- ')}` : ''}
${alle.map((o, i) => `${i}: [${o.akse}] ${o.problem}`).join('\n')}`,
  { label: 'saml ens problemer', model: 'sonnet', schema: { type: 'object', required: ['grupper'], properties: { gengangere: { type: 'array', items: { type: 'integer', minimum: 0, maximum: alle.length - 1 } }, grupper: { type: 'array', items: { type: 'array', items: { type: 'integer', minimum: 0, maximum: alle.length - 1 } } } } } })
const igen = new Set(gengangere.length ? (samlet && samlet.gengangere) || [] : [])
const set = new Set()
const grupper = [...((samlet && samlet.grupper) || []), ...alle.map((_, i) => [i])]
  .map(g => g.filter(i => alle[i] && !set.has(i) && set.add(i))).filter(g => g.length)
const opgaver = grupper.map(g => {
  const os = g.map(i => alle[i]).sort((a, b) => b.alvor - a.alvor || svagest.indexOf(a.akse) - svagest.indexOf(b.akse))
  const antal = new Set(os.map(o => o.hvem)).size
  return { ...os[0], antal, vaegt: os[0].alvor + antal - 1 + (g.some(i => igen.has(i)) ? tillaeg : 0), bevis: os.map(o => o.bevis).join(' | '), ogsaa: os.slice(1).map(o => o.problem) }
})
  .sort((a, b) => b.vaegt - a.vaegt || svagest.indexOf(a.akse) - svagest.indexOf(b.akse))
  .slice(0, spring ? 1 : 2)
log(`Panel: ${AKSER.map(a => `${a} ${akser[a]}`).join(', ')}`)

phase('Ret')
const fb = await agent(`${FAELLES} ${TEKNIK} Opret grenen runde-${runde} fra bedst. Er der åbne punkter ("- [ ]") i loop/FEEDBACK.md, så løs dem: de er Frederiks og vejer tungere end alt andet. Sæt ikke kryds endnu. Kør testene, og commit. Returnér, hvor mange punkter du løste; 0, hvis der ingen var.`,
  { label: 'Frederiks feedback', schema: { type: 'object', required: ['loest'], properties: { loest: { type: 'integer' } } } })
const hansRunde = Boolean(fb && fb.loest > 0) // hans ønsker prøves alene og kan ikke stemmes ned
for (const [i, o] of (hansRunde ? [] : opgaver).entries()) {
  await agent(`${FAELLES} ${TEKNIK} Arbejd på grenen runde-${runde}. Løs dette problem og kun dette:
[${o.akse}, alvor ${o.alvor}, set af ${o.antal} af ${panel.length}] ${o.problem}${o.ogsaa.length ? `\nDe andre beskrev det sådan: ${o.ogsaa.join(' / ')}` : ''}
Bevis: ${o.bevis}
${spring ? 'De seneste runder gav intet. Justér ikke tal. Vælg en grundlæggende anden løsning, og læs loop/PROEVET.md for det, der allerede har fejlet.' : 'Prøv tal i data/ før kode. Læs loop/PROEVET.md, og gentag ikke noget, der har fejlet.'}
Kig selv på arkene før og efter (optag kun de scenarier, du har brug for, til loop/kandidat/). Svæk ingen test, og ret intet, du ikke er blevet bedt om. Kør testene, og commit med det mål, du forventer at flytte.`,
  { label: `ret ${i + 1}: ${o.akse}` })
}

phase('Afprøv')
const x = runde % 2 === 0 ? 'kandidat' : 'bedst'
const y = x === 'kandidat' ? 'bedst' : 'kandidat'
const proeve = await agent(`${FAELLES} ${TEKNIK} Ret intet i spillet. På grenen runde-${runde}: kør alle tests og testbotten, skriv loop/maaling-kandidat.json, tøm loop/kandidat/, og optag hele loopets sæt med tools/optag loop/kandidat loop. Er tests røde, så kør de røde én gang til alene på en rolig maskine; fejler de igen, er tests false.
Læg derefter blinde kopier: loop/ab/X/ = ${x}, loop/ab/Y/ = ${y}. Kopiér kun PNG-arkene (ikke maal.json). Ens filnavne, ingen spor af, hvad der er hvad. Sammenlign til sidst arkene parvis med et lille Python-script, og returnér i forskellige navnene på dem, hvor mindst 0,5 % af billedpunkterne afviger mere end 24 i en farve.`,
  { label: 'afprøv', schema: { type: 'object', required: ['tests', 'fejl', 'forskellige'], properties: { tests: { type: 'boolean' }, forskellige: { type: 'array', items: { type: 'string' } }, fejl: { type: 'array', items: { type: 'string' } } } } })

let for_ = 0, imod = 0, grunde = []
if (proeve && proeve.tests) {
  phase('Blind A/B')
  const stemmer = (await pipeline([1, 2, 3], n =>
    agent(`Sammenlign to udgaver af det samme kampspil: loop/ab/X/ og loop/ab/Y/. Åbn kun de to mapper. Læs ikke git, kode eller andre filer.
${proeve.forskellige.length ? `Disse ark er tydeligt forskellige; åbn hvert af dem i begge mapper, og læg dem side om side: ${proeve.forskellige.join(', ')}. Resten er næsten ens.` : 'Arkene er næsten ens.'}
Hvilken vil du helst spille? Se på vægt, klarhed og hvor levende rummet er. Vælg "ens", hvis du ikke kan pege på en forskel.`,
    { label: `dommer ${n}`, model: 'sonnet', schema: { type: 'object', required: ['valg', 'grund'], properties: { valg: { type: 'string', enum: ['X', 'Y', 'ens'] }, grund: { type: 'string' } } } }))).filter(Boolean)
  const kandidat = x === 'kandidat' ? 'X' : 'Y'
  for_ = stemmer.filter(s => s.valg === kandidat).length
  imod = stemmer.filter(s => s.valg !== kandidat && s.valg !== 'ens').length
  grunde = stemmer.map(s => `(det nye var ${kandidat}, han valgte ${s.valg}) ${s.grund}`)
}
const beholdt = Boolean(proeve && proeve.tests) && (for_ >= 2 || hansRunde)

phase('Afgør')
const linje = JSON.stringify({ fase, runde, tests: true, beholdt, spring, ab: [for_, imod], akser })
await agent(`${FAELLES} ${TEKNIK} Afgørelsen er truffet: ${beholdt ? 'BEHOLD' : 'RUL TILBAGE'}. Omgør den ikke.
${beholdt
    ? `Flet runde-${runde} ind i bedst. Flyt loop/kandidat/ til loop/bedst/ og loop/maaling-kandidat.json til loop/maaling.json. Sæt kryds ved løste punkter i loop/FEEDBACK.md. Opdatér Frederiks udgave: git -C spilbar checkout --detach bedst, og importér spilbar/loesoere/game (kør Godot-filen i tools/godot med --headless --path spilbar/loesoere/game --import).`
    : `Slet grenen runde-${runde} og loop/kandidat/. Skriv i loop/PROEVET.md, hvad der blev prøvet, og hvorfor det tabte: ${JSON.stringify(proeve ? proeve.fejl : ['afprøvningen svarede ikke'])}.${grunde.length ? ` Dommernes grunde: ${JSON.stringify(grunde)} Skriv kort, hvilken af ændringerne der tabte og på hvad, og hvad ved den dommerne kunne lide.` : ''} Lad feedbackpunkter stå åbne.`}
Gå til grenen bedst, føj præcis denne linje til loop/scores.jsonl: ${linje}
Commit på bedst, og bliv stående på den gren med et rent arbejdstræ.`, { model: 'sonnet', label: beholdt ? 'behold' : 'rul tilbage' })

return { status: beholdt ? 'BEHOLDT' : 'RULLET TILBAGE', runde, akser, ab: `${for_} for, ${imod} imod`, opgaver: hansRunde ? ['Frederiks feedback'] : opgaver.map(o => `(${o.antal} af ${panel.length}) ${o.problem}`) }
