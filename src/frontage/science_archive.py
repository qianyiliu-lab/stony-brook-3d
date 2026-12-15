"""First-page exterior photograph of the original campus computer science building."""
import requests, subprocess
from pathlib import Path
root=Path(__file__).resolve().parent/'science'
url='https://www3.cs.stonybrook.edu/~mueller/research/rapidCT/old/1_intro.pdf'
path=root/'history.pdf'
if not path.exists():
    r=requests.get(url,timeout=28)
    r.raise_for_status();assert r.content.startswith(b'%PDF')
    path.write_bytes(r.content)
subprocess.run(['pdftoppm','-scale-to','2400','-png','-singlefile',str(path),str(root/'history')],check=True)
subprocess.run(['pdfimages','-f','1','-l','1','-j',str(path),str(root/'old')],check=True)
