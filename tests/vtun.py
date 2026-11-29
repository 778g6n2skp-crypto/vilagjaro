"""Alagutak: a betöltött körzet alagút-szakaszai (rseg 2-es jelzés), fedésük, és egy átvezetés képpel.
használat: python3 vtun.py NÉV LAT LON"""
from vreal import *
import sys, json, math
name=sys.argv[1];la=float(sys.argv[2]);lo=float(sys.argv[3])
JS=r"""()=>{const v=window.__vj,c=v.car;const T=[];for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;const a=ch.rseg;for(let k=0;k<a.length;k+=14){if(a[k+7]!==2)continue;
  const mx=(a[k]+a[k+3])/2,mz=(a[k+1]+a[k+4])/2,my=(a[k+2]+a[k+5])/2,tH=v.terrainH?v.terrainH(mx,mz):NaN;T.push([+mx.toFixed(1),+mz.toFixed(1),+my.toFixed(2),+(isNaN(tH)?-999:tH).toFixed(2),+(Math.hypot(mx-c.x,mz-c.z)).toFixed(0),a[k+9],a[k],a[k+1],a[k+2],a[k+3],a[k+4],a[k+5]]);}}
 return T;}"""
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(5000)
    T=pg.evaluate(JS)
    print('ALAGUT szakaszok',len(T))
    T.sort(key=lambda q:q[4])
    for q in T[:12]: print(q)
    print([l for l in logs if 'ERROR' in l or 'rror' in l][:5])
    if T:
        # a két legtávolabbi alagútpont = a két kapu; a kocsi a kapu előtt 30 m-rel, befelé nézve
        # a legközelebbi alagút összefüggő szakaszai, annak két vége = a két kapu
        T.sort(key=lambda q:q[4]);cl=[T[0]];rest=T[1:];ch=True
        while ch:
            ch=False
            for q in rest[:]:
                if any(min(math.hypot(q[6+i*3]-c[6+j*3],q[7+i*3]-c[7+j*3]) for i in (0,1) for j in (0,1))<3 for c in cl):cl.append(q);rest.remove(q);ch=True
        ends=[]
        for c in cl:
            for i in (0,1):
                px,pz,py=c[6+i*3],c[7+i*3],c[8+i*3]
                if sum(1 for d in cl for j in (0,1) if math.hypot(d[6+j*3]-px,d[7+j*3]-pz)<.5)==1:ends.append([px,pz,py])
        print('alagút hossza',round(sum(math.hypot(c[9]-c[6],c[10]-c[7]) for c in cl)),'végek',ends)
        import itertools
        A,B=max(itertools.combinations(ends,2),key=lambda ab:math.hypot(ab[0][0]-ab[1][0],ab[0][1]-ab[1][1])) if len(ends)>=2 else (cl[0][6:9],cl[-1][9:12])
        for k,(P,Q) in enumerate([(A,B),(B,A)]):
            dx,dz=Q[0]-P[0],Q[1]-P[1];l=math.hypot(dx,dz);ux,uz=dx/l,dz/l
            r=pg.evaluate("([x,z,y,h])=>{const v=window.__vj,c=v.car;const s=v.surfaceAt(x,z,y+3);Object.assign(c,{x,z,y:(s==null?y:s)+.4,h,vx:0,vz:0,vF:0,vy:0});v.sim(.6);return [c.y,s]}",[P[0]-ux*30,P[1]-uz*30,P[2]+3,math.atan2(ux,uz)])
            pg.wait_for_timeout(1500);pg.screenshot(path=f'/tmp/tun_{name}_kapu{k}.png');print('kapu',k,P,r)
            r=pg.evaluate("([x,z,y,h])=>{const v=window.__vj,c=v.car;Object.assign(c,{x,z,y:y+.4,h,vx:0,vz:0,vF:0,vy:0});v.sim(.6);return [c.y]}",[P[0]+ux*25,P[1]+uz*25,P[2],math.atan2(ux,uz)])
            pg.wait_for_timeout(1500);pg.screenshot(path=f'/tmp/tun_{name}_bent{k}.png');print('bent',k,r)
    br.close()
