# West Campus Suite · 漫步石溪

[Continuous listening edition](https://qianyiliu-lab.github.io/stony-brook-3d/credits.html?v=hall1#walk-music) · [中文选曲](https://qianyiliu-lab.github.io/stony-brook-3d/credits-zh.html?v=hall1#walk-music) · [Walk from Roth Pond](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=en&v=hall1#roth-pond)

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

Music is on by default after the first view is ready. When autoplay needs permission, a tap in the view or a movement key starts playback. Tap the note or Music to mute or resume. Tap the title to skip, or hold the music control when the title is hidden. The panorama and its embedded HD walk share one player and clock.

The player selects a first piece for the current location when available. Each round plays all eight pieces. It excludes the previous five across rounds and varies the order when possible. A failed request tries another playable piece, up to three consecutive errors. Local storage holds recent track IDs and the unplayed list under `sbu-west-campus-music-1` and a mute preference under `sbu-walk-muted`. With storage disabled both work for the current page.

The first request is one MP3 (1.74–2.33 MB). The next is preloaded near the end. A muted visit does not fetch audio. The continuous edition is only available on the listening pages. The individual transitions last 0.79 to 2.45 seconds. Browsers that require one activated media element reuse it between pieces.

### At the Grand · 舞台上的独奏

Entering [the Main Stage](https://qianyiliu-lab.github.io/stony-brook-3d/hd.html?walk=1&lang=en&v=hall1#concert-grand) starts a separate [90-second solo](../../../docs/tour/music/recital.mp3) once per visit. The solo is outside the eight-piece shuffle. The HD walk tests the actual auditorium boundary, so changing seats or stepping onto the stage keeps the same performance. A guest who muted the walk can unmute in the room to begin the solo.

The interrupted piece fades and pauses in the second media element. It can resume on exit or after the solo. A nearly finished piece, the related suite arrangement or a browser that requires a single media element advances to another track instead. The solo follows all 338 key attacks and releases from the film. The shorter suite arrangement keeps the original 70-second animation.

## Production

The seven new instrumental performances were created with AI assistance. Staller Recital reworks the original *Courts of Light II* theme and closes with a cadence from its 90-second version. Selected piano and harp replies use the existing CC0 sample collection from [VCSL](https://github.com/sgossner/VCSL) and [VSCO 2 CE](https://versilian-studios.com/vsco-community/). Recording and production credits include Sam Gossner, Simon Dalzell and Elan Hickler. The mixes share a room response, with separate edits, timbre, dynamics and stereo balance for each movement.

The delivered MP3s and the mixing and assembly scripts are in this repository. The unedited recording sessions and 24-bit masters are local production material. The tour runs directly from the checked-in MP3s. [Measurements](manifest.json) include duration, chapter positions, integrated loudness, loudness range, true peak and SHA-256 hashes for the distributed files.

To rebuild with the original session, use Python 3.10, NumPy, SciPy, Requests and FFmpeg with libmp3lame and ebur128. Set `FFMPEG` if needed. Set `COURTS_CACHE` to the [existing instrument cache](../act2/README.md) or run `python src/music/act2/fetch.py` to populate it. Put the seven 48 kHz stereo PCM takes in a private input directory as `arch.wav`, `bricks.wav`, `grove.wav`, `page.wav`, `plaza.wav`, `pond.wav` and `dusk.wav`. Copy the [original 70-second master](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/loop.wav) as `concert.wav` and the [90-second score](https://github.com/qianyiliu-lab/stony-brook-3d/releases/download/v2.0.0/score.wav) as `cadence.wav`. Use an empty output directory.

```sh
python src/music/walk/mix.py ../session ../masters
python src/music/walk/album.py ../masters ../masters/West-Campus-Suite
node production/music-check.cjs ../walk-check
```

The scripts check decoded lengths and loudness. To publish a new mix, copy the eight MP3s to `docs/tour/music` and the continuous recording to `docs/tour/music/west-campus.mp3`. Update the measurements, check the timestamps on both credit pages, then run the browser check. For the hall, render the film session with `python src/music/act2/render.py --out ../film-masters` first. The piano and mechanics stems must be available under `COURTS_CACHE/film`. Run `python src/music/walk/recital.py ../solo` and copy `recital.js` to `docs/tour` and `recital.mp3` to `docs/tour/music`. The film and offline package retain their own soundtracks.
