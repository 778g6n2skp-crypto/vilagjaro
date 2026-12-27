"""Kész PMTiles csomag feltöltése a Hugging Face adattárba és az index.json frissítése (a játék ebből tudja, melyik csomag hol érvényes).
Környezet: HF_TOKEN (titok), HF_REPO (pl. felhasznalo/vilagjaro-terkep). Használat: python3 hf_feltolt.py FAJL TERULET [FAJTA: detail|graph]"""
import os, sys, json, struct
from huggingface_hub import HfApi, hf_hub_download
fn, area = sys.argv[1], sys.argv[2]
kind = sys.argv[3] if len(sys.argv) > 3 else 'detail'
sub = {'detail': 'reszletek', 'graph': 'graf'}[kind]
repo = os.environ['HF_REPO']; api = HfApi(token=os.environ['HF_TOKEN'])
with open(fn, 'rb') as f: h = f.read(127)
assert h[:7] == b'PMTiles' and h[7] == 3
mnlon, mnlat, mxlon, mxlat = [v / 1e7 for v in struct.unpack_from('<iiii', h, 102)]
path = f'{sub}/{area}.pmtiles'
api.upload_file(path_or_fileobj=fn, path_in_repo=path, repo_id=repo, repo_type='dataset', commit_message=f'{area} {sub}csomag')
try: idx = json.load(open(hf_hub_download(repo, 'index.json', repo_type='dataset', token=os.environ['HF_TOKEN'])))
except Exception: idx = {'packs': []}
idx['packs'] = [p for p in idx['packs'] if not (p.get('area') == area and p.get('kind', 'detail') == kind)] + [{'area': area, 'kind': kind, 'path': path, 'bbox': [mnlon, mnlat, mxlon, mxlat], 'bytes': os.path.getsize(fn)}]
json.dump(idx, open('/tmp/index.json', 'w'), indent=1)
api.upload_file(path_or_fileobj='/tmp/index.json', path_in_repo='index.json', repo_id=repo, repo_type='dataset', commit_message='index frissítés')
print(json.dumps({'feltoltve': path, 'bbox': [mnlon, mnlat, mxlon, mxlat]}))
