# Roof finishes and roof plant

The envelopes are meshes with three independent pieces of information at each UV position. Albedo is sRGB, microfacet roughness is a scalar in the green channel, and tangent-space normals are OpenGL format. Directional colour changes, residual damp and surface wear survive the GLB and Blender import. The import preserves the roughness map when the coating is tuned.

## Geometry and confidence

The [university drone photograph](https://www.stonybrook.edu/mobility-and-parking/_images/_new/_hero/240502_Campus%20Drone_008_Hero.jpg) and the [NYS orthophoto service](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer) show Melville's separate roof levels, light monitors, short walk strips and repairs. The 13 pitched monitors and two groups of six smaller roof lights follow the geometry constraints in `relief/match.py`. The upper and central membranes share one grid, with separate seam direction at the east and west wings. The roof is 3D. It has no orthophoto on its surface. The 3.048 m lap spacing, material composition, panel widths and individual small repairs are visual approximations. There was no destructive roof inspection.

For Psychology A, aerial crown displacements need separate alignment from the ground. In the 875 px reference view, a 2D affine fit to six parapet corners gave 0.16–0.27 m residuals at those six controls. The 2024 NYS surface returns in `frontage/quads.npz` constrain heights. The main east cabinet has 149 returns in its neighbourhood with a median of 15.634 m relative to the centre fountain datum. The two short housings are near 14.96 m, and the silver ducts step down near 14.44 m. Geometry inferred from these observations includes an open support frame, weather-sealed panels, ducts, shoes and insulated runs. The equipment models are intended only as scenery.

## Rebuild

1. From the project root, run `python patina/roofs.py` and `python patina/coatings.py` with NumPy, SciPy, and FFmpeg. They generate JPEG map channels and two file-compatible scripts. Use the names and order in the supplied HTML. The embedded material fields can be used without these build dependencies.
2. Run `python frontage/package_quads.py`. This assembles `equipment.js` and `psych_plant.js` into the frontage kit, then checks UV and vertex counts, array finiteness, bounds and indices. Melville uses `relief/melville.js`.
3. Reload the site, or export a new GLB and run the Blender import and tuning stages. The WebGL PMREM is for live viewing. The GLB contains the underlying physically based maps. Render reflections in Blender with the included world.

## Method references

- [Flow and Changes in Appearance](https://graphics.stanford.edu/papers/flow/) motivated placing runoff beneath overlaps, with separate zones of transport and deposition. This implementation uses analytic and stochastic distance fields.
- [WeatherKit](https://github.com/LucasQ520/WeatherKit) demonstrates a layered weathering workflow. This build keeps different masks for soiling, corrosion, edge grime and recovered reflectance.
- [Rooftop Prop Kit](https://github.com/loopfunder/kit-rooftop) was reviewed for the separation of finish families, including galvanised sheet, steel, oxidised support surfaces and coping. No plugin, mesh or source photo is redistributed from these references.
