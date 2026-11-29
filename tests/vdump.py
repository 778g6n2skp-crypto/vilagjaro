from vreal import *
import sys,json
f=sys.argv[1]
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate("()=>window.__vj.jump(46.0207,7.7491)");wait_ready(pg,300);pg.wait_for_timeout(6000)
    r=pg.evaluate("""()=>{const v=window.__vj,o={};for(const ch of v.chunks.values()){if(ch.state!=='ready')continue;const a=ch.rseg,r=[];for(let k=0;k<a.length;k+=14){const p=v.toLL(a[k],a[k+1]),q=v.toLL(a[k+3],a[k+4]);r.push([+p[0].toFixed(6),+p[1].toFixed(6),+a[k+2].toFixed(2),+q[0].toFixed(6),+q[1].toFixed(6),+a[k+5].toFixed(2)]);}o[ch.key]=r;}return o;}""")
    json.dump(r,open(f,'w'));print(len(r))
    br.close()
