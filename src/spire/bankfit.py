"""Check the eastern lawn and western pavement independently of roof samples."""
from deckfit import CACHE, json, np, returns, sys, top, triangles

def check(tags):
    x,z,h,c,i,n=returns()
    seq=np.argsort(x)
    x,z,h,c,i,n=(v[seq] for v in (x,z,h,c,i,n))
    regions={
      'east_bank': (x>29.55)&(x<46.18)&(z> -57.31)&(z< -41.74)&(n==1)&(h< -6)&(h> -9),
      'west_walk': (x> -29.82)&(x< -21.98)&(z> -44.68)&(z< -24.31)&(n==1)&(h< -4)&(h> -7)
    }
    info={}
    for tag in tags:
        tri=triangles(CACHE/(tag+'.glb'))
        fit={}
        for name,k in regions.items():
            trace=top(x[k],z[k],tri,-15.)
            hit=trace> -80
            err=np.abs(trace[hit]-h[k][hit])
            fit[name]={'available':int(k.sum()),'hit':int(hit.sum()),'ground':int((c[k]==2).sum()),
                       'median':round(float(np.median(h[k])),3),
                       'median_abs':round(float(np.median(err)),3),
                       'mae':round(float(np.mean(err)),3),
                       'frac_25cm':round(float(np.sum(err<=.25)/len(trace)),3)}
            print(tag,name,fit[name])
        info[tag]=fit
    (CACHE/(tags[-1]+'-bank.json')).write_text(json.dumps(info,indent=2),encoding='utf8')

if __name__=='__main__':
    check(sys.argv[1:])
