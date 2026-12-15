"""Material synthesis on the 3D surface of three birds, in object coordinates.
The colour coefficients follow field marks in the Cornell ID guides. The
coordinates are mesh-space, independent of UV cuts or reference imagery.
"""
from measure import *
from scipy.ndimage import distance_transform_edt
from PIL import Image
N=1536
def raster(points,uv,faces):
    Q=np.zeros((N,N,3),np.float32);u=uv*N-.5
    for i,j,k in faces:
        a,d,f=u[i],u[j],u[k];w,l=np.maximum(0,np.ceil(np.minimum(np.minimum(a,d),f)).astype(int))
        e,h=np.minimum(N-1,np.floor(np.maximum(np.maximum(a,d),f)).astype(int))
        if w>e or l>h:continue
        L=d-a;R=f-a;det=L[0]*R[1]-L[1]*R[0]
        if abs(det)<1e-5:continue
        v,x=np.mgrid[l:h+1,w:e+1]
        px=x-a[0];py=v-a[1]
        r=(px*R[1]-py*R[0])/det;s=(py*L[0]-px*L[1])/det
        valid=(r>=0)&(s>=0)&(r+s<=1)
        Q[v[valid],x[valid]]=points[i]+r[valid,None]*(points[j]-points[i])+s[valid,None]*(points[k]-points[i])
    ix=distance_transform_edt(~np.any(Q,2),return_indices=True,return_distances=False)
    return np.moveaxis(Q[ix[0],ix[1]],-1,0)
def smooth(a,b,x):
    f=np.clip((x-a)/(b-a),0,1);return f*f*(3.-2.*f)
def mix(a,b,k):
    a,b=np.asarray(a,dtype='f'),np.asarray(b,dtype='f')
    return a+(b-a)*k[...,None]
def rand(a,b):
    return np.mod(np.sin(a*12.83+b*92.48)*1173.852,1.)
def plume(u,v):
    # Project overlaid lanceolate contour feathers and the shadow beneath
    # their lips. Jitter each cell independently to break regularity.
    U=u+.124*np.sin(v*1.3+.5*u)+.09*np.sin(u*3.36+v*.76)
    V=v+.12*np.sin(u*1.07-v*.43)+.086*np.cos(u*2.25+v*1.8)
    j=np.floor(V)
    lateral=U+.491*j
    i=np.floor(lateral);key=rand(i+38,j-51)
    x=lateral-i-.5+.105*(key-.5);a=np.abs(x)
    tip=V+.357*(np.sqrt(np.maximum(.01,1.-4.22*a*a))-.5)+.29*(key-.5)
    # Handle the adjacent feather row at the curved overlap.
    J=np.floor(tip);q=tip-J
    axis=U+.496*J
    I=np.floor(axis);xn=axis-I-.5
    col=rand(I+13,J-571)
    edge=q+.24*(1.-np.minimum(1,np.abs(xn)*2.))
    border=smooth(.253,.023,edge)*.73+smooth(.378,.492,np.abs(xn))*.51
    shaft=(1.-smooth(.005,.027,np.abs(xn-.027*np.sin(q*5.))))*smooth(.14,.42,q)
    strand=np.sin((q+.52*np.abs(xn)+col)*48.)+.5*np.sin((q+.75*np.abs(xn))*75.43)
    return (np.clip(.11+.36*col-.19*smooth(.034,0.,q)+.59*border+.28*shaft+.065*strand,0.,1.),q,xn)
def albedo(x,y,z,species):
    drake=species==0;hen=species==1;goose=species==2
    ang=np.arctan2(y+.218,abs(x)+.0007)
    h=ang+.41*z+.054*np.sin(12*z+ang*5.)
    p,row,side=plume(h*6.24+z*1.2,8.64*z+.21*np.sin(ang*5.28))
    fine,_,_=plume(h*14.,z*17.6)
    noise=(rand(x*241+y*501,z*456)-.5)
    barb=np.sin(x*450+y*314+z*71.-6*np.sin(51.*z+147.*y+3.*x))
    contour=.068*noise+.043*barb
    plum=p*.55+fine*.45
    wing=smooth(.216,.344,abs(x))*smooth(-.17,-.06,y-z*.24)*smooth(.45,.003,z)
    if goose:
        base=mix([107,84,66],[213,185,143],plum*.68+smooth(-.08,-.41,y)*.32)
        base=mix(base,[208,192,166],smooth(.11,.694,z)*.81)
        w=mix([64,51,42],[198,173,135],p)
        base=mix(base,w,np.clip(wing+smooth(.19,-.24,z)*smooth(-.08,.16,y),0,1))
        base=mix(base,[239,232,210],smooth(-.417,-.60,z)*smooth(-.089,-.32,y)*.91)
        tip=smooth(-.41,-.757,z)*smooth(-.246,.07,y)
        base=mix(base,mix([28,28,27],[133,119,103],plum),tip)
        throat=smooth(.186,.284,y+.22*(.55-z)+.012*np.sin(z*106+x*50))*smooth(.18,.38,z)
        cheeks=smooth(.799,.74,y+(z-.56)*.011)*smooth(.628,.684,y-.06*(z-.67))*smooth(.485,.576,z+.38*(.77-y))*smooth(.803,.729,z)
        cheeks*=smooth(.813,.739,y+.046*np.sin(13*abs(x)+.74))
        head=mix([15,17,22],[57,56,53],.87*plum)
        head=mix(head,[243,232,213],cheeks)
        base=mix(base,head,throat)
        feathered=1.-smooth(.731,.832,z)*smooth(.56,.69,y)
        bill=mix([28,25,22],[68,59,53],smooth(.661,.792,y))
        base=mix(base,bill,1.-feathered)
    else:
        if drake:
            worm=.5+.5*np.cos((y+.047*np.sin(8*z)+.008*np.cos(100.*z+x*46.)+.003*barb)*536.)
            base=mix([142,135,128],[217,211,205],.77*worm+.139*fine+.099)
            base=mix(base,mix([47,45,48],[123,119,114],plum),smooth(-.08,.104,y)*smooth(.439,.21,z)*.93)
            # Dark breast narrows towards the keel. Side coverts overlap the neck.
            edge=z-.078*(1.-np.cos(ang*3.))+.017*np.sin(ang*7.)+.058*(fine-.5)+.008*barb
            breast=smooth(.376,.456,edge-.164*(.061-y))*smooth(-.361,-.064,y)
            breast=np.maximum(breast,smooth(.343,.422,z)*smooth(-.093,.148,y)*.973)
            base=mix(base,mix([27,16,24],[91,53,48],plum),breast)
            # Short flank coverts climb over the shoulder. Their irregular
            # border interrupts the sharp edge of the long scapulars.
            shoulder=smooth(.514,.348,z+.039*(fine-.5))*smooth(.143,.297,z)*smooth(-.145,.044,y+.021*barb)*smooth(.284,.115,y)
            base=mix(base,mix([111,94,88],[164,152,153],plum),shoulder*.862)
            rear=smooth(-.452,-.504,z-.492*y+.048*(fine-.5)+.0087*barb)*smooth(-.602,-.511,y)
            base=mix(base,mix([14,17,20],[39,45,48],plum),rear)
            base=mix(base,[224,219,206],smooth(-.836,-.971,z)*.26)
        else:
            base=mix([44,31,22],[203,175,132],np.clip(.03+.98*(p*.84+fine*.16),0.,1.))
            base=mix(base,[207,168,111],smooth(-.178,-.55,y)*.54)
        wingpane=smooth(-.557,-.451,z)*smooth(-.21,-.328,z)*smooth(.141,.276,abs(x))*(.079 if drake else .93)
        dist=np.abs(y+.138-.418*(z+.43)-.004*np.sin(96*z))
        base=mix(base,[235,234,220],wingpane*smooth(.058,.053,dist))
        base=mix(base,[17,23,25],wingpane*smooth(.049,.041,dist))
        base=mix(base,mix([28,32,94],[55,97,165],fine),wingpane*smooth(.029,.021,dist))
        upper=smooth(.225,.339,y)*smooth(.127,.266,z)
        if drake:
            neck=y-.125*(z-.493)+.012*barb+.032*(fine-.5)
            white=smooth(.271,.298,neck)*smooth(.372,.349,neck)*smooth(.291,.352,z)
            base=mix(base,[237,235,216],white)
            facial=.537*plum+.382*(.5+.5*np.cos(11.*y-11.4*z+1.08*np.sin(y*7.)+np.abs(x)*5.5))
            facial=.54*facial+.44*smooth(.127,.319,(.835-z)-.263*((.76-y)/.413))
            # Black lores, a broad iridescent crescent and satin green at the nape.
            arc=z-.206*(y-.615)+.061*np.cos(10.2*y+3.*z)
            mantle=smooth(.134,.287,arc)*smooth(.529,.318,arc+.014*barb)
            facial=.492*facial+.394*mantle+.242*smooth(.62,.807,y)*smooth(.671,.429,z)
            facial+=.225*smooth(.69,.778,y)*smooth(.878,.826,y)*smooth(.603,.487,z)
            facial+=.021*barb+.089*(fine-.47)
            head=mix([5,11,19],[12,123,84],facial*(.987+.11*barb+.05*noise))
            beard=smooth(.6,.76,z+.166*(.652-y))+smooth(.189,.061,np.hypot(y-.738,(z-.533)*.956))
            head=mix(head,[5,19,18],.798*np.minimum(1,beard+.93*smooth(.379,.511,z)*smooth(.767,.68,y)))
            head=mix(head,[4,12,20],smooth(.577,.363,y)*.428)
            head=mix(head,[10,16,29],smooth(.837,.909,y)*.76)
            base=mix(base,head,upper*smooth(.34,.375,neck))
        else:
            head=mix([92,67,45],[198,175,139],.38+.48*fine)
            brow=y-(.74+.19*(z-.55))
            head=mix(head,[73,49,31],smooth(.049,.016,abs(brow))*.635*smooth(.26,.42,z))
            head=mix(head,[55,42,36],smooth(.76,.848,y-.063*np.sin(z*6.2))*.84)
            head=mix(head,[232,208,157],smooth(.011,.035,brow)*smooth(.102,.047,brow)*.81)
            head=mix(head,[147,111,72],smooth(.54,.31,y)*.37)
            hatch=np.sin(y*144.+.56*np.sin(z*27.+x*12.)+z*53.+2.1*barb)
            head=mix(head,[55,43,26],smooth(.32,.97,hatch)*smooth(.785,.485,y)*.76)
            base=mix(base,head,upper)
        # Light margins wrap around the eye and become a dark wedge towards
        # the bill. The bare bill starts behind a graded feather edge.
        orbit=np.hypot((z-.535)/.0402,(y-.749)/.0336)
        base=mix(base,[9,12,12],smooth(1.89,1.03,orbit)*.91)
        base=mix(base,[73,69,61],smooth(.197,.078,np.abs(orbit-1.032))*.372)
        chin=z-.663+.117*(.641-y)+.027*np.cos(x*21.)-.011*(fine-.32)
        chin+=.027*smooth(.57,.489,y)*smooth(.456,.527,y)
        bill=smooth(.01,.03,chin)*smooth(.41,.467,y)
        upperBill=smooth(.402,.618,y+(z-.7)*.533)
        b=mix([167,107,19] if drake else [174,81,25],[191,141,19] if drake else [63,52,27],upperBill)
        b+=((4.71*noise+3.15*np.sin(370.*x+z*9.7)+2.24*barb))[...,None]
        ridges=y-(.502-.241*(z-.731))+.008*np.sin(z*25.)-.006*np.sin(39.*x)
        b=mix(b,[238,184,51] if drake else [201,123,62],smooth(.006,.002,np.abs(ridges-.026))*.394)
        b=mix(b,[176,126,17],smooth(.716,.62,z)*.526)
        b=mix(b,[44,39,29],smooth(.916,.933,z+.0033*np.cos(39*x)))
        b=mix(b,[146,107,43],smooth(.895,.941,z)*smooth(.495,.47,y)*.31)
        tomia=y-(.48-.144*(z-.82))-.0061*np.sin(z*31.7)+.0029*np.cos(x*50.)
        b=mix(b,[247,199,86] if drake else [218,145,92],smooth(.01,.003,abs(tomia-.013))*.49)
        b=mix(b,[96,56,13],smooth(.0057,.0018,abs(tomia+.002))*.638)
        nose=np.hypot((z-.745)/.022,(y-.588+.982*(z-.745))/.014)
        b=mix(b,[131,82,16],smooth(1.27,.61,nose)*.793)
        b=mix(b,[38,32,15],smooth(.043,.003,chin)*.943)
        base=mix(base,b,bill);feathered=1.-bill
    base*=1.+(feathered*(.104*noise+.055*barb)+contour*.231)[...,None]
    base=mix(base,[32,31,25] if goose else [222,112,38],smooth(-.55,-.64,y))
    return base
out=[]
for i in [0,2]:
    b,p,n,u,t,_=load(*assets[i//2])
    x,y,z=raster(p,u,t)
    for species in ([0,1] if i==0 else [2]):
        im=Image.fromarray(np.clip(albedo(x,y,z,species),0,255).astype(np.uint8))
        buf=io.BytesIO();im.save(buf,'JPEG',quality=92,subsampling=0)
        out.append('data:image/jpeg;base64,'+base64.b64encode(buf.getvalue()).decode())
        print('Output',species,len(out[-1]),flush=True)
f=here/'birds-data.js'
prefix=f.read_text().splitlines()[0]
f.write_text(prefix+'\nconst PLUMAGE='+json.dumps(out)+';\n',encoding='ascii')
