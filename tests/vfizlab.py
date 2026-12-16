"""Járműdinamikai labor: valós autóadatokhoz mérhető számok (sík, ütközés nélkül). python3 vfizlab.py"""
from vreal import *
import json
JS=r"""(ci)=>{const v=window.__vj,c=v.car,I=v.inp,dt=1/120;v.setCar(ci);window.__lab=true;
 const reset=()=>{Object.assign(c,{x:0,z:0,y:0,vy:0,h:0,vx:0,vz:0,vF:0,w:0,ax:0,steer:0,ground:true,onRoad:true,slope:0,wet:0,fyf:0,fyr:0,pitch:0,roll:0,pr:0,rr:0,SX:null,FZ:null,GW:null,GS:null});v.GB.g=1;v.GB.shift=0;I.thr=0;I.brk=0;I.steer=0;I.hb=false;};
 const R={};let t;
 reset();I.thr=1;for(t=0;t<40&&c.vF<27.78;t+=dt)v.physics(dt);R.t100=+t.toFixed(2);
 for(t=0;t<120;t+=dt)v.physics(dt);R.vmax_kmh=Math.round(c.vF*3.6);
 // fékút 100-ról
 reset();c.vF=27.78;c.vx=0;c.vz=27.78;v.GB.g=4;I.brk=1;let z0=c.z;for(t=0;t<15&&c.vF>.05;t+=dt)v.physics(dt);R.fek100=+(c.z-z0).toFixed(1);
 // állandósult kanyar teljes kormánnyal, adott sebességen (tempomat-szerű gázszabályzás)
 R.lat={};for(const kmh of [30,50,70,90,110]){reset();const vt=kmh/3.6;c.vF=vt;c.vz=vt;v.GB.g=3;let al=[],spun=false;
  for(t=0;t<6;t+=dt){I.thr=Math.max(0,Math.min(1,(vt-c.vF)*.8));I.steer=1;v.physics(dt);const vL=-(c.vx*-Math.cos(c.h)+c.vz*Math.sin(c.h));if(t>4)al.push(c.vF*c.w);if(Math.abs(c.w)>2.5)spun=true;}
  const m=al.reduce((a,b)=>a+b,0)/Math.max(1,al.length);R.lat[kmh]={g:+(Math.abs(m)/9.81).toFixed(2),v:Math.round(c.vF*3.6),R_m:Math.round(Math.abs(c.vF/(c.w||1e-6))),spun};}
 // sávváltás 90 km/h-nál: 0,6 s balra, 0,6 s jobbra, utána egyenesen 3 s
 reset();c.vF=25;c.vz=25;v.GB.g=5;let mx=0;const seq=[[.6,.35],[.6,-.35],[3,0]];for(const [d,s] of seq)for(t=0;t<d;t+=dt){I.thr=.3;I.steer=s;v.physics(dt);mx=Math.max(mx,Math.abs(c.w));}
 R.savvaltas={max_yaw:+mx.toFixed(2),vegso_yaw:+c.w.toFixed(3),irany_fok:+(c.h*180/Math.PI).toFixed(1),oldalcsuszas:+(Math.abs(c.vx*Math.cos(c.h)-c.vz*Math.sin(c.h))).toFixed(2)};
 // hirtelen kormányrántás 100 km/h-nál (stabilitás)
 reset();c.vF=27.78;c.vz=27.78;v.GB.g=5;let spin=false;for(t=0;t<2;t+=dt){I.steer=t<.4?1:0;v.physics(dt);if(Math.abs(c.w)>2)spin=true;}R.rantas={spin,v:Math.round(c.vF*3.6)};
 // emelkedő 15 %: elindul-e
 reset();c.slope=.15;I.thr=1;for(t=0;t<6;t+=dt){c.slope=.15;v.physics(dt);}R.emelkedo15_6s_kmh=Math.round(c.vF*3.6);
 // karosszéria: legnagyobb bólintás fékezésnél, legnagyobb dőlés 0,8 g körül
 reset();c.vF=27.78;c.vz=27.78;v.GB.g=4;I.brk=1;let pmin=0;for(t=0;t<3&&c.vF>.5;t+=dt){v.physics(dt);pmin=Math.min(pmin,c.pitch);}R.bolint_fek_fok=+(pmin*180/Math.PI).toFixed(2);
 reset();c.vF=19.4;c.vz=19.4;v.GB.g=3;let rmax=0;for(t=0;t<5;t+=dt){I.thr=Math.max(0,Math.min(1,(19.4-c.vF)*.8));I.steer=.5;v.physics(dt);rmax=Math.max(rmax,Math.abs(c.roll));}R.doles_fok=+(rmax*180/Math.PI).toFixed(2);
 R.FZ=c.FZ?c.FZ.map(x=>Math.round(x)):null;
 window.__lab=false;reset();return R;}"""
with sync_playwright() as p:
    br,pg,logs=setup_real(p);pg.wait_for_timeout(1500)
    pg.evaluate("()=>localStorage.setItem('vj_cfg',JSON.stringify({traffic:0,trams:false,quality:2,qSet:true,photo:false,autoTime:false,v6:1,mlyOn:false}))")
    pg.reload();wait_ready(pg,120);pg.click('#go');pg.wait_for_timeout(500)
    for ci,n in enumerate(['kis','szedan','sport','suv','retro']):
        print(n,json.dumps(pg.evaluate(JS,ci),ensure_ascii=False),flush=True)
    br.close()
