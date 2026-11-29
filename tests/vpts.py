"""Pontvizsgálat: a bejárás eseményhelyein a közeli falak (forráskód) és az út adatai.
használat: python3 vpts.py NÉV LAT LON  (a /tmp/bej_NÉV.json eseményeiből)"""
from vreal import *
import sys, json
name=sys.argv[1];la=float(sys.argv[2]);lo=float(sys.argv[3])
ev=[e for e in json.load(open(f'/tmp/bej_{name}.json'))['ev'] if e['type'] in ('ütközés','elakadás','borulás','leesés','út alatt')]
JS=r"""(E)=>{const v=window.__vj;const out=[];const sd=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));return Math.hypot(x-ax-dx*t,z-az-dz*t);};
 for(const e of E){const fx=Math.sin(e.h),fz=Math.cos(e.h);const W=[];for(const ch of v.chunks.values()){if(!ch.cseg)continue;const a=ch.cseg;for(let k=0;k<a.length;k+=6){if(a[k+4]>e.y+.6||a[k+5]<e.y)continue;let d=1e9;for(const o of [1.3,-1.3,0])d=Math.min(d,sd(e.x+fx*o,e.z+fz*o,a[k],a[k+1],a[k+2],a[k+3]));if(d<1.6)W.push([+d.toFixed(2),ch.csrc?ch.csrc[k/6]:-1,+a[k+4].toFixed(1),+a[k+5].toFixed(1)]);}}
  let rd=null;for(const ch of v.chunks.values()){const a=ch.rseg;for(let k=0;k<a.length;k+=14){const d=sd(e.x,e.z,a[k],a[k+1],a[k+3],a[k+4]);if(d<a[k+6]+1&&(!rd||d<rd[0]))rd=[+d.toFixed(2),+a[k+6].toFixed(1),a[k+9],+(a[k+2]).toFixed(1),+(Math.atan2(a[k+5]-a[k+2],Math.hypot(a[k+3]-a[k],a[k+4]-a[k+1]))*100).toFixed(0)];}}
  out.push({t:e.type,x:e.x,z:e.z,y:e.y,W:W.sort((p,q)=>p[0]-q[0]).slice(0,3),rd,sf:v.surfDbg(e.x,e.z)});}return out;}"""
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(6000)
    for r in pg.evaluate(JS,ev): print(r)
    br.close()
