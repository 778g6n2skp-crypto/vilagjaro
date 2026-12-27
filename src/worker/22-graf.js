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
 const br=t.bridge,tu=t.tunnel;if(br&&br!=='no')o.brunnel='bridge';else if((tu&&tu!=='no')||t.covered==='yes')o.brunnel='tunnel';
 if(t.layer&&+t.layer)o.layer=+t.layer;if(t.level)o.level=t.level;
 const ow=t.oneway;if(ow==='yes'||ow==='1'||ow==='true'||t.junction==='roundabout'||hw==='motorway')o.oneway=1;else if(ow==='-1'||ow==='reverse')o.oneway=-1;
 if(t.surface)o.surface=/^(asphalt|concrete|paved|paving_stones|sett|cobblestone|metal|wood|concrete:plates|concrete:lanes)/.test(t.surface)?'paved':'unpaved';
 if(t.name)o.name=t.name;if(t.ref)o.ref=t.ref;if(t['bridge:structure'])o['bridge:structure']=t['bridge:structure'];
 for(const k of ['lanes','lanes:forward','lanes:backward','width','maxspeed','sidewalk','sidewalk:both','sidewalk:left','sidewalk:right','footway','turn:lanes','embankment','cutting','incline'])if(t[k]!=null)o[k]=t[k];
 o.osm=1;return o;}
const gcache=new Map();
async function graphLayer(x,y){const k=x+','+y;if(gcache.has(k))return gcache.get(k);const p=(async()=>{const url=await packFor(x,y,'graph');if(!url)return null;
  let raw;try{raw=await pmGet(url,TZ,x,y);}catch(e){return null;}if(!raw)return{extent:GRAPH_E,feats:[],keys:[],vals:[],graph:true};
  const j=JSON.parse(new TextDecoder().decode(raw)),E=GRAPH_E,N=j.n,tc=q=>[(lon2fx(q[1]/1e7)-x)*E,(lat2fy(q[2]/1e7)-y)*E],feats=[];
  for(const w of j.w){const P=w[2].map(i=>tc(N[i]));if(P.length<2)continue;feats.push({type:2,geom:{R:[P]},P:osm2omt(j.t[w[1]]),nid:w[2].map(i=>N[i][0]),wid:w[0],i0:w[5],deg:w[2].map(i=>N[i][3])});}
  for(const b of j.b||[]){const P=b[1].map(q=>[(lon2fx(q[0]/1e7)-x)*E,(lat2fy(q[1]/1e7)-y)*E]);if(P.length>2)feats.push({type:3,geom:{R:[P]},P:{class:'bridge'},wid:b[0]});}
  return{extent:E,feats,keys:[],vals:[],graph:true};})();gcache.set(k,p);p.catch(()=>gcache.delete(k));if(gcache.size>(LOWMEM?20:48))gcache.delete(gcache.keys().next().value);return p;}
