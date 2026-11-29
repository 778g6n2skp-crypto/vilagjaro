"""Mikor indulhat a játékos: ugrás után az autó megjelenéséig eltelt idő, és a teljes betöltésig. python3 vspawn.py LAT LON"""
from vreal import *
import sys,time
la,lo=map(float,sys.argv[1:3])
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>{if('')localStorage.setItem('vj_nwk','')}".replace('$NWK',os.environ.get('NWK','')));pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    t=time.time();pg.evaluate(f"()=>window.__vj.jump({la},{lo})");ts=None
    for i in range(3000):
        pg.wait_for_timeout(100)
        if ts is None and pg.evaluate("()=>window.__vj.car.spawned"):
            ts=time.time()-t;pg.evaluate('()=>window.__vj.memdbg()');pg.wait_for_timeout(1500);print('PROF',pg.evaluate('()=>JSON.stringify(window.__memdbg&&window.__memdbg.prof)'))
        if pg.evaluate("()=>window.__vj.car.spawned&&[...window.__vj.chunks.values()].filter(c=>c.state!=='ready').length===0"): break
    print('INDULHAT',round(ts or -1,1),'MIND',round(time.time()-t,1),flush=True)
    br.close()
