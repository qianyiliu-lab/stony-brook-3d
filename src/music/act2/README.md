# 光落庭间 II · Courts of Light II

**影片剪辑请把 [master.wav](master.wav) 的起点对齐第 0 帧。** 文件内已有完整音乐和环境声。若要自行配音效，可单独使用 [score.wav](score.wav)。两份母带各自做过动态处理，同时播放会造成叠音。

| 文件 | 用途 | 时长 | 综合响度 | 真峰值 |
| --- | --- | ---: | ---: | ---: |
| [master.wav](master.wav) | 影片混音，含音乐与声音设计 | 90.000 秒 | −14.65 LUFS | −2.12 dBTP |
| [score.wav](score.wav) | 纯音乐 | 90.000 秒 | −14.65 LUFS | −2.13 dBTP |
| [loop.wav](loop.wav) | 网页循环版母带，28 小节 | 70.000 秒 | −14.66 LUFS | −2.38 dBTP |
| [loop.mp3](loop.mp3) | 网页轻量版，128 kb/s，约 1.12 MB | 70.000 秒 | −14.7 LUFS | −2.2 dBTP |

三份 WAV 均为 48 kHz、24 位立体声 PCM。影片版含 4,320,000 个采样帧，网页母带含 3,360,000 个采样帧。若网页使用 Web Audio，可先完整解码，再设置 `loopStart = 0`、`loopEnd = 70` 和 `loop = true`。MP3 带 Xing 信息，已核对 FFmpeg 的解码长度。播放器若忽略编码器延迟和结尾填充，循环时可能出现短暂停顿。

建议片尾署名为「原创配乐《光落庭间 II》Courts of Light II · AI 辅助编曲与声音设计」。

## 音乐和画面

全曲以 D 大调为主，4/4 拍，96 BPM。每小节 2.5 秒，对应 24 fps 下的 60 帧。开头的 A–D–F♯–E 动机来自本项目首版，第二版重新写了钢琴左右手、管弦声部与节奏。钢琴以真实三角钢琴的三档触键录音为基础，分别控制指尖离键、踏板和琴弦余振。弦乐在长弓、拨弦与跳弓之间交替，单簧管、长笛和圆号轮流接过旋律。网页版本取消大鼓，收小配器，让最后一个 A 音跨越循环点，回到开头的 D 大调。

| 时间 | 画面与声音 |
| --- | --- |
| 0–5 秒 | 水珠先落，钢琴提出四音主题，风声和远鸟渐入 |
| 5–15 秒 | 航拍、扫描、地图和楼宇体块配合拨弦及左右移动的细碎摩擦声 |
| 15–25 秒 | 草阶测量后，节奏收住，单簧管、风声和一次轻翻书页突出草地读者 |
| 25–35 秒 | 立面转成砖石和玻璃，弦乐换跳弓，长廊出现几步轻微回声 |
| 35–40 秒 | 竖琴逐级上行，远近两次翻页呼应弧梯和阅览室 |
| 40–45 秒 | 模拟渲染收敛的颗粒逐渐散去，剧场弦乐停弓，留下短暂的混响 |
| 45–50 秒 | 30 次钢琴触键从中央 C 附近展开，画面为演出前的空厅 |
| 50–60 秒 | 王中心水景由竖琴衔接，弦乐和圆号带出行政楼与 SAC |
| 60–70 秒 | 跌水转为池面微波，以大调下属和弦转小调，木管回应水鸟 |
| 70–80 秒 | 跟拍水鸟时弦乐重新提速，球场和校园全景进入合奏高潮 |
| 80–90 秒 | 夕阳转入蓝调，挂留音回到主和弦，末尾保留自然衰减 |

[逐小节剪辑表](cuts.csv) 的画面首帧从 0 开始，末帧包含在内。[钢琴按键表](piano_cues.json) 的 `solo` 收录特写段，`all_keys` 收录全曲 338 次按键。每个音符列出实际秒数、左右手、科学音高、MIDI 音号以及从 0 和从 1 起算的帧号。离键后踏板仍可延长余音。

## 声音来源与许可

旋律和编曲由本项目创作。录音素材只用于重演单个乐器音色与构建环境，未引用第三方歌曲或配乐片段。**环境声是为画面剪辑的拟音与异地录音。请勿将其标作石溪大学现场收音。** 校园中的脚步、空气掠过镜头、扫描颗粒、渲染降噪和部分水滴由程序合成。

以下素材在来源页均列为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.zh-hans)。发布者允许复制、改编及商业使用。下列信息保留了录音者、版本与来源，方便复核。原始录音留在制作缓存中，交付目录仅包含作品、脚本、剪辑表和清单。

| 来源 | 采用的录音 |
| --- | --- |
| Versilian Studios · [VCSL 版本与许可](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e) | Steinway B 三角钢琴延音与离键、Knight 踏板、框鼓、大鼓、沙锤、吊镲，共 74 个文件 |
| Sam Gossner、Simon Dalzell 录音，Elan Hickler / Soundemote 剪裁 · [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) · [官方许可说明](https://versilian-studios.com/vsco-community/) | 独奏与分部弦乐、低音提琴、竖琴、单簧管、长笛和圆号，共 115 个文件 |
| Thimras · [Park ambiences](https://opengameart.org/content/park-ambiences) | 澳大利亚阿德莱德公园的风、鸟和小河跌水声，选取没有可辨对话的片段 |
| Voltiment555 · [Book Flip Sounds](https://opengameart.org/content/book-flip-sounds) | 书页录音 10、11、13，剪辑、变速、滤波并添加空间反射 |
| rubberduck · [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | 水流 03 与水花 02、03、11、12，局部混入池水和喷泉 |

[samples.json](samples.json) 保存 189 条乐器录音的原始路径、版本对象校验值、演奏法、音高、力度和起音测量。[field.json](field.json) 列出四个环境录音文件或压缩包的来源及 SHA-256。原始素材合计约 544 MB。

## 复现与调整

本次制作使用 Python 3.10.19、NumPy 1.26.4、SciPy 1.15.2、Requests 2.34.2 和 FFmpeg 9.0.2。脚本优先读取环境变量 `FFMPEG`，其次检查系统命令和项目的 `.tools/imageio_ffmpeg/binaries`。FFmpeg 需支持 Vorbis 解码、libmp3lame、AAC 和 ebur128。

从项目根目录运行。核验已有成品无需下载录音。

```powershell
python music/act2/render.py --verify
```

重新制作时，第一条命令从公开来源下载并核验清单中的素材。第二条命令离线渲染到另一个目录。省略 `--out` 会在脚本所在目录重建成品。

```powershell
python music/act2/fetch.py
python music/act2/render.py --out tmp/act2/rebuilt
```

- 缓存默认为项目下的 `tmp/act2`，可通过 `COURTS_CACHE` 更改。原始录音、分轨和转码测试文件都放在缓存中。
- 调整剪辑时，在 [timeline.json](timeline.json) 修改 `bar_seconds` 的 37 个边界值，保持首项为 0、时间严格递增。重新执行完整渲染，音符与画面共用同一时间表。
- 如果只需移动某段拟音，在 `fx_offsets_frames` 中设置从 0 起算的五秒段落与帧差。例如 `{"7": 3}` 使阅览室这一组声音晚 3 帧。第一次完整渲染后，使用 `python music/act2/render.py --remix --out tmp/act2/revision` 即可复用分轨。
- [piano.py](piano.py)、[ensemble.py](ensemble.py)、[rhythm.py](rhythm.py) 保存音符和力度。[studio.py](studio.py) 负责采样演奏，[stage.py](stage.py) 控制声部平衡与厅堂混响，[foley.py](foley.py) 编排环境，[mastering.py](mastering.py) 负责响度、限制器和量化。

## 复核

[qa.json](qa.json) 记录每五秒响度、4 倍过采样真峰值、FFmpeg 独立测量、声道关系、校验值和编解码测试。影片混音的响度范围为 5.5 LU。转为 256 kb/s AAC 后解码得到 90.000 秒，测得 −14.7 LUFS 和 −2.1 dBTP。单声道折叠试听保留了高音钢琴与弦乐旋律。已复听独奏前后的空间变化、书页和水声的近远关系及两个网页文件的循环接缝。同一制作环境下，在另一个目录完整重建后，四份音频和两份剪辑表均与交付文件逐字节相同。
