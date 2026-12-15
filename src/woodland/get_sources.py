"""Fetch or validate the exact CC0 inputs used by prepare.py and atlas.py."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlparse
import json
import requests

root=Path(__file__).resolve().parent
raw=root/'raw'
raw.mkdir(exist_ok=True)

def digest(path):
    checksum=sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda:f.read(1048576),b''):
            checksum.update(chunk)
    return checksum.hexdigest()

def fetch(source):
    url,expected=source
    host=urlparse(url)
    if host.scheme!='https' or host.hostname not in ('dl.polyhaven.org','cgbookcase.b-cdn.net'):
        raise ValueError(url)
    target=raw/Path(host.path).name
    if not target.exists():
        partial=target.with_name(target.name+'.part')
        with requests.get(url,headers={'User-Agent':'SBU-Digital-campus/1.0'},
                          timeout=(20,120),stream=True) as stream:
            stream.raise_for_status()
            with partial.open('wb') as f:
                for chunk in stream.iter_content(chunk_size=1048576):
                    if chunk:f.write(chunk)
        if digest(partial)!=expected:raise ValueError('Hash mismatch at '+url)
        partial.replace(target)
    if digest(target)!=expected:raise ValueError('Unexpected contents of '+str(target))
    return target.stat().st_size

if __name__=='__main__':
    sources=json.loads((root/'sources.json').read_text(encoding='utf8'))
    with ThreadPoolExecutor(max_workers=3) as pool:
        sizes=list(pool.map(fetch,sources.items()))
    print('Verified',len(sizes),'CC0 inputs,',sum(sizes),'bytes')
