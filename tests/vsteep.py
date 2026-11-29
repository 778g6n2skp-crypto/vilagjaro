"""Meredek útszakaszok: a rseg-ben a valóságban lehetetlen emelkedők (>|g|) listája.
használat: python3 vsteep.py LAT LON [R] [G]"""
from vreal import *
import sys, json
la=float(sys.argv[1]);lo=float(sys.argv[2]);R=float(sys.argv[3]) if len(sys.argv)>3 else 400;GG=float(sys.argv[4]) if len(sys.argv)>4 else .35
JS=r"""([R,GG])=>{const v=window.__vj,c=v.car;let km=0,n=0,nm=0;const out=[];const seen=new Set();
 for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;const a=ch.rseg;for(let k=0;k<a.length;k+=14){if(a[k+9]>1)continue;const mx=(a[k]+a[k+3])/2,mz=(a[k+1]+a[k+4])/2;if(Math.hypot(mx-c.x,mz-c.z)>R)continue;
  const key=[a[k],a[k+1],a[k+3],a[k+4]].map(q=>Math.round(q*2)).join(',');if(seen.has(key))continue;seen.add(key);const L=Math.hypot(a[k+3]-a[k],a[k+4]-a[k+1]);km+=L/1000;if(L<.05)continue;const g=Math.abs(a[k+5]-a[k+2])/L;
  if(g>GG){n++;if(out.length<60)out.push([+mx.toFixed(1),+mz.toFixed(1),+L.toFixed(2),+(a[k+5]-a[k+2]).toFixed(2),a[k+7],a[k+9],+a[k+6].toFixed(1),a[k+13]]);}}}
 return {km:+km.toFixed(2),n,out};}"""
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(6000)
    r=pg.evaluate(JS,[R,GG]);print('MEREDEK km',r['km'],'n',r['n'],'per km',round(r['n']/max(.01,r['km']),1))
    for q in r['out']: print(q)
    br.close()
