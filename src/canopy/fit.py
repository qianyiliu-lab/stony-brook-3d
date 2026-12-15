"""Fit successively smaller sets of ellipsoids to the five CC0 crowns.

The laser-derived specimen transforms and the complete wood meshes are inputs
of the application. This offline step deals only with the terminal clusters.
It writes no files under woodland or elsewhere in the shared scene.
"""
import os
for name in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[name] = '1'
from pathlib import Path
import base64
import hashlib
import json
import sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

home = Path(__file__).resolve().parent
art = home.parent / 'woodland' / 'art'
proof = home / 'proof'
proof.mkdir(exist_ok=True)
trees = ['broad', 'young', 'spreading', 'fir', 'firB']
levels = ['mid', 'far', 'stand', 'skyline']

def assign(points, centres):
    return cKDTree(centres).query(points, workers=1)[1]

def moments(points, indices, count):
    n = np.bincount(indices, minlength=count)
    mean = np.column_stack([np.bincount(indices, weights=w, minlength=count) for w in points.T])
    return n, mean / np.maximum(n[:, None], 1)

def fit(points, seed, repetitions=13):
    # Lloyd iterations in a metric that compensates for tree aspect.
    centres = seed.copy()
    for _ in range(repetitions):
        assignment = assign(points, centres)
        n, mean = moments(points, assignment, len(seed))
        empty = (n == 0)
        if np.any(empty):
            res = np.sum((points - centres[assignment]) ** 2, axis=1)
            mean[empty] = points[np.argsort(-res)[:empty.sum()]]
        delta = np.linalg.norm(centres - mean, axis=1)
        centres = mean
        if np.max(delta) < 1e-6:
            break
    assignment = assign(points, centres)
    n, mean = moments(points, assignment, len(seed))
    diff = points - mean[assignment]
    covariance = np.empty((len(n), 3, 3), dtype=float)
    for i in range(3):
        for j in range(i+1):
            cov = np.bincount(assignment, weights=diff[:,i]*diff[:,j], minlength=len(n)) / np.maximum(n,1)
            covariance[:,i,j] = covariance[:,j,i] = cov
    eigenvalue, frame = np.linalg.eigh(covariance)
    return mean, n, np.sqrt(np.maximum(eigenvalue, 0)), frame, assignment

def starts(tree, tips, name, level, metric):
    if level == 'mid':
        p = tree['mid'][:,:3] * metric
        # Two seeds along the greatest local spread. This retains the
        # original paired broadleaf count. Smaller fir clusters now use the
        # same density, within the total triangle budget for the five trees.
        _, _, _, frame, _ = fit(tree['near'][:,:3]*metric, p, 1)
        delta = frame[:,:,2] * tree['mid'][:,3:4] * .214
        return np.vstack((p-delta, p+delta))
    source = tips[name+'_far'] if level == 'far' else tree['far' if level == 'stand' else 'proxy']
    return source[:,:3]*metric


def skylight(points, needle):
    """Estimate sky visibility and the average direction of unobstructed light.

    The local crown is treated as a density of leaf area per unit volume.
    Integrate forty directions through progressively wider Gaussian filters.
    The application handles direct shadows and neighbouring trees separately.
    """
    pitch = 1/47
    origin = points.min(0) - pitch*6
    samples = (points - origin) / pitch
    bounds = np.ceil(samples.max(0)+7).astype(int)
    grid = np.zeros(bounds, dtype=float)
    # Trilinear splatting avoids axes aligned to the density grid.
    for mask in np.ndindex(2,2,2):
        idx = np.floor(samples).astype(int) + mask
        weight = np.prod(1-np.abs(idx-samples), axis=1)
        np.add.at(grid, tuple(idx.T), weight)
    i = np.arange(40, dtype=float)
    y = (i+.5)/20-1
    r = np.sqrt(1-y*y)
    a = i*2.399963229728653
    ray = np.column_stack([r*np.cos(a), y, r*np.sin(a)])
    depth = np.zeros((len(samples), len(ray)), dtype=float)
    edges = [.012, .041, .082, .139, .224, .363, .557, .844, 1.31]
    for lo,hi in zip(edges, edges[1:]):
        centre = .5*(lo+hi)
        sigma = np.hypot(.016,.216*centre)/pitch
        density = gaussian_filter(grid,sigma,mode='constant')/pitch**3
        for k, direction in enumerate(ray):
            pos = samples + direction * (centre/pitch)
            depth[:,k] += (hi-lo)*map_coordinates(density, pos.T, order=1,
                                                     mode='constant', prefilter=False)
    # Projected area in normalised width units. This is a tuning parameter,
    # not a field measurement of leaf area index.
    escape = np.exp(-depth*(.000513 if needle else .000328))
    weights = .5+.41*y
    visibility = escape@weights / weights.sum()
    bent = escape@ray/len(ray)
    bent[:,1] += .021
    bent /= np.maximum(np.linalg.norm(bent,axis=1,keepdims=True),.036)
    return visibility, bent


def encode(values, dtype):
    limits = np.iinfo(dtype)
    data = np.rint(values)
    if not np.isfinite(data).all() or data.min()<limits.min or data.max()>limits.max:
        raise ValueError('Invalid quantized hull field')
    return base64.b64encode(data.astype(dtype).tobytes()).decode('ascii')


def group_mean(attribute, assignment, n):
    return np.bincount(assignment, weights=attribute, minlength=len(n))/n


def fit_species(name, tips):
    tree = np.load(art/(name+'.npz'))
    needle = name.startswith('fir')
    metric = np.array([1, 1/(.48 if needle else .647), 1])
    buds = tree['near'][:,:3]*metric
    ambient, bent = skylight(buds, needle)
    result = {'near':encode(255*ambient,'u1'), 'pairs':{}}
    rng = np.random.default_rng(7037+trees.index(name))
    previous, child, enter = 'near', buds, np.zeros(len(buds),dtype=np.int16)
    stats = {'near':dict(count=len(buds),sky=np.percentile(ambient,[5,50,95]).tolist())}
    for level in levels:
        seed = starts(tree, tips, name, level, metric)
        centre, n, sigma, axes, group = fit(buds, seed)
        if (n==0).any() or n.sum()!=len(buds):
            raise ValueError('Invalid assignment '+name+' / '+level)
        # Regularise thin forks by the footprint of their component leaves.
        basal_size = group_mean(tree['near'][:,3],group,n) * (.656 if needle else .556)
        width = np.hypot(sigma,basal_size[:,None])
        geo = np.prod(width,axis=1)**(1/3)
        principal = np.clip((width/geo[:,None])**.937, .462, 2.03)
        principal /= np.prod(principal,axis=1,keepdims=True)**(1/3)
        # A symmetric square root avoids orientation jumps across eigenvector
        # sign flips. In the vertex shader S * S^T is the ellipsoid covariance.
        ellipsoid = (axes*principal[:,None,:]) @ axes.transpose(0,2,1)
        if np.any(np.linalg.eigvalsh(ellipsoid)<=0):
            raise ValueError('Non-positive ellipsoid')
        # Keep comparable total projected area across tree types. Size is a
        # blend of spread and occupancy so two isolated buds do not inflate.
        src = (tips[name+'_far'] if level=='far'
               else tree[{'mid':'mid','stand':'far','skyline':'proxy'}[level]])
        size = .53*geo/np.mean(geo)+.47*(n/np.mean(n))**.307
        diameter = size*np.sqrt(np.mean(src[:,3]**2)/np.mean(size**2))
        sky = group_mean(ambient,group,n)
        normal = np.column_stack([group_mean(v,group,n) for v in bent.T])
        values = np.column_stack([
            (centre/metric)*24000, diameter*24000,
            ellipsoid[:,[0,1,2,0,0,1],[0,1,2,1,2,2]]*8192,
            sky*32767, normal*32767
        ])
        result[level] = encode(values,'<i2')
        # Give every parent and the finer shoots it replaces one switch
        # threshold. This lets the camera transition a whole shoot at once.
        order = rng.permutation(len(n))
        rank = 1 + np.floor(254*(order+.5)/len(n)).astype(np.int16)
        parents = group if previous=='near' else assign(child,centre)
        result['pairs'][previous] = encode(np.column_stack([enter,rank[parents]]),'u1')
        previous, child, enter = level, centre, rank
        stats[level] = dict(count=len(n),population=int(n.sum()),
            width=np.percentile(diameter,[5,50,95]).tolist(),
            aspect=np.percentile(principal[:,-1]/principal[:,0],[5,50,95]).tolist())
    result['pairs'][previous] = encode(np.column_stack([enter,np.zeros(len(enter))]),'u1')
    return result,stats


def main():
    tips = np.load(art/'woodtips.npz')
    data, info = {}, {}
    for name in trees:
        data[name],info[name] = fit_species(name,tips)
        print(name,info[name]['near'],flush=True)
    payload = json.dumps(data, separators=(',',':')).encode('ascii')
    digest = hashlib.sha256(payload).hexdigest()
    print('Hull payload',len(payload),'bytes',digest)
    (proof/'hulls.js').write_bytes(b'window.SBU_WOODLAND.hulls='+payload+b';\n')
    (proof/'fit-stats.json').write_text(json.dumps(
        dict(bytes=len(payload),sha256=digest,tree=info),indent=2),encoding='utf8')
    if '--save' in sys.argv:
        (home/'hulls.json').write_bytes(payload)


if __name__=='__main__':
    main()

