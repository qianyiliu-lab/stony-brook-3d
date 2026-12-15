"""Relax a 160 x 116 quad wool sheet against the survey and seated actor envelopes.
Use a constrained height field. Stretch, shear and curvature are solved in millimetres.
"""
from pathlib import Path
import sys,os,math,json,base64,re,subprocess
if os.environ.get('SBU_CAST_THREADS'):
    import psutil
    me=psutil.Process()
    me.cpu_affinity(me.cpu_affinity()[:int(os.environ['SBU_CAST_THREADS'])])
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.optimize import minimize
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'packages'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

if '--saved' not in sys.argv:
    subprocess.run(['node',str(HERE/'lawn-check.cjs'),'dump'],cwd=HERE.parents[1],check=True)
raw=json.loads((HERE/'cache'/'blanket.json').read_text())
n,m=160,116
shape=(m+1,n+1)
scene=EmbreeScene()
geometry=[]
for o in raw['geometries']:
    p=np.asarray(o['p'],dtype=np.float32).reshape(-1,3)
    f=np.asarray(o['i'],dtype=np.int32).reshape(-1,3)
    geometry.append(TriangleMesh(scene,p,f))
p=np.asarray(raw['p']).reshape(*shape,3)
floor=np.asarray(raw['ground']).reshape(shape)
p[:,:,1]=floor-.054
o=np.ascontiguousarray(p.reshape(-1,3),dtype='f4')
up=np.zeros_like(o);up[:,1]=1
d=scene.run(o,up,query='DISTANCE').reshape(shape)
ceiling=np.minimum((d.astype('f8')-.054)*1000,68.)
base=1000*(floor-np.mean(floor))
pa=p[:,:,0]*1000;pb=p[:,:,2]*1000
z,x=np.mgrid[-1:1:complex(m+1),-1:1:complex(n+1)]
distance=np.minimum(1090*(1-abs(x)),785*(1-abs(z)))
border=np.exp(-distance/86.)
corner=np.exp(-(1090*(1-abs(x))+785*(1-abs(z)))/94.)
rng=np.random.default_rng(1429)
def noise(sigma):
    field=gaussian_filter(rng.normal(0,1,shape),sigma)
    return field/field.std()
rough=noise(2.1)
felt=10.4+1.13*rough+.8*noise(5.2)+.62*noise(.8)
profile=2.6*noise(4.17)+1.55*noise(2.28)
for cornerX,cornerZ in [(-1,1),(-1,-1),(1,-1),(1,1)]:
    # The weave was pulled inward around the corners. Short folds radiate
    # from the crimps and merge into long low ridges through the open cloth.
    px=1.090*(x-cornerX);pz=.785*(z-cornerZ)
    for k in range(3):
        angle=cornerX*cornerZ*(.33+.411*k+rng.uniform(-.132,.244))
        normal=-np.sin(angle)*px+np.cos(angle)*pz
        tangent=np.cos(angle)*px+np.sin(angle)*pz
        centre=rng.uniform(-.153,.153)+.019*np.sin(tangent*16+k)+.011*np.sin(tangent*29-k)
        q=(normal-centre)/(.023+.013*rng.random())
        profile+=(12.1+9.7*rng.random())*np.exp(-q*q-(tangent/.537)**2)
for px,pz,angle,width,run,amp in [
    (-.6,.11,.446,.033,.532,13),(-.34,.31,.83,.035,.484,14.4),
    (-.11,-.67,.56,.021,.331,17.2),(.18,.56,-.722,.026,.457,12.4),
    (.35,.59,-1.02,.019,.316,11.1),(.95,.31,.522,.033,.605,16.4),
    (.71,-.61,-.751,.029,.412,11.6),(-.8,-.09,-.946,.024,.576,15.)]:
    u=1.09*x-px;v=.785*z-pz
    ax=u*np.cos(angle)+v*np.sin(angle)
    cross=-u*np.sin(angle)+v*np.cos(angle)+.011*np.sin(24*ax+2.3)+.046*ax**2
    profile+=amp*np.exp(-(ax/run)**2-(cross/width)**2)
profile+=border*(5.38+6.27*noise(3.27))+14*corner
profile+=2.95*np.exp(-((distance-8)/14)**2)
# Brush the field smooth where it is trapped beneath a shoe or a sitting person.
weight=np.clip((34-ceiling)/16.,0,1)
weight=gaussian_filter(weight,1.07)
target=felt+np.maximum(-3,profile)+1.57
target=target*(1-weight)+weight*np.minimum(ceiling+.79,22.65)
target=base+target
high=base+np.minimum(ceiling+1.21,60)
low=base+np.clip(felt-5.18,3.29,8.89)
low=np.minimum(low,high-.25)
initial=np.clip(target,low,high)
springs=[]
for i,j,stiffness in [(1,0,1.),(0,1,.945),(1,1,.326),(1,-1,.326)]:
    first=np.s_[:m+1-i,max(0,-j):n+1-max(0,j)]
    last=np.s_[i:,max(0,j):n+1-max(0,-j)]
    horizontal=(pa[first]-pa[last])**2+(pb[first]-pb[last])**2
    nominal=(i*1570/m)**2+(j*2180/n)**2
    slack=1.021+.012*border[first]+.008*rough[first]
    rest=(nominal*.86+horizontal*.14)*slack**2
    springs.append((first,last,horizontal-rest,stiffness/(2*rest)))
kGoal=(.062+.54*weight+.059*border)
gravity=.127
def objective(raw):
    y=raw.reshape(shape)
    deriv=kGoal*(y-target)+gravity
    energy=.5*np.sum(kGoal*(y-target)**2)+gravity*np.sum(y-base)
    for a,b,shift,k in springs:
        delta=y[a]-y[b]
        extension=delta*delta+shift
        force=k*extension
        energy+=.25*np.sum(force*extension)
        grad=force*delta
        deriv[a]+=grad;deriv[b]-=grad
    for a,b,c in [(np.s_[:-2],np.s_[1:-1],np.s_[2:]),(np.s_[:,:-2],np.s_[:,1:-1],np.s_[:,2:])]:
        curvature=y[a]-2*y[b]+y[c]
        energy+=.5*.164*np.sum(curvature*curvature)
        bend=.164*curvature
        deriv[a]+=bend;deriv[b]-=2*bend;deriv[c]+=bend
    return energy,deriv.ravel()

solution=minimize(objective,initial.ravel(),jac=True,bounds=list(zip(low.ravel(),high.ravel())),
                  method='L-BFGS-B',options={'maxiter':164,'gtol':.0002,'ftol':1.e-9,'maxcor':7})
heights=np.round(np.clip((solution.x.reshape(shape)-base)*4,0,255)).astype('u1')
print('Elastic energy',round(objective(initial.ravel())[0]),round(solution.fun),'after',solution.nit,
      'steps. Height range mm',np.round(np.percentile(heights,[0,25,50,90,98,100])/4,2))
print('Compressed samples',np.count_nonzero((ceiling<=22)&(abs(heights*.25-ceiling)<1.4)))
src=HERE/'people.js'
text=src.read_text(encoding='utf8')
value=base64.b64encode(heights.tobytes()).decode('ascii')
text,count=re.subn(r'const clothRelief="[^"]*";','const clothRelief="'+value+'";',text)
assert count==1
src.write_text(text,encoding='utf8')
