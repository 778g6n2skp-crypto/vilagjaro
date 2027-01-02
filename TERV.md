# Világjáró – fejlesztési terv (kötelező munkarend)

Ez a terv minden fejlesztési kör alapja. Minden kör elején innen dolgozom, a végén itt frissítem az állapotot. A célokat nem kell újra elmondani.

## Végcél

A valós világ bármely pontján vezethetsz, és az a valóságra nagyon hasonlít. Felismerhető helyek, valós úthálózat sávokkal, hidakkal, alagutakkal és emeletes csomópontokkal. Valósághű vezetés, forgalom, látvány és gyors betöltés, böngészőben.

## Állandó célok (a felhasználó rögzítette)

1. Egy általános algoritmus mindenhova. Nincs helyenkénti javítgatás, a tesztpontok csak mérőhelyek.
2. Előbb az alap: terep, utak, csomópontok, hidak, alagutak. Utána a forgalom, a fizika, végül a látvány.
3. Egy összefüggő felület: nincsenek elcsúszó rétegek és értelmetlen szintkülönbségek, nem lehet beesni semmibe.
4. Az út a valós terepet követi, nincs mesterséges lapítás.
5. Ingyenes források, amíg azok javítanak. Böngészős játék.
6. Minden jelentés rangsorolt, teljes hibalistával zárul.

## Szigorú szabályok

1. Egyszerre egy mérföldkő. Amíg nincs kész, nem nyúlok másik terület kódjához.
2. Minden változtatás előtt rögzítem: mit javítok, melyik mérőszámon, mekkora célra.
3. Feltöltés csak romlás nélkül: egyik mérőszám sem romolhat a küszöbnél jobban a 13 helyszínen, és a képsoron sem lehet látható romlás. Ha romlik, ugyanabban a körben visszavonom.
4. Két sikertelen próba után megállok: leírom, mi nem működik és miért, és más megközelítést választok, nem próbálgatok vakon.
5. A tesztek mindig a rögzített tesztadaton futnak (`tesztadat` ág).
6. Egy körben legfeljebb egy szerkezeti változtatás.
7. Jelentés formája: mi változott, mérés előtte és utána, rangsorolt hibalista, következő lépés.
8. Minden mérföldkő végén frissítem ezt a fájlt (állapot, tanulságok).
9. **Terv → hiba → javítás → terv.** A tervet követjük. Ha hiba jön elő (valami rosszul működik: adat elveszik, felület hiányzik, szám rossz), azt kijavítom, utána folytatom a tervet. Amit nem csinálok: a terv következő lépése helyett a régi lépések foltozása, mert az gyorsabban mutat jobb számot. Ha egy hibát a terv egy későbbi lépése úgyis kivált (pl. a régi lánc ütközései az M2 magban), azt nem foltozom, hanem odaírom a lépéshez. A 3. szabály az élesbe adásra vonatkozik, nem ad okot a nagy átírás halogatására.

## Mérőrendszer és küszöbök (M0 rögzíti)

- **13 helyszín** (`tests/places.txt`), a `vworld.py` mérésével:
  - lépcsők, csempehatár, csomóponti eltérés;
  - szakadék, süllyedés, lebegés;
  - betöltési idő.
- **Hidak** (`vbridge.py`): csomóponti eltérés hídvégen és rámpán.
- **Képsor:** 20 rögzített kameraállás, automatikus kép-összevetéssel régi és új között.
- **Küszöbök:**
  - csempehatár-lépcső = 0;
  - csomóponti eltérés = 0;
  - a többi mérőszám egyik helyen sem romolhat 10%-nál vagy az abszolút tűrésnél többet;
  - betöltési idő legfeljebb +10%.

## Mérföldkövek

### M0 – Stabil mérési alap
1. A lefagyasztott tesztadat tartós tárolása a repó `tesztadat` ágán, visszatöltő parancs.
2. Képsor: 20 kameraállás (város, domb, híd, alagút, csomópont, falu), összevető script.
3. Egy parancs, ami mindent lefuttat és egy összesítést ad: `tests/mind.sh`.
4. Az alapszámok rögzítése: `tests/eredmeny/alap_m0_*` (v31 + determinisztikus képsor).

Kész, ha két egymás utáni futás azonos eredményt ad.

### M1 – Saját úthálózat-adat (a nyers OSM-ből)
1. Felmérés: OSM-kivonatok (Geofabrik) mérete és feldolgozási ideje a GitHub-gépen. Indulás: Magyarország és a 13 tesztterület.
2. Feldolgozó (GitHub Actions, Python, osmium). Kimenet: csempénkénti úthálózat-gráf.
   - csomópontok azonosítóval;
   - élek osztállyal, sávszámmal, szélességgel, egyirányúsággal, szinttel (layer), híd- és alagútjelöléssel, sebességkorláttal;
   - villamos- és vasútvonalak;
   - a csempehatáron átnyúló élek mindkét csempében, közös azonosítóval.
3. Feltöltés a Hugging Face-re (a meglévő `Olcsikaaaa/vilagjaro-terkep` adatkészletbe), verziózva.
4. Betöltő a játékban: ha van gráfcsomag, abból épül az úthálózat; ha nincs, marad a mostani forrás.
5. A kereszteződés, a lógó vég és a hídhoz tartozás az adatból jön, nem találgatásból.

Kész, ha a tesztterületeken a gráfból épül az út, és a „szakadás” és a „T-csomópont” hibák nullára mennek.

### M2 – Egyetlen magasságmodell
1. Az úthálózat magassága régiónként egyszer számolódik, egyetlen optimalizálással. Ez csempefüggetlen, így a határon nem lehet eltérés.
   - Ismeretlenek: a csomópontok és az élek belső pontjainak magassága.
   - Feltételek: a terep (talajszinti utaknál erős), az emelkedési korlát, a simaság, a csomópont-azonosság, a szintek (layer, híd, alagút) és a minimális szabad magasság.
2. A hídprofil, az alagútprofil, a rámpa és a kiegyenlítés mind ebből jön. A mostani 5–6 egymást felülíró lépés megszűnik.
3. A terep ehhez az egy modellhez igazodik (egy felület, rásimítás a v31 szerint).

Kész, ha mind a 13 helyszínen, Hongkongot és Tokiót is beleértve:
- csempehatár = 0;
- csomópont = 0;
- hídvég = 0;
- nagyobb törés < 1/km;
- szakadék a v31-nél nem rosszabb.

### M3 – Geometria a gráfból
1. Sávpontos útfelület a sávszámból és szélességből, felfestés sávonként.
2. Kereszteződési felület a csomópont geometriájából, kanyarív-lekerekítéssel.
3. Járda, szegély, gyalogátkelő, villamospálya az úttestben vagy külön.
4. Szerkezet általános szabállyal:
   - 0,35–3 m szintkülönbségnél támfal fedlappal;
   - 3 m fölött viadukt, pillérekkel;
   - hídtípus a címkék szerint.

Kész, ha a képsoron nincs látható hiba, és a mérőszámok nem romlanak.

### M4 – Vezetés
1. A fizika ezen az egy felületen fut: kerék-talaj kapcsolat, gumimodell, súlyáthelyeződés.
2. Kalibrálás valós adatokhoz: gyorsulás, fékút, kanyarsebesség járműtípusonként.

Kész, ha a mérőpályán a valós értékektől legfeljebb 10%-kal tér el, és sehol nem lehet beesni vagy elakadni.

### M5 – Forgalom
1. A forgalom a gráf valódi sávjain fut: sávválasztás, kereszteződési szabályok, lámpák, sebességkorlát.
2. Villamosok a sínen, menetrendszerű sűrűséggel.

Kész, ha egy órás szimulációban nincs ütközés, beragadás vagy szabálytalan áthaladás.

### M6 – Betöltés és teljesítmény
1. A csempeépítés előre feldolgozott adatból, gyorsítótárazva, prioritással a játékos körül.
2. Célértékek:
   - első vezethető kép 10 mp alatt;
   - egy csempe 1 mp alatt;
   - 30 FPS integrált videókártyán közepes beállítással.

### M7 – Látvány
1. Anyagok, fény, felhasználási terület szerinti díszítés: park, parkoló, iskola, pihenő.
2. Felismerhető épületek: OSM-forma, magasság, tetőtípus, homlokzati stílus régiónként; nevezetességek.
3. Minden változtatás képsoros összevetéssel kerül be. Ami a v27-nél rosszabbul néz ki vagy lassít, nem kerül be.

### M8 – Kiterjesztés
1. Az M1-es feldolgozó országonként fut, Európa, majd a világ.
2. A játékmenet: küldetések, garázs, rendőrség (kikapcsolható), vonatok, buszok.

## Állapot

- **Élő:** v32 (2026-12-28).
- **M0 kész.** Két azonos futás: minőségi számok egyeznek, képsor 0,0–0,1% eltérés (rögzített kamera, befagyasztott világ, fa-változat a pozícióból, VJ_SEED). Tesztadat a `tesztadat` ágon pótolva.
  - Zaj: a „lebeg” párhuzamos futásnál ±5-öt ugrálhat (Tokió 6→11, külön futtatva 6). Szabály: küszöb fölötti romlást egyedül újrafuttatva kell megerősíteni; ami nem jön elő újra, zaj.
  - Betöltési időt csak üres gépen mérünk.
- **Folyamatban: M1.** Kész: gráfkonverter (`tools/grafcsomag.py`), Magyarország gráfcsomag a HF-en (141 MB, 2 perc a GitHub-gépen, `graf.yml`), tesztcsomag 13 helyszínre, betöltő láncolással (`22-graf.js`). Élesben kikapcsolva (`localStorage vj_graf=1`), amíg át nem megy.
  - Gráffal mért eredmény (graf2 vs alap_m0): szakadás 39 → 23, sok helyen 0 (Iowa, Nairobi, Buda, Tabán, Dubai). Romlás: Dubai csempehatár 0 → 1,8%, Rio 0 → 1%, Tokió lépcső15 3,6 → 6,9, Hongkong max 5,3 → 14,6 m.
  - Ok (Dubai, bemérve): a csempehatáron 0,8 m lépcső két párhuzamos úton; a magasság csempénként külön számolódik (rámpalánc csempehatáron kihagyva). Ez M2 feladata. Ezért **M1 és M2 együtt megy élesbe**: a gráf az M2 magasságmodellel kapcsolódik be.
- **Folyamatban: M2.** 2026-12-30-tól a régi lánc foltozása leállítva (9. szabály). A hátralévő M2 a mag:
  - M2/6: közös magasságmodell a gráf csomópontjain. Ismeretlenek: a csomópontok és a köztes pontok magassága. Feltételek: terephez kötés (talajszinti út), lejtéskorlát, szerkezeten (híd/alagút) a profil, rétegek közti szabad magasság. Megoldás: ritka legkisebb négyzetes optimalizálás, csomópontonként közös érték, csempefüggetlen (helyi hatótáv, 3×3 ablak).
  - **M2/6 (első változat kész, kapcsolóval: `vj_dbg {"model":1,"noChain":1}`):** `src/worker/65-magassagmodell.js`. A szerkezetvégek (járműút-hidak) pályamagasságából a ráfutó hálózaton h(v) = max(h_vég − lejtés·hálózati távolság), 200 m hatótávval (a csempe hídlistájának sávján belül). Ez a rámpa legalacsonyabb, lejtéskorlátos, csomópontonként egyértékű, csempefüggetlen megoldása. A gyalogutak egyelőre a régi rámpát kapják (felüljáró → lépcső/épület, külön eset).
    - Mérve (lánc nélkül), az élő v32-höz és a legjobb gráfos m33-hoz:
      - Tokió lépcső5 18,1 / 11,4 → 7,1, csempehatár 0, csomópont 0;
      - Mumbai 2,6 / 6,4 → 5,1;
      - Hongkong 58,4 / 44,5 → 43,8;
      - hídvég 19 / 4 → 36 (az m33-nál rosszabb);
      - szakadék Hongkong 16 → 22,8, Mumbai 1,4 → 2,4.
    - Elvetve közben: modell + saját szint 1 m-es küszöbbel (átmeneti lépcső); csomóponti betét a legmagasabb közeli modellértékre (Mumbai 10,6, Hongkong 78,8).
  - **M2/6 kiegészítés: alagútkapuk a modellben (m50).** Lefelé ugyanaz a hálózati megoldás: c(v) = min(h_kapu + g·d); az útfelület = min(max(terep, emelés), c). A bevágás legfeljebb 1,5 m mély, a terjesztés minden lépésében (a mélyebb kapu a profil hibája, nem húzzuk le hozzá az utat; első próbánál a korlát csak a forrásnál volt → Tokió 22,2).
    - Mérve: hídvég 36 → 29 (a maradék nagy része alagútkapu és felüljáró), Tokió 7,1 → 8,3 (max 1,23 → 2,72), Hongkong 43,8 → 44,1, Mumbai változatlan.
  - **M2 állás (m51, gráf mód alapértelmezése):** modell + a régi hídvégi lánc átmenetileg (amíg a modell a hídvégen is jobb nem lesz).
    - Az élő v32-höz képest: hídvég 19 → 3, T-csomópont 13 → 9, szakadás 34 → 3, csomópont-eltérés mindenhol 0 (Hongkong 6,7 → 2,5%); lépcső5 Tokió 18,1 → 10,5, Dubai 6,7 → 2,8, Hongkong 58,4 → 46,9; betöltés szinte mindenhol gyorsabb.
    - Ami még rosszabb (ezért nem megy élesbe):
      - Hongkong max 5,3 → 15,7 m, szakadék 18 → 23%;
      - Tokió max 1,15 → 4,1, lépcső15 3,6 → 6,4;
      - Mumbai lépcső5 2,6 → 5,3;
      - Tabán lebeg 2 → 9;
      - Lisszabon max 0,37 → 0,97;
      - Rio határ 0 → 1%.
    - Ezek nagy része út menti nagy szintkülönbség (töltés/bevágás/felüljáró), amit a 6,5 m-es terepháló nem tud követni: M3.
    - Kipróbálva, hatástalan: gyalogutak rámpa nélkül; rézsűsáv ki (rosszabb); a modell-emelés a padka-készítőhöz (lánccal együtt nincs hatása).
  - **2027-01-01, hibák sorban (m58):**
    - `tunnel=building_passage` (≥0 szint) talajszinti, nem alagút.
    - Híd nélkül a `layer` nem magasság; épületen belüli (`level`≠0) út nem játéktér. Hongkong csomópont-eltérés 10,7 → 0.
    - A modell vonalanként: a szalag a saját vonala értékét kapja, nem a térben közeli más utakét. Eddig egy fölötte átmenő felhajtó 17 m-re emelte a főutat.
    - Eredmény: Hongkong max 15,7 → 11,5, szakadék 24 → 20,8; Mumbai max 2,16 → 1,55, szakadék 2,4 → 1,6.
    - Lánccal a hídvég 3 → 7: a lánc csak a saját útjait emeli, a csomópont többi útját nem – most látszik, mert a térbeli mező eddig elfedte.
    - Lánc nélkül: hídvég 38, Tokió max 1,7, Hongkong 34,3.
    - Ok (Árpád híd): két szerkezetdarab vége közös csomópontban eltérő pályamagassággal (105,8 / 110). A darabok profilja külön számolódik (M2/1 elágazásbontás).
    - Kipróbálva, elvetve:
      - gyalogutak is kapják a csomóponti emelést (hídvég nem változott, Hongkong romlott);
      - közös csomóponti profil a szerkezetdarabokra (lánccal 7 → 14, Margit 0 → 7; Árpád nem változott – a 110 m nem ott csatlakozó darabból jön).
    - Következő: mérőeszközzel kideríteni, melyik forrás emeli az Árpád hídvégi utat 110 m-re (2 sikertelen próba után előbb felmérés).
  - **2027-01-02, hibák sorban (m67):**
    - A szerkezetvég rögzített pont a modellben; ütköző végek között harmonikus kiegyenlítés. Árpád: egy 46 m-re lévő felüljáró-vég (113 m) a híd végét 110 m-re emelte.
    - Hídvég a kirajzolt hídvonal végéből is, a végét lefedő profildarabból. Az első változat a teljes vonal profiljából vette, ami a darabon kívül viadukt-közép magasságot adott (Tokió 21,9).
    - Alagútprofil: a simítás nem húzhatja a kaput a ráfutó út alá.
    - Eredmény: hídvég lánccal 6, lánc nélkül 38 → 33; Tokió lépcső5 10,6, max 2,76; Hongkong max 10,7.
    - Elvetve: leszállási tűrés 3 m; bevágás 3 m-ig (Tokió 21).
    - A betöltési idők ebben a körben minden helyen (Iowán is) 50–80%-kal nőttek ugyanarra a kódra – a gép lassabb; időt külön, üres gépen újramérni.
  - **2027-01-02 délután, hibák sorban (m74):**
    - Hiba: a csomóponti betét magasságát a modell „legmagasabb pont 1,2 m-en belül” lekérdezése adta, ami a szomszéd (felüljárós) vonal pontját is elkapta: 1,4 m-es lépcső a betét szélén. Most a csatlakozó ágak saját modelljéből, az ág ívhosszánál (középpont: az ágak átlaga). Tokió lépcső5 10,6 → 6,4, Mumbai 4,7 → 1,9 (max 1,55 → 0,59), Dubai 3,1 → 1,7, Hongkong 37,1 → 31,5.
    - Hiba: hegyesszögű csomópontnál a betét az ágat akár 16,5 m-en vágta vissza, de a betét széle egyenes sugáron van; ívelő ágnál a kettő között lyuk maradt. A visszavágás most legfeljebb addig tart, amíg az ág egyenes (oldaleltérés < a félszélesség negyede). Tokió max 2,76 → 1,19 (élő 1,15), Nairobi lépcső5 1,8 → 1,5.
    - Elvetve: gyalogút átveszi a modell magasságát a közös csomópontban (semmit nem változtatott); oldalirányú élek az egymásra lógó szalagok között (Hongkong max 20, Mumbai 4,5), csak párhuzamosak között is (Mumbai 1,9 → 2,5, Hongkong szakadék 21,5 → 24,7).
    - Hongkong max 8,9 (élő 5,3): egy többszintű csomópontban két egyirányú pálya szalagja 2,5 m-re fekszik egymástól, és 0,7 m-rel eltér a magasságuk. Nyitott; a sávpontos felülettel (M3/1) jön rendbe, addig mérem.
  - **M2/7 (első változat):** útfelület = max(végleges terep, modellmező) a rásimításkor, küszöb nélkül; oldalfal, ahol 0,3 m-nél magasabb. Következő: a maradék hídvégi csomóponti eltérés (kb. 1 m), a szakadék (fal/töltés mindkét oldalon, rézsű), majd a lánc végleges kikapcsolása.
  - M2/7: döntés szakaszonként: a terepen fut vagy saját szinten (fal/töltés). A döntés csomópontonként egységes.
  - M2/8: a modell váltja ki a rampFor/ENDS, a v31-lánc, az EMB/SHQ útmagasság-részét; a terep a modellhez igazodik.
    - Ide tartozó, bemért hibák (nem foltozom, ez a lépés oldja meg):
      - Mumbai/Tokió: egymást fedő, eltérő magasságú szalagok a hídvégi csomópontban (régi lánc).
      - Hongkong 12 m-es törés: gyalogos-felüljáró rámpája 11 m-rel a terep fölé emeli a gyalogutat, a rézsűsáv (SHQ) 14 m-es halmot épít, a szélén kimarad a terep ütközési felülete. Rézsűsáv nélkül folytonos.
      - Dubai lépcső5 2,4 → 2,8: a fedett behajtók a régi lépéseken.
  - M2/7-hez és M3-hoz: Tabán „lebegő fák”: valójában egy töltésen futó főút járdája lebeg 1,7 m-rel a durva terep fölött; 12 m-re egy 10 m-rel lejjebb lévő gyalogút. A 6,5 m-es cella nem tudja leképezni; a fák a járdán állnak. Töltés/fal az út szélén kell.
  - Átvétel: teljes mérés az élő v32-höz képest romlás nélkül; csempehatár, csomópont, hídvég = 0.
  - **M2/1 kész (élesben még ki, a gráffal együtt kapcsol):** a híd a gráfból, csomópont-azonosítók mentén, a két szomszédos elágazás között áll össze, minden csempében ugyanúgy (`gStructFull`). Dubai csempehatár 1,5% → 0, csomópont-eltérés 1,5% → 0. Hidak: eltérés 18 → 12, T-csomópont 11 → 9. Betöltés nem lassult (Tokió hídszámítás 10,8 s, mint előtte).
  - Mérési javítások: szakadásnál a saját vonal folytatása nem számít (hamis találat volt); a hiányzó domborzati csempék pótolva (a gráfos útvonal más csempéket érint – a korábbi gráfos Tokió-, Mumbai-, SF-, Rio-számok emiatt torzak voltak). Gráffal a szakadás 34 → 11.
  - Gráfcsempe-letöltési hiba: újrapróbálás (különben a csempe csendben a régi forrásra vált, és nem illeszkedik a szomszédhoz).
  - Kipróbálva és elvetve: a 0,5 m-es süllyesztési korlát feloldása. Plató, lépcső javult, de szakadék 3,6 → 22% (Zermatt 62%). Az ok: a 6,5 m-es terepcella nem tud két, eltérő szinten futó utat egyszerre kiszolgálni. Ez **M3** feladata (a terep az út széléhez igazodó háló).
  - **Következő lépések:**
    - **M2/2 kész:** gráf módban rámpát csak az az út kap, amelyik a szerkezet végcsomópontján átmegy vagy ott kezdődik. Az alatta vagy mellette elhaladó út nem.
      - Tokió lépcső5 26,1 → 7,3 (az alap 18,1!), lépcső15 6 → 4,7, csempehatár 0,3 → 0.
      - Hongkong lépcső5 48,8 → 38,5, csomópont-eltérés 6,8 → 5%.
      - Romlás: Mumbai lépcső5 2,2 → 6,4. Egy mellékút 12 m-re a hídvégtől indul, nem a végcsomóponthoz csatlakozik; a régi közelség alapú szabály véletlenül megemelte. Két köztes szabályt kipróbáltam, egyik sem jó (Hongkong romlott). Megoldás: M2/5, a rámpa a csatlakozó hálózaton topológia szerint terjed.
      - Tabán „lebeg” nem ettől van (9 maradt); a fa egy ütközési listán kívüli felület fölött áll – nyitott.
    - **M2/3 kész:** az alagút is a gráfból áll össze. Közben javítva egy saját hibám: az M2/1 csere az alagútprofilban nem létező változóra hivatkozott, így ott gráf módban minden alagút hibával leállt (az élő v32-t nem érintette). Az M2/2-es tokiói számok ezért túl jók voltak: alagutakkal Tokió lépcső5 9,4.
    - **Fő lelet:** a v31-es hídvég/alagútkapu-lánc (csempénként számolt, támfalas) a gráffal már árt. Kikapcsolva gráf módban az alaphoz képest: lépcső5 Tokió 18,1 → 5,5, Dubai 6,7 → 0,9, Mumbai 2,6 → 0,9, Hongkong 58,4 → 39,4; Hongkong csomópont-eltérés 6,7 → 1,9%; Dubai csomópont-eltérés 0. Viszont a hídvég-eltérés 19 → 57, mert a hídvégi bekötést eddig ez a lánc végezte (pl. Rákóczi híd: az út 5 m-rel a pálya alatt végződik).
      - Kipróbálva, nem segített: minden gráfos hídvégre rámpa (57 → 56). Az ok: a rámpa a „simított terephez” méri a szintkülönbséget, de a rakparton a végleges terep mélyebben van.
      - **Következő (M2/5):** a hídvégi bekötés a végleges felülethez mérve, topológiából (a lánc kiváltása), utána a lánc gráf módban kikapcsolható.
    - **M2/5 (folyamatban), mérve lánc nélkül, gráffal:**
      - Kész: az alagútkapu a ráfutó út szintjén van, a pálya befelé ereszkedik a takarás alá. Tokió lépcső5 5,5 → 4,5, Hongkong max 14,9 → 12 m; a Rákóczi hídnál a kapu 5 m → 0,9 m.
      - Kipróbálva és elvetve (mért romlás):
        - minden hídvégre rámpa (hídvég 57 → 56, hatástalan);
        - hídvég a javított rácsterephez mérve (hatástalan, betöltés kb. kétszeres);
        - a terep fölött 1 m-nél magasabb rámparész saját szinten (Rákóczi lépcsők 4,6 → 1,2 m, de Mumbai csomópont 0 → 16%, Hongkong 1,9 → 11%);
        - csomópontonkénti rámpaterjesztés minden irányba (Mumbai csomópont 16,7%, lassú).
      - Tanulság: a hídvég mellett a 6,5 m-es terepcellában nem fér el a töltés és az alatta átmenő utca. A ráfutó útnak saját felület kell, de ezt csomópontonként, egységesen kell eldönteni: egy csomópont minden útja vagy a terepen fut, vagy saját szinten. Ez közös csomóponti megoldást kíván (egy optimalizálás a csomópontmagasságokra, a saját szint mint döntési változó), nem utólagos foltozást. Ez lesz a következő kör.
      - **Irányváltás (mérés alapján):** a régi lánc gráf móddal és az új alagútkapuval együtt már jó. A dubai 1,64 m-es csomóponti hibát a régi kapuszint okozta, nem a lánc. Gráf + lánc (`m25c`) az élő alaphoz képest:
        - hídvég-eltérés 19 → 16, T-csomópont 13 → 9;
        - Dubai lépcső5 6,7 → 1,7, csomópont-eltérés 1,5% → 0; Tokió lépcső5 18,1 → 11,4; szakadás 34 → 4.
        - Romlás: Tokió lépcső15 3,6 → 6,6, max 1,15 → 2,41, csomópont-eltérés 0 → 0,8%; Mumbai lépcső5 2,6 → 6,4, csomópont-eltérés 0 → 0,7% (lánc nélkül Mumbai 0,9: a hídvégi lánc okozza); Hongkong max 5,3 → 12 m.
        - Kipróbálva és elvetve: lánc csak hídvégnél, alagútkapunál nem. Tokió javult, de hídvég 16 → 31 (a budapesti aluljárókapukhoz kell).
      - **Kész (m31):** a láncban minden lánc lefut, és egy csomópont minden útvége ugyanazt, a legnagyobb emelést kapja (eddig az első lánc „nyert”, a többi út a csomópontban lépcsőt kapott). Az élő alaphoz képest:
        - hídvég-eltérés 19 → 4, T-csomópont 13 → 8;
        - csomópont-eltérés mindenhol 0, kivéve Hongkong (6,7 → 2,5%);
        - lépcső5: Tokió 18,1 → 11,7, Dubai 6,7 → 2,4, Hongkong 58,4 → 44,5; szakadás 34 → 4.
        - Még romlás: Mumbai lépcső5 2,6 → 6,4; Tokió lépcső15 3,6 → 6,8, max 1,15 → 2,41; Hongkong max 5,3 → 12 m; Rio villamos-szakadás 3, határ 1%; Tabán lebeg 2 → 9; Lisszabon max 0,37 → 0,97.
      - **Kész (m33):** a gráfos szerkezetprofil szerkezetenként egyszer számolódik (eddig minden darab és minden szomszéd csempe újraszámolta). Minőség változatlan, betöltés: Dubai 79 → 57 s, Hongkong 50 → 36 s, Rio 42 → 31 s (a híd/alagút lépés Dubaiban 18,9 → 10 s).
      - Kipróbálva, elvetve: a csomóponti szalagemelés irány nélkül (Mumbai nem javult, Hongkong romlott); a bejárás tárolása (nem az a drága).
      - Hongkong 12 m-es törése: egy hegyoldali gyalogút alagútkapu fölött; a terep ott 16 m-t esik 14 m-en, az alagút bevágása alá ásva. Nyitott.
      - Következő: Mumbai/Tokió lépcső a hídvégi láncnál (egy csomópontban több, eltérő magasságú útszalag fedi egymást), Hongkong törése.
      - Kipróbálva, elvetve (2 próba, a szabály szerint megállás és felmérés):
        - csomóponti szalagemelés irány nélkül;
        - csúcsonkénti emelés (Mumbai 6,4 → 7,8, Tokió 11,4 → 14,3, Dubai 2,4 → 3,4).
        Következő lépésnek nem újabb próbálkozás jön, hanem pontos felmérés: melyik felület melyik lépésből jön abban a csomópontban.
      - **Hiba javítva (m36):** a `covered=yes` (tető alatt, talajszinten: kocsiszín, árkád, épület alatti behajtó) eddig alagútnak számított, és alagútprofil híján kimaradt. Most talajszinti. Rio szakadás 3 → 1; a maradék egy valódi ütközőbak 2,5 m-re a párhuzamos csonk végétől (hamis találat). Mellékhatás: Dubai lépcső5 2,4 → 2,8 (a fedett behajtók most a régi lépéseken mennek át) – az M2/8-hoz írva.
      - Egy kör alatt a betöltési idők 10–20 s-mal nőttek ugyanarra a kódra is (SF változatlan) – a gép terheltsége; időt csak üres gépen mérni.
    - M2/4: Tokió többszintű csomópontjai: lépcső5 18 → 26 gráffal.
    - M2/5: a csomópontok magassága egy közös megoldásból.
