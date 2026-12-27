"""Madártávlati kép egy helyről (távoli, magas kamera). python3 vfelul.py NÉV LAT LON [IRÁNY]"""
from vreal import *
import sys,math
name=sys.argv[1];la,lo=float(sys.argv[2]),float(sys.argv[3]);d=float(sys.argv[4]) if len(sys.argv)>4 else 0
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(8000)
    pg.evaluate(f"()=>{{const v=window.__vj,c=v.car;c.h={math.radians(d)};c.vF=0;v.sim(.3);v.camSet(1,2.6,1.1);}}");pg.wait_for_timeout(3000)
    pg.screenshot(path=f'/tmp/kep_{name}.png')
    print('\n'.join(l[:300] for l in logs if 'PAGEERROR' in l)[:2000]);br.close()
