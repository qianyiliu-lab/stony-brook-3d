"""Place the test garage inside a verbatim copy of Administration.
With --live it replaces only the garage segment in the existing source.
"""
import sys,subprocess
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
script=root/'woodland/administration.js'
source=script.read_text(encoding='utf8')
a=source.index(" // Split-level parking")
b=source.index(" function point(x,y,z,color,intensity,distance)",a)
garage=(here/'garage_design.js').read_text(encoding='utf8')
for token in ['entry','detail','fleet']:
    key='/* @'+token+' */'
    if key in garage:garage=garage.replace(key,(here/('garage_'+token+'.js')).read_text(encoding='utf8'))
joined=source[:a]+garage.rstrip()+'\n'+source[b:]
preview=here/'parking/garage_qa.js'
preview.write_text(joined,encoding='utf8')
subprocess.run(['node','--check',str(preview)],cwd=root,check=True)
if '--live' in sys.argv:
    if source!=script.read_text(encoding='utf8'):raise RuntimeError('Concurrent administration change')
    script.write_text(joined,encoding='utf8')
    print('Garage segment promoted',len(joined),'characters')
