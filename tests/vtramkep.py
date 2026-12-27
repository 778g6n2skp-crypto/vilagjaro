"""Kép a hídon futó villamosról: az autót a legmagasabban futó villamossín mellé teszi. python3 vtramkep.py NÉV LAT LON"""
from vreal import *
import sys,json
name=sys.argv[1];la,lo=float(sys.argv[2]),float(sys.argv[3]);TT=json.loads(sys.argv[4]) if len(sys.argv)>4 else None
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate('(t)=>{window.__T=t;}',TT);pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(8000)
    for i,(fr,side) in enumerate([(0.5,1),(0.8,-1)]):
        r=pg.evaluate("""([fr,side])=>{const v=window.__vj,c=v.car;const pts=[];for(const ch of v.chunks.values()){if(ch.state!=='ready'||!ch.tseg)continue;const a=ch.tseg;for(let k=0;k<a.length;k+=6){const x=(a[k]+a[k+3])/2,z=(a[k+1]+a[k+4])/2,y=(a[k+2]+a[k+5])/2;if(Math.hypot(x-c.x,z-c.z)>500)continue;const g=v.H?v.H(x,z):0;pts.push({x,z,y,h:Math.atan2(a[k+3]-a[k],a[k+4]-a[k+1]),dx:a[k+3]-a[k],dz:a[k+4]-a[k+1]});}}
          const T=window.__T?v.toXZ(...window.__T[fr<.6?0:1]):fr<.6?v.toXZ(47.5137,19.0490):v.toXZ(47.5150,19.0435);pts.sort((p,q)=>Math.hypot(p.x-T[0],p.z-T[1])-Math.hypot(q.x-T[0],q.z-T[1]));const q=pts[0];const L=Math.hypot(q.dx,q.dz)||1;
          c.x=q.x-q.dx/L*18+(q.dz/L)*7*side;c.z=q.z-q.dz/L*18-(q.dx/L)*7*side;const sy=v.surfaceAt(c.x,c.z,q.y+3);c.y=(sy??q.y)+.6;c.h=Math.atan2(-q.dx,-q.dz);c.vF=0;v.sim(.3);return [q.y,sy,c.h];}""",[fr,side])
        print(r);pg.evaluate("()=>{window.__vj.camSet(1,2.4,.8)}");pg.wait_for_timeout(3000);pg.screenshot(path=f'/tmp/kep_{name}_{i}.png')
    br.close()
