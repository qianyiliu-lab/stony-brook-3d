"""Picture lock in 24 Hz frame numbers, relative to the 90 s stereo master.
The gate variants share every edit point. Their framing is independent.
"""
from negative import Piece,desk,native,performance

def schedule(portrait):
    def web(at,clip,count,start=0,roll='outdoors',key=None):
        return Piece(key or clip,roll+('V' if portrait else 'H'),clip,tuple(range(start,start+count)),at,'realtime')
    def still(at,folder,shot,frame,length,key,ox=.5,oy=.5):
        return Piece(key,folder,shot,(frame,)*length,at,'release',ox,oy)
    film=[
        web(0,'spray',42,roll='fountain',key='bronze'),
        web(42,'aperture',78),
        web(120,'returns',120),
        web(240,'survey',120),
        web(360,'relief',60),
        web(420,'stoops',60),
        desk(480,portrait,'wind',42),
        web(522,'meadow',33),
        still(555,'lawn25','picnic',6,45,'pastoral',.51,.666),
        desk(600,portrait,'panels',60),
        desk(660,portrait,'brick',36),
        still(696,'lawn25','brickfield',0,36,'brickfield',.43,.48),
        web(732,'threshold',48),
        Piece('mezzanine','galleria','mezzanine',tuple(j//3 for j in range(60)),780,'slow',.524,.473),
        still(840,'civic25','red',41,47,'red',.84,.542),
        still(887,'civic25','reading',38,40,'reading',.414,.446),
        native(927,'foyer','rail',33,ox=.503,oy=.433),
        *performance(portrait),
        web(1200,'spire',44),
        web(1244,'arch',39),
        still(1283,'civic25','lantern',38,37,'lantern',.52,.571),
        web(1320,'offices',60),
        web(1380,'lobbyY',60),
        web(1440,'heart',60),
        web(1500,'falls',60,roll='fountain',key='nappe'),
        desk(1560,portrait,'plumage',48,rev='04'),
        desk(1608,portrait,'wake',42,rev='04'),
        still(1650,'bark25','willow',0,45,'willow',.371,.646),
        web(1695,'northwind',45),
        web(1740,'skimming',60),
        web(1800,'athletic',60),
        web(1860,'southquad',60),
        web(1920,'orbit',120),
        web(2040,'dawn',120),
    ]
    assert film[0].at==0 and film[-1].tail==2160
    for u,v in zip(film,film[1:]):
        assert u.tail==v.at,(u.key,u.tail,v.key,v.at)
    assert len(set(s.key for s in film))==len(film)
    return film
def program(ed,portrait=False):
    options={'film':(0,2160),'materials':(600,696),'survey':(120,420),'aerial':(42,420),
         'lawn':(420,600),'forming':(480,696),'library':(732,960),'water':(1440,1800),
         'Wang':(1200,1320),'mall':(1200,1560),'outro':(1800,2160),'open':(0,120),
         'prologue':(0,480),'art':(927,1200),'spines':(1560,1650)}
    a,b=options[ed];seq=[p for p in schedule(portrait) if p.at>=a and p.tail<=b]
    assert seq and seq[0].at==a and seq[-1].tail==b
    return seq
if __name__=='__main__':
    from collections import Counter
    for t in [False,True]:
        a=schedule(t)
        print('Portrait' if t else 'Landscape',len(a),'shots')
        stats=Counter()
        for s in a:
            stats[s.handling]+=s.length
            if s.source(s.frames[-1]).is_file():s.check()
        print(stats)
