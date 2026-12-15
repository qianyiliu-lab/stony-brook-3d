"""Locate residual tree crowns along the stadium's west boundary.

Run after survey.py. Heights are relative to the sampled ground; points
within the floodlight heads are rejected. Existing campus trees remain in
their original order. Only locally unrepresented maxima are considered.
"""
import json,math
import xml.etree.ElementTree as ET
import numpy as np
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree
from survey import here,base,local,u,v,y,ground,towers,out,world,a as yaw

MOVES=[
     [-157.5,-507.8,16.4,-162.72,-505.49,8.9],
     [-175.1,-441.4,16.4,-172.91,-448.67,6.7],
     [-179,-376.1,18.3,-185.11,-375.04,10.1]]


def roads():
    ways=ET.parse(base/'campus.osm').getroot()
    nodes={r.get('id'):local((float(r.get('lon'))+73.123)*84230,(40.915-float(r.get('lat')))*111055)
           for r in ways.iter('node')}
    shapes=[]
    for r in ways.iter('way'):
        tags={tag.get('k'):tag.get('v') for tag in r.iter('tag')}
        key=tags.get('highway')
        if not key:continue
        pts=[nodes.get(q.get('ref')) for q in r.iter('nd')]
        width={'path':1.25,'footway':1.64,'service':3.42,'steps':1.53,'cycleway':1.75}.get(key,4.5)
        for p,q in zip(pts,pts[1:]):
            if p is None or q is None:continue
            if min(p[0],q[0])> 45 or max(p[0],q[0])< -175 or min(p[1],q[1])>165 or max(p[1],q[1])< -175:continue
            shapes.append((*p,*q,width,int(r.get('id'))))
    x,z,U,V,w,key=np.asarray(shapes).T
    def closest(p):
        a,b=U-x,V-z
        t=np.clip(((p[0]-x)*a+(p[1]-z)*b)/np.maximum(1e-8,a*a+b*b),0.,1.)
        gap=np.hypot(x+t*a-p[0],z+t*b-p[1])-w
        i=np.argmin(gap)
        return float(gap[i]),int(key[i])
    return closest


def measured_trees():
    campus=json.loads((base/'campus.json').read_text(encoding='utf8'))
    season=json.loads((base/'woodland'/'art'/'season.json').read_text(encoding='utf8'))
    a=np.asarray([q[:3] for q in campus['trees']],dtype=float)
    for row in season.get('treeMoves',MOVES):
        a[np.all(abs(a-row[:3])<.01,axis=1)]=row[3:6]
    # features.js and woodland/studio.py both skip this legacy rectangle.
    legacy=a.copy()
    x,z=a[:,0],a[:,1]
    a=a[~((x> -171)&(x< -32)&(z> -504)&(z< -350))]
    extra=campus['measuredGrove']+season['surveyPatches']
    # Omit a previous run of this selection when rerunning after merging.
    if (here/'trees.json').exists():
        own=json.loads((here/'trees.json').read_text(encoding='utf8'))
        extra=[r for r in extra if not any(math.hypot(r[0]-s[0],r[1]-s[1])<.08 for s in own)]
    a=np.vstack([a,np.array([row[:3] for row in extra])])
    U,V=local(a[:,0],a[:,1])
    return np.column_stack([U,V,a[:,2]]),np.column_stack(local(legacy[:,0],legacy[:,1]))


def residual():
    old,raw=measured_trees()
    existing=cKDTree(old[:,:2])
    legacy=cKDTree(raw)
    nearby=roads()
    heads=towers()
    m=(u>=-78)&(u< -53)&(v>=-80)&(v<63)
    uv=np.column_stack([u[m],v[m]])
    h=y[m]-ground(uv[:,0],uv[:,1])
    keep=(h>1.4)&(h<18.8)
    for t in heads:
        keep&=np.hypot(uv[:,0]-t['u'],uv[:,1]-t['v'])>2.11
    a,h=uv[keep],h[keep]
    near=cKDTree(a)
    pitch=.56
    ii=np.floor((a-[-78.,-80.])/pitch).astype(int)
    raster=np.zeros(np.max(ii,axis=0)+1)
    np.maximum.at(raster,tuple(ii.T),h)
    peaks=(maximum_filter(raster,7)==raster)&(raster>2.4)
    hits=[]
    for i,j in zip(*np.where(peaks)):
        height=raster[i,j]
        nearest=np.array([-78.,-80.])+pitch*(np.array([i,j])+.5)
        group=near.query_ball_point(nearest,1.89)
        group=np.asarray(group,dtype=int)
        high=group[h[group]>height*.53]
        if len(high)<10:continue
        anchor=np.average(a[high],axis=0,weights=h[high])
        delta,idx=existing.query(anchor)
        gap,key=nearby(anchor)
        mast=min(math.hypot(t['u']-anchor[0],t['v']-anchor[1]) for t in heads)
        samples=np.asarray(near.query_ball_point(anchor,3.05))
        upper=samples[h[samples]>height*.48]
        radius=np.percentile(np.linalg.norm(a[upper]-anchor,axis=1),84)
        hits.append(dict(x=round(float(anchor[0]),3),z=round(float(anchor[1]),3),
                         h=round(float(height),2),r=round(float(radius),2),count=int(len(high)),
                         nearest=round(float(delta),2),existing=old[idx].round(2).tolist(),
                         gap=round(gap,3),road=key,mast=round(mast,3),raw=round(float(legacy.query(anchor)[0]),2)))
    result=sorted(hits,key=lambda r:r['z'])
    (out/'crowns.json').write_text(json.dumps(result,indent=1))
    print('west vegetation returns',len(h),'maxima',len(result))
    chosen=[]
    for p in sorted(result,key=lambda x:-x['count']*x['h']):
        if p['nearest']<3.98 or p['raw']<3.12 or p['mast']<3.92 or p['gap']<.794:continue
        if p['h']<2.91 or p['count']<14 or p['x']< -75.713 or p['z']>55:continue
        if any(math.hypot(q['x']-p['x'],q['z']-p['z'])<4.112 for q in chosen):continue
        chosen.append(p)
    chosen.sort(key=lambda p:p['z'])
    bank=np.vstack([old[:,:2],np.array([[q['x'],q['z']] for q in chosen])])
    ownership=cKDTree(bank)
    from PIL import Image
    photo=np.asarray(Image.open(here/'reference'/'stadium.jpg').convert('RGB'))
    rows=[]
    for j,p in enumerate(chosen):
        center=np.array([p['x'],p['z']])
        I=np.array(near.query_ball_point(center,min(3.77,p['h']*.59)))
        I=I[(ownership.query(a[I])[1]==len(old)+j)&(h[I]>p['h']*.27)]
        rel=a[I]-center
        eig,axes=np.linalg.eigh(np.cov(rel.T))
        ax=axes[:,::-1]
        uv=rel@ax
        dims=np.percentile(uv,98,axis=0)-np.percentile(uv,2,axis=0)
        ang=np.arctan2(ax[1,0],ax[0,0])+yaw
        radius=np.linalg.norm(rel,axis=1)
        upper=h[I]>p['h']*.78
        taper=np.percentile(radius[upper],85)/np.percentile(radius,85)
        p.update(delta=list(dims.round(2)),angle=round(float(ang),3),taper=round(float(taper),3),
           high=round(float(upper.mean()),2),points=int(len(I)))
        wx,wz=world(*center)
        px,pz=round((wx+109.4775)*10+1250),round((wz+431.255)*10+1250)
        rgb=photo[pz-13:pz+14,px-13:px+14].reshape(-1,3).astype(float)
        p.update(green=round(float(np.percentile(rgb[:,1]-rgb[:,0],67)),2),
                 color=np.median(rgb,axis=0).round(1).tolist())
        # Shape classes only. Tapered groves and dark, winter-green crowns
        # suggest evergreens; a species identification isn't possible here.
        evergreen=((p['taper']<.69 and p['high']<.31) or p['green']>=3.5 or
                   (p['green']>=1 and p['color'][1]<83 and p['h']<6))
        habit='conifer' if evergreen else 'small' if p['h']<5.2 else 'deciduous'
        row=[round(float(wx),3),round(float(wz),3),p['h'],float(dims.round(2)[0]),
              float(dims.round(2)[1]),p['angle'],habit]
        rows.append(row)
        print(j,row,p['nearest'],p['raw'],p['gap'])
    xy=np.array([row[:2] for row in rows])
    separations=cKDTree(xy).query(xy,2)[0][:,1]
    assert min(separations)>4 and min(p['raw'] for p in chosen)>3
    assert all(max(row[3:5])*.5<min(p['gap'],p['mast']) for row,p in zip(rows,chosen))
    print('minimum separation among chosen',min(separations))
    (out/'selected.json').write_text(json.dumps(chosen,indent=1))
    (here/'trees.json').write_text('[\n '+',\n '.join(json.dumps(row,separators=(',',':')) for row in rows)+'\n]\n',encoding='utf8')
    print('chosen',len(chosen))


if __name__=='__main__':
    residual()
