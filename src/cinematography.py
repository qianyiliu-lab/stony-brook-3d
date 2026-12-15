"""Cameras are stored independently from UI presets. Local helper uses y-up metres."""
from pathlib import Path
import json,math,bpy
from mathutils import Vector

def register(scene,collection,add,campus,ground,root):
    def xyz(p,origin=(93,-46,.157)):
        x,z=ground.project(p[0],p[2],*origin)
        return (x,p[1],z)
    def camera(i,name,p,q,fov=49,F=4.5,focus=None):
        return add(scene,collection,f'{i:02d}   '+name,p,q,fov,F,focus)
    def local(i,name,p,q,fov,F=4,origin=(93,-46,.157)):
        return camera(i,name,xyz(p,origin),xyz(q,origin),fov,F)
    local(21,'Galleria • north light',(-42.67,6.543,22.353),(-44.461,3.31,-1.789),53,4.56)
    local(22,'North Reading Room • curved stair',(-48.471,2.139,-32.03),(-53.418,2.69,-37.377),52)
    local(23,'Galleria • reading under the sconces',(-46.58,1.586,27.3),(-46.12,2.264,7.946),49,3.74)
    local(24,'Chamber concert • piano',(27.34,-2.562,-96.69),(30.58,-3.39,-98.91),45,3.45)
    local(25,'Main stage • house centre',(30.58,.927,-76.295),(30.56,-1.01,-97.65),43,5.67)
    local(26,'Wang • skylight gallery',(-18.731,-3.23,2.352),(-33.87,-5.991,-1.097),49,3.47,(277,-93,.157))
    local(27,'Wang • Zodiac Bridge',(.36,-3.27,15.677),(-.12,-3.55,3.087),57,4.2,(277,-93,.157))
    local(28,'Administration • museum',(-17.913,1.547,4.415),(-13.849,1.985,8.145),48,4.5,(224,34.3,.157))
    local(29,'Student Activities Center',(-70.99,1.228,23.654),(-58.156,1.832,4.105),60,4.16,(-30,51,.159))
    brook=(117.88,41.98,math.atan2(-76.64,105.52))
    local(30,'Brook • nappe',(67,-1.11,-.57),(64,-1.57,.01),33,2.628,brook)
    local(31,'Brook • plaza procession',(53,.427,-3.387),(33,.069,0),33,4.123,brook)
    camera(32,'Stone • bronze • water',(114.58,.92,40.2),(117.924,.581,41.98),34,2.73)
    camera(33,'West entry • sunset',(125.44,1.365,43.393),(117.88,1.42,41.98),39,5.29)
    # Same poses are used on the web in the water-level tour.
    poses=json.loads((root/'lagoon/pose.json').read_text())
    def bird(i,k,name,eye,aim,vf,F):
        b=poses['birds'][k]
        def frame(values):
            x,y,z,w,a,c,d=values[:7]
            yaw=math.atan2(2.*(w*d+a*c),1.-2.*(d*d+a*a))
            def move(v):
                u,h,t=v
                return x+u*math.cos(yaw)+t*math.sin(yaw),z+h,-y-u*math.sin(yaw)+t*math.cos(yaw)
            p,q=move(eye),move(aim)
            return p,q
        p,q=frame(b['values'][0])
        cam=camera(i,name,p,q,vf,F)
        cam.data.display_size=.173
        cam.data.clip_start=.032
        for t,values in enumerate(b['values']):
            p,q=frame(values)
            src=Vector((p[0],-p[2],p[1]))
            target=Vector((q[0],-q[2],q[1]))
            cam.location=src
            cam.rotation_mode='QUATERNION'
            rot=(target-src).to_track_quat('-Z','Y')
            if rot.dot(cam.rotation_quaternion)<0:rot.negate()
            cam.rotation_quaternion=rot
            cam.keyframe_insert('location',frame=t*3)
            cam.keyframe_insert('rotation_quaternion',frame=t*3)
        cam.animation_data.action.name=name+' • tracking'
        return cam
    bird(34,0,'Drake • waterline',(1.541,.266,.38),(0,.084,.071),24,5.412)
    bird(35,1,'Hen • winter feathers',(-1.108,.335,.31),(0,.068,.049),31,4.492)
    bird(36,4,'Geese • east channel',(3.114,.588,.74),(0,.16,.14),32,4.557)
    local(37,'North Reading Room • east mezzanine',(-48.544,6.527,-37.011),(-58.048,4.048,-39.891),46,4.11)
    local(38,'Students • commons',(-52.216,2.153,7.718),(-67.69,1.84,6.645),50,4.37)
    local(39,'Reading • after class',(-46.569,2.12,-14.43),(-46.23,2.28,8.924),46,3.08)
    camera(40,'Staller • lower terrace',(127,-2.59,-84),(112,-.86,-27),50,4.1)
    camera(41,'Melville • after class',(129.33,1.69,-6.95),(74.53,4.485,-38.467),43,4.62)
    camera(42,'Staller • green',(113.028,8.66,-45.832),(125.03,-.583,-80.619),45,4.2)
    source=root/'interiors/shots.json'
    if source.exists():
        for j,q in enumerate(json.loads(source.read_text())):
            camera(43+j,q['en'],q['eye'],q['aim'],q['fov'],4.65)
    scene.camera=bpy.data.objects['01   Autumn over the Academic Mall']
    scene.frame_set(1)
