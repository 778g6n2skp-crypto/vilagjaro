"""rseg-szakaszok egy pont körül: python3 vseg.py LAT LON X Z [R]"""
from vreal import *
import sys
la,lo,X,Z=map(float,sys.argv[1:5]);R=float(sys.argv[5]) if len(sys.argv)>5 else 15
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(3000)
    r=pg.evaluate("([X,Z,R])=>{const v=window.__vj,o=[];for(const ch of v.chunks.values()){const a=ch.rseg;for(let k=0;k<a.length;k+=14){const mx=(a[k]+a[k+3])/2,mz=(a[k+1]+a[k+4])/2;if(Math.hypot(mx-X,mz-Z)>R)continue;o.push([ch.key,+a[k].toFixed(1),+a[k+1].toFixed(1),+a[k+2].toFixed(2),+a[k+3].toFixed(1),+a[k+4].toFixed(1),+a[k+5].toFixed(2),a[k+6],a[k+7],a[k+9]]);}}return o;}",[X,Z,R])
    for q in sorted(r,key=lambda q:(q[1],q[2])): print(q)
    print('felszín',pg.evaluate(f"()=>window.__vj.surfDbg({X},{Z})"))
    br.close()
