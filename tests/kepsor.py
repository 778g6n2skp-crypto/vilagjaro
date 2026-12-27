"""Rögzített képsor: helyenként két kép (madártávlat és közeli üldözőnézet).
python3 kepsor.py KIMENETI_MAPPA [név ...]   (a helyek: kepsor.txt)"""
from vreal import *
import sys,math,os
out=sys.argv[1];sel=set(sys.argv[2:]);os.makedirs(out,exist_ok=True)
H=[l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kepsor.txt')) if l.strip()]
for nm,la,lo,hd in H:
    if sel and nm not in sel: continue
    with sync_playwright() as p:
        br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
        pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
        wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
        pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(6000)
        for i,(m,z,pt) in enumerate([(1,2.6,1.1),(0,1.4,.45)]):
            pg.evaluate(f"()=>{{const v=window.__vj,c=v.car;c.h={math.radians(float(hd))};c.vF=0;v.sim(.3);v.camSet({m},{z},{pt});}}");pg.wait_for_timeout(2500)
            pg.screenshot(path=os.path.join(out,f'{nm}_{i}.png'))
        err=[l for l in logs if 'PAGEERROR' in l]
        if err: print('HIBA',nm,err[:2])
        br.close()
print('kész',out)
