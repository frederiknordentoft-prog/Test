# Status

Kapitel 1, side 1–4, og kapitel 2, Den dybe skov, side 5–8. Kapitel 3 (side 9–12), finalen og Den frie side er ikke begyndt.

## Afprøvet på pc
| Hvad | Resultat |
|---|---|
| Enhedstests | 384 af 384 |
| Tegning → væsen | 47 golden-tegninger: alle kan bevæge sig, mindst 95 % læses som ment. Samme tegning giver samme væsen, bit for bit |
| Løsninger | Side 2–4 løses hver af mindst 3 kropstyper i almindeligt blæk; intet blæk lukker mere end 10 af 12 igennem. Se `tests/solutions-matrix.md` |
| Løsninger, skoven | Mindst 3 kropstyper på hver side; intet blæk lukker mere end 10 af 12 igennem, og grafit højst 60 % på side 5 og 6. Se `tests/forest/` |
| Gamle bøger | En bog med fire løste sider åbner ved kanten til skoven, med alle væsner og en ny blyant |
| Spil igennem | Bygget udgave i Chromium: tom bog → navn → tegning → farve → genstart → feltbog → side 2. Ingen fejl |
| Side 1–8 | Hver løst i det rigtige spil af en bot |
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
- Skoven er kun spillet af botter og på billeder.
- **Skoven er tungere:** 420–475.000 trekanter pr. side mod 160–280.000 i kapitel 1. Hakker spillet, er det først her.

## Kendte svagheder
- Spillet er lavet til iPad. På en liggende telefon kan det spilles, men værktøjet fylder meget om arket. Stående kan det ikke spilles.
- Side 3 kræver en lav krop: kun 5 af 47 første tegninger kommer igennem. Det er meningen, at man tegner om, men her er risikoen for at gå i stå størst.
- Rigningen tager typisk ca. 60 ms, værst 110–180 ms på en langsom servercore. Planens måling med 4× bremse er ikke lavet.
- Væsnet kan dække Viskeren ved målet på side 4.
- Side 7 løses næsten kun med rav eller vinger. Side 8 er den letteste: at gå stille er nok.
- Den sovendes ånd er tydelig i gråt, men svag, når farven er kommet.
- Et væsen, der begynder at klatre, har et øjeblik en meget tynd halerod.

## Karakterer
Planen kræver mindst 8 på alle otte punkter fra en frisk bedømmer, der kun ser billederne. Seneste bedømmelse, med skoven:

| Punkt | Karakter |
|---|---|
| Ligner et udgivet spil | 8 |
| Væsnet hører til i verdenen | 7 |
| Øjet ved, hvor det skal se hen | 8 |
| Farver og lys er bevidste | 8,5 |
| Tegningen er smukkere end på papiret | 8 |
| Intet er barnligt | 9 |
| Dybde og atmosfære | 8,5 |
| Tekst og UI | 8,5 |

7-tallet skyldtes slangen, der gik i stykker ved stammen, og en skygge tværs over ansigtet ved vægge. Begge dele er rettet, men karakteren er ikke givet igen.
