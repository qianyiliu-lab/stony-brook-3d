"""EEVEE film tests. Settings live in the rendering session only."""
import bpy,math,os
def engine(scene,width):
    scene.render.engine='BLENDER_EEVEE_NEXT'
    ed=scene.eevee
    # Sample off-screen geometry close to gutters, window returns and cornices.
    ed.use_overscan=True;ed.overscan_size=6.5
    ed.bokeh_max_size=143;ed.bokeh_threshold=1.
    ed.use_raytracing=True;ed.ray_tracing_method='SCREEN'
    rt=ed.ray_tracing_options
    rt.resolution_scale='1' if width<=2000 else '2'
    rt.screen_trace_thickness=.087
    rt.screen_trace_quality=.72
    rt.trace_max_roughness=.686
    rt.use_denoise=True
    rt.denoise_spatial=True;rt.denoise_temporal=True;rt.denoise_bilateral=True
    ed.shadow_pool_size='512';ed.shadow_ray_count=3;ed.shadow_step_count=9
    ed.shadow_resolution_scale=.929;ed.use_shadows=True
    ed.use_fast_gi=True;ed.fast_gi_method='GLOBAL_ILLUMINATION'
    ed.fast_gi_quality=.89;ed.fast_gi_ray_count=3;ed.fast_gi_step_count=10
    ed.fast_gi_distance=12.;ed.fast_gi_bias=.039;ed.fast_gi_resolution='2'
    ed.fast_gi_thickness_near=.073;ed.fast_gi_thickness_far=2.
    ed.clamp_surface_indirect=5.91
    ed.light_threshold=.008
    ed.gi_cubemap_resolution='512'
    scene.render.use_motion_blur=False
    for light in bpy.data.lights:
        light.use_shadow_jitter=True
        if light.type=='SUN':light.shadow_jitter_overblur=2.0
    print('Engine EEVEE; screen GI with jittered soft shadows',flush=True)
