"""Orthophoto review in the aligned building coordinate grid."""
from north_surfaces import *
from PIL import Image,ImageDraw,ImageOps
def crop(k,l,r,t,b,key,region='west',angle=None,ppm=10,step=5):
    q,u,v,a=local(k,angle);cx=building(k)['x'];cz=building(k)['z']
    x0,z0,H=views[region]
    raw=Image.open(here/('north/top_'+region+'.jpg'))
    s=raw.width/(2*H);c,d=math.cos(a),math.sin(a)
    transform=(s*c/ppm,-s*d/ppm,(cx+l*c-t*d-x0+H)*s,s*d/ppm,s*c/ppm,(cz+t*c+l*d-z0+H)*s)
    target=raw.transform((round((r-l)*ppm),round((b-t)*ppm)),Image.Transform.AFFINE,transform,Image.Resampling.BICUBIC)
    draw=ImageDraw.Draw(target,'RGBA')
    for x in np.arange(math.ceil(l/step)*step,r,step):
        xx=(x-l)*ppm;draw.line((xx,0,xx,target.height),fill=(255,255,255,57))
        draw.text((xx+1,5),str(int(x)),fill='white',stroke_width=1,stroke_fill=(0,0,0,128))
    for z in np.arange(math.ceil(t/step)*step,b,step):
        zz=(z-t)*ppm;draw.line((0,zz,target.width,zz),fill=(255,255,255,57))
        draw.text((3,zz+1),str(int(z)),fill='white',stroke_width=1,stroke_fill=(0,0,0,128))
    target.save(here/('north/'+key+'.jpg'),quality=95)
if __name__=='__main__':
    crop('math',-55,80,-41,39,'courtyard')
    crop('math',30,55,9,35,'torus',ppm=26,step=2)
    crop('phys',-67,63,-38,35,'physics_top')
    crop('math',-22,29,-42,30,'math_top',ppm=13)
    crop('sim',-39,48,-27,52,'sim_top',ppm=13)
    crop('chem',-59,62,-54,63,'chem_top','east',ppm=8)
    crop('frey',-36,44,-81,53,'frey_top','east',angle=.15328,ppm=8)
    crop('rec',-38,47,-53,63,'rec_top','east',ppm=9)
    crop('harr',-51,68,-51,39,'harr_top',ppm=9)
    crop('ess',-63,72,-72,51,'ess_top','lower',ppm=8)
