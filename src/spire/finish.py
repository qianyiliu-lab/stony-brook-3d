"""Restore the angle-dependent coating on the Wang reflector cassettes.

Blender 4.5 imports the local GLB without KHR_materials_iridescence. Thin
film in Cycles affects only the dielectric part of this mixed shader. The
original vertex colours, textures, roughness and clearcoat remain intact.
"""
def apply():
    import bpy
    touched=0
    for material in bpy.data.materials:
        if not material.name.startswith('Wang • silver interference foil'):
            continue
        if not material.node_tree:
            continue
        for node in material.node_tree.nodes:
            if node.type!='BSDF_PRINCIPLED':
                continue
            film=node.inputs.get('Thin Film Thickness')
            ior=node.inputs.get('Thin Film IOR')
            if film is None or ior is None or film.is_linked or ior.is_linked:
                continue
            if film.default_value<=0.:
                film.default_value=361.0
                ior.default_value=1.358
                touched+=1
    return touched
