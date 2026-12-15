"""Lofted mantle, tertials and outer rectrices of a swimming drake.

All stations are in the raw CC0 mallard's body axes (X lateral, Y up, Z to the bill).
The longitudinal profile and colour progression follow independent field observations
of adult males including Birds of New York and Macaulay 308743051, 60021841.
The wings fold into one silky surface. We do not sample pixels from the references.
"""
from math import cos,sin,pi
import numpy as np
from scipy.interpolate import PchipInterpolator, LinearNDInterpolator
from scipy.spatial import cKDTree
from pathlib import Path
def smooth(a,b,t):
    h=max(0.,min(1.,(t-a)/(b-a)))
    return h*h*(3.-2.*h)
def tonal(hexes,points,s):
    i=int(np.clip(np.searchsorted(points,s)-1,0,len(points)-2))
    f=smooth(points[i],points[i+1],s)
    return hexes[i]*(1.-f)+hexes[i+1]*f
def folded(sign,po,co,uv,tri,linear,body):
    R=body[(body[:,1]<.301)&(body[:,1]>-.3)&(body[:,2]<.56)]
    tree=cKDTree(R[:,[2,1]])
    # z, ventral seam, dorsal seam, corresponding lateral radii,
    # and a small camber. Leave just a strip of darker primaries
    # above the pale wing when seen at water level.
    stations=np.array([
     [-.745,-.053,-.051,.114,.101,.001],
     [-.705,-.08,-.039,.137,.111,.004],
     [-.594,-.094,.026,.222,.098,.008],
     [-.491,-.088, .079,.284,.107,.015],
     [-.428,-.094, .119,.323,.115,.017],
     [-.307,-.084, .172,.365,.142,.025],
     [-.197,-.062, .201,.391,.151,.022],
     [-.106,-.057, .208,.398,.157,.017],
     [-.028,-.052, .217,.393,.148,.012],
     [ .103,-.024, .211,.387,.141,.011],
     [ .208, .016, .193,.359,.155,.012],
     [ .259, .021, .172,.319,.168,.012],
     [ .337, .051, .149,.289,.19,.008],
     [ .391, .069, .126,.262,.211,.005],
     [ .475, .103, .104,.241,.229,.001]
    ])
    station=PchipInterpolator(stations[:,0],stations[:,1:])
    cols=[linear(x) for x in [0x26191a,0x34201c,0x503429,0x7c675d,0x999393,0xacaab0,0xbbb7bb,0x877e83,0x4d4744]]
    stops=[-.037,.098,.286,.491,.716,.815,.927,.968,1.024]
    def profile(z,h):
        lo,hi,outer,inner,camber=station(z)
        # Slightly asymmetrical convex section droops back to the breast.
        a=pi*.5*h
        ridge=sin(pi*h)**1.15
        y=lo+(hi-lo)*(1.-cos(a))**.789
        x=inner+(outer-inner)*cos(a)**.972+camber*ridge
        return x,y
    def make(cols,rows,fn):
        start=len(po)
        for i in range(rows+1):
            a=i/rows
            for j in range(cols+1):
                h=j/cols
                x,y,z,tone,u,v=fn(a,h)
                po.append([sign*x,y,z])
                uv.append([u,v]);co.append(tone)
                if i and j:
                    k=len(po)-1;r=cols+1
                    t=[[k-r-1,k-1,k],[k-r-1,k,k-r]]
                    tri.extend(t if sign>0 else [v[::-1] for v in t])
    def cover(a,h):
        z=.475-1.22*a
        # Rear seam set back, short front scallops and two broad sweeps.
        width=sin(pi*a)
        wavy=.051*sin(a*9.6+.8)+.026*sin(a*17.87+.72*sign)
        f=h+wavy*(.08+sin(h*3.13))+.008*cos(61.*a+22*h)
        x,y=profile(z,h)
        j=7.*h+.86*sin(3.1*a)+.28*sin(10.71*a+.731)
        q=j%1.
        # Soft vane contacts and a fine barb line inside each overlapping row.
        barb=.00059*cos(a*181.+17*h+.866*cos(76.*h))
        edge=.00143*sin(q*pi)**4-.00038*(1.-smooth(.0,.11,q))
        x+=width*(barb+edge+(.0016*sin(8.4*a)-.0057)*smooth(.061,.0,h))
        y+=width*((.0049*sin(19.78*a+sign)+.00434*cos(36.58*a)+.0025*cos(49.6*a+.7*sign))*(1-h)**4+.0031*cos(a*8.32)*h+barb+edge*.85)
        # The raw asset's breast is rounder than the folded silhouette.
        # Sample it in body station space and fit the vane over it rather
        # than carving dimples into the bird.
        dist,ii=tree.query([z,y],k=12)
        outer=np.max(np.abs(R[ii,0])-.423*dist)
        glued=smooth(-.704,-.54,z)*smooth(.45,.318,z)
        x=max(x-.009*h*h*width,outer+glued*.009+.0023)
        x+=.012*glued*sin(pi*h)**1.53
        x-=.066*smooth(.217,.398,z)
        # The front fans out of the same plumage as the breast. Bury
        # its perimeter and leave scattered soft vanes over the join.
        x-=.032*smooth(.228,.384,z)*(1.-smooth(.0,.48,h))
        z+=.014*width*cos(4.*h+sign*2.91)*smooth(.214,.353,z)
        y+=.013*width*max(0.,sin(pi*h))
        x-=.00816*(1.-smooth(.0,.041,h))
        x-=.035*smooth(.912,1.,h)
        soft=smooth(.024,.31,a)*smooth(1.,.698,a)
        col=tonal(cols,stops,f-.085*soft+.405*smooth(.499,.963,a)+.115*smooth(.247,.022,a))
        col*=.968+.029*cos(q*4.13)+.032*sin(3.68*j+1.32*a)+.09*h**14
        # A dark smudge follows the recessed lower seam near the shoulder.
        col*=.724+.269*smooth(0,.259,a)
        col*=1.072+.067*sin(a*134.+9.*h)*smooth(.72,.93,h)
        col*=.828+.172*smooth(.0,.062,h)
        if a<.126:col=col*(1.-(1.-a/.126)*.593)+linear(0x704f3e)*(.593*(1.-a/.126))
        return (x,y,z,col,.015+.97*h,.01+.98*a)
    offset=len(po)
    make(54,106,cover)
    # Tapered vanes sampled on the actual deformed surface. Small edges
    # show up in grazing light and break the contact of scapulars and flank.
    from spatulae import plant
    plant(sign,po,co,uv,tri,offset,106,54)
    # Near-black folded primaries go through the front of the rump, over
    # the end of the white mantle. A narrow warm shaft reaches beyond.
    def blade(a,h):
        z=.24-1.038*a
        width=sin(pi*a)**.477
        f=a
        x=(.105+.036*cos(4.*f))*width*(.04+1.026*h)+.087*f**3
        above=.202-.279*smooth(.395,.923,f)+.013*sin(4.23*f)**2+.0071*cos(12.*f)
        above+=.035*smooth(.14,.564,f)*smooth(.863,.603,f)+.0049*sin(36.*a)*sin(13.*h)
        y=above-.023*h*h*width-.009*(1.-smooth(.01,.28,f))+.003*sin(h*35+a*11)
        c=linear(0x142221)*(.821+.213*cos(32.*h+a*11)+.221*sin(8.*a)+.161*sin(102.*a-23.*h))
        c+=linear(0x483b36)*(.547*h**7+.124*smooth(.92,.99,h))
        if a>.96:c*=.842
        return (x,y,z,c,.025+.95*h,.004+.991*a)
    make(17,69,blade)
    # Close the dark rump under the inner vanes. The upper edge shares
    # samples with the fold, the lower edge ends inside the body mass.
    def saddle(a,h):
        x,y,z,col,u,v=blade(a,1.)
        # Roll the seam back underneath the tertials towards the rump.
        lapse=smooth(.627,.962,a)
        x-=.039*h
        y-=(.208+.031*sin(7.*pi*a))*h*(1.-.796*lapse)
        z+=.192*lapse*h
        y-=.126*lapse**1.8*h
        col=linear(0x151919)*(.72+.317*h+.189*cos(61.*a-24.*h))
        return x,y,z,col,h,v
    make(6,69,saddle)
    # Small overlapping inner primaries catch blue in reflected sky.
    for k in range(3):
        def quill(a,h,k=k):
            q=.249+.042*k+(.603-.014*k)*a
            g=(.041+.262*k)+h*.297*sin(pi*a)**.554
            x,y,z,col,u,v=blade(q,g)
            y+=.004+.009*sin(pi*a)**.584*(1.-.56*h)
            y+=.0031*sin(a*23.*pi+h*7.4)
            x*=1.-.082*k
            col*=.642+.58*(h-.251)**2+.31*sin(7.3*h+5.*a)**2
            if k==1:col+=linear(0x111720)*(.29+.67*sin(a*12.77-h*4.3)**2)
            return x,y,z,col,.023+.938*h,a
        make(6,35,quill)
    # White-edged undertail coverts. The pointed white lip remains clear
    # against the very dark lower tail. Curl geometry is authored separately.
    def tail(a,h):
        # A continuous saddle wraps under the rump. The pale portion of the
        # lip narrows into the black flank rather than ending at a cut plane.
        z=-.456-.541*a
        k=smooth(.093,.392,a)
        d=sin(pi*a)**.84
        r=.213*(1.-a)**.48+.115*d+.021
        x=r*(.743+.264*sin(2.674*h)-.762*h**7)
        x*=.721+.414*smooth(.0,.419,a)
        x*=1.-.659*smooth(.745,.993,a)
        # Large sweep of black feathers, inlaid pale upper rim, charcoal tip.
        y=-.454+.029*a+.264*h-.031*d-.045*h*d
        y+=.0033*d*sin(21.3*h+5.7*a)
        tip=smooth(.303,1.,a)
        y=y*(1.-tip)+tip*(-.245+.031*h)
        x+=.00317*sin(19.*h+5.09*a)*d
        stripe=.806+.031*sin(5.867*a)+.014*sin(11.63*a)
        f=h+.044*smooth(.403,.782,a)-.141*(1.-k)
        c=tonal([linear(c) for c in [0x10161d,0x182329,0x26292f,0xe9e7da,0xeeead8,0x46423c,0x202126]],
           [0,.317,stripe-.042,stripe,stripe+.074,stripe+.131,1.239],f)
        c*=.784+.181*a+.043*sin(13.55*h+6.*a)
        return x,y,z,c,.03+.937*h,.05+.922*a
    make(39,58,tail)
