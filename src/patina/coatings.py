"""Separate coatings in their own UV space. Distances are millimetres in the
sheet finish and normalized fractions for the monitor spandrel programme.
Every mark is synthetic, no source photograph or sampled pixel data.
"""
import numpy as np
from scipy.ndimage import map_coordinates
from roofs import emit, script, here
def process(mode, seed, w=1280, h=1024):
    gen=np.random.default_rng(seed)
    X,Y=np.meshgrid(np.arange(w,dtype=np.float32)/w,np.arange(h,dtype=np.float32)/h)
    def field(nx,ny):
        noise=gen.normal(0,1,(ny,nx)).astype(np.float32)
        if noise.shape==(h,w):return noise
        return map_coordinates(noise,np.stack([Y*ny,X*nx],0),order=3,mode='grid-wrap')
    def clip(a):return np.clip(a,0.,1.)
    def sq(x):return x*x
    grains=field(w,h)*.553+field(w//2,h//2)*.611
    out=field(5,4)*.733+field(15,12)*.41+field(31,22)*.312+field(80,68)*.129
    stain=field(12,8)*.514+field(24,28)*.314+field(58,41)*.296+field(155,139)*.169
    creases=field(299,9)*.4+field(177,4)*.41+field(77,2)*.33
    if mode=='Enamel':
        # Dirt settles on overlaps, drips
        # hang from the upper lip, silt and corrosion bloom under the bottom.
        xdrift=X+field(9,14)*.0018+.0013*field(33,18)
        runoff=np.zeros_like(X)
        oxide=np.zeros_like(Y)
        for j in range(109):
            x=gen.random()
            spread=gen.uniform(.0007,.0068)
            length=gen.uniform(.021,.424)**1.502*2.371
            density=gen.uniform(.22,1.71)
            u=int(x*w)
            sl=np.s_[:,max(0,u-51):min(w,u+51)]
            core=np.exp(-.5*sq((xdrift[sl]-x)/spread)*(1.+.8*Y[sl]))
            drip=core*np.exp(-Y[sl]/length)*density
            runoff[sl]+=drip
            if j%7==0:oxide[sl]+=drip
        lip=clip(1.-Y/.045)+.67*clip(1.-(1.-Y)/.023)
        patina=clip(1.-(1.-Y)/.209+stain*.197)
        spot=clip(stain-.71)*clip((Y-.53)*3)
        patches=clip(runoff*(1.+stain*.209))
        oxidation=clip(oxide*.853+.689*spot)
        soot=patina*18.+clip(patina*3.-2.)*13.6+lip*41+spot*13.3
        level=243.+grains*5.+out*5.42+stain*4.436+creases*2.641-23.34*patches-soot
        color=np.stack([level+oxidation*3.32,level-oxidation*15.,level-1.434-oxidation*25.-patina*6.94],-1)
        rough=clip(.464+grains*.034+out*.066+patches*.147+patina*.17+creases*.033)
        layer=grains*.000083+stain*.000337+out*.002614+creases*.000135
        du=4.829;dv=3.146
    elif mode=='Steel':
        hammered=field(188,196)*.524+field(478,244)*.313+field(56,52)*.434
        bloom=field(7,19)*.38+field(21,15)*.267+creases*.373
        dust=clip(1.414*stain+out*.321-.48)
        value=227.4+grains*5.71+hammered*12.074+out*7.12+bloom*5.23+stain*4.017-dust*8.
        color=np.stack([value+dust*4.,value+1.57-dust*4.8,value+2.13-dust*15.7],-1)
        rough=clip(.373+.116*bloom+.12*dust+.046*grains+.063*hammered)
        layer=grains*.00004+hammered*.000094+out*.002421+stain*.000487+bloom*.00038
        du=2.842;dv=2.842
    else:
        # Worn etched glass, with shallow undulations and highlights softened
        # where residue occludes the surface of each pane near its gasket.
        pane=field(5,5)*.536+field(16,14)*.341+field(82,50)*.217
        seams=clip(1.-np.minimum.reduce([X,1-X,Y,1-Y])/.052)
        shadow=seams**2
        flecks=clip((.46*grains+stain-.812)*1.679)
        value=226.2+grains*3.85+out*13.92+pane*7.81+flecks*11.5-34.13*shadow
        color=np.stack([value-1.+flecks*6.47,value+2.966,value+3.996-flecks*4.036],-1)
        rough=clip(.231+.057*stain+.037*grains+.166*seams+.109*flecks)
        layer=out*.001774+stain*.000183+grains*.000014+pane*.000707
        du=1.282;dv=1.867
    t,u=np.gradient(layer,dv/h,du/w)
    n=np.stack([-u,t,np.ones_like(u)],-1)
    n*=1/np.sqrt((n*n).sum(-1))[...,None]
    emit('Deck'+mode+'-Diffuse',color,2)
    emit('Deck'+mode+'-nor_gl',127.5+127.5*n,2)
    emit('Deck'+mode+'-Rough',255.*rough,4)

if __name__=='__main__':
    process('Enamel',71274)
    process('Steel',83682,768,768)
    process('Pane',28591,512,768)
    (here/'coatings.js').write_text('\n'.join(script)+'\n',encoding='utf-8')
