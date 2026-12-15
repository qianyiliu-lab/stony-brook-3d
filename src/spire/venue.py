"""Relate the axonometric 2026 NYETWG venue guide to the project ground plane.

Only hand-read point coordinates are retained. Pixel reference is the PDF's
first page at 1440 x 960 with the origin at its upper-left corner. The campus
model is in local u (toward the second lecture hall), v (toward the red gate).
Cross-level entrances are excluded from the top-face control points.
"""
from pathlib import Path
import json
import numpy as np

ROOT=Path(__file__).resolve().parent
URL="https://www.nyetwg.com/_files/ugd/78f0c4_e7907dd42c72483da42c58dcfbebfd43.pdf"
SOURCE="https://www.nyetwg.com/2026-workshop/travel-and-venue"
controls=[
    ("west", "screen north", -74.71, -8.01, 68, 522),
    ("west", "screen south", -74.31, 10.98, 139, 618),
    ("west", "service bay", -67.74, -17.09, 84, 461),
    ("lobby", "lobby NW", -18.54, -9.52, 587, 451),
    ("lobby", "lobby NE", 14.788, -10.7, 903, 421),
    ("lobby", "lobby SW", -18.54, 9.87, 667, 556),
    ("lectures", "lecture one NW", 16.811, 6.219, 964, 498),
    ("lectures", "lecture one SW", 16.815, 20.889, 1019, 570),
    ("lectures", "lecture two east", 49.26, 8.75, 1269, 466),
    ("lectures", "lecture two south", 33.75, 23.85, 1196, 570),
    ("theater", "theater NW", 27.136, -34.513, 917, 285),
    ("theater", "theater NE", 42.948, -34.513, 1072, 269),
    ("theater", "theater SW", 27.135, -7.359, 1014, 408),
    ("theater", "theater SE", 42.948, -7.359, 1170, 394),
    ("east hall", "east hall NW", 14.788, -26.944, 843, 345),
]
features={
    "west light well and adjacent setback":[[68,522],[136,518],[204,609],[139,618]],
    "bench pictogram":[[133,558]],
    "room 201":[[136,518],[215,510],[286,600],[204,609]],
    "Jasmine region, approximate":[[247,370],[357,359],[590,451],[327,477]],
    "east upper landing":[[1313,399],[1336,422]],
    "lobby extent":[[587,451],[903,421],[962,497],[667,556]]
}

def fit():
    groups=np.asarray([p[0] for p in controls])
    uv=np.asarray([p[2:4] for p in controls])
    pixels=np.asarray([p[4:] for p in controls])
    design=np.column_stack([uv,np.ones(len(uv))])
    def solve(k):
        return np.linalg.lstsq(design[k],pixels[k],rcond=None)[0]
    def local(px,m):
        return (np.asarray(px)-m[2])@np.linalg.inv(m[:2])
    matrix=solve(np.ones(len(groups),bool))
    residual=local(pixels,matrix)-uv
    test=np.zeros_like(uv)
    for g in np.unique(groups):
        outside=groups!=g
        test[~outside]=local(pixels[~outside],solve(outside))-uv[~outside]
    def metrics(d):
        err=np.linalg.norm(d,axis=1)
        return {"count":len(err),"median_m":round(float(np.median(err)),3),
                "rms_m":round(float(np.sqrt(np.mean(err*err))),3),"max_m":round(float(err.max()),3)}
    stats=metrics(residual)
    cv=metrics(test)
    points=[{"region":g,"feature":nm,"u":x,"v":z,"pixel":[i,j],
             "error_m":round(float(np.linalg.norm(r)),3),
             "region_excluded_error_m":round(float(np.linalg.norm(c)),3)}
            for (g,nm,x,z,i,j),r,c in zip(controls,residual,test)]
    projections={name:local(px,matrix).round(3).tolist() for name,px in features.items()}
    check=np.linalg.norm(np.asarray(projections["Jasmine region, approximate"][-1])-[-40.652,-9.886])
    info={"source":SOURCE,"plan":URL,"page_size_px":[1440,960],
          "assumptions":"Axonometric level with room 201. Nominal floor-to-roof correspondences, not a survey of interior clearances.",
          "model":"[u, v, 1] @ matrix = [pixel x, pixel y]","matrix":matrix.round(7).tolist(),
          "in_sample":stats,"leave_one_region_out":cv,"control_points":points,
          "mapped_outlines":projections,
          "separate_Jasmine_SW_offset_m":round(float(check),3)}
    print(stats,cv)
    print("Jasmine corner offset",round(float(check),3))
    return info

if __name__=="__main__":
    (ROOT/"VENUE.json").write_text(json.dumps(fit(),indent=2)+'\n',encoding='utf8')
