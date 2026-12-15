"""Cache 2024 3DEP point clouds from New York State for the requested domain."""
import concurrent.futures, json, pathlib, time
import requests

ROOT = pathlib.Path(__file__).resolve().parent
cache = ROOT / 'raw'
cache.mkdir(exist_ok=True)
records = ROOT / 'index.json'
if not records.exists():
    query = dict(geometry='-73.140,40.900,-73.103,40.933',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,outFields='*',returnGeometry='false',f='json')
    resp = requests.get('https://elevation.its.ny.gov/arcgis/rest/services/LAS_Indexes/FeatureServer/1/query',params=query,timeout=30)
    resp.raise_for_status()
    records.write_bytes(resp.content)

def download(tile):
    url = tile['DIRECT_DL']
    assert url.startswith('https://gisdata.ny.gov/elevation/LIDAR/NYS_LongIsland2024/') and url.endswith('.las')
    path = cache / url.split('/')[-1]
    if path.is_file():
        return
    temp = path.with_suffix('.tmp')
    for i in range(3):
        try:
            with requests.get(url,stream=True,timeout=65) as resp:
                resp.raise_for_status()
                with temp.open('wb') as f:
                    for chunk in resp.iter_content(1024*1024):
                        f.write(chunk)
            if temp.stat().st_size!=int(resp.headers['Content-Length']):
                raise ValueError((temp.stat().st_size, resp.headers))
            temp.replace(path)
            print('Downloaded', path.name, path.stat().st_size, flush=True)
            return
        except Exception as exc:
            print(url,exc,flush=True)
            time.sleep(3)
    raise RuntimeError('Failed to download '+str(url))

items = [entry['attributes'] for entry in json.loads(records.read_text())['features'] if 'Long Island 2024' in entry['attributes']['COLLECTION']]
items.sort(key=lambda t:abs(int(t['FILENAME'][7:12])-53050)+abs(int(t['FILENAME'][2:7])-65700))
print('LAS files',len(items),'total GB',sum(t['SIZE_GB'] for t in items),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(download,items))
