# Riding the West Campus loops

[Open the stop picker](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=en&v=loop2#bus) · [中文选站](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=zh&v=loop2#bus) · [Location albums](community.md)

Pick the route, select a number or a stop name and choose **Go to stop**. The picker opens the existing HD scene. Wait on the platform and choose **Board** when the front door is open. Walking up to a stop also works. Choose **Call bus** to start the simulation at this stop.

| Route | Length in the model | Stops in travel order |
| --- | ---: | --- |
| I · Inner Loop | 2.56 km | SAC, Lot 13, Roosevelt West, Greeley, West E, West G, West C, Nobel, SAC |
| O · Outer Loop | 7.54 km | SAC, Kelly, Gym Road East, North P Lot · 5B, LIRR, M&H Quad, East Side Dining, Administration, Life Science West, Roth / Tabler East, Tabler Steps East, Roosevelt East, Greeley, West E, West G, West C, Nobel, SAC |

The numbers on the route diagram refer to each route’s stop order. The two SAC bays share the SAC photo album. The two routes share the platforms from Greeley through Nobel. The model has 20 physical boarding areas.

## Controls

* **Get off at** opens the list for the current route and pauses the ride. Pick a stop for automatic disembarkation after the doors open. Change your choice in the same menu.
* **V** cycles through front, window and chase views. Drag to look around, double-tap to reset. Pinch or use the wheel to zoom.
* **F** requests the next stop, cancels a request or steps off at an open door.
* **N** skips to the final approach to your selected stop or the next stop. The bus slows down before opening its doors.
* The speed control cycles through 1×, 2× and 4×. Door times stay the same for all three. A dialog or a hidden tab pauses the simulation.

The simulation has one active bus per visit. Boarding, dwell time, acceleration, corner speed, exact kerb positions, shelter design and vehicle appearance are artistic choices. For actual travel, use the [SBU Transit service calendar](https://www.stonybrook.edu/mobility-and-parking/transportation/sbu-transit-shuttles/shuttle-maps.html) and [live vehicle information](https://www.stonybrook.edu/mobility-and-parking/transportation/sbu-transit-shuttles/shuttles.html).

## Survey and modelling notes

The teaching-week reference is the [ETA Transit Systems GTFS feed](https://www.transit.land/feeds/f-stony~brook~university~ny~us) for Stony Brook, version 115, service 245. It applies to weekdays from 14 October through 18 December 2026, subject to calendar exceptions. The reference snapshot contains 105 inner and 67 outer trips for these route and service IDs. [Latest published feed](https://s3.amazonaws.com/etatransit.gtfs/stonybrook.etaspot.net/gtfs.zip) may contain later changes.

SAC has a single GTFS stop ID. We used the platform members of the OpenStreetMap relations for the [Inner Loop](https://www.openstreetmap.org/relation/9968097) and [Outer Loop](https://www.openstreetmap.org/relation/9967855) to assign the [west bay](https://www.openstreetmap.org/node/2823945858) and [east bay](https://www.openstreetmap.org/node/2823945862). The model projects boarding pads onto the corresponding kerbs. Field photographs of both SAC signs, the 5B/LIRR aisle, East Side Dining and the Roosevelt stops would help refine exact locations. [New York State orthophotography](https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer) was used for visual checks.

The campus origin is 40.915° N, 73.123° W. X points east and Z south in metres. The build checks the orientation and connectivity of signed road segments. A forward unit vector (tx, tz) has passenger-side normal (−tz, tx). The front door is 3.96 m ahead of the bus origin. Its centre lines up with the boarding pad. Nearby points behind the coach or in the opposite lane do not activate the stop. The roadway, pull-outs and markings follow the triangles of the existing relief grid. Lamps and the LIRR parking sample are adjusted to keep the bus path clear.

Road geometry and platform data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Download the [centre paths and stops](../docs/tour/loops.json) and [compressed street mesh](../docs/tour/lanes.dat). The mesh contains little-endian unsigned vertex and index counts, signed integer triples (x centimetres, z centimetres, material) and unsigned triangle indices. All integers are 32 bits. Its reader is [shuttle-world.js](../docs/tour/shuttle-world.js).

## Reproduce and verify

The generated files are included for normal visits. Rebuilding requires the studio's matching campus*.osm extracts, campus.json survey and Python with numpy, scipy and Shapely 2.1. From the data directory, use the path to this script. The feed audit checks every trip in the reference service in stop sequence order. A changed feed requires a route review. Omit `--feed` for a geometry-only rebuild.

```sh
python /path/to/production/transit.py --feed /path/to/gtfs.zip --out /path/to/output
```

From the repository root, the first command checks both complete circuits at 7, 30 and 60 frames per second and 328 origin/destination pairs. The browser check uses the existing Playwright runner with Chrome or Edge. Set PHONE=1 for a touch viewport. It creates a temporary test card in a fresh browser profile, checks the five Trail albums and ISC and verifies three rides including a return to SAC.

```sh
node production/loop-motion-test.cjs
node production/shuttle-browser-test.cjs verify/shuttle
```
