"""Valódi böngészős próba a GitHub gépén: a játék oldaláról (github.io) darabos letöltés a Hugging Face-ről, Chromium és WebKit (Safari-motor) alatt."""
import json,sys
from playwright.sync_api import sync_playwright
IDX='https://huggingface.co/datasets/Olcsikaaaa/vilagjaro-terkep/resolve/main/index.json'
JS='''async(idx)=>{const o={};try{
 const r=await fetch(idx,{cache:'no-cache'});o.index=r.status;const j=await r.json();o.packs=j.packs.length;
 const u=new URL(j.packs[0].path,idx).href;const t0=performance.now();
 const a=await fetch(u,{headers:{Range:'bytes=0-16383'}});const b=new Uint8Array(await a.arrayBuffer());
 o.elso={status:a.status,atiranyitva:a.redirected,bajt:b.length,fej:String.fromCharCode(...b.subarray(0,7)),ms:Math.round(performance.now()-t0)};
 const t1=performance.now();const c=await fetch(a.url,{headers:{Range:'bytes=100000-100999'}});const d=await c.arrayBuffer();
 o.cdn_kozvetlen={status:c.status,bajt:d.byteLength,ms:Math.round(performance.now()-t1)};
}catch(e){o.hiba=String(e)}return o;}'''
res={}
with sync_playwright() as p:
    for nev,bt in (('chromium',p.chromium),('webkit',p.webkit)):
        br=bt.launch();pg=br.new_page();pg.goto('https://778g6n2skp-crypto.github.io/vilagjaro/',wait_until='domcontentloaded')
        pg.wait_for_timeout(1500);res[nev]=pg.evaluate(JS,IDX);res[nev]['eles_csomagjegyzek']=pg.evaluate('()=>window.VJ_PACK_INDEX||null');br.close()
print(json.dumps(res,ensure_ascii=False,indent=1))
json.dump(res,open('hf_proba.json','w'),ensure_ascii=False,indent=1)
