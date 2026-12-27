"""Villamossín és a mellette futó út/híd felszínének szintkülönbsége egy pont körül. python3 vtramhid.py LAT LON [SUGÁR]"""
from vreal import *
import sys,json
la,lo=float(sys.argv[1]),float(sys.argv[2]);R=float(sys.argv[3]) if len(sys.argv)>3 else 450
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(5000)
    r=pg.evaluate("""(R)=>{const v=window.__vj,c=v.car;const H=[];for(const ch of v.chunks.values()){if(ch.state!=='ready'||!ch.tseg)continue;const a=ch.tseg;for(let k=0;k<a.length;k+=6){if(Math.hypot(a[k]-c.x,a[k+1]-c.z)>R)continue;const L=Math.hypot(a[k+3]-a[k],a[k+4]-a[k+1]);for(let s=0;s<L;s+=3){const t=s/L,x=a[k]+(a[k+3]-a[k])*t,z=a[k+1]+(a[k+4]-a[k+1])*t,y=a[k+2]+(a[k+5]-a[k+2])*t;
     let best=null;for(const o of [-9,-6,-4,4,6,9]){const dx=(a[k+4]-a[k+1])/L*o,dz=-(a[k+3]-a[k])/L*o;const sy=v.surfaceAt(x+dx,z+dz,y+8);if(sy==null)continue;const d=y-sy;if(best==null||Math.abs(d)<Math.abs(best))best=d;}
     if(best!=null)H.push([Math.round(x-c.x),Math.round(z-c.z),+best.toFixed(2)]);}}}
     const ab=H.map(h=>Math.abs(h[2])),n=ab.length,gt1=ab.filter(x=>x>1).length,gt3=ab.filter(x=>x>3).length;H.sort((p,q)=>Math.abs(q[2])-Math.abs(p[2]));return {n,gt1,gt3,max:H[0],worst:H.slice(0,6)};}""",R)
    print('RES',json.dumps(r));br.close()
