"""Compile the low-cost campus walk from the public edition's original sources."""
import json,re,gzip
from pathlib import Path
d=Path(__file__).resolve().parents[1]
def src(file):
 return (d/'src'/file).read_text(encoding='utf8')
w=src('world.js').split('function construct()')[0]
s='function exterior(D,atlas){\n'+src('relief/grade.js')+'\n'+w+'\n'+(d/'production/walk-tail.js.inc').read_text(encoding='utf8')
(d/'docs/tour/walk.js').write_text(s,encoding='utf8')
p=json.loads((d/'docs/tour/places.json').read_text(encoding='utf8'))
for v,m in zip(p,re.findall(r"'(?:out|water|)',\s*\[([-.\d]+),\s*([-.\d]+)\]",src('explore.js'))):
 v['spawn']=list(map(float,m))
assert p[2]['spawn']==[76.91,-43.821]
(d/'docs/tour/places.json').write_text(json.dumps(p,separators=(',',':'),ensure_ascii=False),encoding='utf8')
