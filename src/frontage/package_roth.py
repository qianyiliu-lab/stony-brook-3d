"""Build classic script from the component sources and check geometry before replacing it."""
from pathlib import Path
import subprocess
here=Path(__file__).resolve().parent
s=(here/'pond_core.js').read_text(encoding='utf-8')
ids=[60922576,60922577,60922579,60922584,60922585]
for key in ['textures','window','garden','dorm','cafe','science','reflection']:
    path=here/('pond_'+key+'.js')
    code=path.read_text(encoding='utf-8') if path.exists() else ''
    if key=='cafe' and code:ids.append(60922575)
    if key=='science' and code:ids.extend([529707497,54719325])
    s=s.replace('/* @'+key+' */','\n'.join(' '+x for x in code.splitlines()))
s=s.replace('/* @ids */',','.join(str(t) for t in ids))
assert '/* @' not in s
(here/'pond_check.js').write_text(s+'\n',encoding='utf8')
subprocess.run(['node','frontage/pond_check.cjs'],cwd=here.parent,check=True)
(here/'roth.js').write_text(s+'\n',encoding='utf8')
