"""UV packing for clothed characters. Give resolution back to the face and hands.

The source has nine UV components. There is no single bounding rectangle that can
isolate the anatomical texture seams. Use triangle connectivity, keeping seams
separate, then bake only the UV coverage of the dressed surface.
"""
from collections import defaultdict
from io import BytesIO
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import maximum_filter
from scipy.sparse.csgraph import connected_components
from scipy.sparse import coo_matrix

class SkinUV:
    def __init__(self,uv,faces):
        a=faces[:,:,1]
        links=coo_matrix((np.ones(a.size),(a.ravel(),np.roll(a,1,axis=1).ravel())),shape=(len(uv),)*2)
        _,label=connected_components(links,directed=False)
        # Bottom-left origin, UV fractions. The largest region goes to the head.
        rectangles={
            0:(.006,.006,.532,.994),2:(.545,.492,.995,.994),
            4:(.541,.255,.763,.481),7:(.773,.255,.994,.481),
            1:(.54,.112,.739,.244),3:(.75,.113,.857,.244),6:(.87,.113,.992,.244),
            5:(.54,.006,.681,.099),8:(.692,.006,.833,.099)
        }
        self.uv=uv.copy()
        self.charts=[]
        self.visible=defaultdict(list)
        for key,(x0,y0,x1,y1) in rectangles.items():
            where=label==key
            lo=uv[where].min(0);hi=uv[where].max(0)
            scale=min((x1-x0)/(hi[0]-lo[0]),(y1-y0)/(hi[1]-lo[1]))
            delta=.5*np.array([x0+x1,y0+y1])-.5*scale*(lo+hi)
            self.uv[where]=scale*uv[where]+delta
            self.charts.append((lo,hi,scale,delta))
        assert np.ptp(self.uv[label==0],axis=0)[1]>.945
    def material(self,key,body):
        self.visible[key].append(body[:,:,1])
        return self.uv
    def texture(self,key,src,n):
        # Rectify albedo in image coordinates, buffering cut borders for mipmaps.
        tile=Image.new('RGB',(n,n),(134,109,93))
        src=src.convert('RGB')
        for lo,hi,scale,delta in self.charts:
            tx,ty=delta
            ny=1-ty-scale
            x0,y0=np.floor((np.array([lo[0],1-hi[1]])*scale+[tx,ny])*n).astype(int)-4
            x1,y1=np.ceil((np.array([hi[0],1-lo[1]])*scale+[tx,ny])*n).astype(int)+4
            su,sv=src.width/(n*scale),src.height/(n*scale)
            mat=(su,0,su*(x0-n*tx),0,sv,sv*(y0-n*ny))
            row=src.transform((x1-x0,y1-y0),Image.Transform.AFFINE,mat,Image.Resampling.BICUBIC)
            tile.paste(row,(x0,y0))
        mask=Image.new('L',(n,n),0)
        draw=ImageDraw.Draw(mask)
        ids=np.unique(np.concatenate(self.visible[key]),axis=0)
        tri=np.rint((self.uv[ids]*[1,-1]+[0,1])*(n-1)).astype(int)
        for triangle in tri:
            draw.polygon([tuple(p) for p in triangle],255)
        coverage=maximum_filter(np.asarray(mask),size=13)
        skin=np.asarray(tile)
        # The neutral gutter avoids retaining any source body maps under clothing.
        gutter=np.mean(skin[coverage>0],axis=0)
        result=np.where(coverage[:,:,None]>0,skin,gutter).astype('u1')
        return Image.fromarray(result)
