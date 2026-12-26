"""A CC0 textúrakönyvtárból (assets/tex) anyagcsoportonként egy-egy függőleges csíkot készít (assets/pbr/<csoport>_{c,n,arm}.jpg),
amit a játék egyetlen letöltéssel tömbtextúrává alakít. python3 tools/pbr_csomag.py"""
import json
from pathlib import Path
from PIL import Image
S=512
CSOP={
 'terep':['fu1','fu3','erdotalaj1','fold1','szikla2','szikla3','ho1','homok1'],
 'ut':['aszfalt2','aszfalt3','kockako1','jarda1','beton2','kockako3'],
 'fal':['vakolat2','vakolat3','vakolat4','vakolat1','tegla1','tegla2','tegla3','tegla4','beton1','beton3','fa_burkolat1','badog2'],
 'teto':['cserep1','cserep2','cserep3','cserep4','badog1','beton2','fa_burkolat2','fem1'],
}
src=Path('assets/tex');dst=Path('assets/pbr');dst.mkdir(parents=True,exist_ok=True)
lib=json.load(open(src/'konyvtar.json'))['anyagok'];out={}
for g,names in CSOP.items():
    for m in ('c','n','arm'):
        strip=Image.new('RGB',(S,S*len(names)))
        for i,nm in enumerate(names):strip.paste(Image.open(src/f'{nm}_{m}.jpg').convert('RGB').resize((S,S),Image.LANCZOS),(0,i*S))
        strip.save(dst/f'{g}_{m}.jpg',quality=86 if m!='n' else 90)
    out[g]=[{'nev':nm,'ambientcg':lib[nm]['ambientcg'],'ismetles_m':lib[nm]['ismetles_m']} for nm in names]
(dst/'csomag.json').write_text(json.dumps({'licenc':'CC0 1.0, ambientCG','meret':S,'csoportok':out},ensure_ascii=False,indent=1))
print({g:len(v) for g,v in out.items()})
