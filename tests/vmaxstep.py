"""A legnagyobb felületi lépcsők a járható utakon (vworld-mérés helyei): python3 vmaxstep.py LAT LON [N]"""
from vreal import *
import sys
la,lo=map(float,sys.argv[1:3]);NN=int(sys.argv[3]) if len(sys.argv)>3 else 8
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(5000)
    r=pg.evaluate("""(NN)=>{const v=window.__vj,c=v.car;const T=[];
      for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;const a=ch.rseg;for(let k=0;k<a.length;k+=14){if(a[k+9]>1)continue;if(Math.hypot(a[k]-c.x,a[k+1]-c.z)>350)continue;
        const dx=a[k+3]-a[k],dz=a[k+4]-a[k+1],L=Math.hypot(dx,dz);if(L<2)continue;const ys=[],xs=[];for(let s=0;s<=L;s+=.5){const t=s/L,x=a[k]+dx*t,z=a[k+1]+dz*t,y0=a[k+2]+(a[k+5]-a[k+2])*t;let y=v.surfaceAt(x,z,(ys.length?ys[ys.length-1]:y0));if(y==null||!isFinite(y))y=y0;ys.push(y);xs.push([x,z,y0]);}
        for(let i=1;i<ys.length-1;i++){const d2=Math.abs(ys[i+1]-2*ys[i]+ys[i-1]);if(d2>.3)T.push([+d2.toFixed(2),+xs[i][0].toFixed(1),+xs[i][1].toFixed(1),+xs[i][2].toFixed(2),ys.slice(Math.max(0,i-3),i+4).map(q=>+q.toFixed(2)),a[k+6],a[k+7],a[k+9],v.surfDbg(xs[i][0],xs[i][1]).map(q=>q[0]+':'+q[1]).join(' ')]);}}}
      T.sort((p,q)=>q[0]-p[0]);const o=[];for(const t of T){if(o.some(u=>Math.hypot(u[1]-t[1],u[2]-t[2])<6))continue;o.push(t);if(o.length>=NN)break;}return [c.x,c.z,o];}""",NN)
    print('autó',r[0],r[1])
    for q in r[2]: print(q)
    br.close()
