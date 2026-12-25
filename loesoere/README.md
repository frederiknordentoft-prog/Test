# Løsøre

Et slagsmål set fra oven, hvor alt i rummet kan bruges: kast stolen, riv brandslukkeren af væggen, vælt reolen.
Bygget i Godot 4.8. Planen står i `LOESOERE-BUILD-PLAN.md`, valgene undervejs i `DECISIONS.md`.

## Spil

Læg Godot 4.8 (Windows, Standard) i `tools\godot`, og dobbeltklik på `SPIL.bat`. Den starter altid den bedste udgave indtil nu.

| | Tastatur og mus | Controller |
| --- | --- | --- |
| Gå | W A S D | venstre pind |
| Sigt | mus | højre pind |
| Slå. Hold: hårdere og hårdere, slip når ringen bliver orange (slukkeren sprøjter) | venstre knap | X |
| Saml op, riv løs, vælt. Med noget i hånden: kast, og hold for at kaste hårdere | højre knap | B |
| Spark | E | Y |
| Sigt på hoved eller ben | markøren på hans hoved eller ben | RB = hovedet |
| Rul | mellemrum | A |
| Parér | Shift | LB |
| Forfra | R | Start |

## Kommandoer

Kør dem i denne mappe. De er skrevet til Linux eller Git Bash.

| Kommando | Gør |
| --- | --- |
| `tools/test` | alle tests, delt på fire processer |
| `tools/spilmaal` | tre bots spiller i 5 minutter; tallene lander i `loop/maaling.json` |
| `tools/optag <mappe> [navn ...]` | billedark af hver bevægelse |
| `tools/maal` | fodglid, retning og ryk for hver bevægelse |
| `tools/g vindue --fixed-fps 60 res://tests/playthrough.tscn -- --ud <mappe>` | hele forløbet med rigtige tastetryk |
| `tools/g res://tests/god_nok.tscn` | er fasen god nok? |

## Mapper

- `game/` er selve Godot-projektet. `data/` har tal for ting og slag, `scripts/traits/` har én fil pr. egenskab.
- `loop/` har målinger, karakterer og feedback. `FEEDBACK.md` er din; punkter dér går forud for alt andet.
- `THIRD_PARTY.md` har kilde og licens for alt, vi ikke selv har lavet.
