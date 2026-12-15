"""Derive a two-metre relief inset from NYS DEM and stadium sections.

The six-metre campus terrain had been flattened under a large building mask.
Replace only this parcel. At every boundary node retain the existing triangle.
The inset participates in the campus terrain, raycasting and ground queries.
"""
from pathlib import Path
import base64
import json
import numpy as np
from survey import local,ground,world,datum

root=Path(__file__).resolve().parent
base=root.parent
D=json.loads((base/'campus.json').read_text(encoding='utf8'))
raw=np.array(D['ground']).reshape((481,481))


def previous(x,z):
    a=(x+D['R'])/D['step']
    b=(z+D['R'])/D['step']
    i,j=np.floor(a).astype('i'),np.floor(b).astype('i')
    m,n=a-i,b-j
    return np.where(m+n<=1,raw[j,i]*(1.-m-n)+m*raw[j,i+1]+n*raw[j+1,i],
                    raw[j+1,i+1]*(m+n-1)+(1.-m)*raw[j+1,i]+(1.-n)*raw[j,i+1])


def ease(t):
    x=np.clip(t,0,1)
    return x*x*(3-2*x)


def override(y,mask,height):
    return y+(height-y)*np.asarray(mask,dtype=float)


def fitted(u,v):
    y=ground(u,v)
    # Fields on the survey are almost level with a crown of about 0.13 m.
    x,z=np.abs(u),np.abs(v)
    d=np.maximum.reduce((x-37.24,z-61.04,(x+z-91.96)/np.sqrt(2)))
    # Keep the coursing inside the cast terraces. Use a flat apron at the
    # height of the continuous circulation walk around the lower bowl.
    y=override(y,1-ease((d-11.7)/4.4),4.252)
    y=override(y,d<9.6,np.clip((d-2.39)*.62,-.105,4.218))
    y=override(y,d<.2,-.025)
    y=override(y,d<-3,-.002)
    # The ground under the east cantilever is shadowed in the DTM.
    y=override(y,(u>45.3)*(1-ease((u-61.65)/4))*(1-ease((z-44)/12)),4.244)
    # The east public entry has a mezzanine facing the parking lot.
    m= (u>61)*(u<79)*(1-ease((z-19)/9))
    y=override(y,m, 4.248 + 2.50*ease((u-61)/7.55))
    # Sunken locker room building and its three portals face the south plaza.
    y=override(y,(v>69)*(1-ease((x-31)/7))*(1-ease((v-94)/7)),4.245-.007*np.clip(v-74,0,22))
    # Service tunnel runs under the raised SW walkway, then daylights.
    w=(v-u-91.94)*.70710678
    h=(u+v-23.8)*.70710678
    def road(w):
        return np.clip((w-16.25)*.036,-.075,1.44)
    width=6.02+ease((w-11)/6)*1.32
    weight=(1-ease((np.abs(h)-width)/6.8))*(1-ease((w-18.5)/10))*(w>-3)
    y=override(y,weight,road(w))
    # The tunnel floor underneath the actual slab must remain unobstructed.
    y=override(y,(w>-1)&(w<14.1)&(np.abs(h)<5.74),-.085)
    return y


def patch():
    west,north,east,south,d=-204,-546,-6,-318,2
    x,z = np.meshgrid(np.arange(west,east+d,d,dtype=float),np.arange(north,south+d,d,dtype=float))
    u,v=local(x,z)
    original = previous(x,z)
    field = D['offset'] - 10.58
    y = fitted(u,v) + field - D['offset']
    margin=np.minimum.reduce((x-west,z-north,east-x,south-z))
    # Blend the untouched outer campus into the measured zone. Preserve the
    # existing boundary to submillimetre quantisation.
    adjusted=override(original,ease(margin/9.),y)
    values=np.round(adjusted*1000).astype('<i2')
    assert (abs(original-adjusted)[margin==0]).max()<.0001
    print('datum',datum,'m, patch',values.shape,'vertices',values.size)
    print('largest correction',float(abs(adjusted-original).max()))
    print('edge discrepancy',float(abs(original-values/1000)[margin==0].max()))
    return [west,north,east,south,d,0,base64.b64encode(values.tobytes()).decode()]


if __name__=='__main__':
    folder=root/'analysis'
    folder.mkdir(exist_ok=True)
    data=patch()
    (folder/'relief.json').write_text(json.dumps(data,separators=(',',':')))
