"""Construct nested elevation meshes. Run after prepare.py, survey.py, crowns.py.
All heights in metres above a shared 43.375736 m NAVD88 datum. Keep measured
relief outside small engineered landing/footing masks. The collars match the
coarser tile at all boundary vertices. No overdraw or coincident ground sheets.
"""
from survey import *
from relief.field import *
import json,base64,shapely
from shapely.geometry import Polygon
from scipy.ndimage import gaussian_filter
import shutil
F1=[117.88,41.98,-.235,18.56]
F2=[223.40,-34.66,-3.89,8.76]
edges=[[.04,-.838,-1.26,10.02,40.78],[-6.69,-1.444,-1.904,9.96,40.78],[-13.39,-2.067,-2.508,9.91,40.78],[-20.07,-2.671,-3.108,9.87,40.78],[-26.38,-3.291,-3.748,13.18,36.08],[-29.85,-3.751,-4.226,12.77,35.82]]
# Median cross sections of both flanking walks. Five discrete stairs.
brook=[(17.75,-.235),(25.2,-.476),(30,-.48),(36,-.526),(40,-.57),(47.78,-.525),(49.03,-.951),(55.64,-.963),(57.02,-1.413),(63.72,-1.461),(65.09,-1.887),(71.48,-1.907),(72.83,-2.339),(79.1,-2.361),(84.44,-2.386),(87.78,-3.523),(92,-3.557),(96,-3.61),(106,-3.76),(116,-3.83),(121.58,-3.89)]
brookStairs=[[5,3],[7,3],[9,3],[11,3],[14,8]]
staircases=[
 # Axis, starting coordinate, transverse limits, length, treads, top and bottom elevation.
 ['u',-5.48,1.44,4.02,2.78,8,.425,-.764],
 ['v',-25.47,-22.06,-13.47,-4.12,11,.414,-1.389],
 ['v',-32.63,-22.06,-13.47,-4.22,11,-1.389,-3.194],
 ['v',-39.57,-22.06,-9.763,-1.96,5,-3.194,-4.013],
 ['v',27.73,36.55,40.53,-2.33,6,.422,-.575]]
# The grass edges line up with the *foot* of each east stair. A section
# along the eastern wall and the CCSP fall 2025 view both show a single
# uninterrupted flight either side of the final grass tier.
for k,(base,top,down,lo,hi) in enumerate(edges[:4]):
    staircases.append(['v',round(base+1.20,3),hi,44.1,-1.19,3,top+.012,down-.018])
staircases.extend([['v',-27.09,36.17,39.15,-2.27,6,-3.268,-4.218],
                   ['v',-27.09,9.74,12.58,-2.27,6,-3.268,-4.218]])
# Precast aprons with an exposed light aggregate strip across the forecourt.
# Fields are u1, u2, v1, v2, joint bays across/down, finish.
pours=[]
eastRuns=staircases[5:9]
for j,(_,a,lo,hi,d,n,top,end) in enumerate(eastRuns):
    b=eastRuns[j-1][1]+eastRuns[j-1][4] if j else 27.73
    pours.append([lo,hi,a,round(b,4),2,round((b-a)/1.61),0])
pours.append([40.78,44.10,-24.86,-20.06,2,3,0])
pours.extend([[36.17,39.15,-27.09,-24.86,2,1,0],[39.15,40.78,-27.09,-24.86,1,1,0],
              [40.78,44.1,-27.09,-24.86,2,1,0],[9.74,12.58,-27.09,-25.22,2,1,0]])
for lo,hi in [(9.74,12.58),(36.17,39.15)]:
    pours.append([lo,hi,-41.99,-29.36,2,8,0])
pours.extend([[39.15,48.72,-41.99,-31.21,5,6,1],[12.36,36.55,27.73,30.063,14,2,0],
              [36.55,40.53,27.73,30.063,2,2,0],[40.53,44.1,27.73,30.063,2,2,0]])
for a,b,kind,n in [(-52.47,-49.30,0,2),(-49.30,-47.91,2,1),(-47.91,-45.34,3,2),
                    (-45.34,-44.651,2,1),(-44.651,-42.356,1,2),(-42.356,-41.99,2,1)]:
    for l,r,bays in [(9.74,12.58,2),(12.58,36.17,14),(36.17,39.15,2),(39.15,48.72,6)]:
        pours.append([l,r,a,b,bays,n,kind])
# The lower library flight widens into the service landing. Connect the
# central plaza to its toe, not the garden strip on the wrong side of the wall.
pours.extend([[-22.06,-13.47,-32.63,-29.59,5,2,0],
              [-22.06,-9.763,-39.57,-36.85,7,2,0],
              [-22.06,-9.763,-45.34,-41.53,7,2,0],
              [-9.763,9.74,-45.34,-41.939,11,2,0]])
for k,(u,x,v,b,*_) in enumerate(pours):
    assert u<x and v<b
    for p,q,s,t,*_ in pours[:k]:
        assert min(x,q)<=max(u,p)+1e-5 or min(b,t)<=max(v,s)+1e-5
pond=-.735
design=dict(a=F1,b=F2,steps=edges,flights=staircases,pours=pours,brook=brook,brookStairs=brookStairs,pond=pond)
def ramp(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3.-2*t)
def blend(a,b,k):return a*(1.-k)+b*k
def boxmask(u,v,lo,hi,b,t,margin):
    d=np.minimum(np.minimum(u-lo,hi-u),np.minimum(v-b,t-v));return ramp(d,-margin,0)
def reset(buildfile):
    old=Path(buildfile)
    if not old.exists():
        old.mkdir(parents=True)
        shutil.copyfile(root/'campus.json',old/'campus.json')
        shutil.copyfile(root/'data.js',old/'data.js')
    return json.loads((old/'campus.json').read_text(encoding='utf8')), old
def grade(x,z,lidar,details):
    # Weighted smoothing is under half a metre, original grid is 1 m GSD.
    y=lidar.copy()
    u,v=rect(x,z)
    if z.min()>160:
        w=Polygon(details['water'][2])
        dz=shapely.distance(w.boundary,shapely.points(x,z))
        dz=np.where(shapely.contains_xy(w,x,z),-dz,dz)
        bed=np.interp(dz,[-12,-4,-2,-.75,0,.35,1.85],[-2.6,-1.58,-1.17,-.91,-.735,-.53,-.21])
        y=blend(y,bed,ramp(dz,2.45,.05))
        return y
    # Melville and Staller share a local frame but their doorways are 4.65 m apart vertically.
    y=blend(y,.41,boxmask(u,v,-25.7,-12.35,-22.9,34.2,2.9))
    y=blend(y,.384,boxmask(u,v,-47.13,-39.31,59.8,65.9,1.85))
    y=blend(y,-4.225,boxmask(u,v,9.2,44.12,-54.7,-30.15,2.2))
    y=blend(y,-4.17,boxmask(u,v,21,40,-55.8,-51.75,2.3))
    # Height on the terraces. Samples between risers retain the small pitch
    # (about 0.15 m) observed in the native returns, with shallow turf texture.
    vs,hs=[-48,-32],[-4.233,-4.226]
    for v0,top,low,lo,hi in edges[::-1]:
        vs.extend([v0+.09,v0+.39,v0+.9])
        hs.extend([low,top,top+.027 if v0>-29 else top])
    vs.extend([3.2,7.5,18.,26.72,27.13,27.63,28.09,31.4])
    hs.extend([-.695,-.662,-.592,-.572,-.54,.17,.422,.40])
    seat=np.interp(v,vs,hs)
    # The west side of the lawn is a continuous canted bank. It has no
    # seating terraces, and the bottom of the bowl is flat in front of the hall.
    west=np.interp(v,[-41.1,-34,-27,-22,-17,-12,-7,-2,3,11,25,28],[-3.334,-3.209,-3.025,-2.895,-2.425,-1.974,-1.533,-1.02,-.75,-.683,-.612,.415])
    # Shape crest from surveyed breaklines, including the diagonal hedge return.
    crest=np.interp(v,[-42,-32,-25,-18,-10,-4,0,3,9,18,27.3,30],[-4.1,-7.18,-9.36,-10.5,-10.2,-8.1,-5.95,-6.22,-1.28,5.57,13.35,13.8])
    boundary=crest+np.interp(v,[-36,-25,-10,0,6,22,27],[5.9,5.92,4.6,3,2.74,2.4,2.12])
    hWest=blend(.443+.062*np.sin(v*.33),west,ramp(u,crest,boundary))
    # Vertical concrete wall goes all the way to the plaza. A narrow strip 
    # of sloping grass on the library side is higher than the lower lawn.
    bank=np.interp(v,[-42.,-40,-36,-32,-28,-26,-23,-20,-15,-10,-5,0,4],[-3.36,-3.293,-3.182,-3.119,-3.12,-3.10,-2.958,-2.784,-2.364,-1.87,-1.36,-.856,-.732])
    hWest=blend(hWest,bank,ramp(u,2.,5.6)*ramp(v,-44,-41.7)*ramp(v,-21,-24))
    hWest=blend(hWest,-4.242,ramp(u,9.122,9.674)*ramp(v,-26.82,-29.37))
    seat=blend(hWest,seat,ramp(u,8.16+.94*ramp(v,-24.88,-26.38),10.12))
    # The east pavement climbs south as it passes under the gallery.
    aisle=np.interp(v,[-47,-30,-29,-26.5,-25.4,-20.1,-19.3,-13.45,-12.65,-6.75,-5.9,.1,1.1,7.9,26.1,29.1],[-4.185,-4.224,-3.747,-3.67,-3.146,-3.079,-2.735,-2.532,-2.205,-1.895,-1.505,-1.25,-.848,-.63,.379,.407])
    seat=blend(seat,aisle,ramp(u,39.65,41.62)*ramp(v,.25,6.05))
    seat=blend(seat,aisle,ramp(u,35.66,36.2)*ramp(v,-20.1,-25.8))
    walk=np.interp(v,[-53,-42,-40,-30.,-29.36,-27.09,-25.2,-22.25,-20.1,-18.87,-13.39,-12.19,-6.69,-5.49,.04,1.24,3.75,8.6,21.8,26.,28.4],
          [-4.229,-4.266,-4.263,-4.248,-4.244,-3.296,-3.271,-3.21,-3.158,-2.694,-2.574,-2.091,-1.96,-1.461,-1.323,-.855,-.79,-.628,.104,.332,.385])
    apron=ramp(u,40.495,40.79)
    seat=blend(seat,walk,apron)
    seat=blend(seat,walk,(ramp(u,35.88,36.22)+ramp(u,12.97,12.5)*ramp(u,9.30,9.7))*ramp(v,-24.18,-25.54))
    seat=blend(seat,-4.243,ramp(v,-39.95,-42.14)*ramp(u,8.85,9.62))
    seat=blend(seat,np.interp(v,[-41.8,-30.8,-26.92],[-3.363,-3.157,-3.139]),ramp(v,-25.2,-27.)*ramp(u,9.56,9.15)*ramp(u,6.1,7.9))
    # The diagonal cheek is on the high side of the library path.
    corner=np.minimum(27.34,4.30+(u+5.13)*(23.02/18.44))
    seat=blend(seat,.423,ramp(u,2.5,6.1)*ramp(u,16.,13.36)*ramp(v-corner,-.63,.21))
    seat+=.009*np.sin(.85*u+.45*v)*np.cos(v*.8)*ramp(v,-30,-24)
    y=blend(y,seat,boxmask(u,v,-10,44.12,-41.87,29.35,1.49))
    # Level ground under the flying gallery and continue the lawn-side flanking walls.
    y=blend(y,-4.253,boxmask(u,v,39.10,48.7,-51.7,-30.69,.82))
    y=blend(y,-4.242,boxmask(u,v,7.85,45.71,-50.2,-42.11,.33))
    # Adapt the library north stair landings to the returns.
    libraryWalk=np.interp(v,[-51,-42,-41.5,-39.57,-36.85,-32.63,-29.59,-25.47,-23.4,0],[-4.04,-4.015,-4.013,-3.194,-3.194,-1.389,-1.389,.414,.414,.414])
    y=blend(y,libraryWalk,boxmask(u,v,-22.2,-13.5,-50,-19,1.25))
    # Point heights above the lower east retaining wall of the library.
    # At v=-40, raw bare-ground heights are near -3.19, not at the
    # upper library lobby. The two planted rectangles are terrace infills.
    lower=np.interp(u,[-16.,-9.5,-5.8,.2,4.1,9.78],[-4.016,-4.024,-4.06,-4.102,-4.157,-4.249])
    grass=np.interp(u,[-13.,-10.,-5.5,-.5,2.7,8.9],[-3.226,-3.214,-3.146,-3.097,-3.191,-3.367])
    middle=np.interp(u,[-13.5,-11.,-8.1,-6.3,-4.1,-1.],[-1.391,-1.324,-1.306,-1.346,-1.452,-2.86])
    face=np.interp(v,[-42.1,-38.9,-37.3,-36.12,-33.21,-31.04,-29.5,-27.3,-26.2],
                   [-3.83,-3.09,-2.36,-1.788,-.845,-1.249,-1.63,-1.894,-2.029])
    # Clamp the toe of the ridge to the measured bank beyond the planter.
    ridge=1.025*np.exp(-((u+4.87)/1.53)**2-((v+31.21)/2.09)**2)
    side=blend(face,bank,ramp(u,-4.0,-.27))+ridge
    lowGarden=blend(grass,side,ramp(v,-38.51,-35.62)*ramp(u,-7.94,-5.39))
    midGarden=blend(middle,side,ramp(u,-6.33,-4.32))
    upper=blend(.474+.062*np.sin(u*1.413),hWest,ramp(u,-9.29,-4.21))
    pad=blend(lowGarden,midGarden,ramp(v,-37.194,-36.82))
    # Follow the diagonal fold, tapering into the crest instead of a
    # second step in the planted bank east of the concrete enclosure.
    upper=blend(upper,side,ramp(u,-7.7,-4.3)*ramp(v,-26.33,-29.04))
    pad=blend(pad,upper,ramp(v,-29.633,-29.326))
    pad=blend(pad,lower,ramp(v,-41.457,-41.828))
    y=blend(y,pad,boxmask(u,v,-13.524,5.6,-44.19,-28.423,1.66))
    y+=.42*np.exp(-((u+3.87)/1.98)**2-((v+27.79)/1.634)**2)
    y=blend(y,lower-.023,boxmask(u,v,-9.58,9.647,-45.31,-41.94,.531))
    # At each landing, below-grade support extends under the tread noses.
    y=blend(y,-3.22,boxmask(u,v,-22.16,-9.62,-39.53,-36.94,.28))
    y=blend(y,-1.414,boxmask(u,v,-22.18,-13.56,-32.61,-29.60,.22))
    y=blend(y,-4.037,boxmask(u,v,-22.21,-9.61,-45.344,-41.58,.24))
    for axis,t0,lo,hi,d,n,top,bot in staircases:
        a,b=(u,v) if axis=='u' else (v,u)
        t=(a-t0)/d
        pad=np.minimum(b-lo,hi-b)
        if t0 in (-27.09,) or lo==40.78:
            fac=ramp(pad,-.21,0)*ramp(t,-.228/abs(d),0)*ramp(t,1.+.189/abs(d),1)
        else:fac=ramp(pad,-.26,0)*ramp(t,-.20,0)*ramp(t,1.24,1)
        h=blend(top,bot,np.clip(t,0,1))-.171
        y=blend(y,h,fac)
    # Landings and fountain beds. Pavements and water are separate meshes.
    bx,bz=F2[0]-F1[0],F2[1]-F1[1];d=math.hypot(bx,bz);bx,bz=bx/d,bz/d
    along=(x-F1[0])*bx+(z-F1[1])*bz;across=-(x-F1[0])*bz+(z-F1[1])*bx
    pg=np.interp(along,*np.transpose(brook))
    y=blend(y,pg-.051,ramp(abs(across),8.1,5.32)*ramp(along,14,17.1)*ramp(along,124.2,119.5))
    cut=ramp(abs(across),2.11,1.28)*ramp(along,29.8,30.8)*ramp(along,90.9,90)
    y-=.415*cut
    for k,nsteps in brookStairs:
        y-=.167*ramp(along,brook[k][0]-1.1,brook[k][0]) * ramp(along,brook[k+1][0]+1.,brook[k+1][0]) * ramp(abs(across),6.,5.35)
    for X,Z,Y,R in (F1,F2):
        dist=np.hypot(x-X,z-Z)
        y=blend(y,Y-.056,ramp(dist,R+3.8,R+.15))
    # Keep terrain out of occupied public rooms. The exteriors meet it at
    # a separate footing, independent of the original DTM under-building fill.
    for b in details['b']:
        cap={54723529:.305,54721788:-4.33,55446707:-.11,60911998:-10.69}.get(b['id'])
        if cap is None:continue
        poly=Polygon(b['p'],b['holes']).buffer(-.72)
        if poly.bounds[0]>x.max() or poly.bounds[2]<x.min():continue
        k=shapely.contains_xy(poly,x,z)
        if b['id']==54721788:k &= (v<-51.)
        y[k]=np.minimum(y[k],cap)
    pit=(u>15.74)&(u<45.6)&(v>-109.3)&(v<-58.91)
    y[pit]=np.minimum(y[pit],-5.82)
    su=(x+30)*math.cos(.159)+(z-51)*math.sin(.159)
    sv=-(x+30)*math.sin(.159)+(z-51)*math.cos(.159)
    sac=((su>-72.22)&(su<-51.15)&(sv>-6.63)&(sv<27.4)&((su<-54.25)|(sv<18.4)))|((su>-54.35)&(su<-43)&(sv>-3.24)&(sv<18.3))
    y[sac]=np.minimum(y[sac],-.57)
    wu=(x-277)*C+(z+93)*S;wv=-(x-277)*S+(z+93)*C
    apron=(abs(wu)<4.52)&(wv>27.9)&(wv<40.85)
    y[apron]=np.minimum(y[apron],-5.80-.46*np.clip((wv[apron]-30.6)/9.9,0,1))
    pool=(abs(wu)<11.51)&(wv>14.05)&(wv<17.41)
    y[pool]=np.minimum(y[pool],-9.56)
    return y
def gridAt(A,X,Z):
    x,z,t,q=A
    return map_coordinates(q,[((Z-z)/t).ravel(),((X-x)/t).ravel()],order=1,mode='nearest').reshape(X.shape)
def build():
    details,prior=reset(root/'history/first-edition')
    rules=[(-150,-168,342,174,1.,0),(-186,240,30,450,1.,0),(62,-108,155,-2,.25,1),(155,-57,238,40,.5,1),(-104,302,-36,426,.5,2)]
    # Restore a 6 m base outside the high-resolution meshes. Use the unedited
    # survey as the source in place of the first edition's levelled swath.
    A=details;res=A['step'];r=A['R'];n=2*r//res+1
    zz,xx=np.mgrid[-r:r+1:res,-r:r+1:res]
    gh=np.asarray(A['ground'],float).reshape(n,n)
    mask=boxmask(xx,zz,-150,340,-168,174,21)
    gh=blend(gh,gaussian_filter(dem(xx,zz),.56),mask)
    gh=np.round(gh,3)
    A['ground']=gh.ravel().tolist();A['relief']=[];A['siteSurvey']=design
    sources=[(-r,-r,res,gh)]
    for x0,z0,x1,z1,d,parent in rules:
        Z,X=np.mgrid[z0:z1+.01:d,x0:x1+.01:d]
        ref=dem(X,Z)
        raw=grade(X,Z,gaussian_filter(ref,.32/d),A)
        p=sources[parent];margin=np.minimum.reduce([X-x0,Z-z0,x1-X,z1-Z])
        ha=blend(gridAt(p,X,Z),raw,ramp(margin,.015,max(2.2,p[2]*1.75)))
        assert np.isfinite(ha).all() and np.max(abs(ha))<32.5
        cm=np.rint(ha*1000).astype('<i2')
        print('tile',x0,z0,X.shape,'elevations',cm.min(),cm.max(),flush=True)
        sources.append((x0,z0,d,cm.astype(float)*.001))
        A['relief'].append([x0,z0,x1,z1,d,parent,base64.b64encode(cm.tobytes()).decode('ascii')])
    for b in A['b']:
        if b['id']==54723529:b['y'],b['h']=.38,20.42
        if b['id']==54721788:b['y'],b['h']=-4.23,16.85
        if b['id']==60912000:b['y'],b['h']=-3.78,15.05
    A['trees']=[q for q in A['trees'] if not any(x0<=q[0]<=x1 and z0<=q[1]<=z1 for x0,z0,x1,z1 in windows)]
    A['measuredGrove']=json.loads((root/'relief/grove.json').read_text())
    # Photo check. Displace the estimated stem to the bamboo bed rather
    # than through the south entrance stairs, retaining measured crown size.
    for tree in A['measuredGrove']:
        if math.hypot(tree[0]-269.978,tree[1]+67.502)<.11:tree[:2]=[267.127,-68.876]
        if math.hypot(tree[0]-84.876,tree[1]+84.21)<.112:tree[:2]=[round(t,3) for t in east(-11.365,-35.163)]
    txt=json.dumps(A,separators=(',',':'),ensure_ascii=False)
    orig=(prior/'campus.json').read_text(encoding='utf8')
    bundle=(prior/'data.js').read_text(encoding='utf8')
    assert orig in bundle
    (root/'campus.json').write_text(txt,encoding='utf8')
    (root/'data.js').write_text(bundle.replace(orig,txt),encoding='utf8')
    print(len(A['trees']),len(A['measuredGrove']),len(txt))
if __name__=='__main__':build()
