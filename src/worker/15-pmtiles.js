/* ---------- saját térképcsomag (PMTiles v3) ----------
   Egy fájlban az összes z14-es csempe; a játék HTTP Range kérésekkel csak a szükséges darabot tölti le.
   Ha a csomag nem fedi a csempét, vagy nem érhető el, a getTile a régi forrásra (OpenFreeMap) esik vissza. */
let PACKS=[];
const PMH=new Map();
async function gunzip(u8){const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));return new Uint8Array(await new Response(s).arrayBuffer());}
// a Hugging Face minden kérést egy aláírt, kb. 1 óráig érvényes CDN-címre irányít át; ezt megjegyezzük,
// így a további darabok közvetlenül a CDN-ről jönnek, és nem fogyasztják a HF 5 percenkénti 3000-es keretét
const PMRD=new Map();
function rdExp(u){const m=/[?&]Expires=(\d+)/.exec(u);return m?(+m[1]*1000-5*60e3):(Date.now()+30*60e3);}
async function pmFetch(url,rng){const c=PMRD.get(url);
 if(c&&c.exp>Date.now()){try{const r=await fetch(c.u,{headers:{Range:rng}});if(r.status===206||r.status===200)return r;}catch(e){}PMRD.delete(url);}
 const r=await fetch(url,{headers:{Range:rng}});
 if(r.redirected&&r.url&&r.url!==url)PMRD.set(url,{u:r.url,exp:Math.min(rdExp(r.url),Date.now()+55*60e3)});
 return r;}
async function pmRange(url,off,len){const r=await pmFetch(url,'bytes='+off+'-'+(off+len-1));if(!(r.status===206||r.status===200))throw new Error('PMTiles HTTP '+r.status);
 const b=new Uint8Array(await r.arrayBuffer());if(r.status===200&&b.length>len)return b.subarray(off,off+len);return b;}
const u64=(dv,o)=>dv.getUint32(o,true)+dv.getUint32(o+4,true)*4294967296;
function pmHeader(url){let p=PMH.get(url);if(p)return p;
 p=(async()=>{const b=await pmRange(url,0,16384),dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(String.fromCharCode(...b.subarray(0,7))!=='PMTiles'||b[7]!==3)throw new Error('nem PMTiles v3');
  const h={rootOff:u64(dv,8),rootLen:u64(dv,16),leafOff:u64(dv,40),dataOff:u64(dv,56),ic:b[97],tc:b[98],tt:b[99],minz:b[100],maxz:b[101],
   minLon:dv.getInt32(102,true)/1e7,minLat:dv.getInt32(106,true)/1e7,maxLon:dv.getInt32(110,true)/1e7,maxLat:dv.getInt32(114,true)/1e7,dirs:new Map()};
  const rb=h.rootOff+h.rootLen<=b.length?b.subarray(h.rootOff,h.rootOff+h.rootLen):await pmRange(url,h.rootOff,h.rootLen);
  h.root=await pmDir(h,rb);return h;})();
 PMH.set(url,p);p.catch(()=>{});return p;}
async function pmDir(h,raw){const b=h.ic===2?await gunzip(raw):raw;let p=0;const vi=()=>{let r=0,s=1,c;do{c=b[p++];r+=(c&127)*s;s*=128;}while(c&128);return r;};
 const n=vi(),ids=new Float64Array(n),rl=new Uint32Array(n),ln=new Uint32Array(n),of=new Float64Array(n);let last=0;
 for(let i=0;i<n;i++){last+=vi();ids[i]=last;}for(let i=0;i<n;i++)rl[i]=vi();for(let i=0;i<n;i++)ln[i]=vi();
 for(let i=0;i<n;i++){const v=vi();of[i]=v===0&&i>0?of[i-1]+ln[i-1]:v-1;}
 return{ids,rl,ln,of};}
// Hilbert-görbe szerinti csempeazonosító (a PMTiles v3 szabvány szerint)
function pmTileId(z,x,y){let acc=0;for(let t=0;t<z;t++)acc+=4**t;const n=2**z;let d=0,rx,ry,s,X=x,Y=y;
 for(s=n/2;s>=1;s/=2){rx=(X&s)>0?1:0;ry=(Y&s)>0?1:0;d+=s*s*((3*rx)^ry);if(ry===0){if(rx===1){X=s-1-X;Y=s-1-Y;}const t=X;X=Y;Y=t;}}return acc+d;}
function pmFind(D,id){let lo=0,hi=D.ids.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(D.ids[m]<id)lo=m+1;else if(D.ids[m]>id)hi=m-1;else return m;}
 const m=hi;if(m>=0&&(D.rl[m]===0||id-D.ids[m]<D.rl[m]))return m;return -1;}
async function pmGet(url,z,x,y){const h=await pmHeader(url);if(z<h.minz||z>h.maxz)return null;
 const id=pmTileId(z,x,y);let D=h.root;
 for(let depth=0;depth<4;depth++){const i=pmFind(D,id);if(i<0)return null;
  if(D.rl[i]>0){const raw=await pmRange(url,h.dataOff+D.of[i],D.ln[i]);return h.tc===2?await gunzip(raw):raw;}
  const key=D.of[i];let L=h.dirs.get(key);if(!L){L=pmRange(url,h.leafOff+D.of[i],D.ln[i]).then(r=>pmDir(h,r));h.dirs.set(key,L);if(h.dirs.size>64)h.dirs.delete(h.dirs.keys().next().value);}D=await L;}
 return null;}
// a csempét lefedő csomag (a fejléc befoglaló téglalapja alapján); null, ha egyik sem
// a PACKS elemei: 'url' (alaptérkép, OpenMapTiles-séma) vagy {url,kind:'detail'} (nyers OSM-részletek, a vj_reszletek.yml séma szerint)
// csomagjegyzék (index.json): {packs:[{area,kind,path,bbox:[minLon,minLat,maxLon,maxLat]}]} – a csomagok útvonala a jegyzékhez képest értendő
let PIDX=null;
// ha a jegyzék nem jön meg 5 s alatt, a csempék a régi forrásból épülnek, és egy perc múlva újra próbáljuk (nem tartjuk fel a betöltést)
function packIndex(){if(!PACK_INDEX)return Promise.resolve([]);if(!PIDX)PIDX=(async()=>{try{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),5000);
  const r=await fetch(PACK_INDEX,{cache:'no-cache',signal:ac.signal});clearTimeout(t);if(!r.ok)throw 0;const j=await r.json();
  return(j.packs||[]).map(p=>({url:new URL(p.path,PACK_INDEX).href,kind:p.kind||'base',bbox:p.bbox}));}
 catch(e){setTimeout(()=>{PIDX=null;},60e3);return[];}})();return PIDX;}
let PACK_INDEX='';
/* saját úthálózat-gráf a csomagjegyzékből csak bekapcsolva (M1 átvételéig): localStorage vj_graf=1. Tesztcsomag (vj_packs) mindig. */
let GRAF_ON=false;
async function packFor(x,y,kind){const ix=await packIndex();if(ix.length){const lon=fx2lon(x+.5),lat=fy2lat(y+.5),k0=kind||'base';for(const p of ix)if(p.kind===k0&&(k0!=='graph'||GRAF_ON)&&lon>=p.bbox[0]&&lon<=p.bbox[2]&&lat>=p.bbox[1]&&lat<=p.bbox[3])return p.url;}
 if(!PACKS.length)return null;const lon=fx2lon(x+.5),lat=fy2lat(y+.5);kind=kind||'base';
 for(const p of PACKS){const u=typeof p==='string'?p:p.url,k=typeof p==='string'?'base':(p.kind||'base');if(k!==kind)continue;
  try{const h=await pmHeader(u);if(lon>=h.minLon&&lon<=h.maxLon&&lat>=h.minLat&&lat<=h.maxLat)return u;}catch(e){}}return null;}
// részletcsomag csempéje az Overpass-válasz alakjában (a feldolgozó kód változatlan): pontok node-ként, vonalak és sokszögek külső gyűrűi way-ként
async function detailFromPack(url,tx,ty){const t=await pmGet(url,TZ,tx,ty);if(!t)return{elements:[]};const Ls=readMVT(t.buffer.slice(t.byteOffset,t.byteOffset+t.byteLength)),els=[];
 for(const L of Object.values(Ls)){const E=L.extent,ll=q=>({lon:fx2lon(tx+q[0]/E),lat:fy2lat(ty+q[1]/E)});
  for(const F of L.feats){const tags=props(L,F),R=rings(F.geom);
   if(F.type===1){for(const r of R)for(const q of r){const p=ll(q);els.push({type:'node',id:F.id,lat:p.lat,lon:p.lon,tags});}}
   else if(F.type===2){for(const r of R)if(r.length>=2)els.push({type:'way',id:F.id,tags,geometry:r.map(ll)});}
   else if(F.type===3){for(const P of polyGroups(R)){const o=P.o;if(o.length<3)continue;const g=o.map(ll);g.push(g[0]);els.push({type:'way',id:F.id,tags,geometry:g});}}}}
 return{elements:els};}
