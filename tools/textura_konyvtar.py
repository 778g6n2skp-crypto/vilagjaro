"""CC0 PBR-textúrakönyvtár építése az ambientCG-ről (a GitHub gépén fut, lásd .github/workflows/texturak.yml).
Minden anyagtípushoz a keresés legnépszerűbb találatai közül tölt le, és egységes formára hozza:
  assets/tex/<név>_c.jpg   szín (sRGB)
  assets/tex/<név>_n.jpg   normál (OpenGL, zöld fel)
  assets/tex/<név>_arm.jpg R = takarás (AO), G = érdesség, B = fémesség
  assets/tex/konyvtar.json leírás, forrás, licenc (CC0)
"""
import io, json, sys, time, zipfile, urllib.request, urllib.parse
from pathlib import Path
from PIL import Image

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else 'assets/tex'); OUT.mkdir(parents=True, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (vilagjaro texture fetch; CC0 assets)'}
# név: (keresőszó, hány darab, méret, valós méret m-ben egy textúraismétlésre)
KELL = {
    'aszfalt':   ('asphalt', 3, 1024, 4.0),
    'kockako':   ('paving stones', 3, 512, 2.0),
    'jarda':     ('tiles', 2, 512, 2.0),
    'fu':        ('grass', 3, 1024, 3.0),
    'erdotalaj': ('forest ground', 2, 512, 3.0),
    'fold':      ('ground', 2, 512, 3.0),
    'kavics':    ('gravel', 2, 512, 2.0),
    'szikla':    ('rock', 3, 1024, 6.0),
    'ho':        ('snow', 2, 512, 4.0),
    'homok':     ('sand', 2, 512, 3.0),
    'vakolat':   ('plaster', 4, 512, 3.0),
    'tegla':     ('bricks', 4, 512, 2.5),
    'beton':     ('concrete', 3, 512, 3.0),
    'cserep':    ('roofing tiles', 4, 512, 3.0),
    'badog':     ('corrugated steel', 2, 512, 2.0),
    'fa_burkolat': ('planks', 2, 512, 2.0),
    'kereg':     ('bark', 2, 512, 1.5),
    'fem':       ('metal', 2, 512, 1.0),
    'homlokzat': ('facade', 6, 1024, 8.0),
}

def get(url, tries=3):
    for a in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as r:
                return r.read()
        except Exception as e:
            print('  hiba:', url, e); time.sleep(3 * (a + 1))
    return None

def keres(q, n):
    url = 'https://ambientcg.com/api/v2/full_json?' + urllib.parse.urlencode(
        {'type': 'Material', 'q': q, 'sort': 'Popular', 'limit': max(10, n * 3), 'include': 'downloadData'})
    raw = get(url)
    if not raw: return []
    out = []
    for a in json.loads(raw).get('foundAssets', []):
        dl = None
        for cat in a.get('downloadFolders', {}).values():
            for d in cat.get('downloadFiletypeCategories', {}).get('zip', {}).get('downloads', []):
                if d.get('attribute') == '1K-JPG': dl = d.get('fullDownloadPath') or d.get('downloadLink')
        if dl: out.append((a['assetId'], dl))
        if len(out) >= n: break
    return out

def kep(z, *kulcs):
    for nm in z.namelist():
        low = nm.lower()
        if low.endswith(('.jpg', '.png')) and any(k in low for k in kulcs):
            return Image.open(io.BytesIO(z.read(nm)))
    return None

konyv = {'forras': 'ambientCG (https://ambientcg.com), CC0 1.0', 'anyagok': {}}
for nev, (q, n, meret, m) in KELL.items():
    talalt = keres(q, n)
    print(nev, q, '->', [t[0] for t in talalt])
    for i, (aid, url) in enumerate(talalt):
        raw = get(url)
        if not raw: continue
        try: z = zipfile.ZipFile(io.BytesIO(raw))
        except zipfile.BadZipFile: print('  rossz zip', aid); continue
        c = kep(z, '_color', '_albedo', '_basecolor')
        nrm = kep(z, '_normalgl', '_normal_gl') or kep(z, '_normal')
        if c is None or nrm is None: print('  hiányos', aid); continue
        rough = kep(z, '_roughness'); ao = kep(z, '_ambientocclusion', '_ao.'); met = kep(z, '_metalness', '_metallic')
        S = (meret, meret)
        c = c.convert('RGB').resize(S, Image.LANCZOS); nrm = nrm.convert('RGB').resize(S, Image.LANCZOS)
        L = lambda im, v: (im.convert('L').resize(S, Image.LANCZOS) if im is not None else Image.new('L', S, v))
        arm = Image.merge('RGB', (L(ao, 255), L(rough, 200), L(met, 0)))
        kulcs = f'{nev}{i+1}'
        c.save(OUT / f'{kulcs}_c.jpg', quality=88); nrm.save(OUT / f'{kulcs}_n.jpg', quality=92); arm.save(OUT / f'{kulcs}_arm.jpg', quality=90)
        konyv['anyagok'][kulcs] = {'tipus': nev, 'ambientcg': aid, 'meret_px': meret, 'ismetles_m': m}
        print('  ok', kulcs, aid)
(OUT / 'konyvtar.json').write_text(json.dumps(konyv, ensure_ascii=False, indent=1))
print('összesen', len(konyv['anyagok']), 'anyag')
