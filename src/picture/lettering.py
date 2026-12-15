"""Film titles as individually timed transparent OpenGL surfaces.
Anchor a 4K and 9:16 set separately. 'at' returns the same positioning
and opacity metadata to the Blender/OTIO export and to the final grade.
"""
from pathlib import Path
import json
from PIL import Image
import os

def ease(t):
    q=max(0.,min(1.,t))
    return q*q*(3.-2.*q)
def plate(data,f):
    i=f-data['start']
    remaining=data['end']-1-f
    style=data['style']
    mx=style in ('hero','close')
    power=ease((i+.5)/(13. if mx else 7.))*ease((remaining+.5)/(13. if mx else 7.))
    progress=ease((i+1.)/(23. if mx else 13.))
    # Typography is held rigid and timed independently from camera motion.
    w,h=data['w'],data['h']
    x,y=data['x'],data['y']+data['rise']*(1.-ease(i/16.))
    area=(x/data['fullw'],y/data['fullh'],w/data['fullw'],h/data['fullh'])
    edge=.541 if mx else .725
    wipe=progress*(edge+1.075)-edge
    if style=='credit':wipe=1.22
    return area,(power,wipe,edge,power*data['dim'])

class Typesetter:
    def __init__(self,gl,size):
        self.gl=gl;self.size=size
        self.root=Path(__file__).resolve().parent/os.getenv('SBU_TITLES','titles')/('portrait' if size[1]>size[0] else 'landscape')
        self.data=json.loads((self.root/'timing.json').read_text(encoding='utf8'))
        self.cues=self.data['cues']
        self.cache=None;self.label=None
        assert all(a['end']<=b['start'] for a,b in zip(self.cues,self.cues[1:]))
    def at(self,frame):
        cue=next((v for v in self.cues if v['start']<=frame<v['end']),None)
        if cue is None:return None,(0.,0.,1.,1.),(0.,0.,1.,0.)
        if self.label!=cue['id']:
            if self.cache:self.cache.release()
            self.label=cue['id']
            # Only decode the transparent title plate as authored by the browser.
            with Image.open(self.root/(self.label+'.png')) as img:
                assert img.mode=='RGBA' and img.size==(cue['w'],cue['h'])
                self.cache=self.gl.texture(img.size,4,img.tobytes())
            self.cache.repeat_x=self.cache.repeat_y=False
            self.cache.build_mipmaps()
        return self.cache,*plate(cue,frame)
