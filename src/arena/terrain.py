"""Read the athletics relief inset shared by WebGL and native-height queries."""
import base64
import json
from pathlib import Path


def inject(campus,source=None):
    """Append the 2 m survey once before constructing relief.native.Ground.

    Older campus builds without an athletics inset keep their original grid.
    No JavaScript is run and campus.json on disk is not changed.
    """
    path=Path(source) if source else Path(__file__).resolve().parent.parent/'stadium.js'
    if not path.is_file() or (campus.get('step'),campus.get('R'))!=(6,1440):
        return False
    text=path.read_text(encoding='utf8')
    start='/* ATHLETIC-GROUND */'
    if start not in text:return False
    block=json.loads(text.split(start,1)[1].split('/* END-GROUND */',1)[0])
    if block[:6]!=[-204,-546,-6,-318,2,0] or len(block)!=7:
        raise ValueError('Unexpected athletics relief bounds')
    if len(base64.b64decode(block[6],validate=True))!=100*115*2:
        raise ValueError('Incomplete athletics relief')
    patches=campus.setdefault('relief',[])
    if any(zone[:6]==block[:6] for zone in patches):return False
    patches.append(block)
    return True
