"""Finalize distribution copies after cut.py film {wide,tall} finish."""
import json,sys,hashlib,shutil,subprocess,os,re
from pathlib import Path
from cut import ROOT,MIX,FP,RES,FF,run
from sequence import schedule
from types import SimpleNamespace
import grading
os.environ['SBU_TITLES']='titles-en'
orig=MIX
MIX=grading.MIX=FP/'mix-en'
dest=ROOT/'English'/'film'
dest.mkdir(exist_ok=True,parents=True)
def print_en(g):
    opt=MIX/g
    opt.mkdir(exist_ok=True,parents=True)
    for n in ['film.frames.json','film.ffconcat','film.wav']:
        shutil.copy2(orig/g/n,opt/n)
    args=SimpleNamespace(gate=g,edit='film')
    grading.final(schedule(g=='tall'),[],opt/'film.ffconcat',opt/'film.wav',args)
def stamp(g):
    name={'wide':'SBU-Courts-of-Light','tall':'SBU-Vertical'}[g]+'-EN'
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
    words=json.loads((FP/'titles-en'/('landscape' if g=='wide' else 'portrait')/'timing.json').read_text(encoding='utf8'))['cues']
    assert len(words)==13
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
    for k in sys.argv[1:] or ('wide','tall'):
        print_en(k)
        stamp(k)
