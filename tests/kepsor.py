"""Rögzített képsor: helyenként két kép (madártávlat és közeli üldözőnézet).
python3 kepsor.py KIMENETI_MAPPA [név ...]   (a helyek: kepsor.txt)"""
from vreal import *
import sys,math,os
out=sys.argv[1];sel=set(sys.argv[2:]);os.makedirs(out,exist_ok=True)
H=[l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kepsor.txt')) if l.strip()]
for nm,la,lo,hd in H:
    if sel and nm not in sel: continue
    with sync_playwright() as p:
        br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
        pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:0,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))");pg.reload()
        wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
        pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(6000)
        # rögzített kamera a hely koordinátájához képest (nem az autóhoz), befagyasztott világ: két futás ugyanazt a képet adja
        h=math.radians(float(hd))
        for i,(back,up) in enumerate([(70,75),(22,9)]):
            pg.evaluate(f"""()=>{{window.__frz=true;const v=window.__vj,[x,z]=v.toXZ({la},{lo});const g=v.surfaceAt(x,z,2000);const y=(g==null?v.terrainH(x,z):g);
              const s=Math.sin({h}),c=Math.cos({h});window.__fc=[[x-s*{back},y+{up},z-c*{back}],[x,y+1,z],null,55,1280/720];}}""");pg.wait_for_timeout(1500)
            pg.screenshot(path=os.path.join(out,f'{nm}_{i}.png'))
        err=[l for l in logs if 'PAGEERROR' in l]
        if err: print('HIBA',nm,err[:2])
        br.close()
print('kész',out)
