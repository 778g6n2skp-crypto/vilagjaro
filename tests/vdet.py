"""Determinizmus: a betöltött csempék útjainak (rseg) és talajának lenyomata; két futás összevetése.
használat: python3 vdet.py NÉV LAT LON  ->  /tmp/det_NÉV_<n>.json ; python3 vdet.py --cmp A.json B.json"""
from vreal import *
import sys,json,hashlib
if sys.argv[1]=='--cmp':
    A=json.load(open(sys.argv[2]));B=json.load(open(sys.argv[3]))
    ks=sorted(set(A)&set(B));diff=0;mx=0
    for k in ks:
        a,b=A[k],B[k]
        if len(a['r'])!=len(b['r']): print(k,'rseg hossz',len(a['r']),len(b['r']));diff+=1;continue
        d=max([abs(x-y) for x,y in zip(a['r'],b['r'])]+[0]);g=max([abs(x-y) for x,y in zip(a['g'],b['g'])]+[0])
        mx=max(mx,d,g)
        if d>.01 or g>.01: diff+=1;print(k,'út max eltérés',round(d,2),'talaj',round(g,2))
    print('KÖZÖS csempe',len(ks),'eltérő',diff,'max',round(mx,2));sys.exit()
name,la,lo=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);tag=sys.argv[4] if len(sys.argv)>4 else '1'
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    if len(sys.argv)>6:
        pg.evaluate(f"()=>window.__vj.jump({sys.argv[5]},{sys.argv[6]})");wait_ready(pg,300);pg.wait_for_timeout(3000)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(8000)
    r=pg.evaluate("""()=>{const v=window.__vj,o={};const tl=v.toLL;for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;
      const a=ch.rseg,r=[];for(let k=0;k<a.length;k+=14)r.push(+a[k+2].toFixed(2),+a[k+5].toFixed(2));
      const g=[];if(ch.h)for(let i=0;i<ch.h.length;i+=97)g.push(+ch.h[i].toFixed(2));o[ch.key]={r,g,n:a.length/14};}return o;}""")
    import vreal;json.dump(r,open(f'/tmp/det_{name}_{tag}.json','w'));print('csempék',len(r),'csomag-kérések',vreal._PSTAT)
    br.close()
