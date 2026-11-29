"""Lebegő/süllyedt tárgyak listája (fa, lámpa, tábla): python3 vfloat.py LAT LON"""
from vreal import *
import sys,json
la,lo=map(float,sys.argv[1:3])
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,300);pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{const v=window.__vj,c=v.car;const m=new (v.camera.matrix.constructor)();const o=[];
     for(const ch of v.chunks.values()){if(ch.state!=='ready'||!ch.grp)continue;ch.grp.updateMatrixWorld(true);ch.grp.traverse(ob=>{if(!ob.isInstancedMesh)return;for(let i=0;i<ob.count;i++){ob.getMatrixAt(i,m);const wx=m.elements[12]+ob.matrixWorld.elements[12],wy=m.elements[13]+ob.matrixWorld.elements[13],wz=m.elements[14]+ob.matrixWorld.elements[14];if(Math.hypot(wx-c.x,wz-c.z)>350)continue;const g=v.meshSurf(wx,wz,wy+1.5,true);if(g==null)continue;const d=wy-g;if(d>.3||d<-.4)o.push([ob.name||ob.geometry.type||'?',ob.geometry.attributes.position.count,+wx.toFixed(1),+wz.toFixed(1),+wy.toFixed(2),+d.toFixed(2),v.surfDbg(wx,wz).map(q=>q[0]+':'+q[1]).join(' ')]);}});}return o;}""")
    for q in r: print(q)
    br.close()
