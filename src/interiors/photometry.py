"""Luminaires for deep-plan, multi-level rooms. Coordinates based on the web fabric."""
from math import cos,sin
def light_public_rooms(ground,patch):
    def fixture(group,site,name,x,y,z,power,w,d,tint=(1,.848,.667),ray=(0,0,-1),spread=2.43):
        e,s=ground.project(x,z,*site)
        c,a=cos(site[2]),sin(site[2])
        u,v,h=ray
        light=patch(group+' • '+name,(e,-s,y),power,w,d,tint,(c*u-a*v,-a*u-c*v,h))
        if u==v==0:light.rotation_euler.z=-site[2]
        light.data.spread=spread
    def wang(*args,**kw):fixture('Wang',(277,-93,.157),*args,**kw)
    def admin(*args,**kw):fixture('Administration',(224,34.3,.157),*args,**kw)
    def sac(*args,**kw):fixture('SAC',(-30,51,.159),*args,**kw)
    white=(1,.934,.835);sky=(.78,.88,1);gold=(1,.714,.438)
    # Twelve light wells above the skeleton, plus the low ring of public counters.
    for x in [-19.45,-15.1,-10.82,-6.402]:
        for z in [3.974,8.116,12.154]:
            admin('Oculus',x,6.696,z,63.1,.887,.884,white,spread=1.865)
    for x in [-31.796,-28.041,-24.207,-3.181]:
        for z in [.25,4.238,8.317,12.691,16.412]:
            admin('Acoustic tile',x,2.888,z,32.3,1.195,.617,white)
    for x in [-19.514,-15.627,-12.285,-8.335]:
        for z in [16.439,-.791]:
            admin('Counter',x,2.91,z,34.278,1.197,.552,white)
    for z in [3.656,8.228,12.633]:
        # soft kick and front wash, keep the skull modelled in relief
        admin('Specimen light',-20.245,4.229,z,51.4,1.84,1.049,(1,.764,.498),(.82,.074,-.324),1.51)
        admin('Glazing return',-5.59,5.388,z,66.1,3.96,3.073,sky,(-.87,-.1,-.773))
    for x,y,z in [(1.89,2.549,-4.171),(7.459,2.549,-4.17),(11.693,-.693,-4.137),(18.03,-.687,-4.137),(22.62,-.687,-4.137),(26.12,-.686,-9.23),(26.12,-.686,-15.27)]:
        admin('Entry',x,y,z,26.181,1.441,.648,white)
    for z in [-19.635,-22.546,-25.457,-28.368,-31.279]:
        admin('Admissions',26.121,-.631,z,37.61,1.155,.564,white)
    for z in [-22.559,-20.081]:
        admin('Red oak desk',23.431,-.682,z,14.262,1.093,.508,(1.,.827,.666),(-.814,-.045,-.744),1.884)
    admin('North entrance',26.228,-1.486,-33.19,63.04,4.59,1.919,sky,(.017,1.,-.473))
    # SAC. Project the square, amber, recessed coffers into the atrium below.
    for x in [-67.87,-64.04,-60.21]:
        for i in range(7):
            sac('Coffer',x,6.671,-3.84+i*3.62,73.5,2.19,2.19,(1,.794,.543))
    for z in [-2.127,3.667,9.74,15.62,21.264,25.279]:
        sac('North curtain wall',-71.591,3.835,z,88.9,5.064,3.984,sky,(.78,.034,-.624))
    for x in [-54.23,-48.94,-43.48,-38.11,-32.411,-26.998,-21.66]:
        for z in [.5,6.006]:sac('Spine',x,3.781,z,55,2.412,.449,white)
    for x in [-13.31,-8.163,-3.009,2.163,7.321,12.544]:
        for z in [.339,4.316,8.411]:
            sac('Market',x,3.693,z,64,1.519,.751,white)
            sac('Loft',x,7.214,z,56.4,2.717,1.615,(1,.782,.482))
    for x in [-12.019,-6.609,-1.324,3.611,8.107]:
        for z in [-6.012,-10.634]:sac('Dining',x,6.491,z,88.954,2.421,2.421,white)
    # The red gateway, east hall and ceramic inlay. Pools get a low amber return.
    for z in [10.399,12.988,15.688]:
        wang('Bridge',0,-1.552,z,40.74,1.358,.273,(1,.773,.549))
    for x in [-9.41,-6.044,-3.14,3.14,6.044,9.41]:
        wang('Zodiac air',x,2.931,12.439,97.17,2.676,2.946,(1,.777,.557))
        wang('Zodiac niche',x,-5.383,12.88,22.33,1.136,.392,gold,(0,.639,-.743))
    for x in [-13.07,-8.81,-4.54,-.28,3.99,8.26,12.53]:
        for z in [1.65,6.45,10.63]:
            if not (x>9.4 and z<6.1):
                wang('Zodiac lower',x,-5.632,z,67.5,2.316,1.562,(.98,.966,.922))
    for x in [-6.653,-.463,5.731]:
        for z in [-7.313,-1.003,5.943]:
            wang('East gallery',x,.295,z,84.04,3.636,3.681,white)
    for x in [-15.541,-22.83,-30.16,-36.87,-44.766,-51.433]:
        for z in [-6.921,-.171,6.311]:
            wang('Skylight',x,-.364,z,108.68,4.73,4.74,sky)
            wang('Basin',x,-5.873,z,69.477,3.992,3.053,white)
    for x in [-26.772,-32.377,-37.775]:
        for z in [-14.748,-19.82]:wang('Jasmine',x,-1.997,z,61.22,2.316,1.239,white)
