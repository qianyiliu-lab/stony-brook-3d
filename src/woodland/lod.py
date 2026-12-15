"""Reversible distance levels for the SBU woodland in a live Blender session.

    from woodland.lod import lod
    print(lod(scene, focus=(117.88, 41.98), near=56., far=260.))
    print(lod(scene, reset=True))

Focus is east and south in site coordinates. Calls only change mesh references
on trees in this scene. Nothing is written to disk. To publish a lightweight
copy, apply a distance level and save a separate .blend. Blender can omit
unused source meshes when saving. Reopen the full version for a new session.
"""
import math
import re
import bpy

_LEVELS=('studio','near','mid','far')
_FAMILIES=('Broad deciduous','Upright deciduous','Spreading deciduous','Conifer A','Conifer B')
_BINDINGS={}

def _family(mesh):
    """Accept the five original families as well as the newer growth forms."""
    if not mesh.name.startswith('Woodland • '):return None
    tokens=re.sub(r'\.\d{3}$','',mesh.name[11:]).split(' / ')
    if tokens[0] not in _FAMILIES:return None
    level=tokens[-1] if tokens[-1] in _LEVELS else 'studio'
    variant=int(tokens[1]) if len(tokens)>1 and tokens[1].isdigit() else 1
    return tokens[0],variant,_LEVELS.index(level)

def _trees(scene):
    # Collection titles may be localised by the rank/order pass. Object
    # prefixes and woodland mesh names are stable across those changes.
    return [o for o in scene.objects if o.type=='MESH' and
            o.name.startswith(('Grove ','Outlying ')) and o.data.name.startswith('Woodland • ')]

def lod(scene,focus=(117.88,41.98),near=56.,far=260.,*,reset=False):
    """Bind the least expensive appropriate mesh and return face counts.

    For a moving camera, pass either one (x,z) pair or a list of pairs.
    The nearest focus governs. No trees move and no mesh/material is copied.
    Repeated calls work from each object's original mesh. Reset within the
    same session to return to those links before saving the full master.
    """
    if not reset:
        near=float(near);far=float(far)
        if not (0<=near<far and math.isfinite(far)):
            raise ValueError('Expected 0 <= near < far in metres')
        points=list(focus)
        if len(points)==2 and not hasattr(points[0],'__iter__'):points=[points]
        points=[(float(x),float(z)) for x,z in points]
        if not points or not all(math.isfinite(x+z) for x,z in points):raise ValueError('Provide finite (east, south) pairs')
        inner=near*near;outer=far*far
        shoulder=(near+.308*(far-near))**2
    # Session UIDs are never recycled in a live process. Drop stale link maps
    # on a file reload and index only the small set of reusable templates.
    uid=scene.session_uid
    if uid not in _BINDINGS:
        alive={s.session_uid for s in bpy.data.scenes}
        for k in list(_BINDINGS):
            if k not in alive:_BINDINGS.pop(k)
    bindings=_BINDINGS.setdefault(uid,{})
    source={};library={};lookup={}
    for m in bpy.data.meshes:
        key=_family(m)
        if key is None:continue
        source[m.session_uid]=m
        lookup[m.session_uid]=key
        if key not in library or m.users>library[key].users:library[key]=m
    objects=_trees(scene)
    changed=missing=total=before=now=0
    levels=[0,0,0,0];unique={}
    for o in objects:
        current=o.data.session_uid
        original=bindings.setdefault(o.session_uid,current)
        if original not in source:
            if current not in source:continue
            # A deliberate orphan purge or freshly imported file may remove
            # an unlinked template. Preserve the current mesh in that case.
            missing+=1
            original=bindings[o.session_uid]=current
        base=source[original]
        family,form,initial=lookup[original]
        target=base
        if not reset:
            x,y=o.location.x,o.location.y
            d=min((x-fx)*(x-fx)+(y+fz)*(y+fz)for fx,fz in points)
            requested=0 if d<inner else 1 if d<shoulder else 2 if d<outer else 3
            for level in range(requested,initial,-1):
                candidate=library.get((family,form,level))
                if candidate is not None:
                    target=candidate
                    break
        if target.session_uid!=current:
            o.data=target
            changed+=1
        level=lookup[target.session_uid][2]
        levels[level]+=1
        total+=1;before+=len(base.polygons);now+=len(target.polygons)
        unique[target.session_uid]=len(target.polygons)
    if reset:_BINDINGS.pop(uid,None)
    return dict(trees=total,changed=changed,levels=dict(zip(_LEVELS,levels)),
                templates=len(unique),unique_faces=sum(unique.values()),
                full_faces=before,linked_faces=now,missing=missing)

