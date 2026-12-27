"""Úthálózat-gráf csomag a nyers OSM-ből (M1).

Bemenet: egy vagy több .osm / .osm.gz / .osm.pbf fájl.
Kimenet: PMTiles-archívum, z14 csempénként egy gzip-elt JSON:
  {"v":1,"x":..,"y":..,
   "n":[[osm_id, lon*1e7, lat*1e7, fok], ...],          # csomópontok (fok: hány út-szakasz használja az egész adatban)
   "w":[[way_id, címke_index, [csomópont-indexek], kezdet_vágott, vég_vágott, első_csúcs_sorszáma], ...],
   "t":[{címkék}, ...],                                   # címkekészletek (ismétlődők egyszer)
   "b":[[way_id, [[lon7,lat7],...]], ...]}                # hídterületek (man_made=bridge)
A csempébe az út azon szakaszai kerülnek, amelyek a csempe 80 m-es szegélyén belül vannak; a darab a teljes út azonosítóját
és a csúcsok eredeti sorszámát hordozza, így a szomszéd csempék darabjai pontosan összefűzhetők.

használat: python3 grafcsomag.py KIMENET.pmtiles BEMENET [BEMENET ...]
"""
import sys, math, json, gzip, os, collections
import osmium
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid, TileType, Compression

Z = 14
MARGIN_M = 80
KEEP = {'highway', 'railway', 'service', 'lanes', 'lanes:forward', 'lanes:backward', 'width', 'oneway', 'junction', 'layer', 'level',
        'bridge', 'bridge:structure', 'tunnel', 'covered', 'maxspeed', 'surface', 'name', 'ref', 'sidewalk', 'sidewalk:both',
        'sidewalk:left', 'sidewalk:right', 'footway', 'tram', 'embankment', 'cutting', 'access', 'motor_vehicle', 'area', 'incline',
        'turn:lanes', 'placement', 'man_made', 'usage'}
HW = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'road',
      'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'pedestrian', 'footway', 'path', 'cycleway',
      'steps', 'track', 'busway', 'raceway'}
RW = {'tram', 'rail', 'light_rail', 'subway', 'narrow_gauge'}


def lon2fx(lon): return (lon + 180) / 360 * (1 << Z)
def lat2fy(lat):
    s = math.sin(math.radians(lat)); return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * (1 << Z)


class H(osmium.SimpleHandler):
    def __init__(s):
        super().__init__(); s.ways = []; s.br = []; s.deg = collections.Counter(); s.nodes = {}; s.seen = set()
    def way(s, w):
        if w.id in s.seen: return  # átfedő bemeneti fájlok: egy út csak egyszer
        t = w.tags; hw = t.get('highway'); rw = t.get('railway')
        isb = t.get('man_made') == 'bridge'
        if not ((hw in HW) or (rw in RW) or isb): return
        if (hw in HW or rw in RW) and t.get('area') == 'yes' and hw not in ('pedestrian',): return
        try:
            nds = [(n.ref, n.lon, n.lat) for n in w.nodes]
        except osmium.InvalidLocationError:
            return
        if len(nds) < 2: return
        s.seen.add(w.id)
        tags = {k: v for k, v in t if k in KEEP}
        if isb and not (hw in HW or rw in RW):
            s.br.append((w.id, [(lo, la) for _, lo, la in nds])); return
        s.ways.append((w.id, tags, nds))
        for i, (nid, lo, la) in enumerate(nds):
            s.nodes[nid] = (lo, la)
            # fok: végpont 1-et, belső pont 2-t ad (így a csomópont = fok>=3, vagy útvég, ahol más út is kezdődik)
            s.deg[nid] += 1 if i in (0, len(nds) - 1) else 2


def main():
    out = sys.argv[1]; ins = sys.argv[2:]
    h = H()
    for f in ins:
        if f.endswith('.osm.gz'):
            import tempfile, shutil
            tmp = tempfile.NamedTemporaryFile(suffix='.osm', delete=False)
            with gzip.open(f, 'rb') as g: shutil.copyfileobj(g, tmp)
            tmp.close(); h.apply_file(tmp.name, locations=True); os.unlink(tmp.name)
        else:
            h.apply_file(f, locations=True)
    print(f'utak: {len(h.ways)}, hídterület: {len(h.br)}, csomópont: {len(h.nodes)}', file=sys.stderr)
    tiles = collections.defaultdict(lambda: {'n': {}, 'w': [], 'b': []})
    tagidx = {}; tagl = []

    def tag_id(tg):
        k = json.dumps(tg, sort_keys=True, ensure_ascii=False)
        if k not in tagidx: tagidx[k] = len(tagl); tagl.append(tg)
        return tagidx[k]

    def simplify(nds, tol=0.4):
        # Douglas–Peucker méterben; a közös csomópontokat (fok>2) és a végpontokat mindig megtartja
        if len(nds) < 3: return nds
        la0 = math.radians(nds[0][2]); kx = 111320 * math.cos(la0); ky = 110574
        P = [((lo - nds[0][1]) * kx, (la - nds[0][2]) * ky) for _, lo, la in nds]
        keep = [False] * len(nds); keep[0] = keep[-1] = True
        for i, (nid, _, _) in enumerate(nds):
            if h.deg[nid] > 2: keep[i] = True
        anchors = [i for i in range(len(nds)) if keep[i]]
        def dp(a, b):
            if b <= a + 1: return
            ax, ay = P[a]; bx, by = P[b]; dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy or 1e-9; bd = -1; bi = -1
            for i in range(a + 1, b):
                px, py = P[i]; t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / l2)); d = math.hypot(px - ax - dx * t, py - ay - dy * t)
                if d > bd: bd, bi = d, i
            if bd > tol: keep[bi] = True; dp(a, bi); dp(bi, b)
        for a, b in zip(anchors, anchors[1:]): dp(a, b)
        return [nds[i] for i in range(len(nds)) if keep[i]]
    nv0 = nv1 = 0
    for wid, tg, nds in h.ways:
        ti = tag_id(tg)
        nv0 += len(nds); nds = simplify(nds); nv1 += len(nds)
        # csempe-tartomány csúcsonként (szegéllyel)
        fx = [lon2fx(lo) for _, lo, la in nds]; fy = [lat2fy(la) for _, lo, la in nds]
        lat0 = nds[0][2]; mpt = 40075016.7 * math.cos(math.radians(lat0)) / (1 << Z); mg = MARGIN_M / mpt
        cand = set()
        for x, y in zip(fx, fy):
            for X in range(int(math.floor(x - mg)), int(math.floor(x + mg)) + 1):
                for Y in range(int(math.floor(y - mg)), int(math.floor(y + mg)) + 1): cand.add((X, Y))
        for i in range(1, len(nds)):  # hosszú szakasz által érintett csempék
            a, b = (fx[i - 1], fy[i - 1]), (fx[i], fy[i]); L = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
            for k in range(1, int(L * 4) + 1):
                q = k / (int(L * 4) + 1); cand.add((int(math.floor(a[0] + (b[0] - a[0]) * q)), int(math.floor(a[1] + (b[1] - a[1]) * q))))
        for (X, Y) in cand:
            inn = [X - mg <= fx[i] <= X + 1 + mg and Y - mg <= fy[i] <= Y + 1 + mg for i in range(len(nds))]
            # szakasz akkor kell, ha bármelyik végpontja bent van, vagy átszeli a csempét
            keep = [False] * len(nds)
            for i in range(1, len(nds)):
                a = (fx[i - 1], fy[i - 1]); b = (fx[i], fy[i])
                if inn[i - 1] or inn[i] or (min(a[0], b[0]) <= X + 1 + mg and max(a[0], b[0]) >= X - mg and min(a[1], b[1]) <= Y + 1 + mg and max(a[1], b[1]) >= Y - mg):
                    keep[i - 1] = keep[i] = True
            T = tiles[(X, Y)]; i = 0
            while i < len(nds):
                if not keep[i]: i += 1; continue
                j = i
                while j + 1 < len(nds) and keep[j + 1]: j += 1
                if j > i:
                    idx = []
                    for q in range(i, j + 1):
                        nid, lo, la = nds[q]
                        if nid not in T['n']: T['n'][nid] = len(T['n'])
                        idx.append(T['n'][nid])
                    T['w'].append([wid, ti, idx, 1 if i > 0 else 0, 1 if j < len(nds) - 1 else 0, i])
                i = j + 1
    print(f'töréspontok: {nv0} -> {nv1}', file=sys.stderr)
    for wid, pts in h.br:
        xs = [lon2fx(lo) for lo, la in pts]; ys = [lat2fy(la) for lo, la in pts]
        for X in range(int(min(xs)), int(max(xs)) + 1):
            for Y in range(int(min(ys)), int(max(ys)) + 1):
                tiles[(X, Y)]['b'].append([wid, [[round(lo * 1e7), round(la * 1e7)] for lo, la in pts]])
    # csempénként csak a használt címkekészletek
    n_out = 0; tot = 0
    with open(out, 'wb') as fo:
        wr = Writer(fo)
        for (X, Y) in sorted(tiles, key=lambda k: zxy_to_tileid(Z, k[0], k[1])):
            T = tiles[(X, Y)]
            if not T['w'] and not T['b']: continue
            nl = [None] * len(T['n'])
            for nid, k in T['n'].items():
                lo, la = h.nodes[nid]; nl[k] = [nid, round(lo * 1e7), round(la * 1e7), h.deg[nid]]
            used = sorted({w[1] for w in T['w']}); remap = {u: k for k, u in enumerate(used)}
            for w in T['w']: w[1] = remap[w[1]]
            js = {'v': 1, 'x': X, 'y': Y, 'n': nl, 'w': T['w'], 't': [tagl[u] for u in used], 'b': T['b']}
            data = gzip.compress(json.dumps(js, separators=(',', ':'), ensure_ascii=False).encode(), 9)
            wr.write_tile(zxy_to_tileid(Z, X, Y), data); n_out += 1; tot += len(data)
        xs = [k[0] for k in tiles]; ys = [k[1] for k in tiles]
        def fx2lon(x): return x / (1 << Z) * 360 - 180
        def fy2lat(y): return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / (1 << Z)))))
        wr.finalize({'tile_type': TileType.UNKNOWN, 'tile_compression': Compression.GZIP, 'min_zoom': Z, 'max_zoom': Z,
                     'min_lon_e7': round(fx2lon(min(xs)) * 1e7), 'max_lon_e7': round(fx2lon(max(xs) + 1) * 1e7),
                     'min_lat_e7': round(fy2lat(max(ys) + 1) * 1e7), 'max_lat_e7': round(fy2lat(min(ys)) * 1e7),
                     'center_zoom': Z, 'center_lon_e7': round(fx2lon((min(xs) + max(xs) + 1) / 2) * 1e7), 'center_lat_e7': round(fy2lat((min(ys) + max(ys) + 1) / 2) * 1e7)},
                    {'name': 'vilagjaro-graf', 'format': 'json-gzip', 'v': 1, 'attribution': '© OpenStreetMap contributors'})
    print(f'csempék: {n_out}, méret: {tot / 1e6:.1f} MB', file=sys.stderr)


if __name__ == '__main__':
    main()
