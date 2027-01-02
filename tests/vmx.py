"""A max-metrika tüskéje egy pont körül: a ponthoz legközelebbi rseg mentén mintáz, ugyanúgy mint vworld. python3 vmx.py UGRÁS_LAT UGRÁS_LON PONT_LAT PONT_LON"""
from vreal import *
import sys,json,os
la,lo,pla,plo=map(float,sys.argv[1:5])
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}));localStorage.setItem('vj_dbg',%s)"%json.dumps(os.environ.get('VJ_DBG','{}')));pg.reload()
    wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(5000)
    r=pg.evaluate(f"""()=>{{const v=window.__vj,[px,pz]=v.toXZ({pla},{plo}),out=[];for(const ch of v.chunks.values()){{if(ch.state!=='ready')continue;const a=ch.rseg;for(let k=0;k<a.length;k+=14){{if(a[k+9]>1)continue;
    const dx=a[k+3]-a[k],dz=a[k+4]-a[k+1],L=Math.hypot(dx,dz);if(L<2)continue;const t0=((px-a[k])*dx+(pz-a[k+1])*dz)/(L*L);if(t0<-.02||t0>1.02)continue;const qx=a[k]+dx*t0,qz=a[k+1]+dz*t0;if(Math.hypot(qx-px,qz-pz)>1)continue;
    const ys=[],dd=[];for(let s=0;s<=L;s+=.5){{const t=s/L,x=a[k]+dx*t,z=a[k+1]+dz*t,y0=a[k+2]+(a[k+5]-a[k+2])*t;let y=v.surfaceAt(x,z,(ys.length?ys[ys.length-1]:y0));ys.push(y);dd.push([+s.toFixed(1),y==null?null:+y.toFixed(2),+y0.toFixed(2),JSON.stringify(v.surfDbg(x,z))]);}}out.push([ch.key,k,a.slice(k,k+10).map(q=>+(+q).toFixed(2)),dd]);}}}}return out;}}""")
    for c in r:
        print('===',c[0],c[1],c[2])
        for q in c[3]: print(q)
    br.close()
