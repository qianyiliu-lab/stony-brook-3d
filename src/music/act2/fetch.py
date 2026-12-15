"""Cache the CC0 session's individual instrument notes, verified against Git blob IDs."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import time
from urllib.parse import quote
from session import TEMP

HERE = Path(__file__).resolve().parent
CACHE = TEMP / "sources"
MANIFEST = HERE / "samples.json"
FIELD = HERE / "field.json"
REPOS = {
    "VCSL": "c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e",
    "VSCO-2-CE": "440300901dfe9275fd84e0b7763af1f8443ae62e",
}


def git_blob(wav):
    header = f"blob {len(wav)}\0".encode()
    return hashlib.sha1(header + wav).hexdigest()


def local_file(a, cache=CACHE):
    if not re.fullmatch(r"[0-9a-f]{40}", a["sha"]):
        raise ValueError(a["sha"])
    return cache / (a["sha"] + ".wav")


def verified(data, a):
    return (len(data) == a["size"] and data[:4] == b"RIFF"
            and data[8:12] == b"WAVE" and git_blob(data) == a["sha"])


def cache_notes(records, cache=CACHE, offline=False, workers=4):
    cache.mkdir(parents=True, exist_ok=True)

    def download(a):
        dest = local_file(a, cache)
        if dest.is_file() and verified(dest.read_bytes(), a):
            return 0
        if offline:
            raise FileNotFoundError(f'Cannot verify {dest} for {a["path"]}')
        import requests
        repo = a["repo"]
        ref = REPOS[repo]
        url = f'https://raw.githubusercontent.com/sgossner/{repo}/{ref}/{quote(a["path"])}'
        for i in range(4):
            try:
                r = requests.get(url, timeout=(12, 75))
                r.raise_for_status()
                if not verified(r.content, a):
                    raise ValueError(f"Invalid WAV or Git object ID for {url}")
                temp = dest.with_suffix(".part")
                temp.write_bytes(r.content)
                temp.replace(dest)
                return a["size"]
            except (requests.RequestException, ValueError) as err:
                if i == 3:
                    raise
                print("retry", a["path"], err, flush=True)
                time.sleep(2 ** i)

    unique = {a["sha"]: a for a in records}
    total = len(unique)
    print(f"{total} source notes, {sum(a['size'] for a in unique.values())/1e6:.1f} MB", flush=True)
    with ThreadPoolExecutor(max_workers=workers) as executor:
        received = 0
        for i, n in enumerate(executor.map(download, unique.values()), 1):
            received += n
            if i % 25 == 0 or i == total:
                print(f"{i}/{total} verified, downloaded {received/1e6:.1f} MB", flush=True)


def cache_field(cache=CACHE, offline=False):
    """Download the four public CC0 field or foley recordings. Never unpack the archives."""
    cache.mkdir(exist_ok=True,parents=True)
    for r in json.loads(FIELD.read_text(encoding='utf8')):
        if not re.fullmatch(r'[A-Za-z0-9_-]+\.(wav|zip)',r['name']):
            raise ValueError(r['name'])
        dest=cache/r['name']
        src="https://opengameart.org/sites/default/files/"+r['name']
        assert src==r['src']
        def matches(path):
            if not path.exists() or path.stat().st_size!=r['size']:
                return False
            h=hashlib.sha256()
            with path.open('rb') as f:
                for buf in iter(lambda:f.read(1024*1024),b''):
                    h.update(buf)
            return h.hexdigest()==r['sha256']
        if not matches(dest):
            if offline:
                raise FileNotFoundError(dest)
            import requests
            path=dest.with_suffix('.part')
            with requests.get(src,stream=True,timeout=(15,160)) as resp:
                resp.raise_for_status()
                with path.open('wb') as fp:
                    for data in resp.iter_content(512*1024):
                        fp.write(data)
            if not matches(path):
                raise ValueError("SHA-256 mismatch for "+src)
            path.replace(dest)
        print(dest.name, "verified",flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--offline", action="store_true", help="check cached files only")
    p.add_argument("--music-only", action="store_true", help="omit the field recordings")
    p.add_argument("--manifest", type=Path, default=MANIFEST)
    p.add_argument("--cache", type=Path, default=CACHE)
    args = p.parse_args()
    cache_notes(json.loads(args.manifest.read_text(encoding="utf8")), args.cache, args.offline)
    if not args.music_only:
        cache_field(args.cache,args.offline)
