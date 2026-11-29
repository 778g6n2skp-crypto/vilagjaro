from vreal import *
import sys,json
la,lo=map(float,sys.argv[1:3])
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_nwk','1')");pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(2000)
    pg.evaluate('()=>{window.__memdbgs=[];window.__vj.memdbg()}');pg.wait_for_timeout(3000)
    print(json.dumps(pg.evaluate('()=>window.__memdbgs.map(s=>s.prof)')))
    br.close()
