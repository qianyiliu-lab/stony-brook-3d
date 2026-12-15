"""Editing clock and symbolic session. Quarter-note positions and physical times stay separate."""
from dataclasses import dataclass
from pathlib import Path
import json
import os
import numpy as np

HERE = Path(__file__).resolve().parent
CACHE_ROOT = HERE.parent.parent / "tmp" / "act2" if HERE.parent.name == "music" else HERE/".cache"
TEMP = Path(os.environ.get("COURTS_CACHE", CACHE_ROOT)).resolve()
CLOCK = json.loads((HERE / "timeline.json").read_text(encoding="utf8"))
T = np.array(CLOCK["bar_seconds"], dtype=float)
FPS = CLOCK["fps"]
SR = 48000
assert T.shape == (37,) and T[0] == 0 and np.all(np.diff(T) > 0)
assert abs(round(T[-1]*FPS) - T[-1]*FPS) < 1.e-8
assert SR % FPS == 0
LOOP = (*range(16), *range(18, 30))
LOOP_S = len(LOOP) * 2.5
FINGER = "C C# D D# E F F# G G# A A# B".split()


def time_at(q):
    """Convert score beat to seconds without rounding a musical attack to the video frame grid."""
    k = min(35, max(0, int(q // 4)))
    return T[k] + (q/4 - k) * (T[k+1] - T[k])


def cue(sec):
    """Map a reference edit point to the current cut, plus its optional per-shot frame offset."""
    shot = min(17, max(0, int(sec / 5)))
    return time_at(1.6*sec) + CLOCK['fx_offsets_frames'].get(str(shot), 0) / FPS


def from_midi(m):
    return FINGER[m % 12] + str(m//12 - 1)


def note(n):
    if isinstance(n, int):
        return n
    return 12*(int(n[-1])+1) + FINGER.index(n[:-1])


@dataclass
class Event:
    bar: int
    beat: float
    inst: str
    key: int
    db: float
    length: float
    delay: float
    part: str
    rise: float = 0.
    layer: int = 0
    take: str = ""
    pan: float = 0.
    seed: int = 0

    def timing(self, loop=False):
        if loop:
            start = 2.5*LOOP.index(self.bar) + self.beat*.625
            dur = self.length*.625
        else:
            b = 4*self.bar + self.beat
            start = time_at(b)
            dur = time_at(b+self.length)-start
        return start + self.delay, dur


class Book:
    def __init__(self):
        self.events = []
        self.rng = np.random.default_rng(141227)

    def add(self, bar, beat, inst, key, db, duration, part, *,
            rise=0., layer=0, take="", pan=0., delay=0., jitter=.009, scatter=.46):
        key = note(key)
        seed = int(self.rng.integers(0, 2**31))
        level = db + self.rng.normal()*scatter
        offset = delay + self.rng.normal()*jitter
        self.events.append(Event(bar, beat, inst, key, level, duration, offset, part,
                                 rise, layer, take, pan, seed))
