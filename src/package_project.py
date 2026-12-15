"""Build independent deliveries from the local project.

python package_project.py --preflight site base native showcase source hash
Omit --preflight to write. Use any subset. Run hash only after external writers
(including the film encoder) have stopped. Never purge user or legacy files.
"""
import argparse
from contextlib import contextmanager
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
from urllib.parse import unquote, urlsplit
import zipfile

ROOT = Path(__file__).resolve().parent
RELEASE = Path("Release")
OPS = ("site", "base", "native", "showcase", "source", "hash")
MODEL = ("StonyBrook.glb", "model-audit.json", "THREE-LICENSE.txt")
CHECKS = ("blender_proofs/verified.json", "blender_proofs/rig_validation.json",
          "blender_proofs/assets/sources.json", "proof/live-timing.json")
SHOWCASE = Path("showcase")
SHOW_FILES = ("index.html", "README.md", "发布文案.txt")
SHOW_EXT = set(".jpg .jpeg .webp .png .avif .gif .svg .html .css .js .json .md".split())
LAUNCH = r'''@echo off
setlocal
set "app=%~dp0..\blender-4.5.17-windows-x64\blender.exe"
if exist "%app%" (
  start "" "%app%" "%~dp0model\StonyBrook.blend"
) else (
  start "" "%~dp0model\StonyBrook.blend"
)
'''


def checked(file):
    p = Path(file)
    if p.is_absolute() or ".." in p.parts or not p.resolve().is_relative_to(ROOT):
        raise ValueError(f"Outside project: {p}")
    if not p.is_file():
        raise FileNotFoundError(p)
    return p


def inspect(label, paths):
    paths = sorted({checked(p) for p in paths})
    size = sum(p.stat().st_size for p in paths)
    print(f"{label}: {len(paths)} files, {size:,} bytes", flush=True)
    return paths


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if value and name in ("src", "href", "poster"):
                self.refs.append((value, tag == "a" and name == "href"))
        if tag == "script" and dict(attrs).get("type", "").lower() == "module":
            raise ValueError("Use classic scripts for file:// delivery")


def website():
    # JavaScript creates the audio element on demand. Credits link to the
    # license and campus data. Embedded JS image atlases need no loose photos.
    todo = list(map(Path, ("index.html", "credits.html", "score.mp3",
                           "THREE-LICENSE.txt", "campus.json")))
    have = set()
    while todo:
        p = checked(todo.pop())
        if p in have:
            continue
        if p.stat().st_size == 0:
            raise ValueError(f"Empty web asset: {p}")
        have.add(p)
        if p.suffix.lower() not in (".html", ".css"):
            continue
        txt = p.read_text(encoding="utf-8-sig")
        links = Links()
        if p.suffix.lower() == ".html":
            links.feed(txt)
            links.close()
        for ref in re.findall(r"""url\(\s*['"]?([^'")\s]+)""", txt, re.I):
            links.refs.append((ref, False))
        for url, navigation in links.refs:
            url = url.strip()
            if url.startswith(("#", "data:")):
                continue
            parts = urlsplit(url)
            if navigation and parts.scheme in ("https", "http", "mailto", "tel"):
                continue
            name = unquote(parts.path)
            if parts.scheme or parts.netloc or name.startswith(("/", "\\")) or ":" in name:
                raise ValueError(f"Non-portable asset in {p}: {url[:120]}")
            if name:
                todo.append(Path(os.path.normpath(p.parent / name)))
    return inspect("site", have)


def portraits():
    lab = Path("cast/portrait_lab")
    html = checked(lab / "review.html")
    text = html.read_text(encoding="utf-8-sig")
    match = re.search(r"\bconst\s+shots\s*=\s*", text)
    if not match:
        raise ValueError(f"Cannot read comparison list in {html}")
    shots, _ = json.JSONDecoder().raw_decode(text[match.end():])
    pairs = {f"{key}-{light}.png" for key, light, *_ in shots}
    if not pairs:
        raise ValueError(f"Empty comparison page: {html}")
    files = {html}
    for tag in sorted(pairs):
        for prefix in ("source-", "cycles-"):
            png = checked(lab / "cache" / (prefix + tag))
            with png.open("rb") as fp:
                if fp.read(8) != b"\x89PNG\r\n\x1a\n":
                    raise ValueError(f"Invalid portrait image: {png}")
            files.add(png)
    print(f"portrait review: {len(pairs)} complete pairs")
    return files


# Non-recursive source directories. Never sweep caches, downloaded references,
# Blender installations, temporary captures, or previous scene candidates.
CODE_DIRS = """
arena arena/analysis canopy cast cast/tools cast/look cast/look/contacts cast/portrait_lab
contextual east frontage interiors interiors/radiance lagoon lidar lookdev music
music/act2 patina picture relief spire surfaces woodland woodland/wang_tools
""".split()
CODE_EXT = set(".py .js .cjs .mjs .md .json .csv .vert .frag .glsl .ps1 .npz".split())
EXCLUDE = {
    "canopy/candidate.js", "cast/sac-dev.js",
    "cast/motion-dev.py", "relief/proof_ground.npz",
}
# These image directories contain material maps, not campus reference photos.
DATA = """
*.py *.cjs *.md campus*.osm wang.npy model-audit.json
film.js direction.js GLTFExporter.js TextureUtils.js
Release/film/*.srt
lookdev/*.hdr lookdev/*-Diffuse.jpg lookdev/*-nor_gl.jpg lookdev/*-Rough.jpg
lookdev/*-web.jpg surfaces/source/*.jpg
blender_proofs/assets/*.jpg blender_proofs/assets/*.hdr
blender_proofs/assets/*.gltf blender_proofs/assets/*.bin proof/live_timing.py
music/*.wav music/act2/*.wav music/act2/*.mp3
lidar/returns.bin relief/turf.bin picture/grades/AgX.*
frontage/parking/*.npz frontage/parking/*.json frontage/north/*_catalog.json
canopy/lamina.png canopy/sprigs.png woodland/art/*.npz woodland/art/season.json
woodland/art/*.png woodland/art/*.jpg patina/membranes/*.jpg patina/scans/*.json
patina/scans/*.jpg patina/scans/*.png patina/scans/*.hdr
cast/atlas.webp cast/fitting.html cast/sac-fitting.html cast/look/fitting.html
cast/look/input/*.png cast/portrait_lab/cache/review.json
cast/portrait_lab/cache/verify.json cast/portrait_lab/cache/coverage*.json
cast/portrait_lab/cache/image-checks.json cast/portrait_lab/cache/frame-range.json
picture/titles/landscape/*.png picture/titles/landscape/timing.json
picture/titles/portrait/*.png picture/titles/portrait/timing.json
picture/mix/wide/film.frames.json picture/mix/tall/film.frames.json
showcase/PROCESS.md
""".split()


def gallery_files():
    return sorted(p for p in (SHOWCASE / "gallery").rglob("*")
                  if p.is_file() and p.suffix.lower() in SHOW_EXT)


def sources(web):
    paths = set(web) | portraits()
    for dirname in CODE_DIRS:
        d = Path(dirname)
        for p in d.iterdir():
            if not p.is_file() or p.suffix.lower() not in CODE_EXT:
                continue
            if p.as_posix() in EXCLUDE:
                continue
            if dirname == "arena/analysis" and p.suffix == ".js" and not re.match(r"^\d\d-", p.name):
                continue
            paths.add(p)
    for pattern in DATA:
        paths.update(p for p in Path().glob(pattern) if p.is_file())
    paths.update(Path(n) for n in CHECKS)
    for n in SHOW_FILES:
        if (SHOWCASE / n).is_file():
            paths.add(SHOWCASE / n)
        else:
            print("showcase input not yet available:", SHOWCASE / n)
    paths.update(gallery_files())
    for folder in ("wide", "tall"):
        p = Path("picture/mix") / folder / "film.frames.json"
        if p not in paths:
            print("optional edit manifest not yet available:", p)
    print("showcase source files:", sum(p.parts[0] == "showcase" for p in paths))
    for p in sorted(paths):
        if p.suffix in (".cjs", ".py", ".md", ".json") and p.stat().st_size < 5000000:
            if re.search(r"[A-Za-z]:[\\/]+Users[\\/]+", p.read_text(encoding="utf8", errors="replace")):
                print("local path", p)
    return inspect("source", paths)



def transfer_plan(cmd, skip_model=False):
    rows = {}

    def put(src, out):
        out = RELEASE / out
        if out in rows:
            raise ValueError(f"Two sources for {out}")
        rows[out] = checked(src)

    if cmd == "native" or (cmd == "base" and not skip_model):
        for n in MODEL:
            put(n, Path("model") / n)
        audit = json.loads(Path("model-audit.json").read_text(encoding="utf-8-sig"))
        if audit.get("size_bytes") not in (None, Path("StonyBrook.glb").stat().st_size):
            raise ValueError("GLB size differs from model-audit.json; finish the export first")
    if cmd == "base":
        audio = Path("music/act2")
        for n in ("master.wav", "score.wav", "loop.wav", "loop.mp3", "README.md",
                  "timeline.json", "samples.json", "qa.json", "field.json", "cuts.csv"):
            put(audio / n, Path("audio") / n)
    elif cmd == "native":
        for n in ("StonyBrook.blend", "BLENDER.md", "lidar/README.md", *CHECKS):
            put(n, Path("model") / n)
    elif cmd == "showcase":
        src = SHOWCASE
        for n in SHOW_FILES:
            put(src / n, n)
        notes = src / "PROCESS.md"
        put(notes if notes.is_file() else "PROCESS.md", "PROCESS.md")
        gallery = gallery_files()
        if not gallery:
            raise FileNotFoundError("showcase/gallery has no publishable files")
        for p in gallery:
            put(p, p.relative_to(src))
    inspect(cmd, rows.values())
    return rows


@contextmanager
def output(destination):
    """Replace a single completed file. Keep a previous edition on failure."""
    destination = Path(destination)
    if not destination.resolve().is_relative_to(ROOT / RELEASE):
        raise ValueError(f"Outside Release: {destination}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(dir=destination.parent, prefix=".sbu-package-", suffix=".part")
    os.close(fd)
    temp = Path(name)
    try:
        yield temp
        os.replace(temp, destination)
    finally:
        temp.unlink(missing_ok=True)


def stamp(p):
    stat = p.stat()
    return stat.st_size, stat.st_mtime_ns


def copy(src, dst):
    before = stamp(src)
    with output(dst) as temp:
        shutil.copy2(src, temp)
        if before != stamp(src) or temp.stat().st_size != before[0]:
            raise RuntimeError(f"Source changed during copy; retry: {src}")


def compress(root, files, name):
    packed = {".jpg", ".jpeg", ".png", ".webp", ".mp3", ".avif", ".zip"}
    with output(RELEASE / name) as temp:
        with zipfile.ZipFile(temp, "w", allowZip64=True) as z:
            for p in files:
                src = root / p
                before = stamp(src)
                method = zipfile.ZIP_STORED if p.suffix.lower() in packed else zipfile.ZIP_DEFLATED
                z.write(src, p.as_posix(), compress_type=method, compresslevel=3)
                if before != stamp(src):
                    raise RuntimeError(f"Source changed while archiving; retry: {src}")
        with zipfile.ZipFile(temp) as z:
            if z.namelist() != [p.as_posix() for p in files]:
                raise ValueError(f"Manifest mismatch: {name}")
            bad = z.testzip()
            if bad is not None:
                raise ValueError(f"CRC failure: {name}: {bad}")
    print(f"{name}: {len(files)} entries, {(RELEASE / name).stat().st_size:,} bytes, CRC OK",
          flush=True)


def inventory():
    return {p: stamp(p) for p in sorted(RELEASE.rglob("*"))
            if p.is_file() and p != RELEASE / "SHA256SUMS.txt"
            and not p.match(".sbu-package-*.part")}


def checksums(preflight):
    items = inventory()
    inspect("hash (current Release)", items)
    if preflight:
        return
    if not items:
        raise ValueError("Empty Release")
    with output(RELEASE / "SHA256SUMS.txt") as temp:
        with temp.open("w", encoding="utf-8", newline="\n") as out:
            for p in items:
                h = hashlib.sha256()
                with p.open("rb") as fh:
                    for block in iter(lambda: fh.read(4 << 20), b""):
                        h.update(block)
                out.write(f"{h.hexdigest()}  {p.relative_to(RELEASE).as_posix()}\n")
        if items != inventory():
            raise RuntimeError("Release changed while hashing; stop writers and retry hash")
    print("checksums", len(items), flush=True)


def main():
    # Redirected Windows shells can use cp1252 even with UTF-8 paths.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="backslashreplace")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preflight", "--dry-run", action="store_true",
                        help="check manifests only, no writes, no compression, no hashing")
    parser.add_argument("targets", nargs="*", metavar="TARGET", help=", ".join(OPS))
    args = parser.parse_args()
    os.chdir(ROOT)
    if args.preflight and not args.targets:
        args.targets = list(OPS)
    if not args.targets or set(args.targets).difference(OPS):
        parser.error("specify one or more of: " + ", ".join(OPS))
    dry = args.preflight
    if dry:
        print("READ-ONLY PREFLIGHT")
    web = website() if {"site", "source"}.intersection(args.targets) else None
    plans = {op: transfer_plan(op, "native" in args.targets)
             for op in ("base", "native", "showcase") if op in args.targets}
    if "site" in args.targets and not dry:
        site = RELEASE / "site"
        for p in web:
            copy(p, site / p)
        compress(site, web, "SBU-Web.zip")
    if not dry:
        for op, rows in plans.items():
            for dst, src in rows.items():
                copy(src, dst)
            if op == "base":
                with output(RELEASE / "Open-Blender.cmd") as temp:
                    temp.write_text(LAUNCH, encoding="ascii")
            print("updated", op, flush=True)
    if "source" in args.targets:
        files = sources(web)
        if not dry:
            compress(Path("."), files, "SBU-Source.zip")
    if "hash" in args.targets:
        checksums(dry)
    if dry:
        print("Preflight passed. No files changed.")


if __name__ == "__main__":
    main()
