"""A BeamNG.Earth nézegetőjének megnyitása néhány helyen, képek és számok mentése.
Használat: python nezegeto_kepek.py KIMENETI_MAPPA
A nézegető a http://127.0.0.1:47700/ címen fut (lásd .github/workflows/earthd-proba.yml)."""
import json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
HELYEK = [
    ('lanchid', 47.4990, 19.0436),      # Lánchíd, Clark Ádám tér, alagút
    ('margit_hid', 47.5130, 19.0470),   # Margit híd, villamos a hídon
    ('hongkong', 22.2810, 114.1580),    # többszintű csomópontok (nálunk a legrosszabb hely)
]
VAR = [60, 150, 270]                    # mp: ekkor készül kép a betöltés közben

def info(pg):
    return pg.evaluate("""()=>({status:document.getElementById('status')?.innerText||'',
      conn:document.getElementById('conn')?.innerText||'', info:document.getElementById('info')?.innerText||''})""")

eredmeny = {}
with sync_playwright() as p:
    br = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for nev, la, lo in HELYEK:
        pg = br.new_page(viewport={'width': 1600, 'height': 900})
        naplo = []
        pg.on('console', lambda m: naplo.append(f'{m.type}: {m.text}'[:300]))
        pg.on('pageerror', lambda e: naplo.append(f'PAGEERROR: {e}'[:300]))
        pg.goto(f'http://127.0.0.1:47700/#{la},{lo}', wait_until='domcontentloaded')
        t0 = time.time(); allapot = []
        for w in VAR:
            while time.time() - t0 < w:
                time.sleep(5)
            pg.screenshot(path=str(OUT / f'{nev}_{w}s.jpg'), type='jpeg', quality=82)
            allapot.append({'mp': w, **info(pg)})
        # két további nézet: körbefordulás egérhúzással, majd lejjebb ereszkedés
        box = {'x': 800, 'y': 450}
        for i, (dx, dy) in enumerate([(500, 0), (500, 120)]):
            pg.mouse.move(box['x'], box['y']); pg.mouse.down(); pg.mouse.move(box['x'] + dx, box['y'] + dy, steps=10); pg.mouse.up()
            time.sleep(8)
            pg.screenshot(path=str(OUT / f'{nev}_nezet{i+1}.jpg'), type='jpeg', quality=82)
        eredmeny[nev] = {'allapot': allapot, 'naplo': naplo[-60:]}
        pg.close()
    br.close()
(OUT / 'nezegeto.json').write_text(json.dumps(eredmeny, ensure_ascii=False, indent=1))
print(json.dumps({k: v['allapot'][-1] for k, v in eredmeny.items()}, ensure_ascii=False, indent=1))
