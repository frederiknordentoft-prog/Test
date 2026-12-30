# Status

Kørsel A: kapitel 1, side 1–4. Kørsel B (side 5–12, finalen, Den frie side) er ikke begyndt.

## Afprøvet på pc
| Hvad | Resultat |
|---|---|
| Enhedstests | 234 af 234 |
| Tegning → væsen | 47 golden-tegninger: alle kan bevæge sig, mindst 95 % læses som ment. Samme tegning giver samme væsen, bit for bit |
| Løsninger | Side 2–4 løses hver af mindst 3 kropstyper i almindeligt blæk; intet blæk lukker mere end 10 af 12 igennem. Se `tests/solutions-matrix.md` |
| Spil igennem | Bygget udgave i Chromium: tom bog → navn → tegning → farve → genstart → feltbog → side 2. Ingen fejl |
| Side 1–4 | Hver løst i det rigtige spil af en bot |
| Kold start | `npm run test:launch`: telefon og tablet, stående og liggende, uden testkroge: bordet er oplyst, og stående beder spillet om at blive vendt |
| Uden net | Ét besøg gemmer alle filer; derefter tegning, opvågning og gang uden net. Ny version først ved næste start |
| WebKit | WebKitGTK: tegning, opvågning, gang, tabt grafikkontekst |
| Gemte billeder | `tools/kept.mjs`: samme forløb tegnet tæt og sparsomt giver samme billede |
| Gem | Afbrudt på 12 tidspunkter: kun et ufærdigt navn på omslaget går tabt |

## Kun på pc, aldrig på en iPad
- **60 fps er ikke bevist.** Her er kun softwaregrafik. Beregnet belastning ligger under, hvad en A14 kan. Tungest: når bogen åbnes og lukkes.
- Tegnefølelse med finger og Pencil, forsinkelse, håndflade.
- Installation, lydstart og kanter i den installerede app.
- **Ingen har hørt lyden.** Den er kun målt (niveau, spektrum, klip). Den er syntetisk; optagelser ville være bedre.
- Et barn har ikke spillet det.

## Kendte svagheder
- Spillet er lavet til iPad. På en liggende telefon kan det spilles, men værktøjet fylder meget om arket. Stående kan det ikke spilles.
- Side 3 kræver en lav krop: kun 5 af 47 første tegninger kommer igennem. Det er meningen, at man tegner om, men her er risikoen for at gå i stå størst.
- Rigningen tager typisk ca. 60 ms, værst 110–180 ms på en langsom servercore. Planens måling med 4× bremse er ikke lavet.
- Væsnet kan dække Viskeren ved målet på side 4.

## Gate A er ikke helt nået
Planen kræver mindst 8 på alle otte punkter fra en frisk bedømmer, der kun ser billederne. Seneste bedømmelse:

| Punkt | Karakter |
|---|---|
| Ligner et udgivet spil | 7,5 |
| Væsnet hører til i verdenen | 7 |
| Øjet ved, hvor det skal se hen | 7,5 |
| Farver og lys er bevidste | 8 |
| Tegningen er smukkere end på papiret | 7,5 |
| Intet er barnligt | 8,5 |
| Dybde og atmosfære | 7,5 |
| Tekst og UI | 8 |

Rettet efter bedømmelsen, men ikke bedømt igen: beboerne står nu på jorden, og alle væsner får sidens egne farver.
Trækker stadig ned: væsnet virker klistret på i den grå verden, rene stregvæsner får mindst ud af farven, og et væsen kan dække et andets ansigt.
