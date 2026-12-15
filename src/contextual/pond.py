from reference import *
from pathlib import Path
import hashlib
w=Read('water.html')
links={name+'.html':'https://mint.gg/free-3d-models/'+name for name in ['canada-goose','mallard-duck']}
links['atrium.html']='https://commons.wikimedia.org/wiki/File:SBU_Melville_Atrium.jpg'
links.update({f'jets{i}.jpg':w.refs[i][1].split('?')[0] for i in [41,44,47,50,53,56,71]})
batch(links)
for k in ['canada-goose','mallard-duck']:
    if (cache/(k+'.html')).exists():
        q=Read(k+'.html');q.print('glb|download|creativecommons|CC0')
        print(' '.join(q.text)[:320])
if (cache/'atrium.html').exists():Read('atrium.html').print('SBU_Melville_Atrium.jpg','img')
