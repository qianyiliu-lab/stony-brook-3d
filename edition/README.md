# Bilingual edition · v2.1

`build.py` takes a folder containing the complete original `Release/site` and writes the translated copy into `English/site` in that same folder. It also writes a ZIP and generates the public Pages bundle in this checkout’s docs directory. The online loader verifies each compressed chunk before execution and retries interrupted transfers. A cached copy of the previous last chunk can keep older pages working between deployments.

From the repository root after restoring v2.0, use `python edition/build.py Restored`. For just the offline build, append `--offline`. Python 3.10+ is sufficient. The browser smoke test runs with `node edition/test-language.cjs live` using Playwright and Chrome. Screenshots are saved in English. To test an unpacked offline build instead, run the test without the live argument from the folder containing English/site.

The English credits are based on the original Chinese source list. Language selection uses the URL parameter first, then a locally saved preference, then English. The visitor can switch during loading or while exploring. No new page load is needed.

## Film

English title cards are stored under `src/picture/titles-en` and can be regenerated with `node picture/titles-en.cjs` from the production directory. For finishing, use `python picture/english.py` with the original color pipeline, local fonts, FFmpeg, ModernGL, both camera conform folders, original FFconcat lists and the stereo masters present. The 39 intermediate ProRes shots per format are local production materials, excluded from the distribution. The final two MP4s and covers are in [v2.1](https://github.com/qianyiliu-lab/stony-brook-3d/releases/tag/v2.1.0). The original Chinese editions and the modeling files remain in [v2.0](https://github.com/qianyiliu-lab/stony-brook-3d/releases/tag/v2.0.0).

## 中文

双语版从原始中文漫游生成独立副本。语言可在载入时或游览中切换，保留机位、行走状态和打卡进度。英文影片沿用原有 39 个镜头和音乐，从无字幕中间片重新合成。原版中文影片与工程仍在 v2.0。
