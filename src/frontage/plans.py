"""Read the published Staller main stage sections and plans for local measurements."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests, subprocess
root=Path(__file__).resolve().parent
def get(n):
    out=root/(n+'.pdf')
    if not out.exists():
        r=requests.get('https://www.stallercenter.com/commcms/staller-center/_images/_images/StallerCenterMainstage'+n+'.pdf',timeout=36)
        r.raise_for_status()
        assert r.content.startswith(b'%PDF')
        out.write_bytes(r.content)
    subprocess.run(['pdftoppm','-scale-to','1800','-png','-singlefile',str(out),str(root/n)],check=True)
with ThreadPoolExecutor(2) as pool: list(pool.map(get,['GroundPlan','Section']))
