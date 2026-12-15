# Campus trees and Roth Pond

See [near-field bark, roots and soil](STEMS.md) for the current scan credits, shader details and root diagnostics.

See the [WebGL canopy build](../canopy/README.md) and [sources](../canopy/REFERENCES.md) for the two extra CC0 Autumn Leaf 01 scans, branch projection, wind and tests. The latest season profile appends 15 LaValle Stadium crowns from the 2024 survey after the six courtyard additions. Three lamp returns move to adjacent crowns in the same source rows. Use the matching athletics terrain inset for ground height.

## Provenance

The campus survey supplies the local crown positions, height above ground, major and minor diameters and rotation. For this build, 492 entries came from the NYS 2024 LiDAR analysis in the main quadrangle and at Roth Pond. Crown maxima can be offset from real trunk centres and adjacent crowns can merge. Six more positions were reviewed around two other courtyards. The 67 remaining near-field trees use the surrounding campus tree layer, including 24 trees in the New Computer Science and Engineering area. The model infers seasonal colour, age, growth habit and species appearance. Four winter-green patches near the pond inform the choice of conifer silhouettes. No individual botanical identification is claimed.

These source models and scans are [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The source links below identify the artists and the specific works. The file `sources.json` records the exact 45 downloaded asset URLs and SHA-256 checksums used for the trees. The original files total 873,270,985 bytes.

* [Small Tree 02](https://polyhaven.com/a/tree_small_02) and [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) by Rico Cilliers. The latter supplies a branching form for broad deciduous trees. The campus model replaces the original foliage.
* [Island Tree 01](https://polyhaven.com/a/island_tree_01) and [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) by Rico Cilliers and Rob Tuytel. The latter supplies two different conifers. See the [Poly Haven licence](https://polyhaven.com/license).
* [Maple Leaf 01](https://www.cgbookcase.com/textures/maple-leaf-01), [Oak Leaf 01](https://www.cgbookcase.com/textures/oak-leaf-01) and [Oak Leaf 02](https://www.cgbookcase.com/textures/oak-leaf-02) from cgbookcase. Their [texture collection](https://www.cgbookcase.com/textures?category=All) is released under CC0 1.0. The three 1K leaf normal maps provide vein detail on individual blades in Blender. The maple contour was traced from the scan. The oak scans use the accompanying opacity maps.

The Roth Pond walking loop and four seat positions are based on © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License. See ways [544681735](https://www.openstreetmap.org/way/544681735), [544681736](https://www.openstreetmap.org/way/544681736), [717932462](https://www.openstreetmap.org/way/717932462) and [635869123](https://www.openstreetmap.org/way/635869123), and nodes 7816647618, 7816647619, 8128027602 and 8128027603. Additional seats, path widths, slight curve adjustments, edge courses, ground cover and shore gravel are approximations informed by the project orthophoto. The ortho imagery is not embedded in the tree assets.

## Reference photographs and modelling choices

The palette evokes late October under adjustable lighting. The university's [fall nature walk](https://library.stonybrook.edu/2025/10/24/students-enjoy-fall-color-on-a-campus-nature-walk/) describes maples, beeches, oaks and sassafras turning at different times. We compared [the view towards Wang](https://www.stonybrook.edu/cpdc/_images/cpdc-hero4.png) and [the view back to the main fountain](https://www.stonybrook.edu/sasc/_images/Web_Ready-231027_Fall%20Mall_002.JPG), as well as [a campus background](https://www.stonybrook.edu/marcom/_images/zoom-backgrounds/dare-zoom-bg-1_1920x1080x72ppi.jpg) and [an autumn reference](https://www.stonybrook.edu/marcom/_images/fall-campus-brand-2.jpg). The scarlet tree south of the fountain, a cool-toned evergreen behind it, the amber group opposite the fountain and the more open library approach have individual treatments. Separate palettes control the colder evergreen stands, the mixed green outer woods and the more advanced colour in the mall. Weather, light and season differ across the source images. None of those photographs is projected onto a surface or redistributed here.

The source for six additional tree sites is the local 2024 laser survey, checked against the [Earth and Space Sciences court](https://commons.wikimedia.org/wiki/File:042713-ESS-StonyBrookU.jpg) and [Harriman Hall entrance](https://commons.wikimedia.org/wiki/File:College_of_Business,_Stony_Brook_University.jpg). At each site we used the major horizontal axis of the higher neighbouring returns as a rotation estimate. The four ESS sites use points within 4.2 m horizontally and above +4 m in the site coordinate system. The two Harriman sites use points within 4.55 m and above +8 m. Round or interlocking crowns make these angles uncertain. The two tall Harriman trees have high first branches for pedestrian clearance. An earlier tree at east −329.8 m, south −79.5 m overlapped the Simons reflecting pool and is excluded.

Reference implementations informed the workflow. [ez-tree](https://github.com/dgreenheck/ez-tree) illustrates tapered, hierarchical growth, and [InstancedMesh2](https://github.com/agargaro/instanced-mesh) illustrates per-instance frustum testing and level changes. [GPU Gems 3, chapter 16](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis) discusses whole-tree bending, leaf flutter and backlighting. The tapered shoots, dense slot allocator and foliage shader in this project are our implementation. None of those packages is required at runtime.

## Browser and GLB

Load `woodland/assets.js` before `botany.js`. The script contains signed-short geometry, embedded JPEG bark textures, normal maps and the original 4×4 atlas, two directional leaf maps and fitted branch clusters. It works from a local file. After constructing the source tree batches call `addCanopies(parent)`, await `branches.ready` and call `branches.update(t)` before drawing each frame. No additional web script tag is needed.

The rows of `D.measuredGrove` use `[east, south, height, majorDiameter, minorDiameter, angleRadians, habit]` in metres. Supported habits are `deciduous`, `small` and `conifer`. Keep duplicate sites out of the ordinary tree list. `branches.replaceSurvey(rows)` replaces a survey and regenerates ground contacts. The manually reviewed `art/season.json` contains the palette, local overrides and 21 supplementary sites. A supplementary site disappears if the supplied survey contains a site within 1.35 m. This preserves existing survey and tree IDs. No second copy of the main survey is embedded in the asset pack.

The library approach retains the three measured heights of 15.47 m, 14.50 m and 12.64 m. Independent 95th-percentile differences between the terrain and surface raster within 5 m windows gave 15.46 m, 14.21 m and 12.70 m. We opened the crowns by reducing lateral density. Near the fountain, tree grates, planting beds, mulch and contact shading use the same local floor as the hardscape. The eight bench positions in `D.shoreSeats` expose their facing, floor and sitting height.

Five shared growth families receive individual variations in habit, idealised age, lean, spread and twist. Five distance tiers adapt to the crown size, camera field of view and recent tier. Nearby blades fold at the midrib. Middle and distant views use projected ellipsoids fitted to groups of terminal shoots. The bark, depth pass and foliage use the same wind field. A separate tip motion bends the leaves. Two-sided illumination includes forward transmission and a waxy highlight. For lighting tests call `branches.setLook({saturation:.822, transmission:.682, fill:.068})` or set `D.canopyLook`.

Each frame tests the camera frustum, an enlarged mirrored volume near water and the directional shadow reach. Only affected trees change instance slots. Dense slots can be reused in a second pass. `branches.counts` reports survey, supplemental, outlying, active and per-tier populations. A fast-moving camera may still reveal transitions. A very distant silhouette is an approximation, especially on steep telephoto shots.

The `?render&model` path exports simple stand-ins for the 513 measured and supplementary sites, the surrounding tree layer and the full shoreline, cast grates and benches. The browser and Blender retain the detail used in close views. The compact interchange model omits the individual shoots and leaf shaders.

## Blender

Keep `woodland/studio.py`, `woodland/lod.py`, the whole `woodland/art/` directory and the same `campus.json` used for export. The supplementary trees are read from the same season profile used by the browser. Call the following after importing the GLB into a working scene.

```python
from woodland.studio import apply, lod
report = apply(scene, ground)
```

`ground(east, south)` returns the relative terrain or paving elevation in metres. For the full project use `relief.native.Ground(data)`. Scene coordinates are east, negative south and height. The importer hides the named proxy, crown and trunk batches and builds linked objects in `05D   Woodland` and `05W   Outlying woodland`. The native materials use packed scan normals for the bark and leaf veins, per-object colour, branch-scale autumn progression and translucent leaf backs. Near-specimen maple and oak blades have folded silhouettes. The evergreen leader and lateral stems carry two ranks of tapered needles. Outer tree clusters use cutout opacity. The growth forms are interpretive. An extreme macro can reveal triangular tips, stylised blade margins, inferred twig junctions and the finite number of shared base meshes.

The last Blender 4.5.17 LTS check before the athletics additions used 565 foreground specimens from eleven linked meshes and 24,786 surrounding trees from 33 meshes. The surrounding tier counts were 2,259, 12,796 and 9,731. Keep these meshes linked. `apply` changes the current scene and writes no file.

Use the optional helper for EEVEE previews. It changes only tree mesh references and accepts one point or a sequence around a moving camera. A tree keeps the more detailed choice required by the closest point, capped at its original maximum. Use the same Python session for reset.

```python
lod(scene, focus=(117.88, 41.98), near=56, far=260)
lod(scene, focus=[(118, 42), (220, 13)], near=43, far=146)
lod(scene, reset=True)
```

Save a separate lightweight copy only if needed. Blender may discard unused high-resolution meshes on disk. Reopen the original full scene to recover those meshes in a fresh session.

## Rebuild

The checked-in runtime assets are ready to use. For a source rebuild use Node.js with pngjs, Python 3.10, NumPy, SciPy, fast-simplification and requests. Keep the authored `woodland/art/season.json` and the source checksums. The first step verifies or downloads the CC0 source assets. From the project root run

```powershell
$blender = '.\blender-4.5.17-windows-x64\blender.exe'
python woodland/get_sources.py
python woodland/prepare.py
python woodland/twigs.py
& $blender --background --factory-startup --threads 6 --python-exit-code 1 --python woodland/atlas.py
python canopy/sources.py
python canopy/fit.py --save
node canopy/bake.cjs --save
python woodland/pack.py
```

The preparation step ranks branch components by surface area, reprojects the smaller branch UVs and normals, welds the larger scans and remeshes the root flares and reconstructs slender forks along the centreline of their source islands. It samples the original canopy volume instead of fitting spheres. `twigs.py` links isolated roots to larger supports, routes buds through neighbouring shoots and stores reusable branch attachments. Distances to the supporting wood decrease along every route. Shared segments become thicker with the number of supported sprays. The atlas pass uses a Cycles orthographic camera to bake single blades, spurs and two branch densities. The browser pack contains the compact attachment and load tables needed to reconstruct the taper.

## Local checks

`raw/`, `proof/`, `deps/` and `__pycache__/` are excluded from delivery. Test outputs stay in `woodland/proof/`. Run Node from the project root with Playwright and local Chrome available. The browser test creates a temporary offline page and uses the actual campus. Its 45 camera views include long views, reflections, the two supplementary courtyards and close-ups. The four timed samples per pose wait for a pixel readback. The Blender study uses a neutral backdrop so that surrounding buildings and full-shot lighting do not obscure the branch detail.

```powershell
node woodland/checktrees.cjs
node woodland/checktrees.cjs --model
node woodland/grovecheck.cjs autumn --bench
& $blender --background --factory-startup --threads 6 --python-exit-code 1 --python woodland/study.py -- study --areas 5 22 24 29
& $blender --background --factory-startup --threads 6 --python-exit-code 1 --python woodland/preview.py -- belt
& $blender --background --factory-startup --threads 6 --python-exit-code 1 --python woodland/lodtest.py -- --save-proof
```

The integrity check stubs image loading and ground elevation to isolate mesh topology, slot movement and repeat views. The belt test can use a local `TreeProxy.glb` from the optional integration check in [FILES.md](FILES.md). Without it, the test creates three named placeholder meshes to exercise retirement. The original archived scene is only used for the older before/after comparison modes.
