"""Bow strokes, plucked responses and the percussion desks."""
from ensemble import CHANGES
from session import Book, note

# root, upper fifth, octave and inner harmony in each bar (C4=60).
FIGURES = {
     2:"B2 F#3 B3 D4 A4",    3:"G2 D3 G3 B3 D4",
     4:"F#2 D3 A3 D4 F#4",   5:"E2 B2 G3 D4 E4",
     6:"G2 D3 G3 B3 E4",     7:"A2 E3 A3 D4 E4",
     9:"A#2 F#3 A#3 C#4 E4",10:"B2 F#3 B3 D4 F#4",
    11:"A2 E3 A3 C#4 E4",   12:"G2 D3 G3 B3 F#4",
    13:"F#2 D3 A3 D4 F#4",  14:"E2 B2 G3 B3 D4",
    15:"A2 E3 A3 C#4 E4",   16:"B2 F#3 B3 D4 F#4",
    17:"C#3 E3 A3 C#4 E4",  20:"F#2 D3 A3 D4 E4",
    21:"G2 D3 G3 B3 D4",    22:"B2 F#3 B3 D4 F#4",
    23:"C#3 E3 A3 C#4 E4",  24:"D2 A2 F#3 A3 E4",
    25:"C3 E3 A3 D4 F#4",   26:"B2 D3 G3 B3 F#4",
    27:"A#2 D3 G3 A#3 E4",  28:"A2 D3 F#3 A3 D4",
    29:"A2 E3 A3 D4 F#4",   30:"G2 D3 G3 B3 F#4",
    31:"B2 F#3 B3 D4 F#4",  32:"E2 B2 G3 B3 E4",
    33:"A2 E3 A3 C#4 E4",
}


def write_pulses(b: Book):
    for k, text in FIGURES.items():
        n = [note(m) for m in text.split()]
        if k in (2,3,4,5,6,7,9,14,15,20,21,26,27):
            # A plucked answering figure. Alternating sides of the string section.
            g = -31 if k in (4,5,6) else -32.5
            pattern = [(0,0,1), (1.5,1,-1), (2.5,2,-1), (3.5,1,-4)]
            if k in (2,14,20): pattern = [(0,0,-1), (1.5,1,-2), (3,2,-2)]
            if k in (7,15): pattern = [(0,0,0), (1.5,1,-1), (2,2,-.5)]
            if k in (9,27): pattern = [(1.5,1,-1), (2.5,2,-1), (3,1,-2), (3.5,0,-1)]
            for t,ix,v in pattern:
                b.add(k,t,"vcpizz",n[ix],g+v,.85,"pizz",delay=-.026)
            if k not in (2,7,9,15,20):
                for t,ix in ([(.52,3),(1.02,4),(2,3),(3,4)] if k%2 else
                             [(.51,3),(2.05,4),(2.5,3),(3.48,4)]):
                    b.add(k,t,'vapizz' if ix==3 else 'vnpizz',n[ix],g-4.3,.73,"pizz",delay=-.018)
                if k in (26,27):
                    b.add(k,2.78,"vnpizz",n[4]+12,g-5,.64,"pizz",delay=-.013)
            continue
        level = -30
        if k in (13,16,17,25,33): level -= 1.7
        if k >= 28 and k < 33: level += 1.4
        if k in (10,11,12,13):
            pattern = [(0,0,1), (.76,1,-3), (1.5,2,-2), (2,0,0), (3,1,-2), (3.5,2,-3)]
        elif k in (16,17):
            pattern = [(0,0,0),(1.5,1,-2),(2,2,0)]
            if k==16: pattern += [(2.78,1,-2),(3.53,2,-3)]
        else:
            pattern = [(0,0,1),(.5,1,-4),(1.5,2,-1),(2,0,0),(2.5,1,-3),(3,2,-2),(3.5,1,-4)]
        if k in (13,25,32,33): pattern = [p for p in pattern if p[0] < (2.1 if k==33 else 3.)]
        for i,(t,ix,v) in enumerate(pattern):
            b.add(k,t,"vcshort",n[ix],level+v,.56,"motion",delay=-.052,
                  layer=2 if v>=0 and k in (24,28,29,30,31,32) else 1)
        if k not in (13,16,17,33):
            for i,(t,ix) in enumerate([(.5,3),(1,4),(1.75,3),(2.52,4),(3.46,3)]):
                if k in (10,22,25,32) and i>2: continue
                m=n[ix] if k!=29 or t<2 else n[ix]+(-1 if ix==3 else -2)
                b.add(k,t,"vashort" if ix==3 else "vnshort",m,level-5+(i==1),.44,
                      "motion",delay=-.041)
            if k in (23,29,31):
                for j in (0,1):
                    b.add(k,3+j*.75,"vnshort",n[2]+12,level-5+j,.4,"motion",delay=-.042)


def write_drums(b: Book):
    # Round robins are indexed from the actual written hits.
    for i,(k,offset,db) in enumerate([(2,0,-26), (4,0,-26),(6,0,-27),
                 (10,0,-24),(12,0,-26),(16,0,-26),(17,0,-26),
                 (20,0,-25),(22,0,-25),(24,0,-23),(28,0,-24),
                 (29,0,-26),(30,0,-22),(31,0,-25),(32,0,-23),(34,0,-24)]):
        b.add(k,offset,'drums',0,db,2,'concert',
              take=f'v{5 if k in (10,24,28,30,32) else 2}_rr{i%2+1}',delay=-.019,jitter=.003)
    for k in (4,5,6,7,10,11,12,13,16,17,22,23,24,25,28,29,30,31,32):
        # Body of the drum and off-centre muted strokes. Avoid a grid of repeated backbeats.
        level=-30 if k<20 else -28
        points=[(0,'L',1),(1.5,'l',-2),(2.5,'L',-1),(3.5,'s',-5)]
        if k in (5,11,23,29,31): points=[(0,'L',1),(.75,'s',-4),(1.48,'l',-1),(2,'L',0),(3,'l',-2),(3.51,'s',-4)]
        if k in (7,13,16,17,25,32): points=points[:2]
        for j,(t,size,g) in enumerate(points):
            ty='Muted' if size.islower() else ''
            b.add(k,t,'hands',0,level+g,.91,"frame",delay=-.006,jitter=.007,
                  take=f'{size.upper()}_Hit{ty}_v2_rr{(j+k)%2+1}',pan=.21 if size=='s' else -.09)
        if k not in (5,10,11,12,22,23,24,28,29,30,31): continue
        for j,t in enumerate([.48,1,1.48,2.49,2.99,3.47,3.76]):
            if j==6 and not k%2: continue
            direction='Up' if t%1 else 'Down'
            h='High' if j in (0,4) else 'Low'
            b.add(k,t,'shakers',0,-42+(2 if j in [0,3,5] else -1),.39,
                  "brush",take=f'{h}Faster_{direction}_rr{(j+k)%2+1}',pan=.46,
                  delay=-.024,jitter=.006)
    # The roll begins in the preceding shot, then rings past the picture cut.
    for k, take, gain, advance in [
            (2,'1_cresc_2s',-39,1.72), (6,'2_cresc_2.5s',-40,2.25),
            (10,'1_cresc_2s',-37,1.76), (14,'1_hit_pp',-43,.025),
            (17,'2_cresc_4s',-38,3.62), (20,'2_hit_pp',-42,.01),
            (24,'1_cresc_4s',-36,3.54), (28,'2_cresc_2.5s',-39,2.24),
            (30,'1_cresc_2s',-36,1.7), (32,'2_hit_pp',-40,.02),
            (34,'1_cresc_4s',-40,3.65)]:
        b.add(k,0,'swells',0,gain,12.,"metal",take='Cymb'+take,delay=-advance,
              jitter=0,pan=-.26 if k%4==0 else .18)
