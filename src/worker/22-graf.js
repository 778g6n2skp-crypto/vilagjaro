/* ---------- saját úthálózat-gráf (M1): ha a csempére van 'graph' csomag, az útréteg a pontos OSM-geometriából és -címkékből épül ----------
   A közös csomópont mindkét úton pontosan ugyanott van (nincs térképcsempe-egyszerűsítés), a csempehatáron átnyúló út a két csempében
   ugyanazokat a csúcsokat kapja – így a kereszteződés és az összefűzés nem találgatás. A réteg a térképcsempe útrétegének alakját veszi fel
   (feats: type, geom → rings, props → OMT-séma), így a feldolgozó kód változatlan. */
const GRAPH_E=4096;
function osm2omt(t){const o={},hw=t.highway,rw=t.railway;
 if(hw){const m={motorway:'motorway',motorway_link:'motorway',trunk:'trunk',trunk_link:'trunk',primary:'primary',primary_link:'primary',secondary:'secondary',secondary_link:'secondary',tertiary:'tertiary',tertiary_link:'tertiary',
  unclassified:'minor',residential:'minor',living_street:'minor',road:'minor',service:'service',track:'track',pedestrian:'path',footway:'path',path:'path',cycleway:'path',steps:'path',busway:'busway',raceway:'raceway'};
  o.class=m[hw]||'minor';if(/_link$/.test(hw))o.ramp=1;if(o.class==='path')o.subclass=hw;if(hw==='service'&&t.service)o.service=t.service;}
 else if(rw){if(rw==='rail'||rw==='narrow_gauge'){o.class='rail';o.subclass=rw;}else{o.class='transit';o.subclass=rw;}if(t.service)o.service=t.service;}
 const br=t.bridge,tu=t.tunnel;if(br&&br!=='no')o.brunnel='bridge';else if(tu==='building_passage'&&!(+t.layer<0))o.covered=1;/* épületátjáró: talajszinten, épület alatt – nem alagút (negatív szinten mélygarázs-lehajtó: marad alagút) */else if(tu&&tu!=='no')o.brunnel='tunnel';else if(t.covered==='yes')o.covered=1;/* fedett (tető alatt, talajszinten – kocsiszín, árkád): nem alagút */
 if(t.layer&&+t.layer)o.layer=+t.layer;if(t.level)o.level=t.level;
 const ow=t.oneway;if(ow==='yes'||ow==='1'||ow==='true'||t.junction==='roundabout'||hw==='motorway')o.oneway=1;else if(ow==='-1'||ow==='reverse')o.oneway=-1;
 if(t.surface)o.surface=/^(asphalt|concrete|paved|paving_stones|sett|cobblestone|metal|wood|concrete:plates|concrete:lanes)/.test(t.surface)?'paved':'unpaved';
 if(t.name)o.name=t.name;if(t.ref)o.ref=t.ref;if(t['bridge:structure'])o['bridge:structure']=t['bridge:structure'];
 for(const k of ['lanes','lanes:forward','lanes:backward','width','maxspeed','sidewalk','sidewalk:both','sidewalk:left','sidewalk:right','footway','turn:lanes','embankment','cutting','incline'])if(t[k]!=null)o[k]=t[k];
 o.osm=1;return o;}
const gcache=new Map();
/* láncolás: az OSM az utat sok darabra vágja (minden attribútumváltásnál). Ahol pontosan két darab találkozik egy csomópontban
   (fok=2, nincs elágazás) és az út lényegében ugyanaz (fajta, név, híd/alagút, szint, egyirányúság), egy vonallá fűzzük – mint a
   térképcsempe, így a híd-, rámpa- és lejtőfeldolgozás teljes vonalakon dolgozik. A csomópont-azonosítók megmaradnak. */
function mergeChains(feats){const key=P=>[P.class,P.subclass||'',P.brunnel||'',P.name||'',P.ref||'',P.oneway||0,P.layer||0,P.ramp||0,P.level||0].join('|');
 for(let pass=0;pass<4;pass++){const at=new Map();let merged=0;
  feats.forEach((f,i)=>{if(f.type!==2||f.dead)return;for(const e of [0,1]){const n=f.nid[e?f.nid.length-1:0];let l=at.get(n);if(!l)at.set(n,l=[]);l.push([i,e]);}});
  for(const [n,l] of at){if(l.length!==2)continue;const [[i,ei],[j,ej]]=l;if(i===j)continue;const a=feats[i],b=feats[j];if(a.dead||b.dead)continue;
   const da=a.deg[ei?a.deg.length-1:0];if(da!==2||key(a.P)!==key(b.P))continue;
   const ow=a.P.oneway||0;if(ow&&ei===ej)continue;/* egyirányúnál csak fej-láb sorrend */
   const A=a.geom.R[0],B=b.geom.R[0];let PA=A,NA=a.nid,DA=a.deg,PB=B,NB=b.nid,DB=b.deg;
   if(!ei){PA=A.slice().reverse();NA=a.nid.slice().reverse();DA=a.deg.slice().reverse();}
   if(ej){PB=B.slice().reverse();NB=b.nid.slice().reverse();DB=b.deg.slice().reverse();}
   /* egyirányúnál a megfordított sorrend a menetirányt is fordítaná: ilyenkor b kerül előre */
   let P2,N2,D2;if(ow&&!ei){P2=B.concat(A.slice(1));N2=b.nid.concat(a.nid.slice(1));D2=b.deg.concat(a.deg.slice(1));}else{P2=PA.concat(PB.slice(1));N2=NA.concat(NB.slice(1));D2=DA.concat(DB.slice(1));}
   const keep=A.length>=B.length?a:b;a.geom={R:[P2]};a.nid=N2;a.deg=D2;a.P=keep.P;a.wid=keep.wid;b.dead=true;merged++;}
  if(!merged)break;}
 for(let i=feats.length-1;i>=0;i--)if(feats[i].dead)feats.splice(i,1);}
async function graphLayer(x,y){const k=x+','+y;if(gcache.has(k))return gcache.get(k);const p=(async()=>{const url=await packFor(x,y,'graph');if(!url)return null;
  /* átmeneti hálózati hiba: újrapróbálás – különben ez a csempe a régi forrásra váltana, és a szomszédjával nem illeszkedne */
  let raw,ok=false;for(let a=0;a<5&&!ok;a++){try{raw=await pmGet(url,TZ,x,y);ok=true;}catch(e){await new Promise(r=>setTimeout(r,500<<a));}}if(!ok){PROF.x_grafhiba=(PROF.x_grafhiba||0)+1;setTimeout(()=>gcache.delete(k),0);return null;}if(!raw)return{extent:GRAPH_E,feats:[],keys:[],vals:[],graph:true};
  const j=JSON.parse(new TextDecoder().decode(raw)),E=GRAPH_E,N=j.n,tc=q=>[(lon2fx(q[1]/1e7)-x)*E,(lat2fy(q[2]/1e7)-y)*E],feats=[];
  for(const w of j.w){const P=w[2].map(i=>tc(N[i]));if(P.length<2)continue;feats.push({type:2,geom:{R:[P]},P:osm2omt(j.t[w[1]]),nid:w[2].map(i=>N[i][0]),wid:w[0],i0:w[5],deg:w[2].map(i=>N[i][3])});}
  mergeChains(feats);
  for(const b of j.b||[]){const P=b[1].map(q=>[(lon2fx(q[0]/1e7)-x)*E,(lat2fy(q[1]/1e7)-y)*E]);if(P.length>2)feats.push({type:3,geom:{R:[P]},P:{class:'bridge'},wid:b[0]});}
  return{extent:E,feats,keys:[],vals:[],graph:true};})();gcache.set(k,p);p.catch(()=>gcache.delete(k));if(gcache.size>(LOWMEM?20:48))gcache.delete(gcache.keys().next().value);return p;}
/* M2/1: a teljes híd (vagy alagút) a gráfból, csomópont-azonosítók mentén – csempefüggetlen.
   A csempékben ugyanannak az útnak átfedő darabjai vannak (80 m ráhagyás): ezek mentén haladunk tovább; ahol a darab véget ér, ott
   egyértelmű, egyenes folytatást keresünk ugyanabból a fajtából. Kimenet: lon/lat pontsor a saját darab irányában, és a saját darab kezdőindexe. */
async function gStructFull(tx,ty,R,pr,brunnel){const gl=await graphLayer(tx,ty);if(!gl)return null;const E=gl.extent;
 const same=P=>P.brunnel===brunnel&&P.class===pr.class&&!!P.ramp===!!pr.ramp;
 const dseg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);};
 const mid=R[Math.floor(R.length/2)],mid2=R.length>2?mid:[(R[0][0]+R[1][0])/2,(R[0][1]+R[1][1])/2];let F0=null,bd=.6,bj=0;
 for(const F of gl.feats){if(F.type!==2||!F.nid||!same(F.P))continue;const Q=F.geom.R[0];for(let j=0;j<Q.length-1;j++){const d=dseg(mid2,Q[j],Q[j+1]);if(d<bd){bd=d;F0=F;bj=j;}}}
 if(!F0)return null;
 const llOf=(F,x,y)=>F._gll||(F._gll=F.geom.R[0].map(q=>[fx2lon(x+q[0]/E),fy2lat(y+q[1]/E)]));
 let ids=F0.nid.slice(),dg=(F0.deg||[]).slice(),ll=llOf(F0,tx,ty).slice();
 /* a saját darabot tartalmazó szakasz a két szomszédos elágazás között */
 {let a=bj,b=bj+1;while(a>0&&!(dg[a]>2))a--;while(b<ids.length-1&&!(dg[b]>2))b++;ids=ids.slice(a,b+1);dg=dg.slice(a,b+1);ll=ll.slice(a,b+1);}const seen=new Set(ids);
 const ky=110574,kx=111320*Math.cos(ll[0][1]*Math.PI/180),dm=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
 let Lt=0;for(let i=1;i<ll.length;i++)Lt+=dm(ll[i],ll[i-1]);
 for(const side of [0,1])for(let hop=0;hop<400&&Lt<6000;hop++){const n=ids.length;/* elágazásnál (3+ irány) a szerkezet itt véget ér: a szakasz így minden csempéből nézve ugyanaz */if((side?dg[n-1]:dg[0])>2)break;const e=side?ids[n-1]:ids[0],nb=side?ids[n-2]:ids[1],eL=side?ll[n-1]:ll[0],nL=side?ll[n-2]:ll[1];
  const t2=[Math.floor(lon2fx(eL[0])),Math.floor(lat2fy(eL[1]))];let g2;try{g2=await graphLayer(t2[0],t2[1]);}catch(x){g2=null;}if(!g2)break;
  let ext=null,sameEnd=false;const cand=[];
  for(const F of g2.feats){if(F.type!==2||!F.nid||!same(F.P))continue;const N2=F.nid,ix=N2.indexOf(e);if(ix<0)continue;const L2=llOf(F,t2[0],t2[1]);
   if(N2[ix-1]===nb||N2[ix+1]===nb){const fw=N2[ix-1]===nb;const D2=F.deg||[],xi=fw?N2.slice(ix+1):N2.slice(0,ix).reverse(),xl=fw?L2.slice(ix+1):L2.slice(0,ix).reverse(),xd=fw?D2.slice(ix+1):D2.slice(0,ix).reverse();if(xi.length&&(!ext||xi.length>ext.i.length))ext={i:xi,l:xl,d:xd};sameEnd=true;continue;}
   if(ix===0||ix===N2.length-1){const fw=ix===0;const D2=F.deg||[];cand.push({i:fw?N2.slice(1):N2.slice(0,-1).reverse(),l:fw?L2.slice(1):L2.slice(0,-1).reverse(),d:fw?D2.slice(1):D2.slice(0,-1).reverse()});}}
  if(!ext&&cand.length===1){const c=cand[0],ux=(eL[0]-nL[0])*kx,uy=(eL[1]-nL[1])*ky,vx=(c.l[0][0]-eL[0])*kx,vy=(c.l[0][1]-eL[1])*ky,cs=(ux*vx+uy*vy)/((Math.hypot(ux,uy)*Math.hypot(vx,vy))||1);if(cs>.9)ext=c;}
  if(!ext||seen.has(ext.i[0]))break;
  let k=0;while(k<ext.i.length&&!seen.has(ext.i[k]))k++;/* a következő elágazásig */{let m=0;while(m<k&&!((ext.d||[])[m]>2))m++;k=Math.min(k,m+1);}const xi=ext.i.slice(0,k),xl=ext.l.slice(0,k),xd=(ext.d||[]).slice(0,k);if(!xi.length)break;xi.forEach(q=>seen.add(q));
  {let p=eL;for(const q of xl){Lt+=dm(q,p);p=q;}}
  if(side){ids=ids.concat(xi);ll=ll.concat(xl);dg=dg.concat(xd);}else{ids=xi.slice().reverse().concat(ids);ll=xl.slice().reverse().concat(ll);dg=xd.slice().reverse().concat(dg);}}
 PROF.gf_n=(PROF.gf_n||0)+1;PROF.gf_L=(PROF.gf_L||0)+Lt;PROF.gf_max=Math.max(PROF.gf_max||0,Lt);PROF.gf_pts=(PROF.gf_pts||0)+ll.length;
 /* kanonikus irány (kisebb végazonosító elöl), majd a saját darab irányába fordítva – így minden csempe ugyanazt a pontsort kapja */
 if(ids[0]>ids[ids.length-1]){ids.reverse();ll.reverse();dg.reverse();}
 const toL=q=>[fx2lon(tx+q[0]/E),fy2lat(ty+q[1]/E)],r0=toL(R[0]),r1=toL(R[R.length-1]);
 const near=p=>{let b=1e9,bi=0;for(let i=0;i<ll.length-1;i++){const a=ll[i],c=ll[i+1],ax=(p[0]-a[0])*kx,ay=(p[1]-a[1])*ky,dx=(c[0]-a[0])*kx,dy=(c[1]-a[1])*ky,l=dx*dx+dy*dy;let t=l?(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(ax-dx*t,ay-dy*t);if(d<b){b=d;bi=i+t;}}return bi;};
 let a0=near(r0),a1=near(r1);if(a0>a1){ll.reverse();ids.reverse();a0=ll.length-1-a0;}
 const pi=Math.max(0,Math.min(ll.length-1,Math.floor(a0+1e-6)));return{full:ll,pre:pi,fr:Math.max(0,a0-pi),key:ids[0]+'-'+ids[ids.length-1]+':'+ids.length};}
