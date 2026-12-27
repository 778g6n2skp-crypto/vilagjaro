/* ---------- PBR-anyagok (CC0, ambientCG): tömbtextúrák a terephez, utakhoz, falakhoz, tetőkhöz ----------
   Egy csoport egy függőleges képcsík (assets/pbr/<csoport>_{c,n,arm}.jpg, lásd tools/pbr_csomag.py), ebből lesz egy tömbtextúra.
   A betöltés a háttérben megy; addig a régi anyagok látszanak (pbrOn = 0), utána egy lépésben váltunk. */
const PBR={on:{value:0},grp:{},avg:{}};
const PBR_GRP={terep:8,ut:6,fal:12,teto:8};
{const ph=()=>{const t=new THREE.DataArrayTexture(new Uint8Array([128,128,255,255]),1,1,1);t.needsUpdate=true;return t;};
 for(const g in PBR_GRP){PBR.grp[g]={c:ph(),n:ph(),arm:ph()};PBR.avg[g]=[...Array(PBR_GRP[g])].map(()=>new THREE.Vector3(.5,.5,.5));}}
function pbrLoadImg(url){return new Promise((res,rej)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=rej;im.src=url;});}
async function pbrLoad(){if(PBR.loading)return;PBR.loading=true;const base='assets/pbr/';
 try{for(const g in PBR_GRP){const N=PBR_GRP[g];
   for(const m of ['c','n','arm']){const im=await pbrLoadImg(base+g+'_'+m+'.jpg'),S=im.width,cv=document.createElement('canvas');cv.width=S;cv.height=S*N;
    const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,S,S*N).data;
    const t=PBR.grp[g][m];t.image={data:new Uint8Array(d.buffer),width:S,height:S,depth:N};t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;
    t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.colorSpace=m==='c'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;
    if(m==='c')for(let L=0;L<N;L++){let r=0,gg=0,b=0,n=0;const o=L*S*S*4;for(let i=0;i<S*S;i+=97){r+=d[o+i*4];gg+=d[o+i*4+1];b+=d[o+i*4+2];n++;}
     const lin=v=>Math.pow(v/n/255,2.2);PBR.avg[g][L].set(lin(r),lin(gg),lin(b));}
    await new Promise(r=>setTimeout(r,0));}}
  PBR.on.value=1;status('Valósághű anyagok betöltve',2);}
 catch(e){console.warn('PBR betöltés sikertelen',e);PBR.loading=false;}}

/* közös GLSL: háromirányú (triplanár) mintavétel tömbtextúrából, ismétlődést tompító második, elforgatott mintavétellel */
const PBR_GLSL=`
uniform float pbrOn;
float pbH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float pbN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pbH(i),pbH(i+vec2(1,0)),f.x),mix(pbH(i+vec2(0,1)),pbH(i+vec2(1,1)),f.x),f.y);}
vec4 pbS(sampler2DArray t,vec2 uv,float L){vec2 r=vec2(uv.x*.866-uv.y*.5,uv.x*.5+uv.y*.866)*.37+.31;float k=smoothstep(.35,.65,pbN(uv*.09));
 return mix(texture(t,vec3(uv,L)),texture(t,vec3(r,L)),k*.5);}
vec4 pbTri(sampler2DArray t,vec3 p,vec3 w,float L,float s){return pbS(t,p.zy*s,L)*w.x+pbS(t,p.xz*s,L)*w.y+pbS(t,p.xy*s,L)*w.z;}
vec3 pbTriN(sampler2DArray t,vec3 p,vec3 w,float L,float s,vec3 N){
 vec3 a=pbS(t,p.zy*s,L).xyz*2.-1.,b=pbS(t,p.xz*s,L).xyz*2.-1.,c=pbS(t,p.xy*s,L).xyz*2.-1.;
 vec3 nx=vec3(a.z*sign(N.x),a.y,a.x),ny=vec3(b.x,b.z*sign(N.y),-b.y),nz=vec3(c.x,c.y,c.z*sign(N.z));
 return normalize(nx*w.x+ny*w.y+nz*w.z);}
`;
/* egy anyag kiegészítése: világkoordináta és világnormál átadása a pixelárnyalónak */
function pbrVert(sh){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;')
 .replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');}
/* rétegválasztás és színezés közös része: alb, nrm (világ), arm a végén; a felületi szín (vColor) a régi anyagokkal azonos tájszínt ad */
function pbrPatch(mat,grp,key,body,opt={}){const prev=mat.onBeforeCompile;
 mat.onBeforeCompile=(sh,r)=>{const G=PBR.grp[grp];sh.uniforms.pbrOn=PBR.on;sh.uniforms.pC={value:G.c};sh.uniforms.pN={value:G.n};sh.uniforms.pA={value:G.arm};sh.uniforms.pAvg={value:PBR.avg[grp]};
  pbrVert(sh);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform sampler2DArray pC,pN,pA;uniform vec3 pAvg['+PBR_GRP[grp]+'];'+PBR_GLSL+'\nvec3 pbNrm;vec4 pbArm;float pbK;')
   .replace('#include <color_fragment>','#include <color_fragment>\npbNrm=normalize(vWN);pbArm=vec4(1.,.85,0.,0.);pbK=0.;\nif(pbrOn>.5){float camD=length(vWP-cameraPosition);pbK=1.-smoothstep('+(opt.far||420).toFixed(1)+','+((opt.far||420)*1.8).toFixed(1)+',camD);\n'+body+'\n}')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(pbrOn>.5)roughnessFactor=mix(roughnessFactor,pbArm.g,max(pbK,.5));')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(pbrOn>.5&&pbK>0.){vec3 vn=normalize((viewMatrix*vec4(pbNrm,0.)).xyz);normal=normalize(mix(normal,vn,pbK*'+(opt.nk||.85).toFixed(2)+'));}')
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\nif(pbrOn>.5)reflectedLight.indirectDiffuse*=mix(1.,pbArm.r,.8);');
  if(prev)prev(sh,r);};
 const ck=mat.customProgramCacheKey?mat.customProgramCacheKey():'';mat.customProgramCacheKey=()=>ck+'|pbr'+key;mat.needsUpdate=true;return mat;}

/* TEREP: a tájszínből (rét, erdő, szántó, homok, hó, beépített) és a lejtésből keverjük a réteget.
   Rétegek: 0 fű, 1 fű2, 2 erdőtalaj, 3 föld, 4 szikla, 5 szikla2, 6 hó, 7 homok */
pbrPatch(MAT.ground,'terep','t',`
 vec3 N=normalize(vWN),w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;
 vec3 vc=diffuseColor.rgb;float mx=max(vc.r,max(vc.g,vc.b)),mn=min(vc.r,min(vc.g,vc.b)),sat=(mx-mn)/max(mx,1e-3),lum=dot(vc,vec3(.3,.59,.11));
 float slope=1.-N.y;float nz=pbN(vWP.xz*.02);
 float wSnow=smoothstep(.55,.75,lum)*(1.-smoothstep(.12,.25,sat));
 float wGreen=step(vc.r,vc.g)*step(vc.b,vc.g)*smoothstep(.05,.2,sat);
 float wForest=wGreen*(1.-smoothstep(.12,.3,lum));
 float wSand=step(vc.b,vc.r)*smoothstep(.45,.65,lum)*smoothstep(.12,.3,sat)*(1.-wGreen);
 float wDirt=(1.-wGreen)*(1.-wSnow)*(1.-wSand);
 float wRock=smoothstep(.35,.6,slope+nz*.12);
 vec4 W1=vec4(wGreen-wForest,wForest,wDirt,wSand);W1*=1.-wRock;float ws=wSnow*(1.-smoothstep(.55,.8,slope));W1*=1.-ws;
 float sR=1./6.,sG=1./3.;
 vec4 aG=mix(pbTri(pC,vWP,w,0.,sG),pbTri(pC,vWP,w,1.,sG*.7),nz);
 vec4 aF=pbTri(pC,vWP,w,2.,sG),aD=pbTri(pC,vWP,w,3.,sG),aS=pbTri(pC,vWP,w,7.,sG),aR=mix(pbTri(pC,vWP,w,4.,sR),pbTri(pC,vWP,w,5.,sR*.8),nz),aW=pbTri(pC,vWP,w,6.,.25);
 float wR=wRock*(1.-ws),tot=W1.x+W1.y+W1.z+W1.w+wR+ws+1e-4;
 vec3 tG=aG.rgb/max(pAvg[0],vec3(.02)),tF=aF.rgb/max(pAvg[2],vec3(.02)),tD=aD.rgb/max(pAvg[3],vec3(.02)),tS=aS.rgb/max(pAvg[7],vec3(.02));
 vec3 alb=(tG*vc*W1.x+tF*vc*W1.y+mix(aD.rgb,tD*vc,.55)*W1.z+mix(aS.rgb,tS*vc,.4)*W1.w+aR.rgb*wR+aW.rgb*ws)/tot;
 diffuseColor.rgb=mix(diffuseColor.rgb,alb,pbK*.92+.08);
 float L0=W1.x>max(W1.z,max(wR,ws))?0.:W1.y>W1.z?2.:W1.z>wR?3.:wR>ws?4.:6.;float sc=L0>3.5&&L0<5.5?sR:L0>5.5?.25:sG;
 pbNrm=pbTriN(pN,vWP,w,L0,sc,N);pbArm=pbTri(pA,vWP,w,L0,sc);`,{far:380,nk:.7});

/* UTAK: aszfalt (két fajta) és földút; JÁRDA: kockakő */
MAT.road.forEach((m,k)=>pbrPatch(m,k===2?'terep':'ut','r'+k,`
 vec2 uv=vWP.xz*${k===2?'.33':'.25'};float L=${k===0?'0.':k===1?'1.':'3.'};vec4 a=pbS(pC,uv,L);
 vec3 t=a.rgb/max(pAvg[int(L)],vec3(.02));diffuseColor.rgb=mix(diffuseColor.rgb,mix(a.rgb*.85,t*diffuseColor.rgb,.35),.9*(.35+.65*pbK));
 vec3 n=pbS(pN,uv,L).xyz*2.-1.;pbNrm=normalize(vec3(n.x,n.z,-n.y));pbArm=pbS(pA,uv,L);`,{far:260,nk:.6}));
pbrPatch(MAT.walk,'ut','w',`
 vec2 uv=vWP.xz*.5;vec4 a=pbS(pC,uv,2.);diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb,.9*(.3+.7*pbK));
 vec3 n=pbS(pN,uv,2.).xyz*2.-1.;pbNrm=normalize(vec3(n.x,n.z,-n.y));pbArm=pbS(pA,uv,2.);`,{far:200,nk:.8});

/* TETŐK: a tetőszínből választunk anyagot (vöröses: cserép, szürke: bádog/beton, sötét: pala jellegű), a színt megtartjuk */
pbrPatch(MAT.roof,'teto','f',`
 vec3 N=normalize(vWN),w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;vec3 vc=diffuseColor.rgb;float sat=(max(vc.r,max(vc.g,vc.b))-min(vc.r,min(vc.g,vc.b)))/max(max(vc.r,max(vc.g,vc.b)),1e-3);
 float fl=smoothstep(.93,.99,N.y);float hv=pbH(floor(vWP.xz/7.));
 float L=fl>.5?5.:sat>.25&&vc.r>vc.b?floor(hv*4.):(hv<.5?4.:7.);
 vec2 dir=normalize(N.xz+vec2(1e-4));vec2 uv=vec2(dot(vWP.xz,vec2(-dir.y,dir.x)),dot(vWP.xz,dir)/max(N.y,.35)+vWP.y*0.)*.34;
 vec4 a=fl>.5?pbS(pC,vWP.xz*.3,L):pbS(pC,uv,L);vec3 t=a.rgb/max(pAvg[int(L)],vec3(.02));
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(a.rgb,t*vc,.65),.85*(.3+.7*pbK));
 vec3 n=(fl>.5?pbS(pN,vWP.xz*.3,L):pbS(pN,uv,L)).xyz*2.-1.;pbNrm=normalize(N+vec3(n.x,0.,n.y)*.6);pbArm=fl>.5?pbS(pA,vWP.xz*.3,L):pbS(pA,uv,L);`,{far:300,nk:.6});

/* HÍD: beton, háromirányú vetítéssel (pálya alja, pillérek, korlát) */
pbrPatch(MAT.bridge,'ut','b',`
 vec3 N=normalize(vWN),w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;vec4 a=pbTri(pC,vWP,w,4.,.3);
 diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb*1.05,.85*(.35+.65*pbK));pbNrm=pbTriN(pN,vWP,w,4.,.3,N);pbArm=pbTri(pA,vWP,w,4.,.3);`,{far:300,nk:.6});

/* VÍZ: időben mozgó, több irányú hullámok normálja; dielektromos tükröződés (lapos szögben az ég, közelről a mélyvíz színe) */
MAT.water.map=null;MAT.water.color.set(0x1d4a55);MAT.water.roughness=.04;MAT.water.metalness=0;MAT.water.envMapIntensity=1.25;
{const prev=MAT.water.onBeforeCompile;MAT.water.onBeforeCompile=(sh,r)=>{sh.uniforms.uT=TREEWIND;pbrVert(sh);
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform float uT;'+PBR_GLSL)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec2 p=vWP.xz;vec2 g=vec2(0.);float camD=length(vWP-cameraPosition);float k=1.-smoothstep(80.,600.,camD)*.75;
   const vec2 D0=vec2(.8,.6),D1=vec2(-.5,.86),D2=vec2(.95,-.3),D3=vec2(-.2,-.98);
   g+=D0*cos(dot(p,D0)*.55+uT*1.6)*.11;g+=D1*cos(dot(p,D1)*.9+uT*2.1)*.08;g+=D2*cos(dot(p,D2)*1.7+uT*2.9)*.05;g+=D3*cos(dot(p,D3)*3.1+uT*3.7)*.035;
   g+=vec2(pbN(p*1.3+uT*.4)-.5,pbN(p*1.3-uT*.33+7.)-.5)*.09;
   vec3 wn=normalize(vec3(-g.x*k,1.,-g.y*k));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
  .replace('#include <color_fragment>','#include <color_fragment>\n{float d=length(vWP-cameraPosition);diffuseColor.rgb=mix(vec3(.05,.16,.18),vec3(.11,.24,.26),smoothstep(10.,200.,d))*(.9+.2*pbN(vWP.xz*.03));}');
 if(prev)prev(sh,r);};MAT.water.customProgramCacheKey=()=>'viz2';MAT.water.needsUpdate=true;}
