"""Chamber orchestration. Each line has its own phrasing and changes of bow."""
from session import Book, note
from piano import write_piano


# Harmony, bass, tenor, alto, violin II. The last column is each desk's central level in dB.
# String entries left empty deliberately expose the piano. Cello answers are written below.
CHANGES = [
    ("Dadd9",  "-",  "-",  "A3","E4", -39), ("A/C#", "-",  "E3","A3","E4", -37),
    ("Bm9",    "-",  "D3","F#3","A3",-35), ("Gmaj9","-",  "D3","B3","F#4",-35),
    ("D/F#",   "F#1","D3","A3","E4", -35), ("Em9",  "E1", "E3","B3","D4", -34),
    ("G6",     "G1", "D3","B3","E4", -33), ("A7sus4","A1","E3","G3","D4", -33),
    ("Dmaj9",  "-",  "D3","A3","C#4",-36), ("F#7/A#","-", "C#3","F#3","E4",-35),
    ("Bm9",    "B1", "D3","A3","F#4",-33), ("A6",    "A1","C#3","A3","E4",-33),
    ("Gmaj9",  "G1", "D3","B3","F#4",-32), ("D/F#",  "F#1","D3","A3","D4",-33),
    ("Em9",    "-",  "E3","G3","B3", -36), ("Aadd9","-",  "E3","A3","E4", -35),
    ("Bm9",    "B1", "F#3","A3","D4",-34), ("A/C#","C#2","E3","A3","C#4",-32),
    ("Dadd9",  "-",  "-",  "-",  "-",  0),  ("Gmaj9 A","-","-","-",  "-",  0),
    ("D/F#",   "F#1","D3","A3","E4", -34), ("Gmaj9","G1","D3","B3","F#4",-33),
    ("Bm7",    "B1", "F#3","A3","D4",-32), ("A/C#","C#2","E3","A3","E4", -31),
    ("Dmaj9",  "D2", "A2","F#3","C#4",-31),("D7/C", "C2","A2","F#3","D4",-32),
    ("Gmaj9/B","-",  "D3","G3","D4", -36), ("Gm6/Bb","-","D3","G3","E4",-35),
    ("D/A",    "A1", "D3","A3","F#4",-33), ("A13sus","A1","E3","G3","D4",-31),
    ("Gmaj9",  "G1", "D3","B3","F#4",-30), ("Bm7",  "B1","F#3","A3","D4",-30),
    ("Em11",   "E1", "E3","B3","D4", -30), ("Asus4","A1","E3","G3","D4", -31),
    ("D6/9",   "D2", "D3","A3","E4", -34), ("D6/9", "-",  "-",  "-",  "-", 0),
]

# bar, beat, desk, lead intensity, notes in pitch/beats[/gain adjustment] notation.
# A '-' gives a real breath. A marked span may cross the bar line.
LINES = [
    (0,1.6,"vn",-37,"F#4/1.67 E4/2.4 -/1.6"),
    (2,1.5,"vc",-32,"F#3/1.47 A3/.93 B3/1.54 A3/1.35 G3/.88"),
    (4,0,"vn",-34,"F#4/2.3 A4/1.7 G4/2 B4/1.37 A4/.63"),
    (6,0,"vn",-32,"B4/2 D5/1.47 B4/.53 A4/3.19"),
    (6,.52,"cl",-34,"D4/1.5 E4/1.94 -/.44 G4/1.65 E4/1.2"),
    (8,0,"cl",-27.8,"A4/1.57 B4/.49 A4/1.13 F#4/.84 E4/1.45 F#4/1.39 A#4/.72"),
    (8,1.62,"vc",-32.5,"D3/1.32 E3/1.08 F#3/1.74 C#3/1.73"),
    (10,0,"vn",-31,"D5/2 C#5/1 B4/1 A4/1.51 C#5/1.5 E5/.99"),
    (12,0,"vn",-29,"D5/2.48 B4/.99 A4/.53 F#4/1.94 E4/.55 F#4/1.31"),
    (12,1.47,"vc",-31,"G3/1.55 F#3/.98 E3/1.47 D3/2.32"),
    (14,.54,"cl",-31.5,"G4/1.41 F#4/.61 E4/1.19 -/.31 C#4/1.52 E4/1.1 A4/1.09"),
    (16,0,"vn",-31,"F#4/2.5 A4/1.5 D5/1.52 C#5/1.18"),
    (16,1,"vntrem",-36,"C#5/2.94 E5/2.6"),
    (16,0,"horn",-35,"D3/3.81 E3/2.65"),
    (20,.62,"vn",-32,"A4/2.35 F#4/1.03 G4/1.63 A4/.53 B4/1.64"),
    (20,0,"vc",-32,"D3/1.57 E3/.46 F#3/1.97 G3/1.76 D3/1.69"),
    (22,0,"vn",-30,"F#4/1.98 A4/2.02 C#5/1.5 B4/.51 A4/1 E5/.99"),
    (22,.5,"horn",-33,"D3/2 F#3/1.47 E3/2.47 A3/1.2"),
    (24,0,"vn",-28,"A4/.77 D5/.76 F#5/1.51 E5/.96 D5/1.38 C5/1.44 A4/1.05"),
    (24,.03,"solo",-35,"A4/.79 D5/.73 F#5/1.48 E5/.97 D5/1.36 C5/1.41 A4/.99"),
    (24,0,"horn",-32,"F#3/1.5 A3/2.5 F#3/1.44 D3/2.23"),
    (26,.54,"fl",-32,"D5/.69 E5/.34 F#5/1.33 D5/.88 -/.25 E5/1.46 D5/1.35 A#4/.79"),
    (26,0,"cl",-33,"G4/1.49 F#4/.57 D4/1.69 -/.35 E4/1.18 G4/1.18 A4/.91"),
    (28,0,"vn",-29,"D5/1.47 E5/.54 F#5/1.08 A5/.91 G5/1.43 F#5/.63 E5/1 D5/.48 C#5/.46"),
    (28,.53,"fl",-34,"A4/1.01 D5/1.47 F#5/.92 E5/1.47 D5/.5 C#5/1.67"),
    (28,1.5,"horn",-33,"D3/2.5 E3/2.5 A3/1.48"),
    (30,0,"vn",-27.8,"D5/.76 G5/.77 A5/1.48 F#5/.99 D5/1 A5/.51 B5/1.48 F#5/1.01"),
    (30,.02,"solo",-34,"D5/.74 G5/.81 A5/1.43 F#5/1 B4/.97 D5/.53 F#5/2.29"),
    (30,0,"horn",-31,"G3/1.54 B3/1.45 D4/1.01 B3/1.98 F#3/2.02"),
    (30,.05,"vc",-30.5,"B2/1.51 D3/.49 G3/1.95 F#3/1.52 E3/.62 D3/1.68"),
    (32,0,"vn",-28.2,"E5/2 B4/.99 D5/1.01 E5/1.47 D5/.71 C#5/1.56"),
    (32,.01,"solo",-34,"G5/2 F#5/.94 E5/1.04 A4/2.95"),
    (32,0,"horn",-31.4,"G3/1.48 B3/.52 D4/1.98 A3/3.43"),
    (34,0,"vn",-32,"F#4/4.77"), (34,.16,"solo",-39,"D5/3.79"),
]


def write_lines(b: Book):
    for k, (_, cb, vc, va, vn, gain) in enumerate(CHANGES):
        for inst, m, offset, spread in [('cb',cb, .5,.0), ('vc',vc,0.,.06),
                                         ('va',va,-1.1,.08), ('vn',vn,-2,.11)]:
            if m == '-':
                continue
            duration = {7:3.49, 17:2.78, 25:3.79, 33:3.64, 34:5.1}.get(k, 3.94)
            part = 'foundation' if inst == 'cb' else 'inner'
            if k in [7,29,33] and inst == 'vn':
                b.add(k,0,inst,m,gain+offset,2.16,part, rise=1, pan=.25)
                b.add(k,2.16,inst,"C#4",gain+offset-1,duration-2.16,part,rise=-3,pan=.25)
                continue
            if k == 33 and inst == 'va':
                b.add(k,0,inst,m,gain+offset,2.1,part,rise=-.3)
                b.add(k,2.17,inst,"A3",gain+offset-1,1.45,part,rise=-3)
                continue
            if k == 0: duration -= 1.2
            rise = (4.4 if k in [1,5,9,16,22,23,27,28,29] else
                    -5.4 if k in [3,7,13,17,25,32,33,34] else 1.2)
            b.add(k, 1.22 if k==0 else 0, inst, m, gain+offset, duration, part, rise=rise,
                  jitter=.019, pan=.3 if inst=='vn' else 0., delay=spread*.17)
    for k, beat, desk, gain, phrase in LINES:
        items = phrase.split()
        for i, item in enumerate(items):
            m, length, *v = item.split("/")
            dur = float(length)
            if m != "-":
                rise = 1.5 if i==0 else (-3.8 if i==len(items)-1 else b.rng.uniform(-1.6,2.5))
                accent = (float(v[0]) if v else 0.) - (1.8 if dur < .75 else 0.)
                part = "wind" if desk in ("cl","fl","horn") else "cantabile"
                b.add(k + int(beat//4), beat%4, desk, m, gain+accent, dur, part,
                      rise=rise, jitter=.013, pan=-.04 if desk=="vn" else 0.)
            beat += dur


def write_harp(b):
    phrases = [
        (1,2.96,-37,"A3/.28 E4/.24 A4/.23 B4/.2 E5/.42"),
        (3,1.47,-36,"G3/.5 D4/.52 A4/.49 B4/.5 D5/.56"),
        (5,2.0,-36,"E4/.5 G4/.49 B4/.51 D5/.29 F#5/.22"),
        (7,2.49,-34,"A3/.25 E4/.25 A4/.24 C#5/.24 E5/.52"),
        (8,.51,-36,"F#4/.5 A4/1 D5/.5 A4/.5 E4/.51"),
        (9,2.47,-36,"F#3/.34 C#4/.32 E4/.34 A#4/.32 C#5/.39"),
        (11,.51,-36,"E4/.49 A4/1 C#5/.51 E5/.49 A5/.5 F#5/.51"),
        (13,2.01,-36,"F#3/.3 A3/.35 D4/.33 F#4/.33 A4/.34 D5/.35"),
        (14,.53,-34,"G3/.44 B3/.47 D4/.42 G4/.4 B4/.37 D5/.34 F#5/.29 B5/.33"),
        (15,.54,-36,"E5/.5 C#5/.51 A4/.48 E4/.5 B3/.5 A3/.48"),
        (16,2,-38,"F#4/.48 A4/.54 D5/.47 F#5/.54"),
        (20,.51,-34,"A3/.52 D4/.49 F#4/.5 A4/.47 B4/.51 D5/.49 A5/.49"),
        (21,.49,-34,"D5/.5 B4/.48 A4/.54 G4/.5 D4/.48 G3/.5"),
        (22,1.5,-35,"D4/.51 F#4/.47 A4/.52 B4/.25 D5/.25 F#5/.52"),
        (23,2.48,-33,"E4/.23 A4/.25 C#5/.23 E5/.22 A5/.24 B5/.26"),
        (24,.51,-34,"D6/.49 A5/.51 F#5/.47 E5/.51 D5/.5 A4/.52 F#4/.5"),
        (25,.52,-35,"D4/.46 A4/.52 C5/.5 D5/.52 F#5/.52 A5/.5"),
        (26,.49,-36,"D4/.5 G4/.51 B4/.48 F#5/.53 D5/.51 B4/.53"),
        (27,2.46,-35,"E4/.29 G4/.29 A#4/.25 D5/.24 E5/.33"),
        (29,2.55,-33,"A3/.21 E4/.21 A4/.22 C#5/.2 E5/.19 A5/.19 C#6/.26"),
        (31,.5,-34,"F#4/.52 B4/.47 D5/.53 F#5/.5 A5/.49 B5/.52 F#5/.5"),
        (32,.46,-34,"E4/.5 G4/.51 B4/.5 D5/.51 E5/.49 B5/.53"),
        (33,.53,-35,"A5/.54 E5/.47 D5/.52 A4/.54 E4/.56"),
        (34,.22,-35,"D3/.21 A3/.22 D4/.23 F#4/.25 A4/.28 D5/.34 F#5/.4 D6/.6")
    ]
    for k,start,gain,phrase in phrases:
        beat=start
        for i,item in enumerate(phrase.split()):
            key,step=item.split("/")
            db=gain+(1 if i in [0,3] else -.6)-max(0,(note(key)-78)*.09)
            b.add(k,beat,'harp',key,db,3.2 if k==34 else max(.6,4.11-beat),'plucked',jitter=.005)
            beat += float(step)
