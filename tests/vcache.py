"""Kész-csempe gyorsítótár próbája: A hely betöltése, máshová ugrás, vissza A-ra; idők és a pálya egyezése. python3 vcache.py LAT LON LAT2 LON2"""
from vreal import *
import sys,time,json
la,lo,la2,lo2=map(float,sys.argv[1:5])
DUMP="""()=>{const v=window.__vj,o={};for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;const a=ch.rseg,r=[];for(let k=0;k<a.length;k+=14)r.push(+a[k+2].toFixed(2),+a[k+5].toFixed(2));o[ch.key]=r;}return o;}"""
def go(pg,a,b):
    t=time.time();pg.evaluate(f"()=>window.__vj.jump({a},{b})");ts=None
    for i in range(3000):
        pg.wait_for_timeout(100)
        if ts is None and pg.evaluate("()=>window.__vj.car.spawned"):ts=time.time()-t
        if pg.evaluate("()=>window.__vj.car.spawned&&[...window.__vj.chunks.values()].filter(c=>c.state!=='ready').length===0"):break
    return round(ts or -1,1),round(time.time()-t,1)
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    print('első',go(pg,la,lo),flush=True);pg.wait_for_timeout(3000);A=pg.evaluate(DUMP)
    print('máshol',go(pg,la2,lo2),flush=True);pg.wait_for_timeout(2000)
    print('vissza',go(pg,la,lo),flush=True);pg.wait_for_timeout(3000);B=pg.evaluate(DUMP)
    ks=set(A)&set(B);bad=[k for k in ks if A[k]!=B[k]]
    print('közös csempe',len(ks),'eltér',len(bad))
    br.close()
