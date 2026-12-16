"""Forgalom-labor: N mp szimuláció egy helyen, realizmus-mérőszámok. python3 vforgalom.py NÉV LAT LON [mp]"""
from vreal import *
import sys,json
name=sys.argv[1];la,lo=float(sys.argv[2]),float(sys.argv[3]);DUR=int(sys.argv[4]) if len(sys.argv)>4 else 180
JS=r"""(DUR)=>{const v=window.__vj,T=v.traffic,M={n:0,samp:0,fek:0,gyors_kanyar:0,atfedes:0,elakad:0,v_sum:0,jerk:0,ugras:0};const prev=new Map(),stuck=new Map(),pairs=new Set();
 const dt=.25;window.__ghost=true;const t0f=v.TST?{...v.TST}:{flip:0,gone:0};
 for(let t=0;t<DUR;t+=dt){v.sim(dt);
  for(const c of T){const p=prev.get(c.id);M.samp++;M.v_sum+=c.v;
   if(p){const a=(c.v-p.v)/dt;if(a<-4.5)M.fek++;const dh=Math.atan2(Math.sin(c.vh-p.vh),Math.cos(c.vh-p.vh))/dt;if(Math.abs(dh)*c.v>4)M.gyors_kanyar++;
    if(p.a!=null&&Math.abs(a-p.a)/dt>10)M.jerk++;const mv=Math.hypot(c.x-p.x,c.z-p.z);if(mv>c.v*dt+3)M.ugras++;prev.set(c.id,{v:c.v,vh:c.vh,a,x:c.x,z:c.z});}
   else prev.set(c.id,{v:c.v,vh:c.vh,a:null,x:c.x,z:c.z});
   const s=c.v<.3?(stuck.get(c.id)||0)+dt:0;stuck.set(c.id,s);if(s===25){M.elakad++;const hd=c._lead?null:1;(M.ok=M.ok||[]).push((hd?'FEJ ':'')+'sig'+(c.sigL==null?'-':c.sigL.toFixed(1))+' '+(c._why||'')+'|tgt'+(c._tgt==null?'-':c._tgt.toFixed(1))+'|lead'+(c._lead?c._lead.s.toFixed(1)+'/'+c._lead.v.toFixed(1):'-')+'|end'+(c.planEnd?1:0)+'|w'+(c.wait||0).toFixed(1));}}
  for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(Math.abs(a.y-b.y)<2&&Math.hypot(a.x-b.x,a.z-b.z)<2.4){const k=a.id+'-'+b.id;if(!pairs.has(k)){pairs.add(k);M.atfedes++;}}}}
 const cm=M.samp*dt/60;return{autok_atlag:+(M.samp/(DUR/dt)).toFixed(1),atlag_kmh:+(M.v_sum/M.samp*3.6).toFixed(1),kemeny_fek_per_autoperc:+(M.fek*dt/cm).toFixed(2),gyors_kanyar_per_autoperc:+(M.gyors_kanyar*dt/cm).toFixed(2),
  rangatas_per_autoperc:+(M.jerk*dt/cm).toFixed(2),ugras:M.ugras,atfedo_parok:M.atfedes,elakadt_25s:M.elakad,megfordult:(v.TST.flip-t0f.flip),eltunt:(v.TST.gone-t0f.gone),okok:M.ok||[]};}"""
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:1.5,trams:true,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    pg.evaluate(f"()=>window.__vj.jump({la},{lo})");wait_ready(pg,400);pg.wait_for_timeout(3000)
    pg.evaluate("()=>window.__vj.sim(20)")
    r=pg.evaluate(JS,DUR);r['name']=name;print('FORG '+json.dumps(r,ensure_ascii=False));br.close()
