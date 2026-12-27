"""Sky over Melville, 20 seconds, 24 fps. Run beside act2 using its CC0 sample cache."""
import argparse
import json
from pathlib import Path
import sys
import numpy as np
from scipy.io import wavfile
from scipy.interpolate import PchipInterpolator

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'act2'))
from audio import SR, amplitude, db, ease, rms, filt, transfer, write_pcm
from session import Event, note
from stage import peaking, room
from studio import Studio, keyboard, attack_note, lines
from mastering import finish, measure

# Soft left hand below the piano melody. Time, pitch, level over first 170 ms,
# physical hold and the time the pedal lifts, in seconds relative to the cut.
PIANO = [
    # The first two notes (A4, D5) come from the unaccompanied theme.
    (.416, 'D2', -28.7, 1.60, 2.79), (.465,'A2',-34,1.14,2.79),
    (1.218,'D3',-36, .79,2.79), (1.804,'A3',-37, .48,2.79),
    # The answer in the reflection moves down while the top voice holds.
    (2.839,'B2',-31,.95,4.92), (3.152,'F#3',-35,.6,4.84),
    (3.418,'D4',-32,.61,4.72), (3.859,'A3',-34,.56,4.58),
    (4.059,'F#3',-36,.27,4.78),
    # Leave the middle of the register to the cello over the pond.
    (5.006,'G2',-30,1.31,7.50), (5.406,'D3',-36,.56,7.48),
    (6.795,'F#2',-33,.44,7.49), (7.597,'A2',-33,.57,9.38),
    (8.247,'B3',-37,.28,9.202), (9.418,'E3',-35,.34,9.94),
    # The sun crosses the tree line. The passing flat six leads to Gm6.
    (10.008,'G2',-29,.49,10.78), (10.052,'D3',-34,.52,10.78),
    (10.814,'B2',-30,.84,11.79), (11.126,'D3',-34,.44,11.79),
    (11.822,'E2',-29,.95,12.98), (11.874,'B2',-32,.76,12.93),
    (12.34,'G3',-36,.44,12.99),
    (13.022,'G2',-30,1.48,14.9), (13.081,'D3',-34,.99,14.91),
    (13.377,'Bb3',-36,.45,14.82),
    # At the title the theme has a different bass. Final D(add9) settles early.
    (15.424,'A2',-32,.92,16.51), (15.483,'D3',-35,.56,16.51),
    (16.548,'A2',-33,.58,17.37), (16.802,'E3',-35,.36,17.37),
    (17.393,'D2',-30,1.0,18.58), (17.437,'A2',-34,1.12,18.79),
    (17.512,'D3',-34,.96,18.86), (17.679,'E4',-39,.72,18.93)
]
# Ringing answers, played in the spaces between attacks. Avoid a steady pulse.
HARP = [
    (5.768,'B3',-37,.78),(6.004,'D4',-36,.82),(6.262,'A4',-40,.57),
    (8.783,'A4',-38,.41),(9.071,'E5',-36,.58),(9.449,'B4',-35,.56),
    (9.708,'G4',-37,.59),(9.819,'D4',-40,.58),
    (11.867,'E4',-37,.84),(12.116,'G4',-36,.76),
    (12.265,'B4',-36,.64),(12.401,'D5',-36,.60),(12.534,'F#5',-38,.43),
    (13.558,'D5',-31.5,1.04),(13.968,'A#4',-34,.59),
    (14.271,'G4',-35,.69),(14.641,'D4',-38,.61)
]
# Quiet bow swells, only under the water and sky.
BASS = [(5.12,'G1',-38,1.79,2.),(7.61,'A1',-38,1.64,-2.),
        (9.944,'G1',-36,.82,3.),(10.812,'B1',-35,.86,-1.),
        (11.802,'E1',-35,1.13,4.),(13.013,'G1',-34,1.66,-6.)]

def render(src,dest):
    fs,m=wavfile.read(src)
    if fs!=SR or m.shape!=(20*SR,2) or m.dtype!=np.int16:
        raise ValueError('Use the 20 s stereo 48 kHz PCM16 performance.')
    m=m.astype(float)/32768.
    t=np.arange(len(m))/SR
    if dest.exists() or dest.with_suffix('.json').exists():
        raise FileExistsError('Choose a new master filename')
    st=Studio()
    rng=np.random.default_rng(81121)
    piano,harp,bass=[np.zeros_like(m) for _ in range(3)]
    for j,(when,pitch,level,d,pedal) in enumerate(PIANO):
        e=Event(0,0,'steinway',note(pitch.replace('Bb','A#')),level,d,0.,'left',layer=2,seed=j)
        x,off=keyboard(e,st.record(e),d,pedal-when)
        transfer(piano,when+off,x)
    for j,(when,pitch,level,d) in enumerate(HARP):
        e=Event(0,0,'harp',note(pitch),level,d,0.,'plucked',seed=100+j)
        x,off=attack_note(e,st.record(e),d,rng)
        transfer(harp,when+off,x)
    for j,(when,pitch,level,d,rise) in enumerate(BASS):
        e=Event(0,0,'cb',note(pitch),level,d,0.,'foundation',rise=rise,seed=200+j)
        x,off=lines(e,st.record(e),d,rng)
        transfer(bass,when+off,x)

    # Shape each phrase independently. Preserve the break at the film title.
    def curve(points):
        return PchipInterpolator(*zip(*points))(t)[:,None]
    motion=curve([(0,-1.2),(1.9,-1.5),(2.88,-1),(3.7,.45),(4.85,1.45),
                  (7.85,1.04),(9.55,1.6),(10,-.62),(11.7,-.65),(12.58,-.5),
                  (13.34,-.14),(14.77,-.5),(15,-1.4),(16.81,-1.5),(17.34,-1.02),(20,-.8)])
    m=filt(m,44,'high')
    m=peaking(peaking(m,673,1.52,-1.27),3220,.68,1.1)
    m=peaking(m,258,1.1,.45)
    # Tame a bow overtone at the skyline without darkening the whole recording.
    gloss=curve([(0,0),(11.7,0),(12.36,.29),(13.7,.86),(14.70,1),(15.09,0),(20,0)])
    soft=peaking(peaking(m,1171,5,-4.4),2360,3,-5.4)
    m+=gloss*(peaking(soft,3580,1.5,-3.9)-m)
    # In the last rising figure, let the harp carry the high D across the cut.
    silk=curve([(0,0),(12.87,0),(13.35,.10),(13.605,.73),
                (13.927,.76),(14.34,.58),(14.79,.29),(15.02,0),(20,0)])
    m+=silk*(filt(filt(m,878),954)-m)
    # The lead was slightly right-heavy. Use a slow trim on the performance
    # and leave the stereo position of the supporting instruments untouched.
    centre=curve([(0,.65),(1.75,.56),(3.67,.11),(4.75,1.28),(6.27,1.28),
                  (7.4,.50),(8.29,.60),(9.6,.94),(10.6,.79),(11.7,.85),
                  (13.6,1.51),(14.59,1.66),(15.16,.77),(16.3,1.04),
                  (17.6,1.62),(18.6,.52),(20,.13)])
    m*=amplitude((centre+.127)*np.array([1.,-1.]))
    m=m.mean(axis=1,keepdims=True)+1.23*(m-m.mean(axis=1,keepdims=True))
    m*=amplitude(motion)
    piano=filt(piano,35,'high')
    harp=filt(harp,135,'high')*amplitude(1.45)
    bass=filt(bass,33,'high')
    hall=room(m*amplitude(-18)+piano*amplitude(-11)+harp*amplitude(-7.7)+bass*amplitude(-16))
    for name,x in [('lead',m),('piano',piano),('harp',harp),('bass',bass),('hall',hall)]:
        print(name,round(float(db(rms(x))),2),round(float(db(np.max(abs(x)))),2))
    full=(m+piano+harp+bass+hall)*ease(t[:,None]/.003)*ease((20.-t[:,None])/.88)
    master,stats=finish(full)
    printed=write_pcm(dest,master,13321)
    qa=measure(dest,printed)
    qa['dynamics']=stats
    qa['sources']=[s['path'] for s in st.used.values()]
    print({k:v for k,v in qa.items() if k!='sources'})
    dest.with_suffix('.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('performance',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    render(args.performance,args.output)
