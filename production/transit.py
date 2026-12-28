"""Build the two SBU shuttle paths in the same local metres as the campus.

Run from the directory with the campus*.osm extracts, using this file by
path. Optionally pass a downloaded ETA SPOT GTFS zip via --feed to audit the
regular teaching-day stop order. The browser never calls either supplier.
"""
import argparse
import csv
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from shapely.geometry import LineString, Point

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / 'src'), str(ROOT / 'production')]
from base import nodes, ways

# Signed OSM way IDs, in travel order. X east / Z south. Neither reversing
# the overview map nor following the historical outer bus relation suffices.
WEST = [838236972, 573243051, 838767661, 54513267, 54513322, 580406019,
        54513263, 20177225, 54479892, 838237007, 839108804, 718426614,
        719013948, 277957945, 839108802, 839108803, 838237008]
INNER = [-718429840, -719020255, 718442016]
NORTH = [718426615, 838767657, 838767654, 838767655, 718445345, 668994423]
STATION = [635495308, 668994424, 1571798922, 668994425, 668994423]
EAST = [668994427, 668994426, -838767653, -668994441, 668994442]
DINING = [20233423, 378384793, 718495023, 378384794, -20233423]
SOUTH = [1451527203, 1451527204, 718495024, 668994435, -1521157870,
         -1453119564, -837628520, -719020264, -837628519, -839980118,
         -839980119, -719020265, -54490186, 20206553, 718442015, 20223455,
         54490187, 839108799, 719020266, 838767662, 719020257, 837628508,
         718456528, 719020256]
ROUTES = {'I': WEST + INNER, 'O': WEST + NORTH + STATION + EAST + DINING + SOUTH}
# ETA SPOT feed 115, weekday service 245. Stop 1 is a shared *name* at
# different SAC Circle berths (OSM platforms 2823945858 and 2823945862).
ORDERS = {'I': [1, 2, 3, 4, 5, 6, 7, 8],
          'O': [1, 9, 17, 20, 19, 24, 23, 25, 26, 15, 13, 11, 4, 5, 6, 7, 8]}
# Project a sidewalk-side target onto the correct carriageway to locate
# the FRONT entrance, then back the centre of the bus up by 3.96 metres.
# Last column is the stop's own segment, important on the LIRR double-back.
STOPS = {
    'I': ('SAC', -177.1, 72.6, 719013948),
    'O': ('SAC', -158.3, 69.9, 718426614),
    2: ('Lot 13', -451.4, 147.8, 839108803),
    3: ('Roosevelt West', -426.4, 328.4, -719020255),
    4: ('Greeley', -699.0, 429.8, 838236972),
    5: ('West E', -963.1, 358.0, 54513322),
    6: ('West G', -1091.1, 221.4, 54513322),
    7: ('West C', -873.5, 281.2, 54513322),
    8: ('Nobel', -547.1, 221.0, 20177225),
    9: ('Kelly', -520.8, 175.9, 838237008),
    17: ('Gym Road East', -540.5, -334.9, 718426615),
    20: ('North P Lot · 5B', -252.2, -863.8, 668994424),
    19: ('LIRR', -378.8, -709.2, 668994424),
    24: ('M&H Quad', 412.0, -350.2, 668994442),
    23: ('East Side Dining', 149.3, -186.4, 378384793),
    25: ('Administration', 319.7, 94.0, -719020264),
    26: ('Life Science West', 324.0, 451.7, -54490186),
    15: ('Roth / Tabler East', -94.7, 514.4, 839108799),
    13: ('Tabler Steps East', -249.9, 440.1, 719020257),
    11: ('Roosevelt East', -391.4, 341.8, 719020256),
}
DOOR = 3.96
STEP = .4
BAYS = {25: 2.6, 26: 3.45, 15: 1.6, 24: .65, 9: .4, 17: .78, 11: .75,
        3: .6, 13: 1.55, 19: .44, 8: 1.85, 2: .57, 4: .38, 5: .4, 6: .22,
        7: .36, 20: .0, 23: .68}


def audit_feed(filename):
    with ZipFile(filename) as feed:
        def rows(key):
            return csv.DictReader(io.TextIOWrapper(feed.open(key + '.txt'), encoding='utf-8-sig'))
        # Both the outer loop and individual bays vary with the service.
        # Fail closed on a different timetable rather than sampling one trip.
        trips = {t['trip_id']: t['route_id'] for t in rows('trips')
                 if t['service_id'] == '245' and t['route_id'] in ('31', '3')}
        stops = {key: [] for key in trips}
        for t in rows('stop_times'):
            if t['trip_id'] in stops:
                stops[t['trip_id']].append((int(t['stop_sequence']), int(t['stop_id'])))
        for name, line in [('31', 'I'), ('3', 'O')]:
            visits = ORDERS[line] + [1]
            samples = [[p for _, p in sorted(stops[k])] for k, r in trips.items() if r == name]
            if not samples or any(s != visits for s in samples):
                raise ValueError(f'Recheck {line} against the teaching-day schedule')
            print('Route', line, 'verified', len(samples), 'trips')
        print('Verified regular trips against feed', next(rows('feed_info'))['feed_version'])


def centreline(seq):
    xy, offsets, indices, refs = [], [], [], []
    s = 0.
    for key in seq:
        nd, t = ways[abs(key)]
        if key < 0:
            assert t.get('oneway') not in ('yes', 'true', '1'), key
            nd = nd[::-1]
        else:
            assert t.get('oneway') != '-1', key
        p = np.array([nodes[n] for n in nd])
        road = LineString(p)
        if xy:
            assert np.linalg.norm(p[0] - xy[-1]) < .05, (key, p[0], xy[-1])
        oneway = t.get('oneway') in ('yes', 'true', '1', '-1')
        width = (float(t['width']) if 'width' in t else
                 9.5 if t['highway'] == 'tertiary' else
                 6.4 if t['highway'] == 'service' else 7.8)
        if key in STATION[:-1]:
            # The feed enters the west aisle at 5B and returns south by the station.
            width = 6.7
        if oneway:
            off = 1.95 if key in [718426614, 719013948] else 1.18 if t.get('lanes') == '2' else .38
        else:
            off = width * .235
        if key in (635495308, 668994425):
            off = .78
        refs.append((key, s, s + road.length, width, oneway, p))
        if xy:
            xy.pop()
        xy.extend(p)
        offsets.append(off)
        indices.append(s)
        s += road.length
    assert np.linalg.norm(xy[0] - xy[-1]) < .01
    return LineString(xy), refs, np.array(indices), np.array(offsets)


def sample(raw, dist):
    along = np.r_[0., np.cumsum(np.linalg.norm(np.diff(raw, axis=0), axis=1))]
    return np.stack([np.interp(dist, along, a) for a in raw.T], axis=1)


def smooth(v, m):
    return gaussian_filter1d(v, m / STEP, axis=0, mode='wrap')


def unit(d):
    return d / np.maximum(np.linalg.norm(d, axis=1)[:, None], .0001)


def right(v):
    return np.stack([-v[:, 1], v[:, 0]], axis=1)


def geometry(name):
    road, refs, edges, off = centreline(ROUTES[name])
    s = np.linspace(0, road.length, round(road.length / STEP), endpoint=False)
    xy = sample(np.array(road.coords), s)
    ix = np.searchsorted(edges, s, side='right') - 1
    lane = smooth(off[ix], 7.)
    picks = []
    for id in ORDERS[name]:
        label, x, z, key = STOPS[name if id == 1 else id]
        a, start, end, w, one, p = next(r for r in refs if r[0] == key)
        loc = start + LineString(p).project(Point(x, z))
        # Ease out over the full bus length. In the pull-outs, allow space for
        # all four wheels, not just a single reference point on the door.
        d = np.abs(s - loc + DOOR)
        u = np.clip((d - 5.) / (19. if one else 28.), 0., 1.)
        lane += BAYS.get(id, 0) * (1 - u * u * (3 - 2 * u))
        picks.append((id, label, loc, x, z, w, one))
    tangent = unit(np.roll(smooth(xy, 3.), -1, 0) - np.roll(smooth(xy, 3.), 1, 0))
    shifted = xy + lane[:, None] * right(tangent)
    # Ease only the sharp cross-street turns. Keep the kerbside line on
    # ordinary bends, including the small SAC and East Side Dining circles.
    a = np.linalg.norm(np.roll(tangent, -18, 0) - np.roll(tangent, 18, 0), axis=1)
    w = np.clip((smooth(a, 3) - .73) / .36, 0., 1.)
    centre = smooth(shifted, 2.25)
    w = maximum_filter1d(w, round(17 / STEP), mode="wrap")
    wide = smooth(shifted, 9.7)
    curve = centre + (wide - centre) * smooth(w, 4)[:, None]
    # Turnouts picked against NYS public orthophotography. Spread the turn
    # over the paved junction so the rear axle clears the island. These
    # offsets change the turning path, never the surveyed through lane.
    turns = {
        'I': {838236972: (1.38, -.34, 12.), -718429840: (-2.77, .04, 11.3)},
        'O': {635495308: (2.92, -.49, 12.5), 668994424: (-.21, -1.47, 13.),
              668994425: (-1.86, .52, 12.), 668994423: (.21, 2.03, 11.5),
              718426615: (-.29, 1.04, 12.), 718495023: (-1.31, -.94, 9.),
              20233423: (1.07, .6, 12.), 1451527203: (.85, -.34, 12.)}
    }
    for key, start, *_ in refs:
        if key in turns[name]:
            dx, dz, spread = turns[name][key]
            delta = (s - start + road.length / 2.) % road.length - road.length / 2.
            curve += np.exp(-.5 * (delta / spread) ** 2)[:, None] * [dx, dz]
    curve = smooth(curve, 1.45)
    along = np.r_[0., np.cumsum(np.linalg.norm(np.diff(curve, axis=0), axis=1))]
    length = along[-1] + np.linalg.norm(curve[0] - curve[-1])
    # Smooth steering in metres travelled instead of control-point spacing.
    u = np.linspace(0., length, round(length / STEP), endpoint=False)
    normal = np.stack([np.interp(u, along, col) for col in curve.T], axis=1)
    bend = np.linalg.norm(smooth(normal, 3.) - normal, axis=1)
    eased = normal + np.clip((smooth(bend, 3.) - .158) / .131, 0., 1.)[:, None] * (smooth(normal, 3.65) - normal)
    curve = np.stack([np.interp(along, u, col) for col in eased.T], axis=1)
    along = np.r_[0., np.cumsum(np.linalg.norm(np.diff(curve, axis=0), axis=1))]
    length = along[-1] + np.linalg.norm(curve[0] - curve[-1])
    def at(t):
        return np.array([np.interp(t % length, np.r_[along, length], np.r_[col, col[0]]) for col in curve.T])
    def pose(t):
        a = at(t + 3) - at(t - 3)
        f = a / np.linalg.norm(a)
        return at(t), f, np.array([-f[1], f[0]])
    stops = []
    for id, label, loc, x, z, width, one in picks:
        t = np.interp(loc, s, along) - DOOR
        for _ in range(5):
            c, f, r = pose(t)
            t += np.dot([x, z] - c, f) - DOOR
        c, f, r = pose(t)
        door = c + f * DOOR + r * 1.24
        pad = door + r * (1.76 if one else 2.1)
        actual = np.dot([x, z] - door, r)
        stops.append(dict(id=id, label=label, d=round(t, 2), pad=np.round(pad, 2).tolist()))
        print('%s %2d %5dm %-19s %8.2f,%8.2f  curb %4.1f  err %4.1f' %
              (name, id, t, label, *pad, actual, np.linalg.norm(pad - [x, z])))
    # Store samples spaced uniformly in arc length, roughly 2 metres.
    # The player uses periodic cubic Hermite interpolation.
    u = np.linspace(0, length, round(length / 2.05), endpoint=False)
    samples = np.stack([np.interp(u, along, col) for col in curve.T], axis=1)
    path = dict(length=round(length, 3), stops=stops, line=np.round(samples, 2).ravel().tolist())
    return path, refs, (s, ix, lane, xy, curve, along)


def make():
    spans = {}
    lines = {}
    for name in ROUTES:
        path, refs, _ = geometry(name)
        lines[name] = path
        for key, _, _, width, one, p in refs:
            spans[abs(key)] = [width, int(one), p.ravel().tolist()]
    return dict(lines=lines, roads=list(spans.values()))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--feed', type=Path)
    parser.add_argument('--out', type=Path, default=ROOT / 'docs/tour')
    parser.add_argument('--lines-only', action='store_true')
    args = parser.parse_args()
    if args.feed:
        audit_feed(args.feed)
    args.out.mkdir(exist_ok=True, parents=True)
    built = make()
    if not args.lines_only:
        from transit_surface import bake
        bake(built, args.out)
    built.pop('roads')
    (args.out / 'loops.json').write_text(json.dumps(built, separators=(',', ':'), ensure_ascii=False) + '\n', encoding='utf-8')
