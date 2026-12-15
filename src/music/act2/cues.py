"""Time-stamped performance guides for picture editing."""
import csv
import json
from session import CLOCK, FPS, HERE, T, from_midi
from ensemble import CHANGES

def keys(events,directory=HERE):
    notes=[]
    for e in events:
        if e.inst!='steinway':
            continue
        start, held=e.timing()
        q=round(start*FPS)
        notes.append({"start_s":round(start,5), "finger_lift_s":round(start+held,5),
                      "frame_0_based":q,"frame_1_based":q+1,
                      "hand":"L" if e.part=="left" else "R",
                      "pitch":from_midi(e.key),"midi":e.key,
                      "level_db":round(e.db,2), "bar_1_based":e.bar+1})
    p={"fps":FPS, "middle_C":"C4 = MIDI 60",
       "shot_s":[T[18],T[20]], "solo":[a for a in notes if a["bar_1_based"] in (19,20)],
       "all_keys":notes}
    (directory/"piano_cues.json").write_text(json.dumps(p,ensure_ascii=False,indent=2),encoding='utf8')
    with (directory/'cuts.csv').open('w', newline='',encoding="utf-8-sig") as fp:
        out=csv.writer(fp)
        out.writerow(["小节","段落","开始秒","结束秒","首帧（从0起）","末帧（含）","和声"])
        for i,c in enumerate(CHANGES):
            out.writerow([i+1,CLOCK["scene_names"][i//2],T[i],T[i+1],
                          round(FPS*T[i]),round(FPS*T[i+1])-1,c[0]])
