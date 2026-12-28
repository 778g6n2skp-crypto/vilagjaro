"""Útszakaszok (rseg) egy pont körül, csempénként. python3 vdbg.py UGRÁS_LAT UGRÁS_LON PONT_LAT PONT_LON [SUGÁR]"""
from vreal import *
import sys,json,os
la,lo,pla,plo=map(float,sys.argv[1:5]);R=float(sys.argv[5]) if len(sys.argv)>5 else 12
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}));localStorage.setItem('vj_dbg',%s)"%json.dumps(os.environ.get('VJ_DBG','{}')));pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(5000)
    pg.evaluate(f"()=>{{const v=window.__vj,c=v.car;const T=v.toXZ({pla},{plo});c.x=T[0];c.z=T[1];const s=v.surfaceAt(c.x,c.z,c.y+60);c.y=(s==null?c.y:s)+.6;c.vF=0;v.sim(.2);}}")
    wait_ready(pg,400);pg.wait_for_timeout(12000)
    pg.evaluate("()=>window.__SEG='%s'"%os.environ.get('VJ_SEG','rseg'))
    r=pg.evaluate(f"""()=>{{const v=window.__vj,[px,pz]=v.toXZ({pla},{plo}),out=[];for(const ch of v.chunks.values()){{const a=ch[window.__SEG||'rseg'];if(ch.state!=='ready'||!a)continue;
      const ST=window.__SEG==='tseg'?6:14;for(let k=0;k<a.length;k+=ST){{const dx=a[k+3]-a[k],dz=a[k+4]-a[k+1],l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((px-a[k])*dx+(pz-a[k+1])*dz)/l2));if(Math.hypot(px-a[k]-dx*t,pz-a[k+1]-dz*t)>{R})continue;
       out.push([ch.key,...Array.from(a.slice(k,k+ST)).map((q,i)=>i<6?+(i%3==2?q:q-(i%3==0?px:pz)).toFixed(2):q)]);}}}}return out;}}""")
    for o in r:
        print(json.dumps(o))
    br.close()
