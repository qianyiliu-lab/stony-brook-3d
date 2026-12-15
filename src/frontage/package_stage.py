"""Assemble a single standalone, classic-script addition for the campus site."""
from pathlib import Path
here=Path(__file__).resolve().parent
s=(here/'stage_core.js').read_text(encoding='utf8')
for key in ['lobby','plaque','type','stair','lounge','tier','seats','concert','lighting','grand_scale','grand_keyboard','grand_motion','grand_score','grand_stool','reflection']:
    src=(here/(('' if key.startswith('grand_') else 'stage_')+key+'.js')).read_text(encoding='utf8')
    s=s.replace('/* @'+key+' */','\n'.join('  '+ln for ln in src.splitlines()))
assert '/* @' not in s
(here/'theatre.js').write_text(s+'\n',encoding='utf8')
