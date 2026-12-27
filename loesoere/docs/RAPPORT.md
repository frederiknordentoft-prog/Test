# Løsøre: rapport for fase 1 (runde 25 til 40)

**Loopet stoppede med `STOP_LOFT`:** alle 40 runder er brugt. Legerummet er bygget med alle 125 ting, men nåede ikke kravet (80 på hver akse og 85 i snit, to paneler i træk). Fase 2 (den færdige bane) er ikke begyndt. Rapporten for fase 0 kan læses med `git show cabf4e5:./docs/RAPPORT.md`.

| Akse | Runde 25 (anker) | Runde 26 | Runde 33 | Runde 40 | Krav |
| --- | --- | --- | --- | --- | --- |
| Kontrol | 40 | 70 | 77 | 79 | 80 |
| Vægt | 40 | 74 | 79 | 77 | 80 |
| Animation | 40 | 67 | 74 | **74** | 80 |
| Rummet | 40 | 74 | 82 | 82 | 80 |
| Variation | 40 | 74 | 81 | 82 | 80 |
| Læsbarhed | 40 | 67 | 75 | 78 | 80 |
| **Snit** | 40,0 | 71,0 | 78,0 | 78,7 | 85 |

Panelet giver point, før rundens rettelser laves. Rettelserne fra runde 40 vandt blindtesten 3-0, men har ikke fået point. Siden runde 29 har snittet ligget mellem 75 og 80 uden at stige sikkert.

**Er tingene bedre end næverne?** Sekunder pr. modstander, gennemsnit af 10 spil à 10 minutter pr. bot:

| Bot | Runde 25 | Nu |
| --- | --- | --- |
| Tager det nærmeste | 14,2 | 8,9 |
| Kun næver | 9,6 | 9,6 |
| Bruger tingene bedst | 4,2 | 3,4 |

En del af fremgangen kan skyldes, at den næste modstander nu kommer efter 0,6 s, ikke 1 s.

## Hvad flyttede mest
- **Runde 27 og 28:** kæmperne holder en arms længde imellem sig og har fået omrids.
- **Runde 33:** midten af rummet er møbleret, og den, der falder, river tingene med sig.
- **Runde 35 og 37:** den første af hver slags ting gør ekstra skade, og tunge ting kan mærkes på begge kæmpere.

## Prøvet uden held
- Runde 26: løft fra knæene. Han kom til at stå mere oprejst, og tingene så lettere ud.
- Runde 34: splinter, dun og jord i stedet for blå dråber. Man så dårligere, hvor slaget landede.
- Runde 36 og 38: nye kast med en mand. Begge tabte 1-2, og kastet mangler stadig løft og kontakt.

## Svageste sted
**Animation (74).** Arme springer op til 42-56 grader på et enkelt billede, og kastet med en mand mangler vægt. Udfaldet følger heller ikke altid vægten: en tallerken kan slå en vagt omkuld, mens et bildæk kun får modstanderen til at vakle.

## Forbehold
- Panelet er AI, der ser stillbilleder og måltal, ikke spillet i bevægelse. Samme uændrede spil fik 71 og 61 i to runder i træk (26 og 27), så små udsving siger intet.
- Den bedste bot blev slået ud én gang i 10 spil. Spillet kan være for let for den, der kender det.
- I blindtesten i runde 40 så dommerne mere liv i den gamle reol, der tømtes helt. Den nye svarer dér, hvor den rammes.
- Spærres døren i 2 s, dukker den næste modstander op 0,7 m ved siden af den, ikke ud af åbningen. Han kan stå inde i en stor ting et øjeblik.
- Windows, `SPIL.bat`, 60 billeder i sekundet på et rigtigt grafikkort og en rigtig controller er ikke prøvet.
- Motoren er sjældent gået ned under test, også i slutkontrollen. Årsagen er ukendt (`DECISIONS.md`).
