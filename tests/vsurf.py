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
    r=pg.evaluate(f"""()=>{{const v=window.__vj,[px,pz]=v.toXZ({pla},{plo}),out=[];for(const [ax,az] of [[1,0],[0,1],[.7,.7],[.7,-.7]]){{const row=[];for(let i=-12;i<=12;i++){{const x=px+ax*i*.5,z=pz+az*i*.5;const s=v.surfaceAt(x,z,{float(os.environ.get('VJ_Y','60'))});row.push([i,s==null?null:+s.toFixed(2),JSON.stringify(v.surfDbg(x,z))]);}}out.push(row);}}return out;}}""")
    for row in r:
        print('---')
        for q in row: print(q)
    br.close()
