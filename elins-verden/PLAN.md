# Elins Verden – plan

Et iPad-spil til en 5-årig, der skal i skole til sommer. Samme fundament som Agnes Verden (Canvas 2D, offline, føjes til hjemmeskærmen), men sværere, større og med et kreativt univers.

## Idéen i én sætning
Løs opgaver i **Eventyrlandet**, få nye venner, og leg med dem i **Legelandet**, hvor Elin selv bestemmer alt.

```
Eventyrlandet (10 steder, 30 spil) ──► vælg 1 af 3 gaver ──► ny figur + klistermærker
        ▲                                                  │
        │  "Hvem mangler du?" (samlebogen)                 ▼
        └────────────────────────────── Legelandet: 5 miljøer, papir, ponysalon, rapscene
```

## Hvad forskningen siger, og hvad det gør ved spillet
| Fund | Konsekvens |
|---|---|
| Lydlege i børnehaven giver bedre læsning senere (Lundberg, Frost & Petersen 1988, 235 børn, Bornholm) | Rim, forlyd og bogstaver har hver deres spil. Alt siges højt |
| Fire korte omgange med et *lineært* talbræt løftede talforståelsen; et rundt bræt og et farvebræt gjorde ikke (Siegler & Ramani) | Hoppestien er en lige række med tal, og der tælles videre fra feltet, man står på |
| Mønsterforståelse før skolestart hænger sammen med matematik flere år senere (Rittle-Johnson, Fyfe). Det er mest korrelation, ikke bevist årsag | Ét rent mønsterspil. De to andre i skrinet er sortering og spejling |
| Skolerne nævner selv: lytte, forstå en fælles besked, vente på tur, være en god kammerat | Superheltene (besked i flere led), tur-tagning på Hoppestien, Venneskoven |
| En *lovet* belønning for noget, barnet i forvejen elsker, dræber lysten (Lepper, Greene & Nisbett 1973) | Gaver kommer kun efter opgaver. Der gives **aldrig** noget for at tegne, lege eller rappe |
| Gode læringsapps er aktive, uforstyrrede, meningsfulde og sociale (Hirsh-Pasek 2015) | Ingen pynt, der forstyrrer en opgave. Rap og film er lavet til at vise frem |

## Eventyrlandet
**Kortet:** tæt og fyldt, så der er noget at gå på opdagelse i. Et ryddet kort med guldkant under stederne (version 2.3) blev prøvet og valgt fra, fordi Elin bedre kunne lide det fyldte.

Hvert sted har tre spil. Dryp siger, hvad de hedder, og Elin vælger på et kort, der viser selve legen. En stjerne betyder "ikke prøvet endnu".

| Sted | Spil | Øver |
|---|---|---|
| Isslottet `rim` | Frys det, der rimer · Rimeren (sidste ord i et vers) · Isflagerne (vendespil) | Rim, lytte, huske |
| Bogstavdragen `lyd` | Giv dragen mad · Dragetrommen · Skattekisten | Forlyd, stavelser, stave korte ord |
| Tryllestaven `skriv` | Skriv ordet · Stjernebilleder · Ildfluens vej | Bogstaver, tal- og alfabetrækken, styre fingeren |
| Hoppestien `tal` | Kapløbet · Dryps butik · Vippen | Tælle videre, penge, lige meget |
| Killingerne `killing` | Gemmeleg · Killingebussen · Lige mange til alle | Plus, minus, tiere, dele |
| Smykkeskrinet `perler` | Perlekæden · Skattekammeret · Sommerfuglens vinger | Mønstre, sortere og finde regler, spejling |
| Enhjørningens skov `vej` | Pilevejen · Ud af stalden · Bækken | Planlægge, tænke træk frem, rette fejl |
| Superheltene `helt` | Giv holdet udstyr · Detektiven · Signalrummet | Høre en besked, udelukke, huske |
| Venneskoven `venner` | Hjælp en ven · Billedhistorien · Ansigtsspejlet | Følelser, en andens synsvinkel, fortælle |
| Puslebordet `pusle` | Puslespil (4-24 brikker) · Byg med former · Brikkerne er byttet om | Form, del og helhed, rumlig drejning, rækkefølge |

**Dybde:**
- Hvert spil har otte trin for sig selv og fem til ni slags opgaver, der kommer til og går ud, efterhånden som hun bliver bedre. Rækkerne `TYPER` øverst i hvert spil viser, hvilke der hører til hvilke trin.
- `opgave()` og `nyt()` i `src/store.ts` husker det senest brugte, så samme slags opgave eller ord ikke kommer igen med det samme, heller ikke dagen efter.
- De voksne kan se og flytte trinnet for hvert enkelt spil under tandhjulet.

**Dryps tur:** i de fleste spil svarer Dryp selv en gang imellem, og ofte forkert. Så er det Elin, der dømmer og retter ham. Den runde tæller aldrig som en fejl.

**Det, hun laver, er belønningen:** rimene bliver til isskulpturer, ordet til et skilt, perlerne til en kæde. Tingen flyver ind i Legelandet efter spillet. De to første gange og derefter hver anden er der også en ny ven i en gave med en skygge på mærket.

## Legelandet
- **Fem brede miljøer:** bondegård, prinsesseslot, island, feskov, superhelteby. Skub til siden for at se resten. Kulisserne er legetøj: ladeport, traktortur, vindebro, rutsjebane, svampetrommer, brandbil, telefonboks. Træk figurer og klistermærker ind, gør dem store, små, vendte. De lever: går, flyver i luften, svømmer i vand, hilser på hinanden, og en prinsesse kan ride på en pony. Dag, nat, sne, regnbue. En ven kan ønske sig noget i en tankeboble, og hver ny dag er der sket noget: et brev, en sovende gæst, en gave.
- **Lav en film:** optag stemme og bevægelser, og se det igen. Det træner fortælling.
- **Et nyt stykke papir:** Elins egen tegning klippes ud og bliver en levende figur.
- **Ponysalonen:** farver, manke, mønster, horn, vinger, pynt. Ponyen kommer med i flokken.
- **Rapscenen:** vælg beat, vælg ord og et rim, og Dryp rapper det. Så optager Elin sin egen, med billeder i takten som tekst, og hører sig selv som mus, kæmpe eller robot.
- **Samlebogen:** 42 figurer. Tryk på en skygge = "den vil jeg have", så viser spillet vej.
- **Ponyflokken:** ponyerne går på engen. Én gemmer sig, og Elin leder.

## Regler
0. Intet, Elin har lavet, forsvinder af sig selv: ufærdige tegninger og ponyer huskes, hjertemærkede ting slettes aldrig, og alt i salonen kan fortrydes.
1. Alt kan forstås uden at læse. Alt kan høres igen (tryk på Dryp).
2. Forkert giver en forklaring og et nyt forsøg, aldrig en fejllyd. Ros går på indsatsen.
3. Sværhedsgraden følger barnet; tre fejl gør det lettere igen.
4. Legelandet er åbent fra første sekund med Elin, Guli-bas, Dryp og en pony.
5. Ingen tid, liv, penge, reklamer eller net. Optagelser bliver på iPad'en.
6. Isprinsesserne er vores egne, ikke kopier af Disneys.
