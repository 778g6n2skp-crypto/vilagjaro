/* ---------- homlokzatok: stíluskönyvtár + képpontonként számolt ablakok, keretek, párkányok, üzletek ----------
   A falak textúrakoordinátája (dolgozószál, 70-szinek.js): u = méter a fal mentén, v = magasság a talaj fölött + stílus × 1024.
   A stílus sorszáma a ház típusából, magasságából, a régióból és egy azonosítóból jön; ugyanaz a ház mindig ugyanazt kapja.
   64 alapstílus × színváltozat × ablakonként véletlen részletek (zsalu, függöny, világító ablak) = több ezer különböző ház. */
// falrétegek (assets/pbr/fal): 0-2 vakolat, 3 sima beton, 4-7 tégla, 8-9 beton, 10 deszka, 11 trapézlemez
const HS_REP=[3,3,2.5,3,2.2,2.2,2.2,2.2,3,3,2,2.4];
// sorrend: [szintmagasság, ablaktengely, földszint magassága, falréteg], [ablak szélesség, magasság, parapet, alak], [keret, keretszín, zsalu, párkány], [földszint típusa, üvegszín, falszínezés, díszítés]
// alak: 0 téglalap, 1 íves, 2 szegmensíves, 3 szalagablak, 4 függönyfal; keretszín: 0 fehér, 1 sötétszürke, 2 barna, 3 antracit fém, 4 zöld; földszint: 0 mint a szintek, 1 üzletportál, 2 kváderes lábazat, 3 ipari kapu
const HS_LIB=(()=>{const L=[];const rr=(i,a,b)=>a+(b-a)*((Math.sin(i*12.9898+a*7.13)*43758.5453)%1+1)%1;
 for(let i=0;i<12;i++)L.push([[rr(i,3.6,4.3),rr(i+1,3,3.7),rr(i+2,4.3,4.9),i%3],[rr(i+3,1.15,1.45),rr(i+4,2.0,2.45),.85,i%4===3?1:0],[.1,i%5===4?2:0,0,rr(i+5,.7,1)],[i%3===0?2:1,.2,.85,rr(i+6,.55,1)]]);
 for(let i=0;i<10;i++)L.push([[rr(i+20,2.85,3.15),rr(i+21,2.6,3.8),rr(i+20,2.85,3.15),i%4],[rr(i+22,1.0,1.5),rr(i+23,1.25,1.5),.9,0],[.07,[0,2,1][i%3],i%3===1?.45:0,i%4===0?.3:0],[0,.12,.9,i%5===0?.2:0]]);
 for(let i=0;i<6;i++)L.push([[rr(i+40,3.2,3.5),rr(i+41,2.8,3.4),3.9,i%2?2:0],[rr(i+42,1.0,1.2),rr(i+43,1.8,2.2),.8,i%3===2?2:0],[.08,i%2?4:2,rr(i+44,.75,1),.35],[i%2,.15,.9,.3]]);
 for(let i=0;i<8;i++)L.push([[rr(i+50,3.0,3.4),rr(i+51,2.6,3.2),rr(i+52,3.2,3.8),4+i%4],[rr(i+53,1.0,1.3),rr(i+54,1.6,2.1),.85,i%2?2:0],[.1,0,0,.3],[i%3===0?1:0,.15,.25,.45]]);
 for(let i=0;i<8;i++){const b=rr(i+60,1.5,3);L.push([[rr(i+61,3.6,4.1),b,rr(i+62,4.2,5.2),i%3===0?11:i%2?8:3],[i%2?b-.12:b-.25,i%2?rr(i+63,3.1,3.6):rr(i+64,1.5,2.2),i%2?.15:.8,i%2?4:3],[.06,3,0,0],[1,rr(i+65,.45,.95),.5,0]]);}
 for(let i=0;i<6;i++)L.push([[2.8,rr(i+70,3,3.6),2.8,[8,3,0][i%3]],[rr(i+71,1.4,1.8),1.45,.9,0],[.08,0,0,.15],[0,.1,.8,i%2?.35:.15]]);
 for(let i=0;i<6;i++)L.push([[rr(i+80,3,3.3),rr(i+81,3,4.5),rr(i+82,3.6,4.5),[3,8,0][i%3]],[rr(i+83,1.6,2.4),rr(i+84,1.6,2.2),rr(i+85,.5,.9),i%3===2?3:0],[.06,[1,3,0][i%3],0,0],[1,.3,.7,0]]);
 for(let i=0;i<6;i++)L.push([[rr(i+90,2.8,3),rr(i+91,3,3.8),rr(i+90,2.8,3),10],[rr(i+92,1.0,1.3),rr(i+93,1.3,1.5),.9,0],[.1,0,i%2?.5:0,.1],[0,.1,.9,.1]]);
 L.push([[6,6,6,11],[3.2,.9,4.4,3],[.06,3,0,0],[3,.2,.7,0]]);
 L.push([[12,4,12,0],[1.4,5.5,2.6,1],[.12,1,0,1],[0,.35,.85,1]]);
 return L;})();
const HS={night:{value:0},lib:(()=>{const d=new Float32Array(4*64*4);HS_LIB.forEach((s,i)=>s.forEach((v,k)=>d.set(v,(i*4+k)*4)));
 const t=new THREE.DataTexture(d,4,64,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t;})()};
const HS_GLSL=`
uniform sampler2D hsLib;uniform float hsNight;uniform float hsRep[12];
float hH(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
vec3 hsFrameCol(float k){return k<.5?vec3(.86,.85,.82):k<1.5?vec3(.18,.19,.2):k<2.5?vec3(.28,.17,.1):k<3.5?vec3(.12,.13,.14):vec3(.13,.24,.16);}
`;
function facadeMat(vc){const m=new THREE.MeshStandardMaterial({vertexColors:vc,roughness:.9,metalness:0,color:0xffffff});m.defines={USE_UV:''};
 m.onBeforeCompile=sh=>{const G=PBR.grp.fal;Object.assign(sh.uniforms,{pbrOn:PBR.on,pC:{value:G.c},pN:{value:G.n},pA:{value:G.arm},pAvg:{value:PBR.avg.fal},hsLib:{value:HS.lib},hsNight:HS.night,hsRep:{value:HS_REP}});
  pbrVert(sh);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform sampler2DArray pC,pN,pA;uniform vec3 pAvg[12];'+PBR_GLSL+HS_GLSL+'\nfloat hsR,hsM;vec3 hsE,hsNt;float hsNk;')
  .replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 vc=${vc?'diffuseColor.rgb':'vec3(.82,.84,.86)'};float S=floor((vUv.y+64.)/1024.);float y=vUv.y-S*1024.,x=vUv.x;
   vec4 P0=texelFetch(hsLib,ivec2(0,int(S)),0),P1=texelFetch(hsLib,ivec2(1,int(S)),0),P2=texelFetch(hsLib,ivec2(2,int(S)),0),P3=texelFetch(hsLib,ivec2(3,int(S)),0);
   float fh=P0.x,bay=P0.y,gH=P0.z,L=P0.w,ww=P1.x,wh=P1.y,sill=P1.z,shp=P1.w,fw=P2.x,fcK=P2.y,shu=P2.z,cor=P2.w,gT=P3.x,tint=P3.y,wT=P3.z,orn=P3.w;
   float seed=hH(vc*31.7+S);
   /* fal: PBR-réteg a ház színével színezve (betöltés előtt csak a ház színe, finom zajjal) */
   vec3 wall=vc;vec3 wn=vec3(0.,0.,1.);float wR=.88;float camD=length(vWP-cameraPosition);float near=1.-smoothstep(220.,420.,camD);
   if(pbrOn>.5){vec2 wuv=vec2(x,y)/hsRep[int(L)];vec4 a=pbS(pC,wuv,L);vec3 t=a.rgb/max(pAvg[int(L)],vec3(.02));wall=mix(a.rgb,t*vc,wT);
    wn=mix(vec3(0.,0.,1.),pbS(pN,wuv,L).xyz*2.-1.,near*.9);wR=pbS(pA,wuv,L).g;}
   else wall*=.94+.12*pbN(vec2(x,y)*1.3);
   vec3 col=wall;float R=wR,M=0.;vec3 E=vec3(0.);vec2 nd=vec2(0.);float ao=1.;
   bool plain=y>400.||y<0.;
   float gf=step(y,gH);float fl=gf>.5?0.:1.+floor((y-gH)/fh);float ly=gf>.5?y:mod(y-gH,fh);
   float cx=floor(x/bay);float lx=(fract(x/bay)-.5)*bay;float cr=hH(vec3(cx,fl,seed*91.));
   float ow=ww*.5,oy0=sill,oy1=sill+wh;bool shop=false;
   if(gf>.5){if(gT>.5&&gT<1.5){ow=bay*.43;oy0=.45;oy1=gH-.75;shop=true;}else if(gT>2.5){ow=bay*.38;oy0=0.;oy1=min(gH*.75,4.5);}else if(gT>1.5){ow=ww*.42;oy0=1.2;oy1=min(gH-.9,oy0+wh*.85);
     float gr=fract(y/.48);if(gr<.06){col*=.72;nd.y=.6;}}}
   if(!plain){
    float in0=0.;vec2 d=vec2(ow-abs(lx),min(ly-oy0,oy1-ly));
    if(shp>3.5&&gf<.5){d=vec2(bay*.5-.05-abs(lx),min(ly-.12,fh-.12-ly));}
    else if(shp>2.5&&gf<.5){d=vec2(bay*.5-.06-abs(lx),min(ly-oy0,oy1-ly));}
    else if((shp>.5&&shp<1.5||(shp>1.5&&shp<2.5))&&gf<.5){float rr2=shp<1.5?ow:ow*1.6,cy=oy1-(shp<1.5?ow:ow*.35);if(ly>cy){float dd=rr2-length(vec2(lx,(ly-cy)*(shp<1.5?1.:1.)+(shp<1.5?0.:rr2-ow*.35)));d.y=min(d.y,dd);d.x=min(d.x,dd);}}
    float inside=min(d.x,d.y);
    float fwX=max(fwidth(x),fwidth(y));float det=1.-smoothstep(.06,.22,fwX);
    /* párkány (szintenként), szemöldök, ablakpárkány */
    if(cor>.05&&gf<.5&&ly<.28*cor+.04){col=mix(col,vc*1.12+.06,.7);nd.y=ly<.12?-.5:.5;ao=.92;}
    if(gf>.5&&abs(y-gH)<.22&&cor>.05){col=mix(col,vc*1.15+.05,.8);nd.y=y<gH?-.6:.6;}
    if(inside<0.){
     if(orn>.05&&abs(lx)<ow+.14&&ly>oy1&&ly<oy1+.18+.3*orn&&!shop){col=mix(col,vc*1.15+.06,.75);nd.y=-.5;}
     if(abs(lx)<ow+.09&&ly<oy0&&ly>oy0-.09&&!shop&&gf<.5){col=mix(col,vec3(.8,.79,.76),.8);nd.y=.8;}
     if(shu>.05&&cr<shu&&gf<.5&&abs(lx)>ow&&abs(lx)<ow*2.&&ly>oy0&&ly<oy1){vec3 sc=fcK>3.5?vec3(.15,.3,.18):fcK>1.5?vec3(.33,.2,.11):vec3(.7,.7,.66);col=sc*(.85+.15*step(.5,fract(ly*9.)));R=.6;nd.y=fract(ly*9.)<.5?.4:-.4;}
     float o=-inside;ao*=1.-.35*exp(-o*18.);
    }else{
     /* nyílás: keret, mélyedés (káva), üveg; osztás */
     float fwd=fw*(shop?1.4:1.);
     if(inside<fwd){col=hsFrameCol(fcK);R=fcK>2.5?.35:.55;M=fcK>2.5?.6:0.;nd=vec2(lx>0.?-1.:1.,0.)*(1.-inside/fwd)*.5;}
     else{float g=inside-fwd;vec3 gl=mix(vec3(.05,.06,.07),vec3(.07,.14,.16),tint);
      float mull=0.;if(!shop&&shp<2.5){mull=step(abs(lx),fw*.35)+step(abs(ly-(oy0+wh*.62)),fw*.3);}if(shp>2.5&&gf<.5)mull=step(abs(fract(x/(bay*.5))-.5)*bay*.5,.03)*0.;
      if(mull>.5){col=hsFrameCol(fcK);R=.55;}else{
       float cur=hH(vec3(cx,fl,seed*17.));vec3 inner=mix(vec3(.10,.09,.08),vec3(.55,.5,.42),cur*cur)*(shop?1.2:.6);
       col=mix(inner,gl,.55);R=.06;M=.55;ao*=.8+.2*smoothstep(0.,.12,g);
       float lit=step(.55,hH(vec3(cx,fl,seed*7.3)))*(shop?1.:1.);E=vec3(1.,.78,.5)*lit*hsNight*(.55+.45*cur)*(shop?1.6:1.);}}
    }
    /* távolban: az ablakminta átlaga (nem villódzik) */
    float cov=clamp((ow*2.*(oy1-oy0))/(bay*(gf>.5?gH:fh)),0.,.9);if(shp>2.5)cov=.75;vec3 avg=mix(wall,vec3(.08,.1,.12),cov*.85);
    col=mix(avg,col,det);R=mix(mix(wR,.08,cov),R,det);M=mix(cov*.4,M,det);E*=mix(cov*1.4,1.,det);nd*=det;
   }
   diffuseColor.rgb=col*ao;hsR=R;hsM=M;hsE=E;
   hsNt=normalize(vec3(wn.xy+nd,max(wn.z,.2)));hsNk=near;}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=hsR;')
  .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=hsM;')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 N=normalize(vWN);vec3 T=normalize(vec3(N.z,0.,-N.x)+vec3(1e-4,0.,0.));vec3 B=vec3(0.,1.,0.);vec3 wnW=normalize(T*hsNt.x+B*hsNt.y+N*hsNt.z);
   normal=normalize(mix(normal,normalize((viewMatrix*vec4(wnW,0.)).xyz),hsNk));}`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hsE*1.6;');};
 m.customProgramCacheKey=()=>'hs'+(vc?1:0);return m;}
MAT.wu=facadeMat(true);MAT.wbr=facadeMat(true);MAT.wpa=facadeMat(true);MAT.wmo=facadeMat(false);
