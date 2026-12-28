/* ---------- hol vagyok ---------- */
let placeT=0,placeAt=null,district='';
const placeD=(p,la,lo)=>Math.hypot((p[0]-la)*110574,(p[1]-lo)*111320*Math.cos(la*Math.PI/180));
async function updPlace(dt){placeT-=dt;if(!car.spawned)return;const [la,lo]=toLL(car.x,car.z);
 /* földrajzi koordinátával: teleportkor a belső koordináták újraindulnak, így a régi hely neve ragadna be.
    Nagy ugrásnál (teleport) azonnal törlünk és kérdezünk, nem várjuk ki a 15 s-ot. */
 const far=placeAt&&placeD(placeAt,la,lo)>5000;if(far){district='';whereTxt='';placeT=0;}
 if(placeT>0)return;
 if(placeAt&&placeD(placeAt,la,lo)<350){placeT=5;return;}
 placeT=15;const at=placeAt=[la,lo];
 try{const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&accept-language=hu&lat='+la.toFixed(5)+'&lon='+lo.toFixed(5));const j=await r.json(),a=j.address||{};
  /* késve érkező válasz egy korábbi helyről: eldobjuk */
  if(at!==placeAt){const [la2,lo2]=toLL(car.x,car.z);if(placeD(at,la2,lo2)>5000)return;}
  district=[a.city_district||a.suburb||a.quarter||a.village||a.town,a.city||a.town||a.village||a.county].filter((v,i,s)=>v&&s.indexOf(v)===i).join(', ');}catch(e){}}
let whereTxt='';function setWhere(street){const t=street+'|'+district;if(t===whereTxt)return;whereTxt=t;const el=$('where');el.textContent='';if(!street&&!district)return;
 el.append(street||district);if(street&&district){const s=document.createElement('small');s.textContent=district;el.appendChild(s);}}
