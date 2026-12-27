"""Mérés összevetése az alappal a TERV.md küszöbei szerint.
python3 osszevet.py ALAP_CÍMKE ÚJ_CÍMKE   (az eredmeny/ mappából)"""
import sys,json,os,re
A,B=sys.argv[1:3];D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'eredmeny')
def W(t):
    r={}
    for l in open(os.path.join(D,t+'_vilag.txt')):
        j=json.loads(l[4:]);r[j['name']]=j
    return r
def BR(t):
    r={}
    for l in open(os.path.join(D,t+'_hid.txt')):
        nm,js=l.split(' ',1);r[nm]=json.loads(js)
    return r
TOL={'lepcso5_km':.5,'lepcso15_km':.3,'max':.1,'lebeg':1,'sullyed':1,'szakadek_pct':.5,'plato_pct':.5,'uthiany_pct':.3,'lyuk':1,'feher_pct':.5}
ZERO=('hatar_lepcso_pct','csp_elteres_pct')
a,b=W(A),W(B);hiba=[];figy=[];javul=[]
for k in a:
    x,y=a[k],b.get(k)
    if not y or y.get('FAIL'): hiba.append(f'{k}: a mérés nem futott le');continue
    for m in ZERO:
        if y.get(m,0)>x.get(m,0)+1e-9: hiba.append(f'{k} {m}: {x.get(m)} → {y.get(m)}')
        elif y.get(m,0)<x.get(m,0): javul.append(f'{k} {m}: {x.get(m)} → {y.get(m)}')
    for m,t in TOL.items():
        if m not in x: continue
        if y.get(m,0)>x[m]*1.1+t: hiba.append(f'{k} {m}: {x[m]} → {y.get(m)}')
        elif y.get(m,0)<x[m]*.9-t: javul.append(f'{k} {m}: {x[m]} → {y.get(m)}')
    if y.get('betoltes_s',0)>x.get('betoltes_s',0)*1.1+2: figy.append(f"{k} betöltés: {x.get('betoltes_s')} → {y.get('betoltes_s')} mp")
try:
    ba,bb=BR(A),BR(B)
    for k in ba:
        for m in ('mismatch','tjunc'):
            if bb.get(k,{}).get(m,0)>ba[k].get(m,0): hiba.append(f'híd {k} {m}: {ba[k].get(m)} → {bb.get(k,{}).get(m)}')
            elif bb.get(k,{}).get(m,0)<ba[k].get(m,0): javul.append(f'híd {k} {m}: {ba[k].get(m)} → {bb[k].get(m)}')
except FileNotFoundError: figy.append('nincs hídmérés')
print('EREDMÉNY:','ÁTMENT' if not hiba else 'NEM MENT ÁT')
for h in hiba: print('  romlás:',h)
for h in figy: print('  figyelem:',h)
for h in javul: print('  javulás:',h)
