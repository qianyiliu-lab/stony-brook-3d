"""Fit five neck bones between a doe's withers and head.

Run from any directory with NumPy and SciPy. The default checks the
coefficients embedded in deer.js. Use --print to see the fitted rows.
All optimisation runs offline. The client evaluates six short polynomials
and uses ordinary four-weight skinning, even when the herd is in view.
"""
import os
os.environ['OMP_NUM_THREADS']='1'
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['MKL_NUM_THREADS']='1'
import json
import struct
import sys
import numpy as np
from scipy.optimize import least_squares
from pathlib import Path
tour=Path(__file__).resolve().parents[1]/'docs/tour'

def step(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)

# Decode the same metric rest pose and breast shaping as whiteTailGeometry.
data=(tour/'fauna/whitetail.bin').read_bytes()
signature,n=struct.unpack_from('<2I',data)
assert signature==0x31425457
x,y,z=np.frombuffer(data,dtype='<i2',count=3*n,offset=20).reshape(-1,3).T/32767
chest=step((z-.239)/.246)*step((.133-y)/.226)*step((y+.306)/.166)
p=np.c_[x,.7+y+.054*chest,z-.075*chest].astype('f').astype('d')

def weights(y,z):
    shoulder=y+1.055*(z-.497)
    jaw=y+.556*(z-.655)
    section=shoulder+(jaw-shoulder)*step((y+.422*(z-.54)-.793)/.438)
    f=(section-.674)/.089
    q=np.abs(f[:,None]-np.arange(1,6)[None,:])
    w=np.where(q<1,(4-6*q**2+3*q**3)/6,np.maximum(0,2-q)**3/6)
    return np.c_[(f<=3)*(1-w.sum(1)),w,(f>3)*(1-w.sum(1))]

# Use the complex plane to rotate the sagittal section (height, forward).
def rot(v):
    return np.exp(1j*v)

B=np.array([.7-.138j,.850+.46j,.90+.496j,.959+.523j,1.044+.538j,1.123+.56j,1.324+.608j])
# Include profile, shoulder and midline samples. One sample per 10 mm box.
sel=p[(p[:,1]>.66)&(p[:,2]>.02)&(p[:,1]<1.36)&(p[:,2]<.75),1:]
sel=sel[np.unique(np.round(sel/.010),axis=0,return_index=True)[1]]
P=sel[:,0]+1j*sel[:,1]
q=weights(P.real,P.imag)
P=P[q[:,1:6].sum(1)>.0001]
def project(P):
    y,z=P.real,P.imag
    return weights(y,z)
w=project(P)
h=.000001
wy=(project(P+h)-project(P-h))/(2*h)
wz=(project(P+1j*h)-project(P-1j*h))/(2*h)
arg=P[:,None]-B
dy=wy*arg+w
dz=wz*arg+1j*w

# Dorsal outline followed by the throat, in mm. Each pair is (height,
# forward) at rest, midway through the bend, and at full reach.
profiles=np.array([
 [1034,162,1025,178,1016,188],
 [1047,292,1015,380,944,400],
 [1055,346,1006,472,884,508],
 [1093,406,982,574,813,557],
 [1131,426,960,638,742,605],
 [1169,437,941,685,681,652],
 [1198,444,929,720,625,686],
 [1260,455,915,768,527,732],
 [1290,460,907,791,480,745],
 [1316,465,899,806,458,765],
 [678,449,657,448,643,448],
 [718,473,690,475,657,467],
 [760,536,716,526,632,515],
 [795,583,723,571,606,535],
 [842,620,729,618,568,555],
 [894,646,731,665,517,569],
 [972,670,726,728,448,590],
 [1041,682,715,779,384,622],
 [1110,683,701,832,306,656],
 [1159,680,673,886,242,700],
 [1189,681,660,927,199,736],
 [1226,741,660,1007,140,773]
])*.001
R0,Rm,R1=[profiles[:,j]+1j*profiles[:,j+1] for j in [0,2,4]]
qw=project(R0)
fixed=qw*(R0[:,None]-B)

def table(g):
    # Reference pose on level ground. Live changes in slope, muzzle
    # clearance and ear direction are resolved by the runtime rig.
    trunk=.093*g
    zero=.7-.138j
    torso=.7-.003*g-.138j
    pivot=(.699+.331j-zero)*rot(trunk)+torso
    length=abs(B[-1]-(.699+.331j))
    pitch=1.209*g
    low=.016-((-.069+.268j)*rot(pitch)).real
    angle=(np.arccos((low-pivot.real)/length)-np.angle(B[-1]-(.699+.331j)))*g
    poll=pivot+(B[-1]-(.699+.331j))*rot(angle)-1j*g*(.094+.015*4*(1-g))
    scale=.086
    def evalx(x):
        yy,zz,aa=x.reshape(3,5)
        C=np.r_[torso,B[1:-1]+scale*(yy+1j*zz),poll]
        A=np.r_[trunk,aa,pitch]
        return C,A
    goal=R0*(1-g)+R1*g+4*g*(1-g)*(Rm-(R0+R1)*.5)

    def fun(x):
        C,A=evalx(x)
        R=rot(A)
        fy=dy@R+wy@C
        fz=dz@R+wz@C
        # Minimise local stretch, shear and compression. Penalise folds
        # before the inner throat turns inside-out.
        r=rot(w@A)
        a=fy*np.conj(r)
        b=fz*np.conj(r)
        det=a.real*b.imag-a.imag*b.real
        taper=4.8
        fit=qw@C+fixed@R
        guide=fit-goal
        roll=np.r_[np.diff(guide[:10],n=1),np.diff(guide[10:],n=1)]
        rr=np.r_[guide.real*210,guide.imag*210,roll.real*195,roll.imag*195,
            a.real-1,b.imag-1,a.imag,b.real,
            np.maximum(.502-np.sqrt(det.clip(.001)/np.maximum(abs(fy),abs(fz))),0)*4,
            np.minimum(det-.46,0.)*6.3,np.minimum(det-.17,0.)*12,
            np.maximum(abs(fy)-1.82,0.)*taper,np.maximum(abs(fz)-1.8,0.)*taper,
            np.diff(A,n=2)*5.1,np.diff(C.real-B.real,n=2)*14,np.diff(C.imag-B.imag,n=2)*14]
        return rr
    guess= B[1:-1]*(1-g)+g*np.array([.77+.48j,.71+.55j,.645+.61j,.555+.68j,.426+.748j])
    guess+=(.06+.107j)*4*g*(1-g)
    X=np.r_[((guess-B[1:-1])/scale).real,((guess-B[1:-1])/scale).imag,g*np.array([.45,.92,1.3,1.6,1.64])]
    fit=least_squares(fun,X,ftol=1e-7,max_nfev=32)
    C,A=evalx(fit.x)
    assert fit.success and np.all(np.isfinite(fit.x))
    return np.c_[C.real,C.imag,A]
gs=np.linspace(0,1,10)
results=np.array([table(g) for g in gs])
out=[]
for i in range(1,7):
    c=results[:,i,:]
    fit=np.linalg.lstsq(np.vstack([gs,gs**2,gs**3,gs**4]).T,c-c[0],rcond=None)[0]
    out.append([c[0].round(5).tolist(),*fit.round(5).tolist()])
if '--print' in sys.argv:
    print(',\n'.join('   '+json.dumps(sum(row,[]),separators=(',',':')) for row in out))
else:
    source=(tour/'deer.js').read_text(encoding='utf8')
    actual=json.loads(source.split('const sections=',1)[1].split(';',1)[0])
    np.testing.assert_allclose(actual,np.asarray(out).reshape(6,15),rtol=0,atol=.0002)
    print('Checked all six neck frames.')
