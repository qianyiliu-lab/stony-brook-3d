"""Finalize distribution copies after cut.py film {wide,tall} finish."""
import json,sys,hashlib,shutil,subprocess,os,re
from pathlib import Path
from cut import ROOT,MIX,FP,RES,FF,run
from sequence import schedule
dest=ROOT/'Release/film'
dest.mkdir(exist_ok=True,parents=True)
English=[
'COURTS OF LIGHT\nStony Brook University  /  West Campus in 3D',
'Two million LiDAR points\nNew York State aerial survey, 2024',
'Building up the campus\nfrom 164 sets of footprints',
'Staller Steps, by Melville Library\nFitting the slope to 11,340 ground points',
'Growing grass blades with Geometry Nodes',
'Building the Melville Library façade',
'Side light reveals the brickwork',
'Staller Center  /  The untextured stage',
'Blender Cycles  /  Path tracing\nThe rendering process is sped up.',
'Feather patterns and posture',
'Tracing a wake along the swimming path',
'COURTS OF LIGHT\nStony Brook University  /  West Campus in 3D',
'Independent 3D reconstruction  /  AI-assisted score\nNYS GIS  /  © OpenStreetMap contributors']
def clock(k):
    t=round(k/24*1000)
    return f'{t//3600000:02}:{t//60000%60:02}:{t//1000%60:02},{t%1000:03}'
def stamp(g):
    name={'wide':'SBU-Courts-of-Light','tall':'SBU-Vertical'}[g]
    p=MIX/g
    video=p/'film.print.mp4'
    record=json.loads((p/'film.print.audit.json').read_text())
    grading=json.loads((p/'film.print.json').read_text())
    assert record['frames']==2160 and record['fps']==24 and record['res']==list(RES[g])
    assert abs(record['duration']-90)<.022
    catalog=json.loads((p/'film.frames.json').read_text())
    assert len(catalog)==39 and len(grading['items'])==39
    assert catalog[-1]['excl']==2160 and catalog[0]['incl']==0
    for seg,s in zip(catalog,schedule(g=='tall')):
        assert (seg['key'],seg['incl'],seg['excl'])==(s.key,s.at,s.tail)
    v=dest/(name+'.mp4')
    tmp=dest/(name+'.partial')
    shutil.copyfile(video,tmp)
    digest=hashlib.sha256(tmp.read_bytes()).hexdigest()
    assert digest==grading['sha256']
    os.replace(tmp,v)
    run(['-ss','3.500','-i',v,'-frames:v',1,'-vf','scale=in_color_matrix=bt709:out_color_matrix=bt601:in_range=limited:out_range=full,format=yuvj444p','-q:v',1,'-threads',3,'-update',1,dest/(name+'-cover.jpg')])
    words=json.loads((FP/'titles'/('landscape' if g=='wide' else 'portrait')/'timing.json').read_text(encoding='utf8'))['cues']
    assert len(words)==len(English)
    subtitles=[f"{i}\n{clock(q['start'])} --> {clock(q['end'])}\n{line}\n" for i,(line,q) in enumerate(zip(English,words),1)]
    (dest/(name+'.en.srt')).write_text('\n'.join(subtitles),encoding='utf-8-sig')
    log=subprocess.run([str(FF),'-v','info','-hide_banner','-nostdin','-threads','5','-i',str(v),'-filter_threads','4','-vf','scale=192:-2,blackdetect=d=0.32:pix_th=0.025','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],stderr=subprocess.PIPE,check=True).stderr.decode('utf8','replace')
    blacks=[m for m in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)',log) if float(m[1])<89 and float(m[0])>.42]
    assert not blacks,blacks
    summary=log.split('Summary:')[-1]
    loudness=float(re.search(r'I:\s*([-\d.]+) LUFS',summary)[1])
    peak=float(re.search(r'Peak:\s*([-\d.]+) dBFS',summary)[1])
    assert -16<loudness<-13 and peak<0
    record.update(file=v.name,sha256=digest,loudness_LUFS=loudness,true_peak_dBTP=peak,interior_blackouts=blacks,
                  chapters=[{'at':c['incl'],'end':c['excl'],'shot':c['key'],'method':c['handling']} for c in catalog])
    (dest/(name+'.json')).write_text(json.dumps(record,indent=2),encoding='utf-8')
    print(v.name,record['size'],record['duration'],record['res'],record['duplicated'][:10],loudness,peak,digest)
if __name__=='__main__':
    for k in sys.argv[1:] or ('wide','tall'):stamp(k)
