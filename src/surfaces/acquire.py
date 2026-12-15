"""Fetch verified CC0 2K source textures from Poly Haven into this directory."""
import hashlib
import json
import pathlib
import concurrent.futures
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

HERE = pathlib.Path(__file__).resolve().parent
SOURCE = HERE / "source"
NAMES = ("leafy_grass", "concrete_pavement_02", "granite_tile_03", "concrete_floor_03", "asphalt_02")
CHANNELS = ("Diffuse", "nor_gl", "Rough", "AO")


def session():
    s = requests.Session()
    s.headers.update({"User-Agent": "SBUCampusVisualization/1.0 (CC0 texture asset retrieval)"})
    s.mount("https://", HTTPAdapter(max_retries=Retry(total=3, backoff_factor=1.3,
        status_forcelist=(429,500,502,503,504))))
    return s


def fetch(name):
    client = session()
    data = client.get("https://api.polyhaven.com/files/" + name, timeout=45)
    data.raise_for_status()
    meta = data.json()
    author = client.get("https://api.polyhaven.com/info/" + name, timeout=45)
    author.raise_for_status()
    source = author.json()
    result = {"asset": "https://polyhaven.com/a/" + name,
              "authors": source.get("authors"), "dimensions": source.get("dimensions"),
              "license": "CC0", "files": {}}
    for channel in CHANNELS:
        if channel == "AO" and channel not in meta:
            continue
        item = meta[channel]["2k"]["jpg"]
        assert item["url"].startswith("https://dl.polyhaven.org/file/ph-assets/")
        file = SOURCE / (name+"_"+channel+".jpg")
        if not file.exists() or hashlib.md5(file.read_bytes()).hexdigest() != item["md5"]:
            reply = client.get(item["url"], timeout=100)
            reply.raise_for_status()
            assert hashlib.md5(reply.content).hexdigest() == item["md5"]
            file.write_bytes(reply.content)
        result["files"][channel] = item
        print(file.name, file.stat().st_size, flush=True)
    return result


if __name__ == "__main__":
    SOURCE.mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        manifest = dict(zip(NAMES, pool.map(fetch, NAMES)))
    (HERE / "sources.json").write_text(json.dumps(manifest, indent=2),encoding="utf-8")
