"""Út-szabadság: a járható utak tengelyétől mért legkisebb faltávolság (épület, támfal, oszlop).
használat: python3 vclear.py NÉV LAT LON [SUGÁR_m]
kimenet: egy sor: szűk helyek / km (tengely–fal < 1,35 m) és falon átmenő tengely / km
"""
from vreal import *
import sys, json

name = sys.argv[1]; la = float(sys.argv[2]); lo = float(sys.argv[3])
R = float(sys.argv[4]) if len(sys.argv) > 4 else 450

JS = r"""
(R)=>{const v=window.__vj,c=v.car,cx=c.x,cz=c.z;const W=new Map(),wl=[];
 for(const ch of v.chunks.values()){if(ch.state!=='ready'||!ch.cseg)continue;const a=ch.cseg;for(let k=0;k<a.length;k+=6){const i=wl.length;wl.push([a[k],a[k+1],a[k+2],a[k+3],a[k+4],a[k+5],ch.csrc?ch.csrc[k/6]:-1]);
  for(let gx=Math.floor(Math.min(a[k],a[k+2])/8)-1;gx<=Math.floor(Math.max(a[k],a[k+2])/8)+1;gx++)for(let gz=Math.floor(Math.min(a[k+1],a[k+3])/8)-1;gz<=Math.floor(Math.max(a[k+1],a[k+3])/8)+1;gz++){const kk=gx*100003+gz;let l=W.get(kk);if(!l)W.set(kk,l=[]);l.push(i);}}}
 const sd=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));return Math.hypot(x-ax-dx*t,z-az-dz*t);};
 let km=0,tight=0,thru=0;const seen=new Set(),pts=[];
 for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;const a=ch.rseg;for(let k=0;k<a.length;k+=14){if(a[k+9]>1||a[k+7])continue;
  const mx=(a[k]+a[k+3])/2,mz=(a[k+1]+a[k+4])/2;if(Math.hypot(mx-cx,mz-cz)>R)continue;const key=[a[k],a[k+1],a[k+3],a[k+4]].map(q=>Math.round(q*2)).join(',');if(seen.has(key))continue;seen.add(key);
  const L=Math.hypot(a[k+3]-a[k],a[k+4]-a[k+1]);km+=L/1000;const n=Math.max(1,Math.round(L/2));
  for(let s=0;s<n;s++){const f=(s+.5)/n,x=a[k]+(a[k+3]-a[k])*f,z=a[k+1]+(a[k+4]-a[k+1])*f,y=a[k+2]+(a[k+5]-a[k+2])*f;let md=1e9,ms=-1;
   const l=W.get(Math.floor(x/8)*100003+Math.floor(z/8));if(l)for(const i of l){const w=wl[i];if(w[4]>y+1.4||w[5]<y+.3)continue;{const d2=sd(x,z,w[0],w[1],w[2],w[3]);if(d2<md){md=d2;ms=w[6];}}}
   if(md<1.35){tight++;if(md<.3)thru++;if(pts.length<4000)pts.push([+x.toFixed(1),+z.toFixed(1),+md.toFixed(2),a[k+6],ms]);}}}}
 return {km:+km.toFixed(2),tight,thru,pts};}
"""

with sync_playwright() as p:
    br, pg, logs = setup_real(p)
    pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload(); wait_ready(pg, 120); pg.click('#go'); pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})"); wait_ready(pg, 300); pg.wait_for_timeout(6000)
    r = pg.evaluate(JS, R)
    json.dump(r, open(f'/tmp/clr_{name}.json', 'w'))
    km = max(r['km'], .01)
    print('SZABAD', name, 'km', r['km'], 'szűk/km', round(r['tight'] / km, 1), 'átmenő/km', round(r['thru'] / km, 1), flush=True)
    br.close()
