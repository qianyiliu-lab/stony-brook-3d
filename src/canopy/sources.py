"""Fetch the CC0 material maps used by the WebGL-only branch bake."""
from pathlib import Path
from hashlib import sha256
from urllib.parse import urlsplit
import json
import requests

here = Path(__file__).resolve().parent
raw = here / 'raw'
raw.mkdir(exist_ok=True)
known = here / 'sources.json'
root = 'https://cgbookcase.b-cdn.net/textures/thumbnails/'

def get(url):
    if urlsplit(url).hostname != 'cgbookcase.b-cdn.net':
        raise ValueError(url)
    res = requests.get(url, headers={'User-Agent': 'SBU-campus-trees-asset-prep/1.0'}, timeout=(15,40))
    res.raise_for_status()
    return res.content

def verify(url, expected):
    path = raw / urlsplit(url).path.split('/')[-1]
    earlier = here.parent/'woodland'/'raw'/path.name
    if earlier.exists():
        path = earlier
    if not url.startswith(root) or path.suffix != '.png':
        raise ValueError(url)
    data = path.read_bytes() if path.exists() else get(url)
    digest = sha256(data).hexdigest()
    if not data.startswith(b'\x89PNG\r\n\x1a\n') or digest != expected:
        raise ValueError('Unexpected map ' + url)
    if not path.exists():
        path.write_bytes(data)
    print(path.name, len(data), digest)
    return digest

if __name__ == '__main__':
    for url, digest in json.loads(known.read_text('utf8')).items():
        verify(url,digest)
    common = json.loads((here.parent/'woodland'/'sources.json').read_text('utf8'))
    for url,digest in common.items():
        if ('MapleLeaf01' in url or 'OakLeaf0' in url) and url.endswith('_BaseColor.png'):
            verify(url,digest)

