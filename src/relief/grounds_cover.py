"""Ground classes for the Staller bowl in the 512 m Campus Mall atlas.
The lower lawn wear patch, north walk and curved return are interpreted from
the CCSP fall 2025 field documentation. Tint estimates are seasonal.
"""
import numpy as np
from scipy.ndimage import gaussian_filter

def staller(out,density=8):
    from .field import rect
    south_plaza(out,density)
    east_portico(out,density)
    # Work on the generated land-cover samples only. Non-campus pixels and
    # the regional OSM drawing are not used for weathering or ground truth.
    a,b,c,d=184*density,286*density,118*density,245*density
    yi,xi=np.mgrid[c:d,a:b]
    u,v=rect((xi+.5)/density-132,(yi+.5)/density-242)
    inside=(v>=-41.99)&(u>=-10.61)&(u<40.94)&(v<=27.4)
    inside&=(u>=-6.1+.812*(v-4.22)) | (v<4.26)
    inside&=(v<-23.77)|(u> -11.3)
    inside&=(v<.81)|(v>5.026)|(u< -7.95)|(u> -2.23)
    inside&=(u>9.60)|(v>-41.58)
    inside&=(u> -1.27)|(v> -34.2)
    inside&=(u> -7.6)|(v> -26.57)
    inside&=(u<35.95)|(v<24.97)
    apron=(u>9.64)&(u<44.02)&(v<=-41.99)&(v>-52.48)
    rng=np.random.default_rng(202510)
    def bands(a,b,c=0.):return np.clip((a-b)/((c-b) or .001),0.,1.)
    def n(f):
        k=gaussian_filter(rng.standard_normal(u.shape).astype('f4'),f*density,mode='reflect')
        return k/max(k.std(),1.e-5)
    # Seed paths are repeatable. Keep the longitudinal bands just visible,
    # with smaller scale clusters of dry, trampled and still-growing blades.
    wave=np.sin(1.839*u+.059*v+.19*np.cos(v*.37))
    strip=.050*np.tanh(2.31*wave)
    scratch=n(.143);stain=n(.436)
    t=.078*n(1.45)+.06*stain+.058*scratch+strip
    wear=np.exp(-((u-17.12)/3.029)**2-((v+38.73)/2.4)**2)
    wear+=.69*np.exp(-((u-14.73)/1.7)**2-((v+36.1)/2.11)**2)
    wear+=.38*np.exp(-((u-30.712)/3.7)**2-((v+36.11)/2.97)**2)
    wear+=.29*np.exp(-((u-25.86)/5.47)**2-((v-13.41)/5.3)**2)
    wear+=.16*stain+.099*scratch+.102*n(.7)
    wear=bands(wear,.24,1.13)
    under=bands(u,-8.,-.12)
    healthy=np.array([117,141,70],np.float32)*(1+t[...,None])*(.846+.154*under[...,None])
    earth=np.array([177,165,110],np.float32)*(1+.123*stain[...,None]+.061*scratch[...,None])
    grown=healthy+(earth-healthy)*wear[...,None]
    edge=np.minimum(np.minimum(40.78-u,abs(v+41.99)),np.where(v< -25,np.minimum(36.15-u,u-12.6),100))
    grain=bands(edge+.09*scratch,.0,.47)
    scuff=(.773+.227*grain)
    grown*=scuff[...,None]
    view=out[c:d,a:b]
    view[inside]=grown[inside]
    view[apron]=[159,138,108]
    for x1,x2,z1,z2 in [[40.79,44.11,-27.09,27.76],[9.63,12.61,-42.08,-25.3],
                        [36.14,39.35,-42.08,-25.33],[39.24,48.74,-41.99,-27.36],
                        [36.09,44.11,-27.14,-24.9],[36.4,40.74,25.,27.756]]:
        view[(u>=x1)&(u<=x2)&(v>=z1)&(v<=z2)]=[155,146,128]

def south_plaza(out,density=8):
    # The individual iron-edged planters in woodland/garden.js follow the
    # measured centres, shifted 35 cm north of their respective stems.
    from .field import rect
    a,b,c,d=169*density,220*density,248*density,283*density
    yi,xi=np.mgrid[c:d,a:b]
    u,v=rect((xi+.5)/density-132,(yi+.5)/density-242)
    part=out[c:d,a:b]
    garden=[(-33.501,72.872),(-25.866,71.231),(-15.09,70.362),(-8.135,70.78),(-.384,71.00)]
    # The old generalized plan left soft grass edges beside the new stone
    # kerbs. Match the contiguous paving outside these five planters only.
    zone=(v>=67.94)&(v<=75.6)&(((u> -36.46)&(u< -22.87))|((u> -17.95)&(u<2.65)&(v<73.33)))
    part[zone]=[194,156,132]
    for x,z in garden:
        dx,dz=np.abs(u-x),np.abs(v-z)
        part[(dx<=1.76)&(dz<=1.38)]=[98,96,56]

def east_portico(out,density=8):
    from .field import rect
    a,b,c,d=172*density,223*density,155*density,236*density
    yi,xi=np.mgrid[c:d,a:b]
    u,v=rect((xi+.5)/density-132,(yi+.5)/density-242)
    part=out[c:d,a:b]
    path=(u>=-25.47)&(u<=-20.23)&(v>=-22.77)&(v<=32.42)
    gate=(u>=-24.73)&(u<=-11.26)&(v>=-.883)&(v<=9.92)
    part[path|gate]=[154,142,124]
    for x,z in [(-14.70,-2.23),(-15.57,11.27),(-14.71,-18.37)]:
        part[(u-x)**2+(v-z)**2<1.056**2]=[115,96,56]
