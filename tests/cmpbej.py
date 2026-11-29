"""Két bejárás összevetése: hibahelyek (15 m-en belüli azonos típusú események egy helynek számítanak) km-enként.
használat: python3 cmpbej.py RÉGI_KÖNYVTÁR ÚJ_KÖNYVTÁR"""
import json, math, os, sys
from collections import Counter
places = [l.split()[0] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'places.txt')) if l.strip()]
ORDER = ['borulás', 'leesés', 'út alatt', 'letérés', 'elakadás', 'ütközés', 'levegőben', 'döccenés']


def load(d, pl):
    f = os.path.join(d, f'bej_{pl}.json')
    if not os.path.exists(f): return None
    j = json.load(open(f)); cl = []
    for e in j['ev']:
        if not any(c['type'] == e['type'] and math.hypot(c['x'] - e['x'], c['z'] - e['z']) < 15 for c in cl): cl.append(e)
    return max(.1, j['km']), Counter(c['type'] for c in cl)


A, B = sys.argv[1], sys.argv[2]
# minőségi küszöb (elfogadva 2026-11-29): legfeljebb 1 hibahely/km, borulás és elakadás nincs
def kuszob(km, c): return sum(c.values()) / km <= 1 and c['borulás'] == 0 and c['elakadás'] == 0
print(f"{'hely':18} {'hiba/km':>13} " + ' '.join(f'{t[:7]:>9}' for t in ORDER) + '  küszöb')
ta = tb = ka = kb = 0; ok = np = 0
for pl in places:
    a, b = load(A, pl), load(B, pl)
    if not a or not b: continue
    np += 1; ok += kuszob(*b)
    na, nb = sum(a[1].values()), sum(b[1].values()); ta += na; tb += nb; ka += a[0]; kb += b[0]
    print(f"{pl:18} {na / a[0]:5.1f}→{nb / b[0]:5.1f} " + ' '.join(f"{str(a[1][t]) + '→' + str(b[1][t]):>9}" for t in ORDER) + ('  OK' if kuszob(*b) else '  –'))
print(f"{'összesen':18} {ta / max(ka, .1):5.1f}→{tb / max(kb, .1):5.1f}   hibahely {ta}→{tb}, km {ka:.0f}→{kb:.0f}, küszöbön belül {ok}/{np} hely")
