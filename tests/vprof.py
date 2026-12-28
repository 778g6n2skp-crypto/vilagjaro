"""Munkaszál-profil egy helyszínen: python3 vprof.py LAT LON"""
from vreal import *
import sys,json,os
la,lo=map(float,sys.argv[1:3])
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    t=time.time();pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);print('kesz',round(time.time()-t,1));pg.wait_for_timeout(3000)
    pg.evaluate("()=>{window.__memdbgs=[];window.__vj.memdbg()}");pg.wait_for_timeout(2000)
    r=pg.evaluate("()=>window.__memdbgs.map(s=>s.prof)")
    tot={}
    for d in r:
        for k,v in d.items():
            if isinstance(v,(int,float)): tot[k]=round(tot.get(k,0)+v,1)
            else: print('DBG',k,json.dumps(v))
    print(json.dumps(dict(sorted(tot.items(),key=lambda kv:-kv[1]))))
    br.close()
