# HD walk delivery

A fresh walk requests 19 content-addressed blocks (119,030,925 bytes) instead of the reference stream's 23 (141,918,434 bytes). The difference is 22,887,509 bytes per cold visit. Scripts, cloud maps, reflection captures, the poster, interface and optional media are separate. Total transfer depends on the device and cache.

The reader keeps the two streams separate. It chooses whichever needs fewer bytes based on the current page's Cache Storage keys, hashes each block even on a hit, retries short or corrupted responses, then inflates the validated blocks in order. A missing recipe or changed reference manifest selects the original stream. Existing clients keep their original cached chunks. Use `&full` to explicitly select the reference. Offline rendering and model export use the original by default.

## What changes in transit

- Image and radiance files travel as raw bytes and get local blob URLs. Each source image keeps its encoded contents. The 13 student meshes use reversible delta coding and byte planes for vertex, skinning and index buffers. This also works for the waterbirds' floating point geometry because the transform operates on integer bit patterns.
- Scripts replaced by the online loader keep their indices but omit inactive source. The recipe omits 18 legacy texture slots. Six already have higher-resolution replacements. The remaining twelve belong to unused material variants. Revisit this list if you start binding new surfaces.
- The walking mini-map uses a losslessly saved copy of the original 440 × 362 canvas background. Both the ground material and the close-range path atlas retain their full resolution. The original 3072 × 3072 survey remains in the reference stream.
- Camera, sky, postprocessing, draw resolution, LOD thresholds, shadow settings and desktop/mobile lighting algorithms are shared across both routes.

## Entering from the sky

Direct links to `#clouds` start a small interactive panorama from the same seated eye while the first block loads. Its foreground uses the existing high-resolution faces. The viewer releases the panorama before the HD splash moves. A still covers the interval until the GPU signals that the first HD frame is ready. The same viewing direction, zoom, moving sky and library pair carry over. The other meadows remain random. A failed panorama, Data Saver mode, 2G or an embedded HD walk uses the regular splash. Append `&noPreview` before the fragment to measure the model on its own.

## Rebuild

Run the following commands at the repository root with Node 24.24.0. The checked-in reference archive is the only model input. Regenerating the inset and running browser tests also require Playwright and Chrome.

```sh
node production/walk-inset.cjs edition
node edition/pack-walk.cjs
```

The first command is only needed when the survey or crop changes. The second command verifies the source chunks and round-trips each packaged script, including the image bytes, before it emits the new manifest in `docs/tour/walk-pack.js` and blocks in `docs/chunks`. Set `CHECK_PACK=1` for a read-only check with the same compressor version. Hashes can vary across encoders. Keep the reference manifest and chunk files in place. When deploying a changed recipe, bump the walk-pack cache tag in both the loader source and the HD page.

## Browser checks

Choose an empty output directory outside the published site for each command. The tests use a temporary loopback server.

```sh
node production/walk-pair.cjs verify-pixels
node production/walk-cache.cjs verify-cache
node production/walk-transfer.cjs verify-transfer
node production/walk-arrival.cjs verify-arrival
```

The first command compares all 47 cameras at fixed animation time with a repeat of the reference render as a control. Set `ALL_LIGHTS=1` for 141 frames per run. It checks every displayed color channel plus the mini-map, and rejects black frames and WebGL errors. The second test intentionally interrupts two downloads, breaks one cached block, checks a warm revisit and tests missing or partial legacy caches. The third records actual HTTP payloads and time to enter the scene. Use `MBPS=32` and `RUNS=desktop,full-desktop,phone` for a controlled network test. The phone preset changes the viewport, device scale and touch input on the test computer. It does not simulate a phone GPU.

The last test drags the waiting view, checks the exact HD camera, verifies the cloud clock and checks 128 deer layouts. Set `MOBILE=1` for touch input, `LIGHT=dusk` for blue hour or `FAIL_ARRIVAL=1` to test the fallback on a local server.
