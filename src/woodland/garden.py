"""Install the garden material on the native glTF import, without geometry changes.

The material is shared by the entire planting layer. UV V <= 0.5 in the
imported Blender mesh identifies the blade region of the original atlas,
since Blender flips the V coordinate on glTF import. Bark, metal, ceramic,
mulch and stone occupy the opposite half and remain opaque.
"""
from __future__ import annotations


def apply(scene):
    """Tune the foliage once in the supplied scene and return the material count."""
    materials = set()
    for obj in scene.objects:
        if obj.type != 'MESH' or not obj.name.startswith('Garden '):
            continue
        for slot in obj.material_slots:
            material = slot.material
            if material and material.use_nodes and material.name.startswith('Garden • folded foliage'):
                materials.add(material)
    changed = 0
    for mat in materials:
        if mat.get('garden_surface_version') == 1:
            continue
        nodes = mat.node_tree.nodes
        link = mat.node_tree.links.new
        principal = next((n for n in nodes if n.type == 'BSDF_PRINCIPLED'), None)
        output = next((n for n in nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None)
        tex = next((n for n in nodes if n.type == 'TEX_IMAGE' and n.image), None)
        if not (principal and output and tex and principal.inputs['Base Color'].is_linked):
            continue
        tint = principal.inputs['Base Color'].links[0].from_socket
        def node(kind, desc, x, y, operation=None):
            n = nodes.new('ShaderNode' + kind)
            n.name = 'Garden • ' + desc
            n.label = desc
            n.location = (x, y)
            if operation:
                n.operation = operation
            return n

        # Preserve the source albedo, including its local vertex colours.
        uv = node('TexCoord', 'Leaf atlas', -1140, -455)
        split = node('SeparateXYZ', 'UV components', -930, -455)
        foliage = node('Math', 'Blade mask', -728, -455, 'LESS_THAN')
        foliage.inputs[1].default_value = .50
        link(uv.outputs['UV'], split.inputs['Vector'])
        link(split.outputs['Y'], foliage.inputs[0])
        # Reduce roughness only on waxy leaves. Distinct opaque materials
        # share the other half of the atlas and retain a dry, rough finish.
        rough = node('Math', 'Waxy leaf / dry bark', -240, -318, 'MULTIPLY_ADD')
        rough.inputs[1].default_value = -.227
        rough.inputs[2].default_value = .744
        link(foliage.outputs[0], rough.inputs[0])
        link(rough.outputs[0], principal.inputs['Roughness'])
        specular = principal.inputs.get('Specular IOR Level')
        if specular:
            specular.default_value = .328
        bw = node('RGBToBW', 'Vein and flake heights', -489, -121)
        relief = node('Bump', 'Submillimetre vein relief', -236, -77)
        relief.inputs['Strength'].default_value = .271
        relief.inputs['Distance'].default_value = .000396
        link(tex.outputs['Color'], bw.inputs['Color'])
        link(bw.outputs[0], relief.inputs['Height'])
        link(relief.outputs['Normal'], principal.inputs['Normal'])
        transmit = node('BsdfTranslucent', 'Light passing through leaves', 96, -553)
        link(tint, transmit.inputs['Color'])
        link(relief.outputs['Normal'], transmit.inputs['Normal'])
        strength = node('Math', 'Backlit response', 96, -341, 'MULTIPLY')
        strength.inputs[1].default_value = .193
        link(foliage.outputs[0], strength.inputs[0])
        mix = node('MixShader', 'Diffuse transmission', 417, 215)
        link(strength.outputs[0], mix.inputs[0])
        link(principal.outputs[0], mix.inputs[1])
        link(transmit.outputs[0], mix.inputs[2])
        output.location = (651, 215)
        link(mix.outputs[0], output.inputs['Surface'])
        mat['garden_surface_version'] = 1
        changed += 1
    print('SBU garden clean import:', len(materials), 'materials,', changed, 'updated')
    return changed

