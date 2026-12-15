# Charles B. Wang Center

The public route enters the red south gate, crosses the ornamental pool, reaches the central lantern and branches west into the Skylight Gallery and Jasmine. The helical stair and eastern flight descend to a continuous lower gallery with a walk along the Zodiac Fountain. A short secondary stair reaches the landing beside the pool. The east and west entry structures, theatre and meeting areas provide exterior context. They have no public route in this reconstruction.

## Architectural evidence

* The [official building description](https://www.stonybrook.edu/wang/about/) identifies architect P. H. Tuan and describes the three entrances, octagonal lantern, twelve water spouts, lobby, gardens and gallery sequence.
* The [Wang Center guide](https://www.aa2sbu.org/aaezine/Wang/WangCenter2007GuideUpdate2012.pdf) supplied the public plan on page 45. The bridge and entrance are shown on pages 10–13, the skylit galleries and water features on pages 14–22, the side entrance on page 30, the northern approach on page 44 and a rooftop overview on page 46. Those historic views were consulted as references only.
* The [university's building map](https://www.stonybrook.edu/wang/_media/brochures/2014_Fall-Brochure_LowRes.pdf#page=18), [Main Gallery](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-main-gallery.php), [Skylight Gallery](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-skylight-gallery.php) and [Jasmine Dining](https://www.stonybrook.edu/wang/visit/jasmine-dining.html) references establish the names and uses of public spaces.
* The [Zodiac Gallery photographs](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-zodiac-gallery.php) show the facing of the bronze spouts, a continuous raised dark basin, coloured fabric banners, red bridge soffit, exposed stone brackets, stainless steel columns and a raked glass roof. Photos of the Main Gallery informed the east stair, circular tables, column spacing, lantern screens and two suspended lights.
* Exterior bounds follow [OpenStreetMap way 60911998](https://www.openstreetmap.org/way/60911998) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), together with roof-height observations from the project's 2024 New York State lidar. The roof lantern and exterior proportions were checked against contemporary south entrance photography.

The structure was authored for this project. Reference photographs and plan imagery are not distributed with the web or Blender assets. The layout is schematic. Floor elevations, widths, partial service wings, thresholds, materials and furniture are visual estimates. The twelve animal heads, banners, abstract displays, dining counters and food are original interpretations. Displays can change seasonally. The scene is intended for a visual tour and cannot be used to infer building access or accessibility.

## Integration and QA

Load `woodland/zodiac.js` before `woodland/wang.js`. The latter sets `D.wangOverride` before construction. The shared scene builder skips the generic building extrusion and the old rooftop additions. `features.js` calls `addWangCenter` and adds the bamboo. The model uses local east and south coordinates relative to (277, −93), with a rotation of 0.157 radians. The main floor is at −4.86 m, the lower gallery at −9.18 m. The same geometry, walking surfaces and collision boundaries serve the site and its camera routes.

`D.wangRoom` exposes five interior views through `D.rooms`. `D.wangPools` contains the Zodiac, Skylight Gallery, west gallery and outdoor pools in that order. Each water mesh exposes an upward normal and `userData.surfaceY`, with the material name `Wang • reflecting pool`. Room light and visitor placement follows the site's shared conventions.

The main entrance planters use the recorded high points of 8.455 and 6.896 m from the campus survey. Their colour and bamboo underplanting are inferred from the entrance photographs. The gallery model includes original sculptural spouts, tapered water streams, separate brass bores, a dark-tile basin with its water surface at −8.771 m and four bell fountains in the atrium. The website advances the water highlights with `D.wangJetClock.value` in seconds. The GLB stores the water geometry at rest. The dedicated Blender stage animates four thin fountain films and their splash zones.

## Reproduction and validation

`woodland/zodiac.py` builds the twelve heads in metres from shaped primitives and subtractive volumes. The casting mesh is derived by marching cubes, quadric decimation and surface checks. The final geometry stores quantized positions, normals and cavity tones. To regenerate the self-contained `zodiac.js` script, run `python woodland/zodiac.py` with `woodland/majunga.py` present and Python 3.10, NumPy, SciPy, PyMCubes 0.1.6 and fast-simplification 0.2.0 installed. The materials and banners are drawn procedurally in `woodland/wang.js`.

## Reference details used in 2026

* [Main Gallery](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-main-gallery.php) provided proportions for the open lobby, lantern, black-edged white returns, wood pendant clusters, flowers, frieze and glazing.
* [Zodiac Gallery](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-zodiac-gallery.php) provided the dark submerged basin, hanging fabric, pale blocks and steel supports. The twelve animal heads are authored meshes generated by the existing `woodland/zodiac.py` process.
* [Skylight Gallery](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-skylight-gallery.php) informed the four water bells, dark lower paving, folded screens, lime-lit far wall, ceramics and the tall pitched roof. The earlier guide also shows other displays and nozzle arrangements. The new model follows the gallery photographs.
* The [campus dining directory](https://www.stonybrook.edu/dining/locations/) and [Jasmine Dining Hall](https://www.stonybrook.edu/wang/visit/jasmine-dining.html) informed the green lettering, dark transom and food categories. Menu slates, serving cases, trays and furniture are illustrative. Exhibits, drawings, pendants and ceramics use original geometry and procedural marks. No third-party art, site photographs or recognizable characters are embedded.
* [OpenStreetMap way 60911998](https://www.openstreetmap.org/way/60911998) and the project's New York State lidar are the footprint and height references. Red frame levels in the point sample near the approach are separated by about 1.5 m. The in-scene canopy uses this interval, while staying aligned to the simulated door and stair. Its absolute position, the garden species, paving, lamps and furnishing dimensions are estimates.

## Shading

The [Three.js lightmap project](https://github.com/pmndrs/react-three-lightmap) provided a reference for separating indirect lighting from live rendering. Here the existing room solver traces contact under actual furniture and along walls. Native Cycles computes four additional static local radiance fields for the web's polished stone, ceramics and brushed stainless steel. Each stores a 320 × 160 equirectangular field quantized with cubic R5G6B5 values. No extra virtual cameras run during playback. The views represent a fixed lighting state and dim in the evening. Static reflections approximate nearby rooms and omit people. The interactive water system still captures true moving surface reflections. The native scene uses normal Cycles reflections.

The room extension adds 29 editable area lights in the lobby, dining and gallery spaces. The local film pass contributes twelve additional diffuse and reflective fills, including the high skylight and both long basin walls. The web uses a fixed bank of nine points and two spotlights in the active room, with a smaller bank on mobile. The original four point sources are retained in the native export. The new fixture intensities and distributions are photographic estimates.

## Reproducing the local probes and QA

The normal website only needs `woodland/zodiac.js` and `woodland/wang.js` after the public room system. All four indoor probes are embedded. During desktop import, call `woodland.wang_lighting.wang(ground,patch)` once after the initial public-room lighting. It expects the same functions as `interiors.photometry`.

For development, leave the scripts under `woodland/wang_tools`. Use Node with Playwright, Google Chrome, Blender 4.5 LTS with Cycles and Python 3.10 with NumPy. The optional contact bake uses the same Embree installation as `cast/bake-room.py`. Execute in the campus root. All generated outputs stay in `woodland/proof`. No command below modifies the shipping files.

```powershell
$blender = '.\blender-4.5.17-windows-x64\blender.exe'
New-Item -ItemType Directory -Force -Path woodland/proof
Copy-Item woodland/wang.js woodland/proof/wang-stage.js
node woodland/wang_tools/wang-export.cjs --bake --furnish
python woodland/wang_tools/wang-ao.py
& $blender --background --factory-startup --threads 4 --python-exit-code 1 --python woodland/wang_tools/wang-bpy.py -- take-w6 accent probes 4 7 19
python woodland/wang_tools/wang-probes.py take-w6 1.143
node woodland/wang_tools/wang-check.cjs check --ambient --hd
$env:FILM_THREADS = '9'
$env:TAKE_SAMPLES = '14'
$env:TAKE_WIDTH = '820'
& $blender --background --factory-startup --threads 9 --python-exit-code 1 --python woodland/wang_tools/wang-film-check.py -- take-native --check-flow crimson lantern atriumWater globe globe.59 bend overview
```

Use `--actual` on the browser test command in place of `--ambient` to inspect the integrated site. Camera IDs can follow the options to test a subset. A geometric change also requires the project's usual room-contact refresh. The isolated GLB test contains the building, lights, water geometry and landscaping on the approach. The site supplies terrain, the two taller entrance plantings, characters and the other pools’ animated water reflections. A detached exterior render has no surrounding terrain.

In the isolated desktop import, Blender validated 466,815 triangles across 97 meshes, all 48 images packed, twelve sculpted heads, no nonfinite coordinates and no zero-area polygons. The four pool surfaces face upward at −8.771, −9.538, −9.155 and −7.320 m. These are local scene heights. The entrance pool is under the red interior bridge.


The campus browser test rendered 121 views of this local revision, including the approach, threshold and courtyard. Seventeen public-route sweeps sampled 8,832 points in both directions across door centres, shoulders and stairways. No collision or unexpected step was detected. All five interior camera locations passed. The junction between the red-banded forecourt and east–west sidewalk was checked at 875 rays. The paving follows the ground to within 12 mm, with no missing intersections or terrain breakthrough at those samples. The isolated room-contact check matched all 38 mesh batches, 252,544 vertices and two floor masks. Later changes to the larger campus require fresh testing.

## South crossing, north water garden and native film

A supplementary bridge survey fires vertical rays at the actual triangles every 5 mm along thirteen longitudinal lines over the indoor approach. At the open door it only tests inside the swung leaves. Of 21,389 tests on the old mesh, 81 missed the support and 1,073 reported the exposed tops of two wall returns. The current survey found support throughout, with no high returns. Maximum positive offset is 28.8 mm at the stainless threshold and maximum negative offset is 1.2 mm at the bridge wearing course. The physical joint has a metal cover, ribbed mat, gasketed glass panels, feet and fasteners. All clearances describe the reconstruction.

The glazed north elevation looks onto the water garden shown on page 12 of the [Wang Center guide](https://www.aa2sbu.org/aaezine/Wang/WangCenter2007GuideUpdate2012.pdf#page=12). The stepped plan of the parapet follows the site outline. The [New York State ITS orthophoto service](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer) and the 2024 point returns place the bridge on the eastern side of the garden. Eight local image landmarks follow three staggered pairs of right-angle bends down that side. The surface of the raised bridge clusters near −5.35 m. The terrace has a lower landing near −6.93 m. Its left-hand run of planters, the entrance towards the trellis and the bank outlines were set from those landmarks. The water level of −7.32 m is estimated from the edge returns. Bamboo screens, floating pads, flowers and the winding vermilion bridge refer to the historical photograph. Their counts, species, positions, heights, supported planters, landing steps and mild paving slopes are visual interpretations. The gallery has a view of this garden. Its north glazing stays closed. The material atlas is generated by the source, with no external tree or photograph embedded.

Run the Blender 4.5 pass after base water, room lights, material restoration and thin glazing. Use the following Python in the same Blender session.

```python
from woodland.wang_film import apply
print(apply(scene))
```

This local pass changes the four water bells and their own pool inside the Skylight Gallery. The three other basins retain the site water treatment. It removes only the wide splash strips at the wet footprints of those four films. The 832 ballistic droplets share a mesh with a 24-frame cycle. A 184-by-41 vertex grid per bell follows a spreading sheet with a gravitational drop. Two travelling components use native shape keys. Procedural contact foam, ridges, interference waves and small ripples vary with frame at 24 fps. The motion is an animation, not a measured hydraulic simulation. The daylight, warm wall reflections, glazing and screen finishes were checked against the [Skylight Gallery photographs](https://www.stonybrook.edu/commcms/conference-event-services/spaces/venues/wang-center-skylight-gallery.php). Calling the pass twice retains the original object, mesh, light, polygon and material counts. It never opens or saves a campus project. In the staging import, a check at 12 different animation frames through frame 1,441 verified 24 evaluated film and droplet meshes for positive face areas, finite positions, skirt immersion and orientation. At 486 × 410, a continuous 24-frame test of the moving camera using ten samples per frame showed a maximum frame-to-frame change of 0.505 in mean intensity on a 0 to 255 scale. This is a local test, and the final camera, environment, sampling and grade affect the appearance.

The isolated film check uses the production camera curves in `picture/blocking.py`, the late-afternoon sky in `blender_detail.py` and the room light rig. It also supplies five stationary checks at the garden glazing, stair and outdoor deck. To inspect every step of a candidate animation, supply frame-specific shot labels such as `globe.0 globe.1 globe.2`. The test omits the surrounding campus, visitors, the wider water animations and some finish layers. The four local galleries can therefore differ in indirect light and distant reflections from the assembled campus file.
