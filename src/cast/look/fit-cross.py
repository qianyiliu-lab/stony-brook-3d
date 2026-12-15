"""Evaluate alternate anatomical hinge, sole and ankle placement against both leg meshes."""
from pathlib import Path
import os,json,sys,subprocess,importlib.util
if os.environ.get('SBU_CAST_THREADS'):
    import psutil
    me=psutil.Process()
    me.cpu_affinity(me.cpu_affinity()[:int(os.environ['SBU_CAST_THREADS'])])
import numpy as np
from scipy.stats import qmc
from scipy.spatial import cKDTree
HERE=Path(__file__).resolve().parent
CACHE=HERE/'cache'
spec=importlib.util.spec_from_file_location('proof',HERE/'proof-joints.py')
proof=importlib.util.module_from_spec(spec);spec.loader.exec_module(proof)
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

class Body:
    def __init__(self,index):
        self.index=index
        rest,norm,f,ids,weights,tint,j=proof.body(index)
        tx=rest[f,0].mean(1);lower=(tint[f[:,0]]==2)
        outer=rest[f,1].mean(1)<j[0,1]-.128
        self.sel=np.unique(f[lower|(tint[f[:,0]]==4)])
        mapper=np.full(len(rest),-1,int);mapper[self.sel]=np.arange(len(self.sel))
        tri=mapper[f]
        self.pants=tri[lower]
        self.seatIds=mapper[np.flatnonzero((tint==2)&(abs(rest[:,1]-j[0,1])<.16))]
        self.legs=[tri[lower&outer&(tx<0)],tri[lower&outer&(tx>0)],tri[(tint[f[:,0]]==4)&(tx<0)],tri[(tint[f[:,0]]==4)&(tx>0)]]
        self.edges=[proof.edges(f) for f in self.legs]
        self.P=rest[self.sel].astype('f4');self.N=norm[self.sel].astype('f4')
        self.loops=[]
        for i in range(4):
            w=weights[self.sel,i].astype('f4')/255.
            use=np.flatnonzero(w>0)
            self.loops.append((use,ids[self.sel[use],i],w[use,None]))
        self.joints=j

    def posed(self,m):
        mat=np.zeros((len(self.P),4,3),dtype='f4')
        for k,ids,weights in self.loops:
            mat[k]+=m[ids,:,:3]*weights[:,:,None]
        v=np.einsum('ij,ijk->ik',self.P,mat[:,:3,:])+mat[:,3,:]
        n=np.einsum('ij,ijk->ik',self.N,mat[:,:3,:])
        return v,n

    def fit(self,m):
        p,n=self.posed(m)
        positions=p[self.pants]
        normals=n[self.pants].mean(1)
        signed=np.sum(np.cross(positions[:,1]-positions[:,0],positions[:,2]-positions[:,0])*normals,axis=1)
        area=np.sum(np.maximum(-signed,0.))*.5*1e4
        collisions=[]
        for a,b in [(0,1),(0,3),(1,2),(2,3)]:
            la=self.edges[a]
            lb=self.edges[b]
            v0=p[la[:,0]];v1=p[lb[:,0]]
            if (v0.max(0)<v1.min(0)).any() or (v1.max(0)<v0.min(0)).any():
                collisions.append(0);continue
            x=proof.intersections(p,la,self.legs[b])
            y=proof.intersections(p,lb,self.legs[a])
            collisions.append(len(x)+len(y))
        loSeat=p[self.seatIds,1].min()
        return [*collisions,round(float(area),2),round(float(loSeat*1000),2)]

def main():
    id=int(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1].isdigit() else 67
    body=Body(9 if id==67 else 6)
    ref=np.array([.858,.075,.056,.23,0.,.115,1.733,0.,1.061,.19,.588])
    lo=np.array([.77,.061,-.05,.176,-.197,-.117,1.398,-.32,.975,-.239,.13])
    hi=np.array([1.009,.133,.111,.721,.167,.303,1.971,.31,1.499,.305,.693])
    points=np.vstack((ref,qmc.scale(qmc.Sobol(len(ref),seed=716).random_base2(m=9),lo,hi)))
    file=CACHE/'cross-results.json'
    if '--refine' in sys.argv and file.exists():
        base=np.array(json.loads(file.read_text()))[:8,-11:]
        rng=np.random.default_rng(965)
        points=np.vstack((base,(rng.normal(0,.112,(496,11))*(hi-lo)+np.repeat(base,62,axis=0)).clip(lo,hi)))
    if '--reuse' in sys.argv:points=np.array(json.loads(file.read_text()))[:128,-11:]
    (CACHE/'cross-grid.json').write_text(json.dumps(points.tolist()))
    subprocess.run(['node',str(HERE/'cross-grid.cjs'),str(id)],cwd=HERE.parents[1],check=True)
    transforms=np.fromfile(CACHE/'cross-sample.bin',dtype='f4').reshape(len(points),-1,4,4)
    results=[]
    for i,(sample,mats) in enumerate(zip(points,transforms)):
        hits=body.fit(mats)
        c=sum(hits[:4])
        score=c+12*np.sqrt(c)+hits[4]*.33+max(0,hits[5]+3)*2.8
        score+=4.8*np.linalg.norm((sample-ref)/(hi-lo))
        results.append([round(float(score),2),*hits,*sample.round(5).tolist()])
        if not i:print('Initial',results[0],flush=True)
    results.sort()
    print(*results[:5],sep='\n')
    if id==67:file.write_text(json.dumps(results))
if __name__=='__main__':main()
