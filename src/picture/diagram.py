"""Arrange the generated, unframed Blender graphs without changing a socket.
With empty new nodes Blender reports dimensions=(0,0) until the first redraw.
Estimate their extents from the sockets and the type-specific controls.
"""
import bpy
from collections import defaultdict
def height(n):
    if n.hide:return 61.
    if n.type=='BSDF_PRINCIPLED':return 636.
    if n.type=='TEX_IMAGE':return 331.
    if n.type=='VALTORGB':return 313.
    if n.type=='TEX_NOISE':return 395.
    if n.type=='MAPPING':return 372.
    if n.type=='NORMAL_MAP':return 218.
    if n.type=='MIX':return 245.
    def lines(s):
        if s.hide or not s.enabled:return 0
        if s.type=='VECTOR' and not s.is_linked and not s.is_output and not s.hide_value:return 3.9
        return 1
    return max(114.,121.+22*sum(lines(s)for a in (n.inputs,n.outputs)for s in a))
def layout(nt,names=True):
    nodes=list(nt.nodes)
    if len(nodes)<3 or any(n.parent or n.type=='FRAME' for n in nodes):return
    head=defaultdict(list);tail=defaultdict(list)
    for link in nt.links:
        if not link.is_valid:continue
        head[link.to_node].append(link.from_node)
        tail[link.from_node].append(link.to_node)
    # A column is one data dependency. Long links span adjacent columns.
    seen=set();level={}
    def rank(n):
        if n in level:return level[n]
        if n in seen:raise ValueError('cycle')
        seen.add(n)
        level[n]=1+max((rank(next)for next in tail[n]),default=-1)
        return level[n]
    try:
        for n in nodes:rank(n)
    except ValueError:return
    # Park orphaned imports and disconnected input sources at the foot.
    bins=defaultdict(list)
    for n in nodes:
        bins[rank(n)].append(n)
        n.select=False
        if not names or n.label:continue
        if n.type=='TEX_IMAGE' and n.image and n.image.name.startswith('Poly Haven'):
            n.label=n.image.name.rsplit(' • ',1)[-1].split('.')[0].replace('_',' ').replace('-',' / ')
            n.width=262
        if n.type=='NORMAL_MAP':n.label='Tangent space'
        if n.type=='TEX_NOISE' and not n.inputs['Scale'].is_linked:
            n.label='Noise  ×  '+format(n.inputs['Scale'].default_value,'.4g')
        if n.type=='AMBIENT_OCCLUSION':n.label='Contact occlusion'
        if n.type=='BEVEL':n.label='Edge highlight'
        if n.type=='BUMP' and not n.inputs['Distance'].is_linked:n.label='Relief   '+format(1000*n.inputs['Distance'].default_value,'.3g')+' mm'
        if n.type in ('TEX_IMAGE','TEX_ENVIRONMENT','TEX_COORD','TEX_NOISE','BUMP','NORMAL_MAP','BEVEL','OUTPUT_MATERIAL','GROUP_OUTPUT'):
            n.use_custom_color=True
            n.color=(.149,.251,.274) if n.type.startswith('TEX_') else (.262,.167,.092) if n.type.startswith('OUTPUT') or n.type=='GROUP_OUTPUT' else (.121,.219,.173)
    H={n:height(n) for n in nodes}
    pos={n:n.location.y for n in nodes}
    xs={}
    for r in range(1+max(bins)):
        xs[r]=360 if r==0 else xs[r-1]-max(n.width for n in bins[r])-153.
    for _ in range(5):
        for forward in [True,False]:
            for r in sorted(bins,reverse=not forward):
                def mean(n):
                    group=tail[n] if forward else head[n]
                    if not group:return pos[n]
                    return sum(pos[m] for m in group)/len(group)
                row=bins[r]
                row.sort(key=lambda n:(not (tail[n] or n.type in ('GROUP_OUTPUT','OUTPUT_MATERIAL','OUTPUT_WORLD')), -.71*mean(n)-.29*pos[n]))
                total=sum(H[n]+71 for n in row)
                y=.5*total
                for n in row:
                    pos[n]=y-H[n]*.5
                    y-=H[n]+71
    for n in nodes:n.location=(xs[rank(n)],pos[n]+.5*H[n])
def arrange(scene):
    n=0
    for m in bpy.data.materials:
        if not m.use_nodes:continue
        if len(m.node_tree.nodes)>=9:
            layout(m.node_tree);n+=1
    for nt in bpy.data.node_groups:
        if nt.type=='GEOMETRY' and len(nt.nodes)>5:
            layout(nt);n+=1
    if scene.use_nodes:layout(scene.node_tree,False)
    print('Organised node graphs',n,flush=True)
