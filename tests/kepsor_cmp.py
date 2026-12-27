"""Két képsor összevetése: képenként eltérés-arány, és egy egymás melletti összesítő kép a változott képekről.
python3 kepsor_cmp.py REGI_MAPPA UJ_MAPPA KIMENET.jpg"""
import sys,os,json
from PIL import Image,ImageChops
a,b,o=sys.argv[1:4];res={};pairs=[]
for f in sorted(os.listdir(b)):
    if not f.endswith('.png') or not os.path.exists(os.path.join(a,f)): continue
    A=Image.open(os.path.join(a,f)).convert('L').resize((320,180));B=Image.open(os.path.join(b,f)).convert('L').resize((320,180))
    d=ImageChops.difference(A,B);h=d.histogram();ch=sum(h[30:])/(320*180)
    res[f]=round(ch*100,1)
    if ch>.02: pairs.append(f)
print(json.dumps(res))
if pairs:
    W=640;Hh=360;c=Image.new('RGB',(W*2+10,(Hh+10)*len(pairs)),'white')
    for k,f in enumerate(pairs):
        c.paste(Image.open(os.path.join(a,f)).convert('RGB').resize((W,Hh)),(0,k*(Hh+10)));c.paste(Image.open(os.path.join(b,f)).convert('RGB').resize((W,Hh)),(W+10,k*(Hh+10)))
    c.save(o,quality=82)
print('valtozott:',pairs)
