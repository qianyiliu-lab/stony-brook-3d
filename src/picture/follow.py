"""A stabilised tracking rig. The lens tracks actual swimming animation samples.
The lift of the camera depends on a low-pass version of the bird's vertical movement.
"""
import json
from pathlib import Path
from math import sin,cos,atan2,dist
from functools import lru_cache

@lru_cache(1)
def trace():
    return json.loads((Path(__file__).resolve().parents[1]/'lagoon'/'pose.json').read_text(encoding='utf8'))
def swimmer(k,frame):
    d=trace()
    u=(frame-1)/24*d['fps']
    frames=d['birds'][k]['values']
    l=min(len(frames)-2,max(0,int(u)))
    x,y,z,w,a,c,e=[f+(g-f)*(u-l) for f,g in zip(frames[l][:7],frames[l+1][:7])]
    yaw=atan2(2.*(w*e+a*c),1.-2.*(e*e+a*a))
    vals=[v[2] for v in frames[max(0,l-10):min(len(frames),l+11)]]
    base=sum(vals)/len(vals)
    def move(v,smooth=.31):
        p,h,t=v
        return x+p*cos(yaw)+t*sin(yaw),h+smooth*z+base*(1.-smooth),-y-p*sin(yaw)+t*cos(yaw)
    return move

def unit(s,Shot,world):
    class Follow(Shot):
        def sample(self,f):
            p,q,vf,F,fd,n=super().sample(f)
            move=swimmer(self.id,n)
            P,Q=move(p,.08),move(q,.548)
            return P,Q,vf,F,(dist(P,move(self.focus,1.)) if self.focus is not None else fd),n
    def add(key,id,start,end,a,b,vf,F,t,lights,rays=22,focus=None,frames=60):
        shot=Follow('pond',world,start,end,a,b,vf,F,
          None,lights,1+round(24*t),frames,rays=rays)
        shot.id=id
        shot.focus=focus
        s[key]=shot
    first=(162.,17.8,-.012,4.942,1.542)
    red=(243.,20.3,.045,5.37,1.416)
    glass=(192.,21.,.026,4.895,1.672)
    sky=(75.,18.7,.076,5.16,1.635)
    add('willow',0,(1.46,.226,.259),(1.32,.153,-.208),
        (0.,.103,.064),(0.,.101,.023),22.64,4.443,0.,first,24,(.061,.123,.069))
    add('reeds',0,(-1.51,.196,.144),(-1.338,.211,-.228),
        (0.,.107,.031),(.034,.108,-.031),23.06,5.11,0.,red,20,(-.026,.126,.099))
    add('curl',0,(-.929,.222,.149),(-.81,.215,.21),
        (0.,.198,.206),(.016,.181,.191),15.28,4.973,0.,red,27,(-.032,.159,.185))
    add('blueBill',0,(1.72,.133,.179),(1.55,.151,-.246),
        (0.,.105,.062),(0.,.107,.04),18.6,4.131,3.5,sky,25,(.052,.138,.096))
    add('sip',0,(1.25,.229,.291),(1.44,.264,.614),
        (0.,.103,.069),(.001,.064,.061),24.31,5.73,10.16,glass,24,(.049,.085,.118))
    add('brood',0,(-2.816,.458,2.181),(-2.701,.354,2.174),
        (.03,.119,-.318),(.065,.083,-.422),20.42,4.51,21.29,first,22,(.033,.106,-.334))
    add('rust',1,(1.28,.215,.281),(1.183,.175,.404),
        (0.,.101,.054),(0.,.105,.047),22.9,4.84,0,glass,20,(.047,.125,.131))
    add('frost',4,(2.59,.375,.194),(2.49,.415,.257),
        (0.,.162,.079),(0.,.165,.031),21.39,4.426,4.11,red,22,(.038,.22,.19))
    add('lift',0,(-.996,.194,.441),(-.885,.175,.378),
        (0.,.032,.219),(.009,.127,.213),18.82,4.214,11.71,(342.,19.3,.146,5.12,1.684),26,(-.029,.107,.216))
    add('beads',0,(-.693,.139,.406),(-.631,.129,.413),
        (0.,.043,.221),(.016,.091,.241),17.09,6.261,12.083333,(333.,16.05,.113,4.76,1.562),32,(-.034,.074,.246))
    add('turn',0,(.98,.193,.418),(1.153,.151,.385),
        (0.,.071,.137),(.025,.119,.141),20.71,4.67,11.52,(177.,17.81,.143,4.967,1.63),23,(.053,.096,.143))
    add('overhead',0,(1.81,7.632,.363),(1.591,6.527,.891),
        (.25,.14,-.564),(.26,.16,-.683),27.78,3.625,41.127,glass,19)
