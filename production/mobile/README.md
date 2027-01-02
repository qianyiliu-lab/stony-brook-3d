# Mobile HD walk

The landing page and the full-page HD entry detect phones independently. A touch device reporting a Mac desktop browser must also take this path. Existing links and QR codes keep their query strings and fragments. In particular, `v=album5` in a published URL does not pin the renderer. The entry script, mobile support modules and inventory have their own version in the HTML and loader. Bump these internal versions together when deploying changes.

## Architecture

On a phone the HD view replaces the landing document. A reload can resume the selected place directly. The phone loader runs before the large desktop archives, including when a desktop cache is present. The first visible area is loaded before revealing the view. Subsequent areas stream by camera position and field of view. Opaque depth passes ignore old colour textures. Leaving a district releases its GL resources and the district's CPU buffer. An interruption marker is scoped to the tab and location. On the first interrupted launch the next run requests fewer simultaneous assets. Two consecutive interruptions stop at a retry screen with a panorama exit.

The mobile mesh pool is limited to 46 MiB and its high-detail material pool to 34 MiB in the normal mode. Those numbers exclude the shared terrain, trees, actors, water, lighting and browser overhead. They are not a total process budget. Camera resolution does not depend on the recovery marker.

The mobile packages retain the desktop data's provenance and licensing. See the project's asset credits. Keep all intermediate captures outside the published site.

## Rebuild from the current desktop edition

Run from the repository root. Use Node 24, Playwright 1.62.1, Sharp 0.35.5, a local Chrome installation and the matching Playwright WebKit build for verification. The build reads the desktop script boundaries and source-specific definitions. If the desktop archive changes, review those boundaries and recheck each interior. Use an empty output folder in a separate checkout when generating a replacement inventory. Keep prior published hashes available for as long as clients may still be using their old catalogue.

```powershell
$work = Join-Path $env:TEMP 'campus-walk-build'
foreach ($step in 'capture','navigation','geometry','textures','garden','cast','birds','auxiliary','build') {
    node "production/mobile/$step.cjs" $work
    if ($LASTEXITCODE -ne 0) { throw $step }
}
node production/mobile/audit.cjs $work
```

The audit walks the inventory and nested package headers, verifies the hash prefixes, declared lengths and room references, and reports unreferenced generated files. It does not remove assets.

## Verify

```powershell
$qa = Join-Path $env:TEMP 'campus-walk-test'
foreach ($engine in 'webkit','chrome') {
    $env:ENGINE = $engine
    foreach ($test in 'arrivals','shared','recovery','exercise') {
        node "production/mobile/$test.cjs" "$qa/$engine/$test"
        if ($LASTEXITCODE -ne 0) { throw "$engine $test" }
    }
}
```

`shared.cjs` opens the original post, film, campus and shuttle URLs, including the actual query and fragment on the printed codes. It checks the destination and rejects desktop archive requests, a crash, a hidden iframe launch and extra navigations. `arrivals.cjs` starts each cold load in a fresh profile. `recovery.cjs` is local only and simulates damaged downloads, an interrupted room and interrupted launches. `exercise.cjs` checks touch navigation, rotation, the library and ISC, transit, seating, birds, deer, venue, graphics recovery and reloading. Set `CYCLES` to a positive number for repeated trips.

For read-only deployment checks append the public HTTPS base URL ending in `/` to the command for shared, exercise or arrivals. Tests save results under the supplied QA folder. Test profiles exercise routing and rendering in desktop engines. Validate memory pressure and real in-app transitions on a physical iPhone whenever available.
