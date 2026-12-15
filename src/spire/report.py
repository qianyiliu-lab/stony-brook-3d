"""Summarize geometric tests for the exterior that is currently deployed.

Run from project root after the isolated and the full-scene tests.
Usage: python spire/report.py moduleTag campusTag [baselineTag]
"""
from pathlib import Path
from hashlib import sha256
import json,sys
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent

def read(tag):
    return json.loads((HERE/'proof'/(tag+'.json')).read_text(encoding='utf8'))

def summarize(module,scene,base="baseline",target="REPORT.json"):
    a,b,x=read(module),read(scene),read(base)
    cl=read(module+'-clearance')
    nat=read(module+'-film-native')
    deck=read(module+'-fit')
    bank=read(module+'-bank')
    assert not any(row["intersections"] for row in cl.values())
    assert len(cl)==13
    assert not nat["bad"] and not nat["pack"]
    assert nat["meshes"]==a["mesh"] and nat["triangles"]==a["tri"]
    assert nat["images"]==a["gltf"]["images"]
    assert len(nat["pools"])==4
    foil=next(s for k,s in nat["surface"].items() if "interference foil" in k)
    assert abs(foil["Thin Film Thickness"]-361)<.01
    scripts={str(p):sha256((ROOT/p).read_bytes()).hexdigest() for p in
             ['woodland/wang.js','spire/exterior.js','spire/finish.py']}
    for data in [a,b]:
        for name,s in data["sources"].items():
            canonical='spire/exterior.js' if name=='spire/proof/candidate.js' else name
            assert s==scripts[canonical]
        for k in ["incomplete","wrong","bad","errors","area0"]:
            assert not data[k],(k,data[k])
        assert data["random"]["before"]==data["random"]["after"]
        for contact in data["contact"].values():
            assert contact["matched"]==contact["expected"]==contact["total"]
            assert contact["floors"]==contact["floorsExpected"]
    assert len(b["contact"])==5 and len(b["film"])==4
    assert a["tri"]==b["tri"] and a["mesh"]==b["mesh"]
    assert "KHR_materials_iridescence" in a["gltf"]["ext"]
    def stats(q):
        return {k:q[k] for k in ["tri","verts","mesh","gltf","ao","random"] if k in q}
    views=[i for i,v in enumerate(b["shots"]) if v]
    view_fit=read("pose")
    result={
      "scope":"Isolated Wang GLB and campus integration. Vertical residuals in m against 2024 single returns used in fitting.",
      "sources":scripts,
      "baseline":stats(x),
      "current":stats(a),
      "campus":{"contact":b["contact"],"random":b["random"],
                "views":views,"film_frames":list(b["film"])},
      "blender":{**{k:nat[k] for k in ["triangles","meshes","images","bad","pack"]},
                 "foil":foil,"normalMaps":sum(nat["normals"].values()),"pools":len(nat["pools"])},
      "tower":read("fit"),
      "south_view":{"landmarks":len(view_fit["landmarks"]),
                    "rms_px":view_fit["rms_px"],"median_px":view_fit["median_px"]},
      "clearance":{k:v["intersections"] for k,v in cl.items()},
      "roofs":{"baseline":deck[base],"current":deck[module]},
      "north_edges":{"baseline":bank[base],"current":bank[module]}
    }
    (HERE/target).write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
    print('PASS',a["tri"],'triangles', len(views),'campus views',
          len(cl),'clearance regions',sum(s["matched"] for s in b["contact"].values()),'matched surfaces')

if __name__=='__main__':
    summarize(*sys.argv[1:])
