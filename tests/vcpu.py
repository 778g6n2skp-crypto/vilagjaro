"""Egy csempe tiszta feldolgozási ideje (minden adat már gyorsítótárban): a kezdő csempe újraépítése, szakaszonként. python3 vcpu.py LAT LON [N]"""
from vreal import *
import sys,time,json
la,lo=map(float,sys.argv[1:3]);N=int(sys.argv[3]) if len(sys.argv)>3 else 3
def prof(pg):
    pg.evaluate('()=>{window.__memdbgs=[];window.__vj.memdbg()}');pg.wait_for_timeout(600)
    L=pg.evaluate('()=>window.__memdbgs.map(s=>s.prof)');o={}
    for d in L:
        for k,v in (d or {}).items():
            if isinstance(v,(int,float)):o[k]=o.get(k,0)+v
    return o
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(3000)
    tot={}
    for i in range(N):
        a=prof(pg);t=time.time();pg.evaluate("()=>window.__vj.rebuildAt(window.__vj.car.x,window.__vj.car.z)")
        for j in range(600):
            pg.wait_for_timeout(100)
            if not pg.evaluate("()=>{const v=window.__vj;return [...v.chunks.values()].some(c=>c.rebuilding)}"):break
        dt=time.time()-t;b=prof(pg)
        d={k:b.get(k,0)-a.get(k,0) for k in b if b.get(k,0)-a.get(k,0)>0}
        if i>0:
            for k,v in d.items():tot[k]=tot.get(k,0)+v/(N-1)
        print('újraépítés',round(dt,2),'s',flush=True)
    print('CPU',json.dumps({k:round(v) for k,v in tot.items()}))
    br.close()
