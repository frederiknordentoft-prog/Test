# Dagmars verden

Et spil til iPad: du tegner et væsen på ternet papir, det vågner og går ud i en verden uden farve. Tretten sider: Kysten til Blæsten (1–4), Den dybe skov (5–8), Natten (9–12) og Det hvide (13), der er finalen og bagefter den frie side.
Dansk, uden net, uden konto, uden indsamling af data. Alt gemmes kun på enheden.

## Læg den på iPad'en
1. Åbn `https://frederiknordentoft-prog.github.io/Test/dagmars-verden/` i Safari.
2. Del-knappen → **Føj til hjemmeskærm** → Tilføj.
3. Åbn den én gang fra hjemmeskærmen, mens der er net. Derefter virker den uden.

Tegn først, når den er åbnet fra hjemmeskærmen: iPadOS kan give app og Safari hver sit lager. Nederst til venstre på bordet står versionen. Er en nyere hentet, står det der, og et tryk på linjen skifter til den. Ellers slår den igennem ved næste start.

- **Indstillinger, eksport og import:** hold på bogen på bordet i 2 sekunder.
- **Måling:** åbn adressen med `?diag=1` i Safari, tryk "Mål i 60 sekunder", spil videre, tryk "Kopiér".

## Udvikling
```
npm install
npm run dev            # localhost; lab.html har prøvescener
npm run verify         # typer, lint, enhedstests, spil igennem i den byggede udgave
npm run test:offline   # ét besøg, derefter uden net, derefter ny version
npm run shots          # skærmbilleder fra tom bog
node tools/scenes.mjs gale ud-mappe 2
node tools/webkit.mjs play ud-mappe --mode dist   # kræver webkit2gtk-driver og xvfb
```
`DESIGN.md`: opbygning. `DECISIONS.md`: valg. `STATUS.md`: hvad der virker, og hvad der ikke er prøvet.

**Repoet er offentligt.** Rigtige tegninger (`fixtures/real/`, `*.dagmar.json`) og `PLAYTEST.md` er i `.gitignore` og skal blive der.

Skrifter: Alegreya og Alegreya Sans (SIL Open Font License). Alt andet, også lyden, er lavet af koden.
