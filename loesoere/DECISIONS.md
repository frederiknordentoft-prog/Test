# Beslutninger

Én linje pr. valg: hvad og hvorfor.

## Miljø
- Projektet ligger i `loesoere/`, fordi repoet i forvejen rummer andre projekter. Alle stier i planen regnes herfra.
- Bygget på Linux uden grafikkort. Ark optages i et rigtigt vindue med softwaregrafik (lavapipe). 60 fps og `SPIL.bat` på Frederiks maskine er derfor ikke bevist her.
- Intet pushes til fjern-repo (planens afsnit 14).
- Arkenes kamera er spillets vinkel (52°, 14 m), men med smallere linse, så panelet kan se kroppen.

## Krop
- Egen `LimbIK` i stedet for `TwoBoneIK3D`: hænderne skal beregnes i samme tick som træffet, ikke i den tegnede positur.
- Fødder, der står, er låst til gulvet og flyttes i skridt. Kun sådan bliver fodglid 0 i målingen.
- Led i overkroppen drejer højst 42° pr. tick uden for et sving (rul: 55°). Det fjerner ryk ved skift mellem klip.
- Fra første kontakt til slip er det hænderne, der bestemmer: positur → arme (med loft over drejning) → tingen lægges i håndfladerne → anden hånd rettes til. Tingen har ingen egen bane. `greb_cm` i `tools/maal` viser største afstand.
- En fastgjort ting kan ikke flytte sig, så dér går kroppen til den: afstand, knæ og ryg indstilles hvert tick efter, hvor langt armene mangler. Ved løsrivning trækker kroppen først på strakte arme; armene bøjes to ticks senere.
- Ved samling op flytter tingen sig først, når hånden er der, dog senest efter 10 ticks, for grebet må højst tage 15. Rækker armene ikke, kommer tingen det sidste stykke.
- Tingen er hans (`HELD`) efter 12 ticks, men kroppen er 15 ticks om at rejse sig fra første kontakt: benene først, så ryggen, med tingen hængende i armene. Før skulle ned og op nås på 12 ticks, og så faldt hofterne 13 cm pr. tick; nu højst 7-8. Et slag eller et rul kan stadig afbryde løftet.
- I løb bremser han til 45 % fart, mens hånden er nede, og løber forbi tingen med den på sin stærke side; stående træder han også til siden for den. Tages den lige foran, går planten op gennem brystet.
- Hofterne kan tippe (`stoop`), ikke kun ryggen, og fingrene peger nedad langs armen på gulvet. Ellers manglede hånden 20 cm ned til potten. Tunge ting tages fra knæene med ret ryg, helt tæt på og med skuldrene drejet efter grebene.
- `round_grip` i `PropDef` (kun potteplanten): en rund ting gribes på den side, hånden kommer fra, ikke på den fjerne.
- Mellem to ticks tegnes tingen langs korden, mens armen drejer i en bue. Hænderne låses derfor igen, når billedet tegnes.
- Arkene viste tingen ét tick foran kroppen, op til 1 m i det hurtigste sving. Optageren tegner nu begge fra samme tick, så ark fra før denne rettelse overdriver afstanden.
- `one_light` bruger nøgleposen `one_quick` i stedet for `Sword_Attack`: det klip går ned på knæ, uanset hvilket udsnit af det tallene i `data/` vælger. Optrækket er 1 tick kortere og svinget 1 længere. `one_swing` (hårdt) går gennem det lettes optræk og videre: længere om, højere op og 9 cm dybere i hoften ved træffet.
- I et slag træder den forreste fod i optrækket derhen, hvor den skal stå, når slaget rammer; den bageste bliver og skubber fra, og de sidste 5 ticks flytter ingen fod sig. Før gik benene i stå midt i et skridt, når billedet frøs.
- I et spark står venstre fod fast fra første tick, også når kroppen føres op til 0,5 m frem, og højre fod skubber fra, til vægten er over den (4. tick). Kommer han løbende, sættes standfoden ned på 4 ticks, før den anden slipper. Før trådte standfoden frem, mens sparkebenet var løftet, og så svævede han.
- Sparkefoden standser på det, den møder (`foot_room` måler vejen med en kugle i træfhøjde), og følger det ud, når det flytter sig. `stand_m` 1,12 i `kick.tres` er afstanden til ham i træffet; rækkevidden er uændret, for en længere `reach_m` ville give træf i luften.
- En fod, der står, kommer aldrig under gulvet. Når kroppen bøjede sig, sank fødderne op til 28 cm ned og sprang op igen i næste skridt; det var benspringene på over 50°.
- Stolen holdes i siderne af ryglænet og bæres foran kroppen på næsten strakte arme med sæde og hjulkryds ud fra knæene. Før sad hænderne på sædets sider: så stak ryglænet ind mod ham, når hjulene skulle yderst, og stolen måtte vendes om kroppen midt i svinget med ryg og sæde på hver side af ham. Ingen stilling med det greb kunne give et rent sving, så grebet blev flyttet i stedet for tallene.
- Ting over 8 kg løftes med benene (knæ i stedet for ryg) og bæres med hele overkroppen: hofterne frem under tingen, ryggen væk fra den.
- Stangen holdes 8 cm nærmere enden, og hænderne er 25 cm længere fremme i træffet, så bagenden er fri af maven. Den rammer hans side på skrå i stedet for at pege gennem ham; derfor står angriberen længere væk (`reach_m` 1,9 → 2,1). Stængerne hænger 15 cm højere, ellers lænede han hovedet gennem dem, når de blev revet løs.
- `krop_cm` i `tools/maal` er, hvor dybt den holdte ting går ind i hoved, krop og ben (målt på figurens egen overflade), og i hvor mange ticks det er over 2 cm. Armene tæller ikke med.
- Reolen skubbes med sin egen nøglepose, `push_over`: ind på bøjede arme, ét ryk, der ikke rækker, så bagfoden langt tilbage og hele kroppen bag næsten strakte arme. Posen følger holdetiden (0,6 s, før 0,8), og reolen svarer: den vipper 1,8° i det første ryk, falder tilbage og går så 4,5° ud over sin fjerneste kant, hvor faldet tager over. Med kun de 1,8° til sidst stod den stadig død i et halvt sekund. Når den giver efter, følger hænderne den i 16 ticks, og han trækkes med, så langt armene mangler (`SHOVE` i stedet for et `wide_light`, der også slog med hænderne gennem reolen).
- Reolens greb sad byttet om og uden fingerretning; nu er det flade hænder mod forsiden, og de vendes om på den side, han skubber fra.
- Lange ting har deres eget slag mod en liggende (`clip_down` i angrebet, samme tider og stød): op over den stærke skulder, rundt og ned langs gulvet, så enden lander på ryggen af ham. Før blev det flade sving tippet om skuldrene, og så gik stangen 15 cm ind i hovedet i optrækket og ned i hans skinneben.
- Kameraet er fast, så ryggen skjulte træffet, når han slog lige op i billedet. Nu træder spilleren i optrækket ud til den side, han slår mod, til linjen mellem de to går skråt over billedet (`side_deg`: 22° for lange ting, 32° for brede). Står han allerede skråt eller vandret, sker intet, så han kredser ikke. Rækkevidden går forud for siden.
- Stangen rammer med hænderne ude til venstre og enden skråt ind over ham.
- Krop, arme og stol drejer som ét stykke (`_slung` i `PoseLib`: hvor langt rundt, hvor højt hjulene peger, hvor højt og langt ude hænderne er), og mellem nøgleposerne går tingen i en bue om ham (`arm` i `PoseClip`), ikke lige over; på korden gik ryglænet 7-9 cm ind i brystet. Hårdt: som en slyngkugle, lavt og langt bagud og så fladt rundt fra hans højre side ind i siden på den anden. Let: et stød lige frem med hjulene. Stolen når nu længere ud, så han står længere væk (`stand_m` 1,35 hårdt, 1,5 let; `reach_m` er uændret 1,4).
- Med en tung ting går han op til 35 cm baglæns i optrækket, hvis den anden står for tæt på (`BACK_M`); ellers gik hjulene gennem maven på ham på 1 m.
- Stolen slippes næsten opret i kastet. Med hjulene forrest rører den en modstander på 2 m to ticks efter slippet, og så fejler T6.
- Mod en liggende (`wide_*_down`) går hjulene op bag den stærke skulder og rundt og ned på ham, mens ryg og knæ følger med. Stolens nøgleposer rettes kun med `tools/maal` ved siden af.
- Stolens stof er vinrødt i stedet for blåt. Modstanderen er blå, så før kunne man ikke se, hvor stolen holdt op, og han begyndte.
- Offeret står i træffets positur fra selve kontakttikket (`StruckPose`): kun det ramte sted, hoved og skuldre er med; hofte og fødder ved det ikke endnu. Næste tick er hoved og skuldre helt med, og dér holder pausen ham (T4 tillader ingen bevægelse længere inde). Bagefter løber slaget ned gennem ham: hoved 0,03 s, bryst 0,06-0,08, ryg 0,1, hofte 0,14, så foden. Den ramte arm slås med ned langs slaget, den anden slynges ud. Før bøjede alle led sig fuldt på ét tick, ens for alle ting. Ingen tal i `data/` kunne gøre det: `hitstop` ændrer kun, hvor længe én positur holdes. Knoglerne tegnes ellers ét tick for sent, så i pausen tegnes de direkte fra posituren.
- Posituren følger tingens egen fart (`HitEvent.swing`), ikke linjen mellem de to: et slag på tværs vrider skuldre og hofte med sig (19° i pausen for stangen), et stød gør ikke. Over 8 kg tager det hoften med fra starten; i ansigtshøjde får hovedet mere og ryggen mindre. Hoften må aldrig rykke ind mod tingen; det gav op til 7 cm arm inde i slukkeren.
- Er slaget hårdt nok til at vælte ham, begynder faldet (`FallGuide`) 0,05 s efter pausen og skridtet 0,03 s derefter, og armene rækker først efter gulvet, når de har været slynget ud. T9 kræver, at hoften i pausen er gået højst 0,4 af hovedets vej (0,55 for stolen), at fødderne står, og at stangen drejer skuldrene over 15°.
- Posituren bøjer ikke bryst og ryg længere ind over slaget: garden har allerede de led forbi deres grænse, og så skød leddene kroppen skævt af sted, så færre landede på stolen, de faldt over.
- Et hoved, der presses under gulvet af kroppen bag det, løftes op igen. Det skete også før (ned til 6 cm under), og T9 bestod kun på nogle frø; målt over 6 frø med den nye positur er laveste punkt -1,7 cm med løftet og -7,7 uden.
- Det, der rammer ham, afgør, hvordan han falder (`FallGuide`): tungt (fra 8 kg) eller bare næver og fødder giver et sent skridt bagud og ned på halen; en let ting, der fejer, drejer ham rundt over et sideskridt og om på siden; i hovedhøjde går benene, og han går i knæ; en reol trykker ham lige ned. Kroppen føres i 0,36-0,5 s og har derefter kun fysikken og den fart, den fik. Tal i `data/` gjorde det ikke: 160 N·s og 45° til siden i stangens hårde slag gav den samme stive bro, bare længere væk.
- Faldets retning og drejning kommer fra tingens egen fart i træfpunktet (`HitEvent.swing`), og drejningen måles fra hans fødder. Målt fra hoften var den næsten nul, for positurens skub har allerede flyttet hoften.
- Fysikken tager over før tid, når hoften er 0,4 m fra en væg eller hænger 0,35 m efter, og rammes ben eller hofte, føres han slet ikke: at snuble over stolen virkede allerede.
- Underarmene løftes op af gulvet ligesom hovedet. Han lander nu på hænder og side; målt over 6 frø er laveste punkt -3,0 cm (T9 tillader -6).
- T9 kræver, at hoften er nede før hovedet, at den ene fod går længere ud end den anden, og at stangen drejer ham over 45°. Før gled begge fødder lige langt uden at blive løftet, så et mål på, hvor langt foden kom, kunne ikke se forskel.
- Stænglen fra planten holdes med bladene opad, som da den sad i potten. Før vendte den sig i hånden, og bladene gik 10 cm ind i maven.
- Modstanderens balancegrænse er løsere under hans eget slag. Ellers læser tilføjelsen hans udfald som et fald.
- Slag med stangen og slukkeren har kroppen bag sig: hoften over det forreste ben, overkroppen lænet frem mod den anden (`_behind` i `PoseLib`: med hældning alene bukker en vredet krop til siden), og videre rundt efter træffet. Det hårde er et dybt udfald med strakt bagben, det lette er kort og på bøjede arme. Tal i `data/` flytter kun, hvilket billede af klippet træffet standser på: med `clip_contact_s` 0,40 var han lige så ret, og stangen gik 10 cm ind i brystet.
- Slukkeren har sit eget slag, `heave_light`, med samme tal som `long_light`: 9 kg hentes lavt bag hoften og trækker ham med rundt og ned bagefter. Før svingede han den som stangen.
- T3 kræver, at over 60 % af vægten er på det forreste ben, når slaget holdes, at hovedet er mindst 15 cm foran hoften, og at det er 8 cm længere fremme i stangens hårde slag end i det lette. Før: 53-57 % og 8-10 cm.
- Under 1,3 m/s går modstanderen ikke, men flytter fødderne i korte skridt i garden (`footwork`), den fod først, der er på den side, han skal til. Gangklippet strakt ud til 0,65 m/s tog over 2 s for to skridt, så foden hang i luften, og det bøjede ryg og hoved 20° længere frem.
- Hans ben holdes fastere til animationen, mens han står på dem (`FIRM`), og føddernes kapsel er 3 cm tyk i stedet for 6: gulvet skubbede forfoden op, og tæerne hang. Snubler han, er benene løse som før.
- Efter sit eget slag bliver han stående på begge fødder, og hoften synker (`SINK`, 8 cm); den forreste fod går først tilbage bagefter. T3 måler det på kroppen, ikke på animationen: på en hel fod mindst 85 % af tiden (før 43 % efter det store slag, 73 % efter det lille), og hoften mindst 6 cm ned.

## Kamp
- `long_light` bruger sin egen nøglepose, `long_quick`, fordi `Sword_Attack` går lodret og forsvinder i kameravinklen.
- Lige før et let slag slår til, bliver det til et hårdt, hvis knappen holdes i ca. 9 ticks.
- `SPRAY` erstatter det hårde slag, mens knappen holdes.
- Strålens første tick er et rigtigt træf på 55 N·s, men kun mod en, der kan se: to slag bagefter slår ham ud, og korte tryk i træk giver intet ekstra. Uden det var slukkeren aldrig pengene værd.
- En, der ikke kan se, har armen over øjnene og famler: i strålen bakker han væk, bagefter hoster han dobbelt bøjet og vakler rundt (blind i 2,5 s i stedet for 1,5). Det gælder al blændning, også jord fra planten.
- En kastet ting afleverer hele sit stød ved første rigtige kontakt med en krop (masse × hastighedsændring) og springer 10 % tilbage. Overladt til fysikken bruges stødet på en underarm her og et lår dér over seks ticks, og resultatet bliver tilfældigt.
- Rører den gulvet og en krop på samme tick, tæller kroppen. Før talte den kontakt, der stod først i fysikkens liste, og rækkefølgen skifter: i 6 % af sparkene (20 af 320) blev træffet udskudt 4 ticks. Nu falder 480 af 480 på samme tick.
- Strejf på under 12 % af stødet tæller ikke som træf.
- Slag flytter kroppen 1,25 til 1,8 gange hårdere end fysikken siger. Tærsklerne regnes på det rigtige stød.
- Modstanderens egne angreb hedder `foe_jab` og `foe_swing`.

- Ting og spark kan ramme en, der ligger ned. Før var det bedste slag en gave til ham: han lå i sikkerhed i 3 sekunder, og næver var hurtigere end alt inventar (7 s mod 25 s pr. modstander).
- Næver er til at skabe plads, ting er til at vinde med: `jab` 10, `cross` 20 og `kick` 45 N·s (længere opfølgning), mens tingenes slag er hævet (hårdt: 75 en hånd, 100 lang, 130 bred). To slag med stolen slår en mand ud. Planens tabel er startværdier. Målt over 20 min: næver 7,3 → 10,1 s pr. modstander, den hurtigste brug af ting 7,1 → 6,0 s.
- Sparket sender stadig stolen af sted med 6,5 m/s; omregningen fra stød til fart for løse ting er hævet tilsvarende (1,73), og reolen vælter ved 45 N·s.
- `SHATTER` slår 1,5 gange hårdere, og et hårdt slag eller et kast lægger ham altid ned i skårene: tingen kan kun bruges én gang. Et let slag knuser den også, men lader ham blive på benene (87 N·s): han får jorden i øjnene og vakler blind baglæns (T3: mindst 0,8 m). Før lagde begge ham ned på samme måde, så der var ingen grund til at holde knappen.
- Kun et slag mod en, der allerede ligger, bøjer spilleren ned. Den, der vælter af selve slaget, fik ham før til at dykke midt i opfølgningen.
- Hjulkrydset holder til 4 slag i stedet for 6. Ellers var resten af stolen bedre end stangen.
- Et træf under 40 N·s afbryder ikke et slag, han er i gang med. Næver bytter slag; en ting i hænderne afgør det.
- Et slag, der får ham til at snuble, sender ham også baglæns (0,045 m/s pr. N·s). Ellers når han aldrig møblerne bag sig.
- En kastet ting kan ikke gribes i de første 24 ticks. Ellers snuppes den ud af sit eget træf.
- Et slag, der er for stort til ét led, fordeles på hele kroppen. Ellers nåede hoften 37 m/s.
- En tung ting rammer der, hvor den når ud i nøgleposen: angriberen går så tæt på, at den ligger mod kroppen, og følger ham, hvis han flytter sig undervejs. Rækkevidden i tabellen er kun et loft, for slukkeren er 60 cm kortere end stangen med samme angreb.
- Skridtet ind i et slag må være 3,5 cm pr. tick (mindst 0,5 m), så de langsomme slag beholder deres rækkevidde.
- Modstanderens krop kommer ca. 7 ticks efter animationen, så hans slag ramte, før næven var fremme. Fra svinget, til kroppen har indhentet animationen, tegnes han dér, hvor slaget er. Tal i `data/` alene kunne ikke løse det.
- Hans næve føres mod siden af spillerens hoved (`hook_deg`), og han går helt tæt på (`stand_m` 0,7 og 0,74). Rækkevidden er til gengæld kortere (0,76 og 0,8), og er der for langt, går han et skridt frem, før han slår.
- Spillerens hoved og ryg slås over i det første tick af hitstoppet (`bent`), så man ser træffet, mens de står stille. Hit-klippet kunne ikke bruges dér: underarmen sprang 99 grader.
- Spillerens næver føres mod hovedet på samme måde (`_aim_fist` ligger nu i `Actor`), og når skridtet ikke rækker, læner og drejer han sig ind i slaget. Før ramte begge brystet, hvor hans egen ryg skjulte det. Ud til 1,25 m er næven højst 4 cm fra hovedet (T3); fra 1,4 m og længere væk mangler der stadig 7-23 cm.
- Jab og cross skal kunne kendes fra hinanden oppefra: jab går lige på og nikker hovedet 5 cm tilbage, cross kommer rundt om siden (`hook_deg` 50) og slår hoved og skuldre 12-16 cm over. `bends` og `drives_m` i angrebet bestemmer det; stødet (10 og 20 N·s) er uændret, så næver stadig kun skaber plads. T3 kræver 1,5 gange så langt for cross.
- Hvert slag med næven slår et kort, lyst støvpust af ham langs slaget (`ImpactFx.slap`, 0,33 s, størrelse efter `bends`). Gulbrunt støv kunne forveksles med de røde led, så det er lyst. På modstanderens slag dækkede det mere, end det viste, så dér er det ikke.
- Potten har sine egne slag, `pot_light` og `pot_heavy`: i hovedhøjde og med leret forrest. Med de fælles enhåndsslag kom bladene først, og leret stod 33 til 40 cm fra hovedet.
- Pottens to slag kommer hver sin vej: let er et stød lige i ansigtet fra brystet, bunden forrest; hårdt trækkes op bag skulderen og kommer fladt ind fra siden. Et lodret hårdt slag ville forsvinde i kameravinklen. Tal alene kunne det ikke, for begge brugte samme bane.
- Skårene flyver videre den vej, potten havde i træffet (højst 3 m/s), så et stød sender dem bag ham og et sving ud til siden.
- Hvert greb har sit kast: planten over skulderen, lange ting fladt rundt fra siden som en frisbee (`throw_long`), lange ting over 8 kg med begge hænder nedefra og op (`throw_under`), stolen som før (`throw_two`). `spin` i angrebet bestemmer, hvordan tingen drejer i luften. Stangen rammer nu på tværs af brystet; før ramte enden hans ben.
- T3 kræver, at det lette slag med potten lader ham stå og det hårde ikke gør, og at de tre ting kastes fra hver sin højde.
- Den næste modstander kommer 1 s efter den forrige i stedet for planens 3 s, og jo længere væk han er, des hurtigere løber han (op til 3,8 m/s). Ventetiden på ham var over halvdelen af alle døde sekunder. Tallene stod ikke i `data/`, men som konstanter i rummet og modstanderen.
- En, der er slået ned, rejser sig, når hoften har ligget stille i 0,12 s (før 0,5 s), og fra maven springes klippets første stilleliggen over. Han lå 25 ticks helt uden bevægelse; nu højst 3. T9 tillader 6.
- Et kort tryk er nok til at rive løs og vælte: han trækker selv videre, lige så længe som med knappen nede. Slippes knappen efter mere end 8 ticks, eller går eller ruller han væk, falder tingen tilbage som før. Før gav et tryk kun en trækning; 9 af 10 afbrudte greb hos `RANDOM` var løsrivninger, der blev sluppet for tidligt.
- En ny modstander ved fra døren, hvor spilleren er, og finder han ingen, hvor han sidst så ham, søger han videre. Var der pulver ved døren, gik han før ind midt i rummet og stod dér.
- Prøvet uden virkning på de døde sekunder: kortere pause mellem hans slag (35-80 ticks) og at følge spillerens fart, når han løber væk.
- Det, der splintrer (`SHATTER`), går i stykker mod ham 4 ticks inde i hitstoppet. Alt andet går først i stykker bagefter.
- T3 måler afstanden fra ler og næve til hovedet i hitstoppet (højst 4 cm). Den gamle udgave fejler med 33 til 40 cm for potten og 9 til 19 cm for næven.

## Rum
- Slukkerens pulver står kun tæt i et halvt sekund; resten ligger lavt over gulvet i de 5 s, skyen varer, så man ser den, der står i det, fra livet og op. Før dækkede skyen ham i over et sekund. Hvem der kan se gennem den, er uændret. Han får også pulver i ansigtet, så man ser, hvorfor han famler.
- Når en ting går i stykker i hånden, bliver den bedste del siddende.
- Slukkeren hænger til højre for døren i stedet for midt på væggen, for dér kommer modstanderne ind, og den slipper efter 0,45 s i stedet for 0,8. Over fire frø gik den fra 0-6 til 9-41 træf på 5 min hos `FASTEST`; antallet af slåede modstandere er uændret.
- Botten `FASTEST` sprøjter et halvt sekund, før den slår, og regner sprøjtet med i, hvad slukkeren er værd.
- Reolen står ved døren med bredsiden mod den, og resten er flyttet ind, hvor kampen foregår. I hjørnet ramte reolen aldrig nogen. Der er nu tre planter og to stænger.
- Falder han over noget, der når ham til knæene, bliver benene fanget, og hoften går i en bue ind over tingen (0,24 s, 75 cm oppe), mens han tipper bagover; stolens hjul står fast i 0,5 s, så den vælter med ham. Før sank han ned foran den, og den trillede væk: 17 af 36 kom ind over sædet, nu 36 af 36. Hårdere spark eller tungere stol i `data/` hjalp ikke. Står hjulene fast længere, bliver han hængende på sædet. Lave ting vælter ham som før.
- Ryger en modstander ind i reolen, vælter den ned over ham, altid over bredsiden. Mens den falder, går den gennem kroppe (træffet regnes i `TOPPLE`), for ellers klemte den ham ud gennem væggen. Den går i stykker, når den lander.
- En modstander, der rejser sig ved en væg, holdes inde i rummet; klippet kunne stille ham på den anden side.
- Botten `FASTEST` vælger nu efter antal ticks til knockout, regnet med hele tingens levetid og den rest, der bliver i hånden. Før overså den ting med ét slag. `RANDOM` og `FISTS` er uændrede.
- Ødelagte ting kommer igen efter 12 s, så rummet ikke løber tomt.
- Fire slåede modstandere bliver liggende; derefter fjernes den ældste.
- **Kendt fejl, ikke løst:** motoren går en sjælden gang ned (set 1 gang i 390 testprocesser under debugger, og to gange før det). Hovedtråden kalder et objekt, der ikke længere er gyldigt. Valgrind fandt intet i fire lange kørsler, og 160 kørsler under pres, halvdelen med én fysiktråd, gav ingen nedbrud, så årsagen er ukendt. `tools/test` og `tools/spilmaal` kører en nedbrudt proces om én gang og skriver `NEDBRUD`; en fejlet test køres aldrig om.
