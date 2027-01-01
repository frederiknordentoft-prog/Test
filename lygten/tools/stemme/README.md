# Højtlæsningen

**Stemme:** "Nic" fra CoRal Røst-v3 (`CoRal-project/roest-v3-chatterbox-500m`, Alexandra Instituttet), kørt lokalt på CPU. Kontrolleret med `CoRal-project/roest-v3-wav2vec2-315m` (og Whisper-udgaven af samme model ved tvivl) og DNSMOS. Ingen tekst sendes ud af maskinen.

**Licens:** OpenRAIL (AI Pubs Open RAIL-M med danske tillæg). Man må bruge og udgive lyden, også kommercielt; Alexandra Instituttet gør ikke krav på den (§5). Der er intet krav om kreditering af selve lyden, men brugsforbuddene i bilag A gælder også den: bl.a. ingen vildledning og ingen efterligning af rigtige personer uden samtykke. Skriv derfor gerne i appen, at stemmen er syntetisk: "Oplæst af en syntetisk stemme (CoRal Røst-v3, Alexandra Instituttet)". Deler man selve modellen, skal licensen følge med (§6). Lyden har Chatterbox' uhørlige vandmærke (Perth).

**Kør igen** (Python i `/opt/tv2-tts`: torch 2.6 cpu, chatterbox-tts 0.1.7, librosa, pyloudnorm; `speechmos` og `onnxruntime` via `PYTHONPATH`; mellemfiler i `$STEMME_ARB`). Alt er genoptageligt: færdige forsøg springes over.

```sh
P=/opt/tv2-tts/bin/python
$P lav.py linjer 0-1                                                # to forsøg pr. linje
$P maal.py                                                          # lyt og mål
$P vaelg.py mangler 2-4 > m.json; $P lav.py job m.json; $P maal.py  # nye forsøg, hvor ordene ikke blev hørt rigtigt (gentag)
$P saml.py job 1-7-1 0-4 > m.json; $P lav.py job m.json; $P saml.py saml; $P maal.py   # linjer med flere sætninger, der drillede
$P dommer.py 3                                                      # anden mening (Røst-v3 Whisper) på det, den første genkender tvivler om
$P vaelg.py skriv                                                   # public/stemme/*.m4a og data/stemme.json, kun hele sider
$P tjek.py                                                          # slutkontrol af de færdige filer
node pak.mjs                                                        # én fil pr. historie: public/stemme/<n>.bin (pak.mjs ud: enkeltklippene tilbage)
```

Rettes en linje i `data/historier`, så slet dens wav'er i `$STEMME_ARB/raa` og dens poster i `maal.json`, og kør igen. Nic taler hurtigt; `straek` i `lav.py` giver fortælletempoet (ca. 2,8 ord/s). Linjer, der driller, kan hjælpes med en anden stavemåde (`stavet.json`) eller en fortsættelse, der klippes væk (`hale.py`). Enkeltord (`ord.py`) er forberedt, men ikke indtalt: appen bruger iPad'ens stemme til dem.
