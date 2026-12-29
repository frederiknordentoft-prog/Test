# Løsøre

Et slagsmål set fra oven, hvor alt i rummet kan bruges: kast stolen, riv brandslukkeren af væggen, vælt reolen.
Bygget i Godot 4.8. Planen står i `LOESOERE-BUILD-PLAN.md`, valgene undervejs i `DECISIONS.md`.

## Spil

Læg Godot 4.8 (Windows, Standard) i `tools\godot`, og dobbeltklik på `SPIL.bat`. Den starter altid den bedste udgave indtil nu.

Eller nemmere: læg kun `HENT-OG-SPIL.bat` på skrivebordet. Den henter selv Godot og den nyeste udgave fra GitHub, lægger det i
`%LOCALAPPDATA%\Loesoere` og starter spillet.

| | Tastatur og mus | Controller |
| --- | --- | --- |
| Gå | W A S D | venstre pind |
| Sigt | mus | højre pind; ved en hylde: jo længere ud, jo højere hylde |
| Slå. Hold: hårdere og hårdere, slip når ringen bliver orange (slukkeren sprøjter, og det med motor, flamme eller lunte kører, til du slipper) | venstre knap | X |
| Saml op, riv løs, vælt. Med noget i hånden: kast, og hold for at kaste hårdere | højre knap | B |
| Spark | E | Y |
| Sigt på hoved, arm eller ben | markøren på hans hoved, arm eller ben | RB = hovedet |
| Rul | mellemrum | A |
| Parér | Shift | LB |
| Nyt rum. Gælden bliver, hvor den er; er den betalt, er det en ny butik | R | Start |
| Flere modstandere: én, to, tre og så fire ad gangen. Er de alle ude, kommer lige så mange igen | N | op på krydset |
| Slowmotion til og fra | T | ned på krydset |
| **Til at prøve ting af:** fjenderne holder pause, men mærker alt; igen, og de går i gang | P | venstre på krydset |
| En dukke, der bare står der, rejser sig og bliver som ny; igen fjerner den | M | højre på krydset |
| Vis, hvor hvert slag ramte, hvor meget det tog, og hvor meget hver har tilbage | F1 | Back |

Du starter i Legerummet: en butik med 144 ting af 139 slags, omkring 400 varer på hylder og borde, glas, skilte og en gæld, der bliver mindre, hver
gang noget går i stykker. Rammer en ting nogen, tæller den dobbelt, og smadrer du videre inden for 3 sekunder, bliver det til en kombo
(x2 op til x5). Ting kommer igen efter fire minutter, når du ikke ser derhen, og så er de det halve værd; varerne er væk, til du trykker
R. Er gælden betalt, får du en kvittering, og R giver en ny butik med en ny gæld.

Modstanderne er robotter. Rammer du en arm eller et ben hårdt nok, brækker det: han taber det, han har, slår med den anden arm eller
halter. Er slaget voldsomt nok, eller får et brækket lem et hårdt slag til, ryger det helt af, og hovedet kan også ryge af. Det, der
ligger på gulvet, kan samles op, slås med og kastes. Kastede ting brækker også: en hammer mod en arm tager to kast, eller ét, der er
ladet helt op. Hovedet er det værste sted at blive ramt, og bløde ting gør næsten ingenting. De voldsomste våben er kløveøkse, kødøkse, slagkugle
på kæde, motorsav og vinkelsliber (14 sekunder på en tank), en katana, der går igennem alle foran dig og en hel hylde, en buskrydder, der tager
benene, en ukrudtsbrænder, der sætter ild til robotter, pap, stof og træ, et fyrværkeribatteri, du kan pege med, fem gasflasker, der hvisler,
flyver, springer og tænder hinanden, og en plæneklipper, du skubber af sted. De smadrer også hylder, glas og varer, og det hele går fra gælden.

Der er også skydevåben: en pistol ved kassen og en på kontorbordet (8 skud), et haglgevær på væggen i byggemarkedet (5) og en sømpistol
på hylden dér (60, hold venstre nede). En tynd streg viser, hvor skuddet ender; er den grå, står der noget i vejen. Er den tom, er den til
at slå med og kaste. Tager vagten en pistol, sigter han med en rød streg, før han skyder: gå til siden, rul eller parér, når den bliver tyk.

Spilleren har ingen livmåler: han mister farven slag for slag og hænger forpustet, når han næsten ikke kan mere. Får han fred i
fem sekunder, kommer han sig.

## Kommandoer

Kør dem i denne mappe. De er skrevet til Linux eller Git Bash.

| Kommando | Gør |
| --- | --- |
| `tools/test` | alle tests, delt på fire processer |
| `tools/spilmaal [fil] [minutter] [--rum legerum]` | tre bots spiller i 5 minutter; tallene lander i `loop/maaling.json` |
| `tools/optag <mappe> [navn ...]` | billedark af hver bevægelse; `tools/optag <mappe> loop` tager loopets faste sæt |
| `tools/maal` | fodglid, retning og ryk for hver bevægelse |
| `tools/g vindue --fixed-fps 60 res://tests/playthrough.tscn -- --ud <mappe>` | hele forløbet med rigtige tastetryk |
| `tools/g res://tests/god_nok.tscn` | er fasen god nok? |

## Mapper

- `game/` er selve Godot-projektet. `data/` har tal for ting og slag, `scripts/traits/` har én fil pr. egenskab.
- `loop/` har målinger, karakterer og feedback. `FEEDBACK.md` er din; punkter dér går forud for alt andet.
- `THIRD_PARTY.md` har kilde og licens for alt, vi ikke selv har lavet.
