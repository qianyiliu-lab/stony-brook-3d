"""Compile the rearranged 70 s score's key motion for the offline page."""
from pathlib import Path
import sys, json, shutil
here=Path(__file__).resolve().parent
score=here.parent/'music/act2'
sys.path.insert(0,str(score))
from studio import arrange,web_score
events={}
for ev in web_score(arrange()):
    if ev.inst!='steinway':continue
    start,size=ev.timing(True)
    events.setdefault(ev.key,[]).append([round(start,5),round(start+size,5)])
(here/'grand_score.js').write_text('const keyboardScore='+json.dumps(events,separators=(',',':'))+';',encoding='ascii')
shutil.copy2(score/'loop.mp3',here.parent/'score.mp3')
print(sum(map(len,events.values())), 'piano notes in web score')
