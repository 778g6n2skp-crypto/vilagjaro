"""Kép egy, az ugrási ponthoz képest megadott helyről. python3 vhely.py NÉV LAT LON DX DZ IRÁNY_FOK [ZOOM] [DŐLÉS]"""
from vreal import *
import sys,math
name=sys.argv[1];la,lo=float(sys.argv[2]),float(sys.argv[3]);dx,dz,hd=float(sys.argv[4]),float(sys.argv[5]),float(sys.argv[6]);zm=float(sys.argv[7]) if len(sys.argv)>7 else 1.0;pt=float(sys.argv[8]) if len(sys.argv)>8 else .35
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(7000)
    pg.evaluate(f"()=>{{const v=window.__vj,c=v.car;const T0=v.toXZ({la},{lo});c.x=T0[0]+{dx};c.z=T0[1]+{dz};const s=v.surfaceAt(c.x,c.z,c.y+30);c.y=s+.6;c.h={math.radians(hd)};c.vF=0;v.sim(.3);v.camSet(0,{zm},{pt});}}");pg.wait_for_timeout(3000)
    pg.screenshot(path=f'/tmp/kep_{name}.png');br.close()
