# Sky over Melville · 云过石溪

The [finished score](../../../Release/audio/sky-over-melville.wav) lasts exactly 20 seconds. It uses a stereo 48 kHz, 24-bit PCM master. The [MP3](../../../docs/tour/clips/sky-over-melville.mp3) is for listening on the web. The film encoder reads the WAV directly.

| Time | Picture | Music |
| --- | --- | --- |
| 0–5 s | Clouds reflected in the library windows | The piano opens with A–D–F♯–E, the four notes heard in [Courts of Light II](../act2/piano.py). A low piano response leads to the water. |
| 5–10 s | A goose crosses Roth Pond | The cello takes the melody. Short harp phrases fall between the longer bowed notes. |
| 10–15 s | Sun over the library lawn | The upper strings climb as the bass moves below them. A G minor sixth chord colors the last glimpse of sunlight. |
| 15–20 s | Dusk and closing title | The opening phrase returns over a new bass line and comes to rest on D with an added ninth. |

The lead performance was generated with OpenAI Sound. The added piano part uses the VCSL Steinway B recordings. Harp and double bass use VSCO 2 CE. The [sample list](../act2/samples.json) and [credits](../act2/README.md) identify the CC0 recordings. The [mix report](master.json) records the specific notes used, the final WAV checksum, loudness, peak level and channel balance.

## Production

For the video exports, follow the [film instructions](../../../production/README.md#sky-over-melville). No sample download or music generation is required. To recreate a listening copy use `ffmpeg -n -i Release/audio/sky-over-melville.wav -codec:a libmp3lame -q:a 2 sky-over-melville.mp3` from the project root.

[mix.py](mix.py) documents the voicings, pedal changes, level automation, small-room reflections and master bus. It operates on the original unmastered performance, which stays in the local music session. To use it with that session, prepare the [instrument cache](../act2/README.md), set `COURTS_CACHE` to its parent folder containing `sources/`, set `FFMPEG` if necessary and run `python src/music/sky/mix.py performance.wav new-master.wav`. The input takes 960,000 stereo sample frames at 48 kHz, 16-bit PCM. Keep the finished master separate to avoid processing the accompaniment twice.

## 中文

《云过石溪》的钢琴开头沿用《光落庭间 II》的四音主题。镜头到达罗斯池塘时，大提琴接过旋律。日落前，竖琴接住高处的弦乐，片尾由钢琴收束。三版短片共用同一份配乐。完整母带含 960,000 个立体声采样帧，与 24 帧每秒的 480 帧画面等长。
