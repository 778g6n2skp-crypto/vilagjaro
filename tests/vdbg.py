from vreal import *
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate("()=>window.__vj.jump(47.5250,19.0200)");pg.wait_for_timeout(25000)
    print(pg.evaluate("()=>{const v=window.__vj;return [v.car.spawned,v.car.x,v.car.z,[...v.chunks.values()].map(c=>c.key+':'+c.state).join(' ')]}"))
    pg.evaluate("()=>window.__vj.jump(47.4925,19.0425)");pg.wait_for_timeout(40000)
    print(pg.evaluate("()=>{const v=window.__vj;return [v.car.spawned,v.car.x,v.car.z,[...v.chunks.values()].map(c=>c.key+':'+c.state).join(' ')]}"))
    for l in logs[-15:]: print(l[:300])
    br.close()
