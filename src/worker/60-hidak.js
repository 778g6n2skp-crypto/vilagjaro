/* ---------- hidak: a szomszéd csempékből összefűzött teljes híd, egyenletes pályaprofil ---------- */
const isEdge=(q,E)=>q[0]<=1||q[0]>=E-1||q[1]<=1||q[1]>=E-1;
const bpCache=new Map();
/* hídvonalak rangja (a rangosabb adja a közös pálya szintjét) és pályavastagsága; a csempeépítő offOf-jával egyezik */
const bRank=c=>{c=(c||'').replace('_construction','');return({motorway:9,trunk:8,primary:7,secondary:6,tertiary:5,minor:4,service:3,busway:3,raceway:3,track:2,rail:2,transit:2,path:1})[c]||2;};
const bOff=pr=>{const c=pr.class;if(c==='rail'||c==='transit')return pr.subclass==='tram'?.12:.1;return[.16,.14,.07][c==='path'?2:/^(motorway|trunk|primary|secondary|tertiary)$/.test(c)?0:1];};
function clipChain(full,pre,nOwn,M,dm){const S=[0];for(let k=1;k<full.length;k++)S.push(S[k-1]+dm(full[k],full[k-1]));const last=full.length-1,a=S[pre]-M,b=S[Math.min(last,pre+nOwn-1)]+M;if(a<=0&&b>=S[last])return{full,pre};
 const lerp=(i,v)=>{const f=(v-S[i])/((S[i+1]-S[i])||1);return[full[i][0]+(full[i+1][0]-full[i][0])*f,full[i][1]+(full[i+1][1]-full[i][1])*f];};const out=[];let start=0,np=0;
 if(a>0){let i=0;while(i<last-1&&S[i+1]<=a)i++;out.push(lerp(i,a));start=i+1;}
 for(let k=start;k<=last&&S[k]<=b;k++){if(k===pre)np=out.length;out.push(full[k]);}
 if(b<S[last]){let j=0;while(j<last-1&&S[j+1]<=b)j++;out.push(lerp(j,b));}
 return{full:out,pre:np};}
const PCACHE=new Map();
function bridgeProfileC(tx,ty,E,R,pr,off,noHost){const k=tx+','+ty+':'+R[0][0]+','+R[0][1]+':'+R[R.length-1][0]+','+R[R.length-1][1]+':'+pr.class+':'+off+(noHost?':b':'');let p=bpCache.get(k);if(!p){p=bridgeProfile(tx,ty,E,R,pr,off,noHost);bpCache.set(k,p);p.catch(()=>bpCache.delete(k));if(bpCache.size>400)bpCache.delete(bpCache.keys().next().value);}return p;}
async function bridgeProfile(tx,ty,E,R,pr,off,noHost){
 const toLL=(x,y,E2)=>q=>[fx2lon(x+q[0]/E2),fy2lat(y+q[1]/E2)];
 const own=R.map(toLL(tx,ty,E));let full=own.slice(),pre=0;
 const ky=110574,kx=111320*Math.cos(own[0][1]*Math.PI/180),dm=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
 const sd=(p,a,b)=>{const ax=(a[0]-p[0])*kx,ay=(a[1]-p[1])*ky,bx=(b[0]-p[0])*kx,by=(b[1]-p[1])*ky,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(ax+dx*t,ay+dy*t);};
 /* a térkép a hidat gyakran sok rövid darabra vágja (sávszám-, sebességváltás). Folyami hídnál (víz fölött, 2,5 km alatt, nem gyorsforgalmi út) a csempén belüli darabokat is összefűzzük, így az egész híd egy profilt kap.
    Csak egyértelmű folytatás: a következő darab a végpontban kezdődik, egyenesen megy tovább, és csak egy darab megy tovább egyenesen (leágazásnál is a főpálya folytatódik). */
 const pxS=[R[0],R[R.length-1]];
 /* gráfból: a teljes híd csomópontok mentén, csempefüggetlenül (a csempeszél-alapú fűzés alább ilyenkor kimarad) */
 let gF=null;try{gF=await gStructFull(tx,ty,R,pr,'bridge');}catch(e){gF=null;}if(gF){full=gF.full;pre=gF.pre;}
 /* a teljes szerkezet profilja csak a pontsortól függ: szerkezetenként egyszer számoljuk, a darab csak a saját kezdőpontját kapja */
 const ck=gF&&full.length<=1500?('b|'+gF.key+'|'+full[0][0].toFixed(7)+','+full[0][1].toFixed(7)+'|'+off+'|'+!!noHost+'|'+pr.class):null;
 if(ck&&PCACHE.has(ck)){const c=PCACHE.get(ck),S=c.S;return Object.assign({},c,{s0:pre<S.length-1?S[pre]+(gF.fr||0)*(S[pre+1]-S[pre]):S[pre]});}
 if(!gF&&!/^(motorway|trunk)$/.test(pr.class)&&!pr.ramp){let L2;try{L2=await layersOf(tx,ty);}catch(e){L2=null;}const T2=L2&&L2.transportation;
  if(T2){let f2=own.slice(),pr2=0;const px2=[R[0],R[R.length-1]];
   for(const side of [0,1])for(let hop=0;hop<12;hop++){const end=side?f2[f2.length-1]:f2[0],nb=side?f2[f2.length-2]:f2[1];let nMatch=0,nEnd=0,mF=null;
    for(const F of T2.feats){if(F.type!==2)continue;const p2=F._pr||(F._pr=props(T2,F));if(p2.brunnel!=='bridge'||p2.class!==pr.class||!!p2.ramp)continue;
     for(const Q of rings(F.geom)){if(Q.length<2)continue;const ql=Q.map(toLL(tx,ty,E));const e0=dm(ql[0],end),e1=dm(ql[ql.length-1],end);if(Math.min(e0,e1)>1.5)continue;nEnd++;const sq=e0<=e1?ql:ql.slice().reverse();
      const ux=(end[0]-nb[0])*kx,uy=(end[1]-nb[1])*ky,vx=(sq[1][0]-sq[0][0])*kx,vy=(sq[1][1]-sq[0][1])*ky,c=(ux*vx+uy*vy)/((Math.hypot(ux,uy)*Math.hypot(vx,vy))||1);if(c<.95)continue;nMatch++;mF={ext:sq.slice(1),px:e0<=e1?Q[Q.length-1]:Q[0]};}}
    if(nMatch!==1||!mF.ext.length)break;if(side)f2=f2.concat(mF.ext);else{f2=mF.ext.slice().reverse().concat(f2);pr2+=mF.ext.length;}px2[side]=mF.px;}
   if(f2.length>own.length){let Lc=0;for(let q=1;q<f2.length;q++)Lc+=dm(f2[q],f2[q-1]);let wetC=false;
    if(Lc<2500)for(let q=0;q<f2.length-1&&!wetC;q++){const a=f2[q],b=f2[q+1],n=Math.max(1,Math.ceil(dm(a,b)/20));for(let m=1;m<n&&!wetC;m++){const lon=a[0]+(b[0]-a[0])*m/n,lat=a[1]+(b[1]-a[1])*m/n,fx=lon2fx(lon),fy=lat2fy(lat),t2=[Math.floor(fx),Math.floor(fy)];let ct=null;try{ct=await waterMaskTile(t2[0],t2[1]);}catch(e){}
      if(ct&&ct.wm){const cc=Math.round((fx-t2[0])*G),rr=Math.round((fy-t2[1])*G);if(ct.wm[rr*(G+1)+cc])wetC=true;}}}
    if(wetC){full=f2;pre=pr2;pxS[0]=px2[0];pxS[1]=px2[1];}}}}
 if(!gF)for(const side of [0,1]){let tile=[tx,ty],px=pxS[side],Ec=E;
  for(let hop=0;hop<3&&isEdge(px,Ec);hop++){
   const end=side?full[full.length-1]:full[0],nb=side?full[full.length-2]:full[1],dE=dm(end,nb);
   const dx=px[0]<=1?-1:px[0]>=Ec-1?1:0,dy=px[1]<=1?-1:px[1]>=Ec-1?1:0;let found=null;
   for(const [ax,ay] of [[dx,0],[0,dy],[dx,dy]]){if((!ax&&!ay)||found)continue;const nt=[tile[0]+ax,tile[1]+ay];let L2;try{L2=await layersOf(nt[0],nt[1]);}catch(e){continue;}const T2=L2.transportation;if(!T2)continue;
    for(const F of T2.feats){if(found)break;if(F.type!==2)continue;const p2=props(T2,F);if(p2.brunnel!=='bridge'||p2.class!==pr.class)continue;
     for(const Q of rings(F.geom)){if(Q.length<2)continue;const ql=Q.map(toLL(nt[0],nt[1],T2.extent));let bd=1e9;for(let j=0;j<ql.length-1;j++)bd=Math.min(bd,sd(end,ql[j],ql[j+1]));if(bd>3)continue;
      const fwd=dm(ql[ql.length-1],nb)>dm(ql[0],nb),seq=fwd?ql:ql.slice().reverse(),ext=seq.filter(q=>dm(q,nb)>dE+.5);if(!ext.length)continue;
      found={ext,tile:nt,px:fwd?Q[Q.length-1]:Q[0],E:T2.extent};break;}}}
   if(!found)break;
   if(side)full=full.concat(found.ext);else{full=found.ext.slice().reverse().concat(full);pre+=found.ext.length;}
   tile=found.tile;px=found.px;Ec=found.E;}}
 // hosszú viadukt: a profil csak a saját szakasz körüli ±1,5 km-en készül (a 18 km-es metróviadukt teljes domborzata nem kell minden csempéhez)
 /* gráfnál csak 6 km fölött vágunk (a vágás a saját darabtól függ, így csempénként eltérne) */
 if(!gF||full.length>1500){const cc=clipChain(full,pre,own.length,gF?3000:1500,dm);full=cc.full;pre=cc.pre;}
 let la0=90,la1=-90,lo0=180,lo1=-180;for(const q of full){la0=Math.min(la0,q[1]);la1=Math.max(la1,q[1]);lo0=Math.min(lo0,q[0]);lo1=Math.max(lo1,q[0]);}
 await demBox(la0-.003,la1+.003,lo0-.004,lo1+.004);
 const S=[0];for(let k=1;k<full.length;k++)S.push(S[k-1]+dm(full[k],full[k-1]));const L=Math.max(S[S.length-1],.1),s0=gF&&pre<S.length-1?S[pre]+(gF.fr||0)*(S[pre+1]-S[pre]):S[pre];
 /* általános hídprofil: a pálya annyira emelkedik, amennyit az alatta lévő víz, út, vasút megkövetel, és nem meredekebb a megengedettnél; a végek lehetnek a terep fölött */
 const cl0=pr.class,grade=/rail|transit/.test(cl0)?.035:/^(motorway|trunk|primary|secondary)$/.test(cl0)?.045:cl0==='path'?.3:.06;
 const N=Math.max(2,Math.ceil(L/4)),ds=L/N,P=[],req=new Float32Array(N+1),ter=new Float32Array(N+1),wat=new Uint8Array(N+1),wl=new Float32Array(N+1);
 let k=0;for(let i=0;i<=N;i++){const s=i*ds;while(k<S.length-2&&S[k+1]<s)k++;const f=Math.min(1,(s-S[k])/((S[k+1]-S[k])||1));P.push([full[k][0]+(full[k+1][0]-full[k][0])*f,full[k][1]+(full[k+1][1]-full[k][1])*f]);}
 for(let i=0;i<=N;i++){const [lon,lat]=P[i];ter[i]=sAt(lat,lon);const fx=lon2fx(lon),fy=lat2fy(lat),t2=[Math.floor(fx),Math.floor(fy)];let ct=null;try{ct=await waterMaskTile(t2[0],t2[1]);}catch(e){}
  if(ct&&ct.wm){const c=Math.round((fx-t2[0])*G),r=Math.round((fy-t2[1])*G);if(ct.wm[r*(G+1)+c]){wat[i]=1;wl[i]=waterLvl(lat,lon);}}req[i]=Math.max(ter[i],rawAt(lat,lon)-.5);}
 // víz: a folyó szélességéhez igazodó űrszelvény
 for(let i=0;i<=N;){if(!wat[i]){i++;continue;}let j=i;while(j<=N&&wat[j])j++;const run=(j-i)*ds,c=run>200?11:run>80?7:run>25?4:2.2;for(let q=i;q<j;q++)req[q]=Math.max(req[q],wl[q]+c);i=j;}
 // a híd alatt keresztező utak és sínek
 const tiles=new Set();for(const q of P)tiles.add(Math.floor(lon2fx(q[0]))+','+Math.floor(lat2fy(q[1])));
 const o0=P[0],xm=q=>[(q[0]-o0[0])*kx,(q[1]-o0[1])*ky],BP=P.map(xm);
 const MB=[1e9,-1e9,1e9,-1e9];for(const q of BP){MB[0]=Math.min(MB[0],q[0]);MB[1]=Math.max(MB[1],q[0]);MB[2]=Math.min(MB[2],q[1]);MB[3]=Math.max(MB[3],q[1]);}MB[0]-=15;MB[1]+=15;MB[2]-=15;MB[3]+=15;
 const LB=[1e9,-1e9,1e9,-1e9];for(const q of P){LB[0]=Math.min(LB[0],q[0]);LB[1]=Math.max(LB[1],q[0]);LB[2]=Math.min(LB[2],q[1]);LB[3]=Math.max(LB[3],q[1]);}{const ex=.0003;LB[0]-=ex;LB[1]+=ex;LB[2]-=ex;LB[3]+=ex;}
 for(const tk of tiles){const [ax,ay]=tk.split(',').map(Number);let L3;try{L3=await layersOf(ax,ay);}catch(e){continue;}const T3=L3.transportation;if(!T3)continue;
  for(const F of T3.feats){if(F.type!==2)continue;
   if(!F._ll)F._ll=rings(F.geom).map(Q=>Q.map(toLL(ax,ay,T3.extent)));// csempénként egyszer dekódolva
   let fb=F._bb;if(!fb){fb=[1e9,-1e9,1e9,-1e9];for(const Q of F._ll)for(const q of Q){fb[0]=Math.min(fb[0],q[0]);fb[1]=Math.max(fb[1],q[0]);fb[2]=Math.min(fb[2],q[1]);fb[3]=Math.max(fb[3],q[1]);}F._bb=fb;}
   if(fb[1]<LB[0]||fb[0]>LB[1]||fb[3]<LB[2]||fb[2]>LB[3])continue;
   const p3=F._pr||(F._pr=props(T3,F));if(p3.brunnel==='bridge'||p3.brunnel==='tunnel'||/_construction|ferry|aerialway|pier/.test(p3.class||''))continue;
   const c3=p3.class,clr=/rail/.test(c3)?6.2:c3==='transit'?5.6:c3==='path'?3:4.9,wid=/^(motorway|trunk|primary)$/.test(c3)?9:/rail|transit/.test(c3)?4:c3==='path'?2:6;
   for(const Q0 of F._ll){const ql=Q0.map(xm);
    for(let a=0;a<ql.length-1;a++){const A=ql[a],B=ql[a+1];if(Math.max(A[0],B[0])<MB[0]||Math.min(A[0],B[0])>MB[1]||Math.max(A[1],B[1])<MB[2]||Math.min(A[1],B[1])>MB[3])continue;
     for(let b=0;b<BP.length-1;b++){const C=BP[b],D=BP[b+1],r1=[B[0]-A[0],B[1]-A[1]],r2=[D[0]-C[0],D[1]-C[1]],den=r1[0]*r2[1]-r1[1]*r2[0];if(Math.abs(den)<1e-6)continue;
      const t=((C[0]-A[0])*r2[1]-(C[1]-A[1])*r2[0])/den,u=((C[0]-A[0])*r1[1]-(C[1]-A[1])*r1[0])/den;if(t<0||t>1||u<0||u>1)continue;
      const sc=(b+u)*ds;if(sc<.5||sc>L-.5)continue;const sn=Math.abs(den)/(Math.hypot(...r1)*Math.hypot(...r2)||1),half=wid/2/Math.max(.35,sn)+1.5,ix=A[0]+r1[0]*t,iz=A[1]+r1[1]*t,lon=o0[0]+ix/kx,lat=o0[1]+iz/ky,need=sAt(lat,lon)+clr;
      for(let q=Math.max(0,Math.floor((sc-half)/ds));q<=Math.min(N,Math.ceil((sc+half)/ds));q++)req[q]=Math.max(req[q],need);}}}}}
 // emelkedési korlát: a legalacsonyabb pálya, ami minden követelményt teljesít
 const ys=new Float32Array(N+1);for(let i=0;i<=N;i++)ys[i]=req[i]+off;
 // lejtős terepen (domboldal, kanyargó felüljáró) a két vég közti szintkülönbséget a pálya követi: a korlát legalább ennyi, különben a magasabb végtől induló burkoló a mélyebb vég fölé emelné a pályát
 const eG=Math.abs((ter[N]+ter[Math.max(0,N-1)])/2-(ter[0]+ter[Math.min(N,1)])/2)/L,gr=Math.min(1,Math.max(grade,eG*1.15+.01));
 const env=()=>{for(let i=1;i<=N;i++)ys[i]=Math.max(ys[i],ys[i-1]-gr*ds);for(let i=N-1;i>=0;i--)ys[i]=Math.max(ys[i],ys[i+1]-gr*ds);};env();
 for(let it=0;it<2;it++){const c=ys.slice();const w=Math.max(1,Math.round(12/ds));for(let i=0;i<=N;i++){let a=0,n=0;for(let j=Math.max(0,i-w);j<=Math.min(N,i+w);j++){a+=c[j];n++;}ys[i]=Math.max(req[i]+off,a/n);}env();}
 /* közös hídpálya: az ugyanazon a hídon párhuzamosan futó vonalak (két úttest, villamos, járda) egy szintre kerülnek.
    Csempefüggetlen szabály: azonos rangúaknál a magasabb alapprofil (szimmetrikus, így minden csempében ugyanaz jön ki), rangosabb mellett annak a szintje. */
 let hG=0;if(!noHost&&!pr.ramp){const rk=bRank(pr.class),cand=[];
  for(const tk of tiles){const [ax,ay]=tk.split(',').map(Number);let L3;try{L3=await layersOf(ax,ay);}catch(e){continue;}const T3=L3.transportation;if(!T3)continue;
   for(const F of T3.feats){if(F.type!==2)continue;const p3=F._pr||(F._pr=props(T3,F));if(p3.brunnel!=='bridge'||/_construction|ferry|aerialway|pier/.test(p3.class||''))continue;const r3=bRank(p3.class);if(r3<rk||p3.ramp)continue;{const l1=+pr.layer||0,l2=+p3.layer||0;if(l1&&l2&&l1!==l2)continue;}// egymás fölötti pályák (Tokió) nem vonódnak össze
    if(!F._ll)F._ll=rings(F.geom).map(Q=>Q.map(toLL(ax,ay,T3.extent)));const RG=rings(F.geom);
    for(let qi=0;qi<F._ll.length;qi++){const ql=F._ll[qi];if(ql.length<2)continue;let nin=0,dsum=0;
     for(let i=0;i<=N;i+=2){const i2=Math.min(N,i+1),i1=i2===i?i-1:i,ex=(P[i2][0]-P[i1][0])*kx,ez=(P[i2][1]-P[i1][1])*ky,el=Math.hypot(ex,ez)||1;let bd=1e9,bj=0;for(let j=0;j<ql.length-1;j++){const d=sd(P[i],ql[j],ql[j+1]);if(d<bd){bd=d;bj=j;}}
      if(bd>=14)continue;const hx=(ql[bj+1][0]-ql[bj][0])*kx,hz=(ql[bj+1][1]-ql[bj][1])*ky,hl=Math.hypot(hx,hz)||1;if(Math.abs((ex*hx+ez*hz)/(el*hl))>.9){nin++;dsum+=bd;}}
     const fr=nin/(Math.floor(N/2)+1);if(fr<.5||dsum/nin<1.2)continue;// önmaga (vagy a szomszéd csempében lévő darabja) kimarad
     cand.push({ax,ay,E:T3.extent,Q:RG[qi],p:p3,r:r3});}}}
  if(cand.length){const higher=cand.some(c=>c.r>rk),M=new Float32Array(N+1).fill(-1e9);let any=false;
   for(const c of cand){if(higher&&c.r===rk)continue;let hp=null;try{hp=await bridgeProfileC(c.ax,c.ay,c.E,c.Q,c.p,bOff(c.p),true);}catch(e){}if(!hp||!hp.at||!hp.full)continue;const HS=hp.S,HF=hp.full,oc=bOff(c.p);
    const pj=i=>{let bd=1e9,bs=0;for(let j=0;j<HF.length-1;j++){const a=HF[j],b=HF[j+1],ax2=(a[0]-P[i][0])*kx,ay2=(a[1]-P[i][1])*ky,dx=(b[0]-a[0])*kx,dy=(b[1]-a[1])*ky,l=dx*dx+dy*dy;let t=l?-(ax2*dx+ay2*dy)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(ax2+dx*t,ay2+dy*t);if(d<bd){bd=d;bs=HS[j]+(HS[j+1]-HS[j])*t;}}return[bd,bs];};
    /* ha az átfedő szakaszon az alapmagasságok átlagosan 5 m-nél jobban eltérnek, egymás fölötti pálya: nem vonjuk össze */
    {let sm=0,nn=0;for(let i=0;i<=N;i+=2){const [bd,bs]=pj(i);if(bd<14){sm+=Math.abs(hp.at(bs)-oc+off-ys[i]);nn++;}}if(!nn||sm/nn>5)continue;}
    hG=Math.max(hG,hp.grade||0);
    for(let i=0;i<=N;i++){let bd=1e9,bs=0;for(let j=0;j<HF.length-1;j++){const a=HF[j],b=HF[j+1],ax2=(a[0]-P[i][0])*kx,ay2=(a[1]-P[i][1])*ky,dx=(b[0]-a[0])*kx,dy=(b[1]-a[1])*ky,l=dx*dx+dy*dy;let t=l?-(ax2*dx+ay2*dy)/l:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(ax2+dx*t,ay2+dy*t);if(d<bd){bd=d;bs=HS[j]+(HS[j+1]-HS[j])*t;}}
     const w=Math.max(0,Math.min(1,1-(bd-14)/25));if(w<=0)continue;const v=ys[i]*(1-w)+(hp.at(bs)-oc+off)*w;if(v>M[i]){M[i]=v;any=true;}}}
   if(any){for(let i=0;i<=N;i++)if(M[i]>-1e8)ys[i]=higher?M[i]:Math.max(ys[i],M[i]);if(higher){const c=ys.slice();for(let i=1;i<N;i++)ys[i]=(c[i-1]+2*c[i]+c[i+1])/4;}}
   if(!higher)hG=0;}}
 const grd=hG||gr;const res={s0,full,S,L,grade:grd,ter0:ter[0],ter1:ter[N],cls:pr.class,at:s=>{const x=Math.max(0,Math.min(N,s/L*N)),i=Math.min(N-1,Math.floor(x)),f=x-i;return ys[i]*(1-f)+ys[i+1]*f;}};if(ck){PCACHE.set(ck,res);if(PCACHE.size>4000)PCACHE.clear();}return res;}
/* ---------- alagutak: a szomszéd csempékből összefűzött teljes alagút; a pálya a fedés (terep, keresztező út, víz) alatt halad, egyenletes emelkedővel ---------- */
const tpCache=new Map();
function tunnelProfileC(tx,ty,E,R,pr){const k=tx+','+ty+':'+R[0][0]+','+R[0][1]+':'+R[R.length-1][0]+','+R[R.length-1][1]+':'+pr.class;let p=tpCache.get(k);if(!p){p=tunnelProfile(tx,ty,E,R,pr);tpCache.set(k,p);p.catch(()=>tpCache.delete(k));if(tpCache.size>300)tpCache.delete(tpCache.keys().next().value);}return p;}
async function tunnelProfile(tx,ty,E,R,pr){
 const toLL=(x,y,E2)=>q=>[fx2lon(x+q[0]/E2),fy2lat(y+q[1]/E2)];
 const own=R.map(toLL(tx,ty,E));let full=own.slice(),pre=0;
 const ky=110574,kx=111320*Math.cos(own[0][1]*Math.PI/180),dm=(a,b)=>Math.hypot((a[0]-b[0])*kx,(a[1]-b[1])*ky);
 const sd=(p,a,b)=>{const ax=(a[0]-p[0])*kx,ay=(a[1]-p[1])*ky,bx=(b[0]-p[0])*kx,by=(b[1]-p[1])*ky,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(ax+dx*t,ay+dy*t);};
 /* gráfból: a teljes alagút csomópontok mentén, elágazásig – csempefüggetlen */
 let gF=null;try{gF=await gStructFull(tx,ty,R,pr,'tunnel');}catch(e){gF=null;}if(gF){full=gF.full;pre=gF.pre;}
 const ck=gF&&full.length<=1500?('t|'+gF.key+'|'+full[0][0].toFixed(7)+','+full[0][1].toFixed(7)+'|'+pr.class):null;
 if(ck&&PCACHE.has(ck)){const c=PCACHE.get(ck),S=c.S;return S?Object.assign({},c,{s0:pre<S.length-1?S[pre]+(gF.fr||0)*(S[pre+1]-S[pre]):S[pre]}):c;}
 if(!gF)for(const side of [0,1]){let tile=[tx,ty],px=side?R[R.length-1]:R[0],Ec=E;
  for(let hop=0;hop<8&&isEdge(px,Ec);hop++){
   const end=side?full[full.length-1]:full[0],nb=side?full[full.length-2]:full[1],dE=dm(end,nb);
   const dx=px[0]<=1?-1:px[0]>=Ec-1?1:0,dy=px[1]<=1?-1:px[1]>=Ec-1?1:0;let found=null;
   for(const [ax,ay] of [[dx,0],[0,dy],[dx,dy]]){if((!ax&&!ay)||found)continue;const nt=[tile[0]+ax,tile[1]+ay];let L2;try{L2=await layersOf(nt[0],nt[1]);}catch(e){continue;}const T2=L2.transportation;if(!T2)continue;
    for(const F of T2.feats){if(found)break;if(F.type!==2)continue;const p2=props(T2,F);if(p2.brunnel!=='tunnel'||p2.class!==pr.class)continue;
     for(const Q of rings(F.geom)){if(Q.length<2)continue;const ql=Q.map(toLL(nt[0],nt[1],T2.extent));let bd=1e9;for(let j=0;j<ql.length-1;j++)bd=Math.min(bd,sd(end,ql[j],ql[j+1]));if(bd>3)continue;
      const fwd=dm(ql[ql.length-1],nb)>dm(ql[0],nb),seq=fwd?ql:ql.slice().reverse(),ext=seq.filter(q=>dm(q,nb)>dE+.5);if(!ext.length)continue;
      found={ext,tile:nt,px:fwd?Q[Q.length-1]:Q[0],E:T2.extent};break;}}}
   if(!found)break;
   if(side)full=full.concat(found.ext);else{full=found.ext.slice().reverse().concat(full);pre+=found.ext.length;}
   tile=found.tile;px=found.px;Ec=found.E;}}
 const S=[0];for(let k=1;k<full.length;k++)S.push(S[k-1]+dm(full[k],full[k-1]));const L=Math.max(S[S.length-1],.1),s0=gF&&pre<S.length-1?S[pre]+(gF.fr||0)*(S[pre+1]-S[pre]):S[pre];
 const N=Math.max(2,Math.ceil(L/4)),ds=L/N,P=[],ter=new Float32Array(N+1),U=new Float32Array(N+1);let wet=false;
 let k=0;for(let i=0;i<=N;i++){const s=i*ds;while(k<S.length-2&&S[k+1]<s)k++;const f=Math.min(1,(s-S[k])/((S[k+1]-S[k])||1));P.push([full[k][0]+(full[k+1][0]-full[k][0])*f,full[k][1]+(full[k+1][1]-full[k][1])*f]);}
 const crossScan=async()=>{let cross=false;{const LB=[1e9,-1e9,1e9,-1e9];for(const q of P){LB[0]=Math.min(LB[0],q[0]);LB[1]=Math.max(LB[1],q[0]);LB[2]=Math.min(LB[2],q[1]);LB[3]=Math.max(LB[3],q[1]);}LB[0]-=.0002;LB[1]+=.0002;LB[2]-=.0002;LB[3]+=.0002;const o0=P[0],xm=q=>[(q[0]-o0[0])*kx,(q[1]-o0[1])*ky],BP=P.map(xm),tiles=new Set();for(const q of P)tiles.add(Math.floor(lon2fx(q[0]))+','+Math.floor(lat2fy(q[1])));
  for(const tk of tiles){if(cross)break;const [ax,ay]=tk.split(',').map(Number);let L3;try{L3=await layersOf(ax,ay);}catch(e){continue;}const T3=L3.transportation;if(!T3)continue;
   for(const F of T3.feats){if(cross)break;if(F.type!==2)continue;const p3=props(T3,F);if(p3.brunnel==='tunnel'||/_construction|ferry|aerialway|pier/.test(p3.class||'')||/subway/.test(p3.subclass||''))continue;
    if(!F._ll)F._ll=rings(F.geom).map(Q=>Q.map(toLL(ax,ay,T3.extent)));let fb=F._bb;if(!fb){fb=[1e9,-1e9,1e9,-1e9];for(const Q of F._ll)for(const q of Q){fb[0]=Math.min(fb[0],q[0]);fb[1]=Math.max(fb[1],q[0]);fb[2]=Math.min(fb[2],q[1]);fb[3]=Math.max(fb[3],q[1]);}F._bb=fb;}
    if(fb[1]<LB[0]||fb[0]>LB[1]||fb[3]<LB[2]||fb[2]>LB[3])continue;
    for(const Q00 of F._ll){const ql=Q00.map(xm);
     for(let a=0;a<ql.length-1&&!cross;a++){const A=ql[a],B=ql[a+1];for(let b=0;b<BP.length-1;b++){const Cc=BP[b],D=BP[b+1],r1=[B[0]-A[0],B[1]-A[1]],r2=[D[0]-Cc[0],D[1]-Cc[1]],den=r1[0]*r2[1]-r1[1]*r2[0];if(Math.abs(den)<1e-6)continue;
      const t=((Cc[0]-A[0])*r2[1]-(Cc[1]-A[1])*r2[0])/den,u=((Cc[0]-A[0])*r1[1]-(Cc[1]-A[1])*r1[0])/den;if(t<0||t>1||u<0||u>1)continue;const sc=(b+u)*ds;if(sc>3&&sc<L-3){cross=true;break;}}}}}}}
 return cross;};
 // rövid alagút keresztező út nélkül: kapualj, a felszínen marad (domborzati adat nélkül is eldönthető, gyors)
 let scanned=false,crossE=false;if(L<60){crossE=await crossScan();scanned=true;if(!crossE)return{flat:true,full,L};}
 let la0=90,la1=-90,lo0=180,lo1=-180;for(const q of full){la0=Math.min(la0,q[1]);la1=Math.max(la1,q[1]);lo0=Math.min(lo0,q[0]);lo1=Math.max(lo1,q[0]);}
 await demBox(la0-.003,la1+.003,lo0-.004,lo1+.004);
 const C=6.5,CTL=new Map();
 for(let i=0;i<=N;i++){const [lon,lat]=P[i];ter[i]=sAt(lat,lon);U[i]=ter[i]-C;const fx=lon2fx(lon),fy=lat2fy(lat),t2=[Math.floor(fx),Math.floor(fy)],tk2=t2[0]+','+t2[1];let ct=CTL.get(tk2);if(ct===undefined){ct=null;try{ct=await waterMaskTile(t2[0],t2[1]);}catch(e){}CTL.set(tk2,ct);}
  if(ct&&ct.wm){const c=Math.round((fx-t2[0])*G),r=Math.round((fy-t2[1])*G);if(ct.wm[r*(G+1)+c]&&i>0&&i<N){wet=true;U[i]=Math.min(U[i],waterLvl(lat,lon)-11);}}}
 // fedés: a két végpont terepét összekötő egyenes fölé emelkedő domb, víz vagy keresztező út/sín – ha egyik sincs, ez csak fedett útszakasz (kapualj, aluljáró-tető nélküli adat), a felszínen marad
 let hump=0;for(let i=1;i<N;i++)hump=Math.max(hump,ter[i]-(ter[0]+(ter[N]-ter[0])*i/N));
 let cross=scanned?crossE:false;if(!scanned&&!wet&&hump<4)cross=await crossScan();
 if(!wet&&hump<4&&!cross)return{flat:true,full,L};
 const cl0=pr.class,gr=/^(motorway|trunk)$/.test(cl0)?.045:/^(primary|secondary)$/.test(cl0)?.06:.08;
 // a legmagasabb pálya, ami minden pontban a fedés alatt marad és sehol sem meredekebb a megengedettnél; a végek között egyenletes
 // kapuk: a domboldal (simított DEM) a kapunál a valóságosnál magasabb; a kapu előtti 15–45 m terepe (ahonnan a bevezető út jön) adja a pálya szintjét
 for(const e of [0,N]){const o=e?N-1:1,ex=(P[e][0]-P[o][0])*kx,ez=(P[e][1]-P[o][1])*ky,el=Math.hypot(ex,ez)||1;let tm=1e9;for(let m=15;m<=45;m+=10){const lon=P[e][0]+ex/el*m/kx,lat=P[e][1]+ez/el*m/ky;tm=Math.min(tm,sAt(lat,lon));}
  if(tm<1e8)U[e]=Math.max(U[e]-20,Math.min(U[e],tm+.2));}
 /* gráfból (egy magasságmodell): a kapu a ráfutó út szintjén van, a pálya befelé a megengedett lejtéssel ereszkedik a takarás alá –
    a kapu közelében a takarást a kapuszerkezet adja, így a ráfutó utat nem kell utólag bevágni */
 const FL=new Float32Array(N+1).fill(-1e9);/* alsó korlát: a kaputól a megengedett lejtéssel elérhető legmélyebb pont (a simítás ne húzza le a kaput) */
 if(gF)for(const e of [0,N]){const o=e?N-1:1,ex=(P[e][0]-P[o][0])*kx,ez=(P[e][1]-P[o][1])*ky,el=Math.hypot(ex,ez)||1;let tm=1e9;for(let m=15;m<=45;m+=10){const lon=P[e][0]+ex/el*m/kx,lat=P[e][1]+ez/el*m/ky;tm=Math.min(tm,sAt(lat,lon));}
  if(tm>1e8)continue;const pe=Math.min(tm,ter[e])+.2;for(let i=0;i<=N;i++){const d=Math.abs(i-e)*ds;U[i]=Math.max(U[i],pe-gr*d);FL[i]=Math.max(FL[i],pe-gr*d);}}
 const ys=new Float32Array(N+1);for(let i=0;i<=N;i++)ys[i]=Math.min(U[i],Math.max(FL[i],U[0]+(U[N]-U[0])*i/N));
 for(let i=1;i<=N;i++)ys[i]=Math.min(ys[i],ys[i-1]+gr*ds);for(let i=N-1;i>=0;i--)ys[i]=Math.min(ys[i],ys[i+1]+gr*ds);
 for(let it=0;it<2;it++){const c=ys.slice();const w=Math.max(1,Math.round(16/ds));for(let i=0;i<=N;i++){let a=0,n=0;for(let j=Math.max(0,i-w);j<=Math.min(N,i+w);j++){a+=c[j];n++;}ys[i]=Math.min(U[i],Math.max(a/n,FL[i]));}
  for(let i=1;i<=N;i++)ys[i]=Math.min(ys[i],ys[i-1]+gr*ds);for(let i=N-1;i>=0;i--)ys[i]=Math.min(ys[i],ys[i+1]+gr*ds);}
 const res={flat:false,s0,full,S,L,grade:gr,ter0:ter[0],ter1:ter[N],cls:pr.class,at:s=>{const x=Math.max(0,Math.min(N,s/L*N)),i=Math.min(N-1,Math.floor(x)),f=x-i;return ys[i]*(1-f)+ys[i+1]*f;}};if(ck){PCACHE.set(ck,res);if(PCACHE.size>4000)PCACHE.clear();}return res;}
