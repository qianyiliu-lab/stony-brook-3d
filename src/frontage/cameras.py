"""Estimate reference cameras with plumb verticals, local up Y, u/v plan axes."""
import numpy as np
from scipy.optimize import least_squares
from math import sin,cos,degrees,radians,atan,atan2
def solve(name,w,h,marks,guess):
    ax,ay,depth,p,q=np.array(marks).T
    def project(t):
        x,y,z,a,f,cy=t
        D=sin(a)*(ax-x)-cos(a)*(depth-z)
        u=w/2+f*(cos(a)*(ax-x)+sin(a)*(depth-z))/D
        v=cy-f*(ay-y)/D
        return u,v
    def errors(t):
        u,v=project(t)
        return np.r_[u-p,v-q,(h/2-t[5])*.06,(guess[1]-t[1])*2]
    s=least_squares(errors,guess)
    x,y,z,a,f,cy=s.x
    print(name,'eye',np.round([x,y,z],3),'target',np.round([x+30*sin(a),y,z-30*cos(a)],3),'fov',round(degrees(2*atan(h/(2*f))),3),'y offset, relative',round((h/2-cy)/h,4))
    print('pixel mean error',round(np.abs(errors(s.x)[:-2]).mean(),1))
    print('pixel residuals',np.round(errors(s.x)[:-2],1))
solve('Staller',980,735,[
    [16.55,8.24,-51.57,101,33],
    [16.55,2.65,-51.57,104,201],
    [44.43,8.24,-51.57,710,138],
    [44.43,2.65,-51.57,710,248],
    [21.45,2.65,-52.75,250,213],
    [40.1,2.65,-52.75,639,244],
    [40.1,-4.17,-52.75,639,390],
    [30.50,-4.17,-52.75,483,400],
    [30.50,5.25,-51.57,453,168],
    [48.55,12.63,-54.55,719,98],
    [48.55,8.02,-54.55,727,190],
    [20.75,-.09,-49.36,241,302],
], [14,-2.58,-22,.44,720,349])
solve('Melville',1632,1232,[
    [-23.93,20.8,-22.832,1604,208],
    [-23.93,15.29,-22.832,1611,351],
    [-23.93,20.8,4.6,931,205],
    [-23.93,15.29,4.6,935,355],
    [-23.93,15.29,9.17,820,355],
    [-23.93,15.29,-9.116,1291,353],
    [-23.93,15.29,36.6,54,366],
    [-23.93,3.55,36.6,54,697],
    [-23.93,.48,9.17,821,762],
    [-23.93,.48,.03,1065,751],
    [-23.93,.48,-18.26,1517,722],
    [-23.93,3.55,4.6,936,676],
    [-23.93,4.09,4.6,936,666],
    [-23.93,3.55,-18.26,1518,642],
], [27,.26,21,-1.23,1410,760])
