"""Frustum margin for ground-level detail shots. Never changes the project on disk.
The camera and shadows are considered as a whole for the full shot duration.
"""
from math import hypot

def exterior_hidden(name,layer,parent,x,y,sites,radius):
    dist=min(hypot(x-a,y+b) for a,b in sites)
    if name.startswith(('Roth • rippled','Roth down','Roth drake','Roth hen','Roth goose','Roth • bill')) or parent.startswith(('Roth drake','Roth goose','Roth hen','Roth Pond • waterfowl','Roth • autumn littoral')):
        return True
    if layer.startswith(('05D','05W','05C')):
        return dist>radius+44.
    if parent.startswith('Road • parked'):return dist>radius
    if layer.startswith('06 '):
        if parent.startswith(('Rig | Student ','Phone','Tablet','Insulated ','Field notes')):
            return dist>radius*.75+6.
    if parent.startswith(('Staller • Main Stage and','Melville • Galleria','SAC • Atrium','Wang Center • public','Administration • public')) and dist>88:
        return True
    if parent.startswith('Gardens • Staller') and dist>92:return True
    return False

def scope(objects,department,sites,radius=121.):
    result=[]
    for o in objects:
        if o.type!='MESH':continue
        layer=department.get(o,'')
        parent=o.parent.name if o.parent else ''
        v=o.matrix_world.translation
        if exterior_hidden(o.name,layer,parent,v.x,v.y,sites,radius):result.append(o)
    return result

def hide(objects,department,sites):
    count=0
    for o in scope(objects,department,sites):
        if not o.hide_render:o.hide_render=True;count+=1
    return count
