"""In-room accents supplement the site's ceiling array. Imported after photometry."""
from math import sin,cos

def wang(ground,patch):
    bearing=.157
    c,s=cos(bearing),sin(bearing)
    def emit(label,x,y,z,power,width,length,tint,ray=(0,0,-1),spread=2.238):
        u,v,h=ray
        X,Z=ground.project(x,z,277,-93,bearing)
        light=patch('Wang • '+label,(X,-Z,y),power,width,length,tint,(c*u-s*v,-s*u-c*v,h))
        light.data.spread=spread
        if u==v==0:light.rotation_euler.z=-bearing
        return light
    white=(1.,.907,.786)
    straw=(1.,.736,.417)
    sky=(.831,.929,1.)
    # Individual warm reveals pick up the fronts of walnut and ceramic.
    # The lower strips sit inside the display, below the clear return.
    for i in range(5):
        x=-37.806+i*3.953
        emit('Servery',x,-2.819,-21.001,13.24,2.895,.219,straw,(0,.275,-.962),1.882)
        emit('Tea counter',x,-3.274,-20.726,4.76,3.09,.094,white,(0,-.149,-.989),1.648)
    for x in [-37.76,-29.68,-21.60]:
        for z in [-12.81,-16.75]:
            emit('Pendant',x,-2.409,z,12.36,.493,.493,straw,spread=1.741)
    emit('Tea room ceiling',-27.611,-1.718,-15.112,126.9,7.738,4.371,white,(0,0,1),2.74)
    # The red gateway, tower and lower gallery return cool light up from the
    # floor and the nearby water. Silver shells reflect their physical shape.
    for z in [-3.354,3.354]:
        emit('Pear wood',7.546,-1.415,z,14.832,1.784,1.211,straw,(0,0,1))
    emit('Ceramic return',-.124,-4.752,.124,51.77,2.441,2.441,white,(0,0,1))
    for x in [-8.711,-3.788,3.788,8.711]:
        emit('Water return',x,-8.623,13.618,26.5,2.894,1.155,sky,(0,.348,.939))
    for z in [-6.644,6.644]:
        emit('Over pool',-28.602,-5.979,z,56.13,4.471,1.631,white,(0,.821*(1 if z>0 else -1),-.57))
    emit('Skylight scatter',-28.875,1.252,.384,216.45,9.977,4.221,sky)
    emit('High gallery',-50.756,1.958,9.074,246.43,6.144,10.331,sky)
    emit('Reflected gallery',-2.067,-3.603,-.577,151.64,10.566,8.574,white,(0,0,1),2.703)
