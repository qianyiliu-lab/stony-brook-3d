"""Drape the shuttle street network over the survey triangles used by grade.js."""
import gzip
import json
from pathlib import Path
import struct

import numpy as np
from scipy.spatial import cKDTree
import shapely as sh
from shapely.geometry import LineString, Point, Polygon
from base import nodes, ways, points, paths
from transit import ROUTES, STATION


def grid_in_tile(x, z, edge, relief):
    # Every tile is aligned with the 6 m base grid. Finer patches wholly
    # supersede their parents. Triangles match src/relief/grade.js.
    layers = [[-1440, -1440, 1440, 1440, 6, -1], *[row[:6] for row in relief]]
    triangles = []
    for i, (w, n, e, s, step, _) in enumerate(layers):
        if w >= x + edge or n >= z + edge or e <= x or s <= z:
            continue
        px = np.arange(max(w, x), min(e, x + edge), step)
        pz = np.arange(max(n, z), min(s, z + edge), step)
        xx, zz = np.meshgrid(px, pz)
        take = np.ones(xx.shape, dtype=bool)
        for a, b, c, d, _, parent in layers:
            if parent == i:
                take &= ~((xx >= a) & (xx < c) & (zz >= b) & (zz < d))
        p = np.stack((xx[take], zz[take]), axis=1)
        for face in ([[0,0],[0,1],[1,0]], [[1,0],[0,1],[1,1]]):
            triangles.extend(sh.polygons(p[:, None, :] + step * np.array(face)))
    return sh.STRtree(triangles)


def tri_mesh(layers, relief):
    packs = []
    step = 60
    tiles = {}
    for kind, item in enumerate(layers):
        geom = item.simplify(.024, preserve_topology=True)
        for p in sh.get_parts(geom):
            if p.geom_type != 'Polygon' or p.area < .001:
                continue
            west, north, east, south = p.bounds
            for x in range(int(west // step) * step, int(east) + 1, step):
                for z in range(int(north // step) * step, int(south) + 1, step):
                    cut = sh.clip_by_rect(p, x, z, x + step, z + step)
                    if cut.is_empty or cut.area < .001:
                        continue
                    if (x, z) not in tiles:
                        tiles[x, z] = grid_in_tile(x, z, step, relief)
                    tree = tiles[x, z]
                    if not cut.is_valid:
                        cut = sh.make_valid(cut)
                    faces = tree.geometries[tree.query(cut, predicate='intersects')]
                    patches = sh.get_parts(sh.intersection(faces, cut))
                    patches = patches[sh.area(patches) > .0002]
                    if not len(patches):
                        continue
                    tris = sh.get_parts(sh.constrained_delaunay_triangles(patches))
                    if not len(tris):
                        continue
                    verts = sh.get_coordinates(tris).reshape(-1, 4, 2)[:, :3]
                    area = ((verts[:, 1, 0] - verts[:, 0, 0]) * (verts[:, 2, 1] - verts[:, 0, 1])
                            - (verts[:, 2, 0] - verts[:, 0, 0]) * (verts[:, 1, 1] - verts[:, 0, 1]))
                    verts[area > 0] = verts[area > 0, ::-1]
                    v = np.rint(verts.reshape(-1, 2) * 100).astype('<i4')
                    packs.append(np.column_stack((v, np.full(len(v), kind, dtype='<i4'))))
    rows, index = np.unique(np.vstack(packs), axis=0, return_inverse=True)
    index = index.ravel().astype('<u4')
    return struct.pack('<II', len(rows), len(index)) + rows.astype('<i4').tobytes() + index.tobytes()


def norm(v):
    return v / max(.0001, np.linalg.norm(v))


def sample(path, s):
    p = np.array(path['line']).reshape(-1, 2)
    t = s / path['length'] * len(p)
    j = int(t)
    return p[j % len(p)] + (p[(j + 1) % len(p)] - p[j % len(p)]) * (t % 1)


def rect(p, f, right, a, b, c, d):
    return Polygon([p + i*f + j*right for i, j in ((a,c), (a,d), (b,d), (b,c))])


def surfaces(data):
    ink, arrows, yellow, edges, crossings = [], [], [], [], {}
    allways = dict.fromkeys(abs(w) for route in ROUTES.values() for w in route)
    asphalt = []
    joints = []
    widths = {}
    uses = {}
    for w in allways:
        for n in ways[w][0]:
            uses.setdefault(n, set()).add(w)
    for i, p, t in paths():
        if i in allways or t.get('highway') not in ['primary','secondary','tertiary','unclassified','residential','service']:
            continue
        for n in ways[i][0]:
            if n in uses:
                joints.append(Point(nodes[n]).buffer(5.2 if t.get('highway') != 'service' else 3.9))
    for w, (width, one, pts) in zip(allways, data['roads']):
        line = LineString(np.array(pts).reshape(-1, 2))
        widths[w] = (width, one)
        asphalt.append(line.buffer(width / 2., quad_segs=5))
        means = [np.array(line.interpolate(q, normalized=True).coords[0]) for q in (.46, .54)]
        f = norm(means[1] - means[0])
        shoulder = np.array([-f[1], f[0]])
        if not one and w not in STATION[:-1]:
            for o in (-.116, .116):
                yellow.append(line.offset_curve(o).buffer(.052, cap_style='flat'))
        if one and line.length > 65 and w not in (718426614, 719013948):
            mid = line.length * .54
            c = np.array(line.interpolate(mid).coords[0])
            f0 = norm(np.array(line.interpolate(mid + 2).coords[0]) - c)
            r0 = np.array([-f0[1], f0[0]])
            arrows.append(Polygon([c + a*f0 + b*r0 for a, b in [
                (-1.82, -.116), (.34, -.116), (-.02, -.66), (.44, -.66),
                (1.92, 0), (.44, .66), (-.02, .66), (.34, .116), (-1.82,.116)]]))
        for n in ways[w][0]:
            if points.get(n, {}).get('highway') != 'crossing':
                continue
            c = np.array(nodes[n])
            m = line.project(Point(c))
            f = norm(np.array(line.interpolate(min(m+2, line.length)).coords[0]) -
                     np.array(line.interpolate(max(m-2,0)).coords[0]))
            crossings[n] = (c, f, width)
    for n, ids in uses.items():
        if len(ids) < 2:
            continue
        a, b = list(ids)[:2]
        if widths[a][1] != widths[b][1] or len(ids) > 2 or a in STATION[:-1] or b in STATION[:-1]:
            joints.append(Point(nodes[n]).buffer(7.1))
    for n, (c, f, width) in crossings.items():
        r = np.array([-f[1], f[0]])
        stripe = (width - 1) / round((width - 1) / .87)
        for d in np.arange(-width/2+.5, width/2-.51, stripe):
            ink.append(rect(c, f, r, -1.53, 1.53, d+.105, d+stripe-.18))
        joints.append(rect(c, f, r, -2., 2., -width*.62, width*.62))
    pads, curb, tactile = [], [], []
    made = set()
    for key, path in data['lines'].items():
        p = np.array(path['line']).reshape(-1, 2)
        tracking = LineString(np.vstack([p,p[0]])).simplify(.075)
        # Extend the pavement into pull-outs and keep the full swept envelope
        # on asphalt through the bends.
        asphalt.append(tracking.buffer(2.12, quad_segs=3))
        for stop in path['stops']:
            index = key if stop['id'] == 1 else stop['id']
            if index in made:
                continue
            made.add(index)
            s = stop['d']
            f = norm(sample(path, s+3) - sample(path, s-3))
            r = np.array([-f[1], f[0]])
            c = np.array(stop['pad'])
            stop['direction'] = np.round(f, 5).tolist()
            # The entry is at the near end of a platform that extends back
            # along the side of the bus. Keep the short curved bays clear.
            length = 4.9 if index in ['I','O',4,5,6,20,23] else 8.9
            pads.append(rect(c, f, r, -length, 2.4, -1.08, 1.84))
            curb.append(rect(c, f, r, -length, 2.4, -1.16, -1.01))
            tactile.append(rect(c, f, r, -.92, .92, -.96, -.41))
            for a in np.arange(-length+1.2, 2.4, 1.55):
                curb.append(rect(c, f, r, a-.016, a+.016, -.99, 1.83))
            # Painted stop limits are broken along the carriageway edge.
            for a in np.arange(-length, 1., 2.1):
                ink.append(rect(c, f, r, a, a+1.1, -4.98, -4.895))
    holes = sh.union_all(joints)
    road = sh.union_all(asphalt)
    for p in sh.get_parts(road):
        for j in p.interiors:
            if Polygon(j).area < 8:
                asphalt.append(Polygon(j))
    road = sh.union_all(asphalt)
    # Slightly lighter gravel at the edges, with a thin strip of tar.
    edges = road.difference(road.buffer(-.168, quad_segs=3)).difference(holes)
    return [
        road, edges, sh.union_all(yellow).difference(holes),
        sh.union_all(ink + arrows).intersection(road), sh.union_all(pads),
        sh.union_all(curb), sh.union_all(tactile)
    ]


def clearance(data, survey, layers):
    # Move only conflicting light posts and preserve their deterministic IDs.
    pts = np.vstack([np.array(line['line']).reshape(-1, 2) for line in data['lines'].values()])
    tree = cKDTree(np.vstack([pts]))
    pads = np.array([s['pad'] for p in data['lines'].values() for s in p['stops']])
    pole_moves = []
    road = layers[0].buffer(.55)
    sh.prepare(road)
    angles = np.arange(24) * np.pi / 12
    around = np.stack((np.cos(angles), np.sin(angles)), axis=1)
    for point in np.array(survey['lamps']):
        d, i = tree.query(point)
        if d > 2.78 and not sh.contains_xy(road, *point):
            continue
        if d > 5.95:
            continue
        candidates = np.vstack([point + around * a for a in np.arange(.45, 10., .45)])
        ok = (~sh.contains_xy(road, *candidates.T)) & (tree.query(candidates)[0] > 3.14)
        ok &= (cKDTree(pads).query(candidates)[0] > 5.)
        candidates = candidates[ok]
        if not len(candidates):
            pole_moves.append(point.tolist())
            continue
        q = np.round(candidates[0], 2)
        pole_moves.append([*point, *q])
    # Keep the aisle and platform free of procedurally parked cars.
    data['fixtures'] = pole_moves
    print('Poles adjusted:', len(pole_moves))


def bake(data, folder):
    survey = json.loads(Path('campus.json').read_text(encoding='utf-8'))
    layers = surfaces(data)
    clearance(data, survey, layers)
    buf = tri_mesh(layers, survey['relief'])
    out = gzip.compress(buf, compresslevel=8, mtime=0)
    (folder / 'lanes.dat').write_bytes(out)
    print('Street layer:', len(buf), 'bytes;', len(out), 'compressed')
