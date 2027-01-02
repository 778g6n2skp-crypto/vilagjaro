/* M2/6 – közös magasságmodell a gráf úthálózatán.
   A feladat: a szerkezetek (híd) végein a pálya magassága adott; a ráfutó hálózaton a legalacsonyabb olyan felület kell,
   amely a végeken a pályán van, sehol sem lejt a megengedettnél meredekebben, és a terep alá nem kell mennie.
   Ennek pontos megoldása: h(v) = max_e ( h_e − g · d(e,v) ), ahol d a hálózati (nem légvonalbeli) távolság –
   ezt egy „legmagasabb előre” Dijkstra adja. Egy csomópont egy változó, ezért minden csatlakozó út ugyanazt kapja,
   iránytól függetlenül; a megoldás csak a hálózattól és a terepfüggvénytől függ, így csempefüggetlen.
   Ahol a felület a terep alá ér, ott „leszáll”: onnan nem terjed tovább (a völgyön nem húzunk át töltést).
   Kimenet: utanként emelésfüggvény (ív szerint), ugyanabban a formában, mint a régi rampFor. */
function heightModel(roadL,ends,terr,gOf,cuts){
 const NK=(x,z)=>Math.round(x*4)+','+Math.round(z*4);
 const X=[],Z=[],T=[],adj=[],key=new Map(),per=[];
 const vid=(x,z,shared)=>{if(shared){const k=NK(x,z);let i=key.get(k);if(i!=null)return i;i=X.length;key.set(k,i);X.push(x);Z.push(z);T.push(terr(x,z));adj.push([]);return i;}
  const i=X.length;X.push(x);Z.push(z);T.push(terr(x,z));adj.push([]);return i;};
 /* mintavétel: az eredeti csúcsok közösek (csomópontok), köztük legfeljebb 8 m-enként saját pont */
 for(const l of roadL){const L=l.L,D=l.D,g=gOf(l),S=[];let prev=-1;
  for(let i=0;i<L.length;i++){if(i){const a=L[i-1],b=L[i],dl=D[i]-D[i-1],m=Math.floor(dl/8);
    for(let q=1;q<=m;q++){const f=q/(m+1),v=vid(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,false);S.push([v,D[i-1]+dl*f]);adj[prev].push([v,dl/(m+1),g]);adj[v].push([prev,dl/(m+1),g]);prev=v;}}
   const v=vid(L[i][0],L[i][1],true);S.push([v,D[i]]);
   if(prev>=0&&prev!==v){const last=S.length>1?S[S.length-1][1]-S[S.length-2][1]:0;adj[prev].push([v,last,g]);adj[v].push([prev,last,g]);}prev=v;}
  per.push([l,S]);}
 /* források: a hídvég csomópontja (gráfban pontosan közös pont) */
 const FIX=new Uint8Array(X.length),R=new Float64Array(X.length).fill(-1e9),DS=new Float64Array(X.length).fill(1e9),heap=[],DMAX=200;/* hatótáv: a csempe hídlistájának sávján (≥260 m) belül, így minden csempe ugyanazokat a forrásokat látja */
 const push=(v,h)=>{heap.push([h,v]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]>=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
 const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]>heap[m][0])m=a;if(b<heap.length&&heap[b][0]>heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return top;};
 for(const e of ends){const i=key.get(NK(e.x,e.z));let v=i;
  if(v==null){let bd=.6;for(const [k,j] of key){const d=Math.hypot(X[j]-e.x,Z[j]-e.z);if(d<bd){bd=d;v=j;}}}
  if(v==null||e.h-T[v]<.05)continue;if(!FIX[v]||e.h>R[v]){R[v]=FIX[v]?Math.max(R[v],e.h):e.h;DS[v]=0;FIX[v]=1;push(v,R[v]);}}
 while(heap.length){const [h,v]=pop();if(h<R[v])continue;if(h<T[v]-.05)continue;/* leszállt */
  for(const [w,d,g] of adj[v]){const hw=h-g*d,dw=DS[v]+d;if(dw>DMAX||FIX[w])continue;/* szerkezetvég rögzített: más forrás nem írja felül */if(hw>R[w]+1e-6){R[w]=hw;DS[w]=dw;if(hw>T[w]-.05)push(w,hw);}}}
 /* ahol két rögzített vég között a lejtéskorlát nem teljesíthető (pl. 8 m 46 m-en), a köztes pontok egyenletes átmenetet kapnak (harmonikus kiegyenlítés) – ugrás helyett rövid, meredekebb szakasz */
 if(!(typeof DBG!=='undefined'&&DBG.noHarm)){const act=[];for(let v=0;v<X.length;v++)if(!FIX[v]&&R[v]>-1e8&&R[v]>T[v]-.05)act.push(v);
  for(let it=0;it<400;it++){let ch=0;for(const v of act){let gm=0,sw=0,sr=0;for(const [w,d] of adj[v]){if(R[w]<-1e8)continue;const gr=Math.abs(R[v]-R[w])/(d||1);if(gr>gm)gm=gr;sw+=1/(d||1);sr+=R[w]/(d||1);}
   if(gm>.1&&sw>0){const nv=sr/sw;if(Math.abs(nv-R[v])>1e-3){R[v]=nv;ch++;}}}if(!ch)break;}}
 /* lefelé ugyanez: alagútkapuból a ráfutó hálózaton c(v) = min( h_kapu + g·d ), amíg a terep alatt van (bevágás) */
 const C=new Float64Array(X.length).fill(1e9),DC=new Float64Array(X.length).fill(1e9),hp=[];
 const push2=(v,h)=>{hp.push([-h,v]);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hp[p][0]>=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p;}};
 const pop2=()=>{const top=hp[0],e=hp.pop();if(hp.length){hp[0]=e;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<hp.length&&hp[a][0]>hp[m][0])m=a;if(b<hp.length&&hp[b][0]>hp[m][0])m=b;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m;}}return top;};
 const CMX=(typeof DBG!=='undefined'&&DBG.cutMax)||1.5;/* bevágás legfeljebb ennyi; mélyebben a terep alakítása (M3) vagy hosszabb alagút kell */
 for(const e of cuts||[]){const v=key.get(NK(e.x,e.z));if(v==null||T[v]-e.h<.05||T[v]-e.h>(typeof DBG!=="undefined"&&DBG.cutMax||1.5))continue;/* mélyebb kapu: a profil hibája, nem húzzuk le hozzá az utat */if(e.h<C[v]){C[v]=e.h;DC[v]=0;push2(v,e.h);}}
 while(hp.length){const [nh,v]=pop2(),h=-nh;if(h>C[v])continue;if(h>T[v]+.05)continue;
  for(const [w,d,g] of adj[v]){const hw=h+g*d,dw=DC[v]+d;if(dw>DMAX||T[w]-hw>CMX)continue;if(hw<C[w]-1e-6){C[w]=hw;DC[w]=dw;if(hw<T[w]+.05)push2(w,hw);}}}
 const out=new Map();let nl=0;
 const mk=(s,y)=>q=>{if(q<=s[0])return y[0];const n=s.length-1;if(q>=s[n])return y[n];let a=0,b=n;while(b-a>1){const m=(a+b)>>1;if(s[m]<=q)a=m;else b=m;}const f=(q-s[a])/((s[b]-s[a])||1);return y[a]+(y[b]-y[a])*f;};
 for(const [l,S] of per){let up=false,dn=false;for(const [v] of S){if(R[v]-T[v]>.05)up=true;if(C[v]<T[v]-.05)dn=true;}if(!up&&!dn)continue;nl++;
  const s=S.map(q=>q[1]),y=S.map(q=>R[q[0]]>-1e8?R[q[0]]:T[q[0]]-50),yd=S.map(q=>C[q[0]]<1e8?C[q[0]]:T[q[0]]+50);
  /* vonalanként: fel (emelés) és le (bevágás) – a rásimítás a saját vonal értékét használja, nem a térben közeli más utakét */
  const fu=mk(s,y);fu.dn=mk(s,yd);fu.up=up;out.set(l,fu);continue;
  out.set(l,q=>{if(q<=s[0])return y[0];const n=s.length-1;if(q>=s[n])return y[n];let a=0,b=n;while(b-a>1){const m=(a+b)>>1;if(s[m]<=q)a=m;else b=m;}const f=(q-s[a])/((s[b]-s[a])||1);return y[a]+(y[b]-y[a])*f;});}
 /* megemelt pontok térbeli rácsa: a csomóponti betétek (kereszteződés-felületek) ugyanebből a modellből kapják a magasságot */
 const GR=new Map(),gk=(x,z)=>Math.floor(x/8)*100003+Math.floor(z/8);
 for(let i=0;i<X.length;i++)if(R[i]-T[i]>.05){const k=gk(X[i],Z[i]);let a=GR.get(k);if(!a)GR.set(k,a=[]);a.push(i);}
 out.at=(x,z,rad)=>{let b=-1e9,bt=0;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const q=GR.get((Math.floor(x/8)+a)*100003+Math.floor(z/8)+c);if(q)for(const i of q)if(Math.hypot(X[i]-x,Z[i]-z)<rad&&R[i]>b){b=R[i];bt=T[i];}}return b>-1e8?[b,bt]:null;};
 /* mező: a megemelt modellélek mentén interpolált magasság egy pontban (a legközelebbi él, sugáron belül) – a rásimítás ezt hasonlítja a végleges terephez */
 const EG=new Map();for(const [l,S] of per)for(let k=1;k<S.length;k++){const a=S[k-1][0],b=S[k][0];if(!(R[a]-T[a]>.05||R[b]-T[b]>.05||C[a]<T[a]-.05||C[b]<T[b]-.05))continue;const ck=gk((X[a]+X[b])/2,(Z[a]+Z[b])/2);let q=EG.get(ck);if(!q)EG.set(ck,q=[]);q.push([a,b]);}
 out.field=(x,z,rad)=>{let best=-1e9;const cx=Math.floor(x/8),cz=Math.floor(z/8),rr=Math.ceil(rad/8)+1;
  for(let a=-rr;a<=rr;a++)for(let c=-rr;c<=rr;c++){const q=EG.get((cx+a)*100003+cz+c);if(!q)continue;
   for(const [i,j] of q){const dx=X[j]-X[i],dz=Z[j]-Z[i],L2=dx*dx+dz*dz||1;let t=((x-X[i])*dx+(z-Z[i])*dz)/L2;t=Math.max(0,Math.min(1,t));if(Math.hypot(X[i]+dx*t-x,Z[i]+dz*t-z)>rad)continue;
    const ri=R[i]>-1e8?R[i]:T[i]-1,rj=R[j]>-1e8?R[j]:T[j]-1,v=ri+(rj-ri)*t;if(v>best)best=v;}}return best;};
 out.cutField=(x,z,rad)=>{let best=1e9;const cx=Math.floor(x/8),cz=Math.floor(z/8),rr=Math.ceil(rad/8)+1;
  for(let a=-rr;a<=rr;a++)for(let c=-rr;c<=rr;c++){const q=EG.get((cx+a)*100003+cz+c);if(!q)continue;
   for(const [i,j] of q){if(!(C[i]<1e8||C[j]<1e8))continue;const dx=X[j]-X[i],dz=Z[j]-Z[i],L2=dx*dx+dz*dz||1;let t=((x-X[i])*dx+(z-Z[i])*dz)/L2;t=Math.max(0,Math.min(1,t));if(Math.hypot(X[i]+dx*t-x,Z[i]+dz*t-z)>rad)continue;
    const ci=C[i]<1e8?C[i]:T[i]+1,cj=C[j]<1e8?C[j]:T[j]+1,v=ci+(cj-ci)*t;if(v<best)best=v;}}return best;};
 PROF.hm_v=(PROF.hm_v||0)+X.length;PROF.hm_l=(PROF.hm_l||0)+nl;
 return out;}
