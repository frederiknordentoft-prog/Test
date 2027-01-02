# Status

Kapitel 1, side 1–4, kapitel 2, Den dybe skov, side 5–8, og kapitel 3, Natten, side 9–12. Side 13 er finalen og bagefter den frie side. Den er bygget, men aldrig spillet på en iPad.

## Afprøvet på pc
| Hvad | Resultat |
|---|---|
| Enhedstests | 604 af 604 |
| Tegning → væsen | 47 golden-tegninger: alle kan bevæge sig, mindst 95 % læses som ment. Samme tegning giver samme væsen, bit for bit |
| Løsninger | Side 2–4 løses hver af mindst 3 kropstyper i almindeligt blæk; intet blæk lukker mere end 10 af 12 igennem. Se `tests/solutions-matrix.md` |
| Løsninger, skoven | Mindst 3 kropstyper på hver side; intet blæk lukker mere end 10 af 12 igennem, og grafit højst 60 % på side 5 og 6. Se `tests/forest/` |
| Løsninger, natten | Af de tolv kropstyper kommer 9–12 igennem side 9 i hvert blæk undtagen ren glød (6). Side 10 kan ikke løses med ét blæk: 8 af 12 klarer den med grafit og lidt glød, resten må være to. Side 11: 2–6 af 12 pr. blæk. Side 12: alle 47 tegninger kommer hjem, også uden lemmer. Se `tests/night/` |
| Jagten | 1.692 berøringer af hånden: ingen falder, ingen sidder fast, og hovedet bliver aldrig taget |
| Gamle bøger | En bog med fire løste sider åbner ved kanten til skoven, en med otte ved natten, med alle væsner og det nye blæk |
| Spil igennem | Bygget udgave i Chromium: tom bog → navn → tegning → farve → genstart → feltbog → side 2. Ingen fejl |
| Side 1–12 | Hver løst i det rigtige spil af en bot |
| Finalen | Spillet i det rigtige spil med 0, 1, 3, 12, 25 og 80 tidligere væsner, til bagsiden og ind på den frie side: `tools/e2e-finale.mjs` (`many` kun i hånden, ca. to minutter) |
| Finalen afbrudt | Lukket, før der er tegnet på ansigtet: siden begynder forfra. Lukket midt i tegningen: den åbner oppe på hånden med arket og stregerne. Lukket, før opvågningen er set til ende: den vågner igen, og så slutter bogen |
| Side 1–12 efter finalen | 24 billeder, før og efter farven: side 1–8 er punkt for punkt ens med version 6. På side 9–12 er kun de lukkede øjne anderledes: før lå der et lysglimt oven på låget |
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
- Skoven, natten og finalen er kun spillet af botter og på billeder.
- **Skoven er tungere:** 420–475.000 trekanter pr. side mod 160–280.000 i kapitel 1. Hakker spillet, er det først her. Natten ligger på 160–190.000. Side 13 tegner ca. 290.000, når hele landet ses med 80 væsner, heraf godt 200.000 til selve landet.
- Lydene fylder 71, 91 og 102 MB i hukommelsen i kapitel 1, 2 og 3, og 105–110 MB på side 13.

## Kendte svagheder
- Spillet er lavet til iPad. På en liggende telefon kan det spilles, men værktøjet fylder meget om arket. Stående kan det ikke spilles.
- Side 3 kræver en lav krop: kun 5 af 47 første tegninger kommer igennem. Det er meningen, at man tegner om, men her er risikoen for at gå i stå størst.
- Rigningen tager typisk ca. 60 ms, værst 110–180 ms på en langsom servercore. Planens måling med 4× bremse er ikke lavet.
- Væsnet kan dække Viskeren ved målet på side 4.
- Side 7 løses næsten kun med rav eller vinger. Side 8 er den letteste: at gå stille er nok.
- Den sovendes ånd er tydelig i gråt, men svag, når farven er kommet.
- Side 9 er tilgivende: de fleste første tegninger kommer over sammen med ildfluerne.
- Side 10 er den sværeste. Sidder man fast, viser et lille lys hvorfor, men ingen har prøvet, om et barn forstår det.
- Side 11 kan en slange løse i alle blæk.
- Bolde og klatter har ingen lemmer at miste på side 12. De får kun et gnid.
- Et væsen, der begynder at klatre, har et øjeblik en meget tynd halerod.
- Med over 40 væsner er de små i baggrunden stadig på vej, når trappen kan bruges.
- Med 80 væsner står de tæt på den frie side, mest på engen før Viskeren. Alle kan rammes med en finger.
- De 80 tager ca. 9 ms script pr. billede på en delt servercore, når alle kommer på én gang. Det er sidens tungeste øjeblik.
- Blyanten kan dække et lille væsen nederst til venstre.
- Om morgenen står solen bag Viskerens hoved lige til højre for det. Et tryk der åbner ansigtet.
- Det gemte billede fylder 10–12 MB.
- På en telefon er teksten på bagsiden lille.

## Karakterer
Planen kræver mindst 8 på alle otte punkter fra en frisk bedømmer, der kun ser billederne. Seneste bedømmelse, med natten, men uden finalen:

| Punkt | Karakter |
|---|---|
| Ligner et udgivet spil | 8 |
| Væsnet hører til i verdenen | 7 |
| Øjet ved, hvor det skal se hen | 8 |
| Farver og lys er bevidste | 9 |
| Tegningen er smukkere end på papiret | 8 |
| Intet er barnligt | 9 |
| Dybde og atmosfære | 9 |
| Tekst og UI | 9 |

Finalen har kun fået karakterer af den udvikler, der rettede den til sidst, set på billeder og uden lyd: stilheden 8, alle der kommer 8, øjnene 9, hele landet 8–9, den frie side 7–8, bagsiden 9.

7-tallet skyldtes, at væsnet blev skåret over i luften, når det faldt på side 9. Det er rettet, men karakteren er ikke givet igen.
