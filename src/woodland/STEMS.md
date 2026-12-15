# Near-field trees and contact with the site

The foreground camera can move from a high aerial view down to the first few centimetres above soil. This pass uses the height, crown axes, rotation and placement already in the survey. [Harriman Hall](https://commons.wikimedia.org/wiki/File:College_of_Business,_Stony_Brook_University.jpg) and [Earth and Space Sciences](https://commons.wikimedia.org/wiki/File:042713-ESS-StonyBrookU.jpg) provide context for trunk scale, branching and the shape of a cultivated bed. Those pictures remain outside the project assets.

## Geometry and limits

The original Poly Haven scans form the upper trunks. `woodland/root_flare.py` welds disconnected texture boundaries before mesh simplification and removes duplicate, reversed triangles. Each scan is cut where one continuous section remains just below the first fork. A fitted perimeter and a set of descending cross sections connect it to a closed lower end. The low, asymmetric ribs and their secondary roots are modelled estimates. They are designed to emerge gradually from a damp, uneven soil surface. The patch of unrelated soil from the original conifer scans is removed. The terrain model sets the floor under each specimen. Individual roots, exact species, soil boundaries and seasonal colouring are inferred.

Five stem profiles are shared. They use the same transform as the branches, write to the same depth pass and move with the same wind field. Near views use the scanned bark normals and three projections aligned with each trunk, with different offsets and stains per tree. The full Blender scene uses editable nodes to apply the same family of materials and an additional low soil bump. A cutout with a procedural, feathered boundary and variable rotation blends the soil into the surrounding ground. The cast grates have an enlarged central opening. Eight or fifteen autumn leaves per surveyed or supplementary root area use the project's existing leaf contours, a raised central rib and two inclined surfaces. The campus-wide lawn and leaf layers are separate.

## Sources and rights

All new scans come from Poly Haven and are offered under [CC0](https://polyhaven.com/license). The project retains SHA-256 and exact direct URLs in [sources.json](sources.json).

| Photographic material | Author | Use |
|---|---|---|
| [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel | Broad deciduous |
| [Tree Bark 03](https://polyhaven.com/a/tree_bark_03) | Rob Tuytel | Upright deciduous |
| [Trident Maple Bark](https://polyhaven.com/a/trident_maple_bark) | Charlotte Baglioni | Spreading deciduous |
| [Pine Bark](https://polyhaven.com/a/pine_bark) | Dimitrios Savva | Conifers A and B |
| [Forest Ground 06](https://polyhaven.com/a/forest_ground_06) | Charlotte Baglioni | Soil, twigs and organic matter |

The four bark sets each contain a 1K diffuse JPEG and a 1K OpenGL normal JPEG. The ground set contributes one 1K diffuse JPEG. Nine new inputs total 8,722,995 bytes. The total source-download record is 45 files and 873,270,985 bytes, including the three 1K normal maps for the scanned oak and maple leaves.

## Integration and verification

The web entry points remain `woodland/assets.js` and then `botany.js`. No new script tag, external texture load or camera pass is needed. The embedded resources add 1,156,325 bytes and the browser module adds 7,349 bytes, a total increase of 1,163,674 bytes before transport compression. The browser and GLB exporter share the same beds. The GLB uses tree proxies, so use the normal project importer and run `woodland.studio.apply(scene,ground)` to construct the detailed native trees.

Rebuild the assets in the order in [FILES.md](FILES.md). The preparation script imports `root_flare.py`. After any trunk shape change, regenerate `woodtips.npz` with `twigs.py` before packing the website so that the branch attachments remain valid. The supported startup path uses the provided prebuilt arrays directly. The Blender shader does not need external Python packages.

Run the following additional, optional diagnostics in the campus root with Node, Playwright, Chrome and Blender 4.5 LTS. All generated files stay under `woodland/proof/`. The first test renders 18 specimens from five positions. The neutral ground covers only the foreground test subject. Distant objects can be outside the test patch. The second exports only root beds from the current code into `well.glb`. The last checks the 44 trunk variants and renders their foreground portions under neutral Cycles lighting. It deliberately omits the canopy and buildings.

```powershell
$blender = '.\blender-4.5.17-windows-x64\blender.exe'
node woodland/base-roots.cjs root-test --actual --full
node woodland/well.cjs --actual
& $blender --background --factory-startup --threads 3 --python-exit-code 1 --python woodland/base-bpy.py -- root-test 0 2 3 4 7 9 12 14 40 42
```

The CPU checks covered 25,351 trees in the whole site, 390 consecutive camera poses and 498 proxy sites. All 748,072 unique browser tree triangles had positive area before instancing. The isolated exporter measured 47,506 soil, 2,880 grate and 26,844 fallen-leaf triangles, with zero degenerates. The separate native import confirmed positive areas in 44 trunk variants, with all test textures packed. Slope interpolation remains approximate on sharply changing terrain.


### Performance sample

The campus comparison held both versions in the same browser tab. At each of 75 poses, the renderer warmed both variants and then alternated them in both orders. Each version produced four measured frames per pose for 600 synchronous pixel reads in total at 1280 × 720. Forty-five views covered the original campus sweep. The other thirty included roots, forks and shore details. The number of draw calls stayed the same. Average visible scene triangles increased from 5,815,128 to 5,850,481. Mean frame times were 21.83 and 22.00 ms, medians 20.00 and 20.10 ms, and 95th percentiles 40.37 and 44.53 ms. The measurements include concurrent work on the same workstation and slight differences in visible scene layers. They are a local observation, not a real-time performance guarantee.

After the visual comparison, the soil radius at the eastern Harriman entry stem was reduced to 0.399 m to keep it inside the verge. The CPU mesh check confirmed that its southernmost soil vertex lies at building coordinate 24.9415 m, and that the counts and absence of zero-area triangles remain unchanged.

A Blender 4.5.17 LTS CPU validation on the final distributed tree meshes counted 14,376,116 unique inner faces and 1,371,992 unique outer faces. No zero-area or invalid faces were found in the 15,748,108 shared faces before instancing.
