# Saját térképcsomagok (B fázis)

- `vj_reszletek.yml` – Planetiler-séma: nyers OSM-címkék z14-en (épületrészek, tetőforma, színek, sávok, szélesség, járda, fák, utcabútor, területek). Ez váltja ki a megbízhatatlan Overpass-lekérdezést.
  Ellenőrzés: `java -jar planetiler.jar verify vj_reszletek.yml`
  Gyártás: `java -Xmx6g -jar planetiler.jar generate-custom --schema=vj_reszletek.yml --area=hungary --output=vj_reszletek_hu.pmtiles`
- Alaptérkép (OpenMapTiles-séma, ugyanaz, mint az OpenFreeMap): `java -Xmx6g -jar planetiler.jar --area=hungary --maxzoom=14 --output=vj_alap_hu.pmtiles`
- A játék a `window.VJ_PACKS` listából olvassa a csomagokat: `'tiles/vj_alap_hu.pmtiles'` (alap) és `{url:'tiles/vj_reszletek_hu.pmtiles',kind:'detail'}`.
  Amit a csomag nem fed le, azt továbbra is az OpenFreeMap / Overpass adja.
