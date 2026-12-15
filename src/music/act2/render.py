"""Render the 90 s theatrical mix, 90 s music only and 70 s circular web edition.

Run fetch.py once to obtain the CC0 sources. This script never uses the network.
"""
import argparse
from dataclasses import asdict
import hashlib
import json
from pathlib import Path
import platform
import subprocess
import numpy as np
import scipy
from session import HERE, TEMP, T, FPS, SR, CLOCK, LOOP_S
from fetch import MANIFEST, FIELD, cache_notes, cache_field, REPOS
from audio import digest, ffmpeg, read_pcm
from studio import Studio, arrange, web_score
from stage import mix
from foley import Foley
from cues import keys
from mastering import publish, publish_mp3, video_codec_check, loudness, run_ebu


def fingerprint():
    items=['audio.py','session.py','studio.py','piano.py','ensemble.py','rhythm.py','samples.json']
    data={k:digest(HERE/k) for k in items}
    data['clock']=CLOCK['bar_seconds']
    return hashlib.sha256(json.dumps(data,sort_keys=True).encode('utf8')).hexdigest()


def verify(directory):
    expected=json.loads((directory/'qa.json').read_text(encoding="utf8"))
    for key in ("master.wav","score.wav","loop.wav","loop.mp3"):
        file=directory/key
        assert digest(file)==expected['outputs'][key]['sha256'],key
        meter=run_ebu(file)
        print(key,"matches SHA-256",meter,flush=True)
        assert -15<=meter["LUFS_I"]<=-14 and meter['dBTP']<=-1.5
        if file.suffix=='.wav':
            assert len(read_pcm(file))==expected['outputs'][key]['sample_frames']
    for filename in ('piano_cues.json','cuts.csv'):
        assert digest(directory/filename)==expected["edit_data"][filename]


def render(directory,remix=False):
    sources=json.loads(MANIFEST.read_text(encoding="utf8"))
    fx_sources=json.loads(FIELD.read_text(encoding="utf8"))
    cache_field(offline=True)
    TEMP.mkdir(parents=True,exist_ok=True)
    directory.mkdir(parents=True,exist_ok=True)
    events=arrange()
    session_hash=fingerprint()
    marker=TEMP/'capture.sha256'
    if not remix:
        cache_notes(sources,offline=True)
        marker.write_text('in progress',encoding="ascii")
        studio=Studio()
        studio.capture(events)
        studio.capture(events,loop=True)
        print("Verified note assets used",len(studio.used),flush=True)
        marker.write_text(session_hash,encoding='ascii')
    elif not marker.exists() or marker.read_text(encoding='ascii')!=session_hash:
        raise RuntimeError("The dry stems need a full pass. Run without --remix.")
    keys(events,directory)
    output={}
    music=mix()
    output['score.wav']=publish('score',music,directory)
    fx=Foley().render()
    fx_report=dict(LUFS_I_before_master=round(loudness(fx),3),
                   relative_to_unmastered_score_LU=round(loudness(fx)-loudness(music),3))
    output['master.wav']=publish('master',music+fx,directory)
    del fx,music
    output['loop.wav']=publish('loop',mix(loop=True),directory)
    output['loop.mp3']=publish_mp3(directory)
    check=video_codec_check(directory)
    version=subprocess.check_output([ffmpeg(),'-version']).decode('utf8').splitlines()[0]
    metadata=dict(title=CLOCK['title'],meter='4/4',bars=36,bpm_nominal=96,fps=FPS,
        reference_seconds=float(T[-1]),frames=round(T[-1]*FPS),samples_per_video_frame=SR//FPS,
        key='D major',web_bars=28,web_seconds=LOOP_S,
        score_events=len(events),web_events=len(list(web_score(events))),
        piano_attacks=len([a for a in events if a.inst=='steinway']),
        solo_attacks=len([a for a in events if a.inst=='steinway' and a.bar in [18,19]]),
        git_commits=REPOS,source_note_files=len(sources),field_files=len(fx_sources),
        source_bytes=sum(i['size'] for i in sources+fx_sources),
        sample_manifest_sha256=digest(MANIFEST),field_manifest_sha256=digest(FIELD),
        dry_performance_sha256=session_hash,
        software=dict(python=platform.python_version(),numpy=np.__version__,scipy=scipy.__version__,
                      ffmpeg=version),
        outputs=output,edit_data={n:digest(directory/n) for n in ('piano_cues.json','cuts.csv')},
        effects=fx_report,master_aac_256k_test=check)
    (directory/'qa.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf8')
    verify(directory)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    mode=p.add_mutually_exclusive_group()
    mode.add_argument('--remix',action='store_true',help='reuse cached dry performances')
    mode.add_argument('--verify',action='store_true',help='validate outputs only, no sample cache needed')
    p.add_argument('--out',type=Path,default=HERE,help='delivery path, defaults to this script folder')
    args=p.parse_args()
    if args.verify:
        verify(args.out)
    else:
        render(args.out,args.remix)
