"""Report dress template component sizes and point-group assignments."""
from pathlib import Path
import json,numpy as np
from collections import Counter
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
base=Path(__file__).resolve().parents[1]
with np.load(base/'motion.npz',allow_pickle=False) as d:
    h=json.loads(d['header'].tobytes())
    print('Profiles',h['profiles'])
    print('People',[(x['id'],x['profile']) for x in h['actors'] if x['id'] in [67,68,81,82,83,126,128,135,136,137,139,147,157,156,155,164,165,166]])
    for k,tag in enumerate(h['profiles']):
        prefix='profile'+str(k)+'_'
        pts=d[prefix+'p'].astype(float)/14.
        tri=d[prefix+'t']
        tint=d[prefix+'tint']
        joints=d['joints'][k]*1000
        bones,weights=d[prefix+'w']
        v=np.arange(len(pts))
        print(k,tag,end=': ')
        matrix=csr_matrix((np.ones(tri.size),(tri.ravel(),np.roll(tri,1,axis=1).ravel())),shape=(len(pts),len(pts)))
        c,labels=connected_components(matrix,directed=False)
        for channel in (3,11,12,13):
            fg=tint==channel
            sizes=Counter(Counter(labels[fg]).values())
            print(channel,dict(sizes),end='; ')
        print()
        if k in (2,9):
            for channel in (0,10,11,12,13):
                fg=(tint==channel)
                print(channel,'bones',Counter(bones[fg,0]))
            fg=tint==10
            print('eye pos',joints[21:23],pts[fg].min(0),pts[fg].max(0))
        if k==9:
            for b in range(24,29):
                q=np.where((tint==0)&(bones[:,0]==b))[0]
                print('digit',b,len(q),joints[b].round(2),q.min(),q.max())
                t=pts[q]-joints[b]
                dist=np.linalg.norm(t,axis=1)
                tip=np.where(dist>dist.max()-11)[0]
                print('tip',np.round(t[tip].mean(0),1),len(tip),q[tip[:6]],dist.max())
