# West Campus Suite · 漫步石溪

[Continuous listening edition](https://qianyiliu-lab.github.io/stony-brook-3d/credits.html?v=suite1#walk-music) · [中文选曲](https://qianyiliu-lab.github.io/stony-brook-3d/credits-zh.html?v=suite1#walk-music) · [Walk from Roth Pond](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=en&v=suite1#roth-pond)

The eight performances last 11:56.05 in total. The continuous edition runs 11:44.73 after overlapping the ends of phrases. Times below refer to the continuous recording. The walk varies the order.

| Cue | Piece | Standalone length |
| ---: | --- | ---: |
| 00:00 | [Through the Arch · 穿过拱门](../../../docs/tour/music/arch.mp3) | 91.89 s |
| 01:30 | [Sunlit Bricks · 阳光下的砖路](../../../docs/tour/music/bricks.mp3) | 88.23 s |
| 02:56 | [Under the Oaks · 橡树下的圆舞曲](../../../docs/tour/music/grove.mp3) | 90.75 s |
| 04:26 | [An Open Book · 读到这一页](../../../docs/tour/music/page.mp3) | 92.41 s |
| 05:57 | [Between Lectures · 下课以后](../../../docs/tour/music/plaza.mp3) | 90.61 s |
| 07:25 | [Ripples on Roth Pond · 罗斯池的涟漪](../../../docs/tour/music/pond.mp3) | 86.77 s |
| 08:51 | [Staller Recital · 斯托勒音乐厅](../../../docs/tour/music/concert.mp3) | 75.00 s |
| 10:04 | [Last Light on the Lawn · 草坪上的余晖](../../../docs/tour/music/dusk.mp3) | 100.39 s |

## Listening on campus

Tap the note in the panorama or on the lawn, or Music in the HD walk. Tap again to pause. Tap the title to skip, or hold the music control when the title is hidden. The HD walk embedded in the panorama uses the same media clock. Separate page loads start silent.

The player selects a first piece for the current location when available. A change of scenery can influence the next selection but will never interrupt a piece. Each round exhausts all eight before another starts. The player excludes the previous five across rounds and avoids repeating the same pair where possible. If a file fails, it tries other playable pieces. A run of three playback errors stops automatic retry. The browser stores only recent track IDs and the unplayed list under `sbu-west-campus-music-1`. If storage is blocked the selection still works for the open page.

Audio loads on demand. The walk requests a single MP3 (1.74–2.33 MB) and preloads the next near the end. It never requests the continuous edition. The individual tails run from 0.79 to 2.45 seconds. The player uses the original 70-second key animation only during the corresponding passage in Staller Recital. For browsers requiring a single user-activated media element the next piece reuses that element after the current one ends.

## Production

The seven new instrumental performances were created with AI assistance. Staller Recital reworks the original *Courts of Light II* theme and closes with a cadence from its 90-second version. Selected piano and harp replies use the existing CC0 sample collection from [VCSL](https://github.com/sgossner/VCSL) and [VSCO 2 CE](https://versilian-studios.com/vsco-community/). Recording and production credits include Sam Gossner, Simon Dalzell and Elan Hickler. The mixes share a room response, with separate edits, timbre, dynamics and stereo balance for each movement.

The delivered MP3s and the mixing and assembly scripts are in this repository. The unedited recording sessions and 24-bit masters are local production material. The tour runs directly from the checked-in MP3s. [Measurements](manifest.json) include duration, chapter positions, integrated loudness, loudness range, true peak and SHA-256 hashes for the distributed files.

To rebuild with the original session, use Python 3.10, NumPy, SciPy, Requests and FFmpeg with libmp3lame and ebur128. Set `FFMPEG` if needed. Set `COURTS_CACHE` to the [existing instrument cache](../act2/README.md) or run `python src/music/act2/fetch.py` to populate it. Put the seven 48 kHz stereo PCM takes in a private input directory as `arch.wav`, `bricks.wav`, `grove.wav`, `page.wav`, `plaza.wav`, `pond.wav` and `dusk.wav`. Copy the [original 70-second master](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/loop.wav) as `concert.wav` and the [90-second score](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/score.wav) as `cadence.wav`. Use an empty output directory.

```sh
python src/music/walk/mix.py ../session ../masters
python src/music/walk/album.py ../masters ../masters/West-Campus-Suite
node production/music-check.cjs ../walk-check
```

The scripts check decoded lengths and loudness. To publish a new mix, copy the eight MP3s to `docs/tour/music` and the continuous recording to `docs/tour/music/west-campus.mp3`. Update the measurements, check the timestamps on both credit pages, then run the browser check. The older film and the offline package have independent soundtracks.
