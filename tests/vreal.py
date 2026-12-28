import time
import os,sys,json,math
from v2 import cdn,osrm,nomi,sync_playwright

# ---- rögzített tesztadat: a térkép-, domborzat- és részletadat-kéréseket lemezről szolgáljuk ki (ha még nincs, egyszer letöltjük és elmentjük),
# így két futás ugyanazt az adatot látja; VJ_LIVE=1 kikapcsolja. Hálózati hiba is rögzül (502), hogy az is ismétlődjön.
import hashlib
FROZEN=os.environ.get('VJ_CACHE','/home/claude/vjcache')
_FH=('tiles.openfreemap.org','nominatim.openstreetmap.org','s3.amazonaws.com/elevation-tiles-prod','overpass','tiles.mapillary.com','graph.mapillary.com')
def _frozen_match(url): return any(h in url for h in _FH)
def _frozen(route):
    rq=route.request;key=hashlib.sha1((rq.method+' '+rq.url+' '+(rq.post_data or '')).encode()).hexdigest()
    os.makedirs(FROZEN,exist_ok=True);fb=os.path.join(FROZEN,key+'.bin');fj=os.path.join(FROZEN,key+'.json')
    if os.path.exists(fj):
        m=json.load(open(fj));route.fulfill(status=m['status'],headers=m['headers'],body=open(fb,'rb').read());return
    if os.environ.get('VJ_STRICT')=='1':
        # szigorú mód: csak a rögzített adat, élő letöltés nincs (a mérés így mindig ugyanaz)
        open('/tmp/vj_miss.log','a').write(rq.url[:160]+'\n');route.fulfill(status=404,body=b'');return
    try:
        r=route.fetch(timeout=60000);body=r.body();st=r.status;hd={k:v for k,v in r.headers.items() if k.lower() in ('content-type','content-encoding')}
        if 'content-encoding' in hd: hd.pop('content-encoding')
    except Exception as e:
        st,body,hd=502,b'',{}
    if st>=500 and 'overpass' not in rq.url:
        route.fulfill(status=st,headers=hd,body=body);return
    hd['access-control-allow-origin']='*'
    open(fb,'wb').write(body);json.dump({'status':st,'headers':hd,'url':rq.url[:200]},open(fj,'w'))
    route.fulfill(status=st,headers=hd,body=body)
PACKDIR=os.environ.get('VJ_PACKDIR','/home/claude/bdata')
_PSTAT={'n':0,'bytes':0}
def _pack(route):
    rq=route.request;rel=rq.url.split('vjpack.test/')[1].split('?')[0]
    if rel.startswith('rd/'):
        _PSTAT['rd']=_PSTAT.get('rd',0)+1;exp=int(time.time())+3600
        route.fulfill(status=302,headers={'location':'https://vjpack.test/'+rel[3:]+'?Expires=%d'%exp,'access-control-allow-origin':'*'},body=b'');return
    fn=os.path.join(PACKDIR,rel);
    if not os.path.exists(fn): route.fulfill(status=404,body=b'');return
    size=os.path.getsize(fn);rg=rq.headers.get('range')
    if rg:
        a,b=rg.split('=')[1].split('-');a=int(a);b=min(int(b),size-1)
        with open(fn,'rb') as f: f.seek(a);body=f.read(b-a+1)
        _PSTAT['n']+=1;_PSTAT['bytes']+=len(body)
        route.fulfill(status=206,headers={'content-range':f'bytes {a}-{b}/{size}','access-control-allow-origin':'*','accept-ranges':'bytes'},body=body)
    else: route.fulfill(status=200,headers={'access-control-allow-origin':'*'},body=open(fn,'rb').read())
def setup_real(p,lat=None,lon=None):
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',proxy={'server':os.environ['HTTPS_PROXY']},args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
    ctx=br.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=3) if os.environ.get('MOBILE') else br.new_context(viewport={'width':1280,'height':720},ignore_https_errors=False)
    ctx.route('https://cdn.jsdelivr.net/**',cdn);ctx.route('https://unpkg.com/**',cdn)
    ctx.route('https://router.project-osrm.org/**',osrm);ctx.route('https://nominatim.openstreetmap.org/**',nomi)
    if os.environ.get('VJ_LIVE')!='1':ctx.route(_frozen_match,_frozen)
    ctx.route(lambda u:'vjpack.test/' in u,_pack)
    ctx.add_init_script("localStorage.setItem('vj_pidx',%s)"%json.dumps(os.environ.get('VJ_PIDX','')))
    if os.environ.get('VJ_DBG'):ctx.add_init_script("localStorage.setItem('vj_dbg',%s)"%json.dumps(os.environ['VJ_DBG']))
    if os.environ.get('VJ_GRAF'):ctx.add_init_script("localStorage.setItem('vj_packs',JSON.stringify(%s))"%json.dumps([{'url':'https://vjpack.test/'+u,'kind':'graph'} for u in os.environ['VJ_GRAF'].split(',')]))
    if os.environ.get('VJ_PACKS'):ctx.add_init_script("localStorage.setItem('vj_packs',JSON.stringify(%s))"%json.dumps(os.environ['VJ_PACKS'].split(',')))
    if os.environ.get('VJ_SEED'):ctx.add_init_script("(()=>{let s=%d>>>0;Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};})()"%int(os.environ['VJ_SEED']))
    pg=ctx.new_page();logs=[]
    pg.on('console',lambda m: logs.append(f'{m.type}: {m.text}'));pg.on('pageerror',lambda e: logs.append(f'PAGEERROR: {e}'))
    pg.on('worker',lambda wk: wk.on('console',lambda m: logs.append('W '+m.text)))
    pg.on('requestfailed',lambda r: logs.append('FAIL '+r.url[:90]+' '+str(r.failure)))
    pg.goto('file://'+__import__('os').environ.get('VJ_FILE',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')))
    return br,pg,logs
def wait_ready(pg,maxs=180):
    for i in range(maxs):
        pg.wait_for_timeout(1000)
        if pg.evaluate("()=>window.__vj&&window.__vj.car.spawned&&[...window.__vj.chunks.values()].filter(c=>c.state!=='ready').length===0"): return i
    return -1
if __name__=='__main__':
    with sync_playwright() as p:
        br,pg,logs=setup_real(p)
        print('ready',wait_ready(pg,120))
        pg.click('#go');pg.wait_for_timeout(500)
        pg.evaluate("()=>window.__vj.jump(47.4987,19.0412)")
        print('ready2',wait_ready(pg,240))
        pg.wait_for_timeout(20000)
        print(pg.evaluate("()=>[...window.__vj.chunks.values()].map(c=>[c.key,c.state,c.rseg?c.rseg.length/14:0,c.style])"))
        pg.screenshot(path='/home/claude/test/real_a.png')
        br.close()
        print('\n'.join([l for l in logs if 'GPU' not in l and 'GL Driver' not in l][:25]))
