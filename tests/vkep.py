"""Fix nézetű képek egy helyről (régi–új összevetéshez): python3 vkep.py NÉV LAT LON [IRÁNY_FOK...]"""
from vreal import *
import sys,math
name=sys.argv[1];la,lo=float(sys.argv[2]),float(sys.argv[3]);dirs=[float(a) for a in sys.argv[4:]] or [0,120,240]
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(4000)
    for i,d in enumerate(dirs):
        pg.evaluate(f"()=>{{const v=window.__vj,c=v.car;c.h={math.radians(d)};c.vF=0;v.sim(.3);}}");pg.wait_for_timeout(2500)
        pg.screenshot(path=f'/tmp/kep_{name}_{i}.png')
    br.close()
