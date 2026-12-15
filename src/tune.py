from pathlib import Path
p=Path('prepare.py')
s=p.read_text()
s=s.replace("level(plz,0,32)","level(plz,0,32)\nlevel(box(256,-107,317,-53),-6.45,16)").replace("key=round(x/4),round(z/4)","key=round(x/6.3),round(z/6.3)").replace("if mask.getpixel(pt(x,z))==2 or not have","if mask.getpixel(pt(x,z))==2 and (not have or random.random()<.24) or not have").replace("for j,k in zip(jj,ii):addtree","multi=maximum_filter(f['multi'],size=5)\n for j,k in zip(jj,ii):\n  if multi[j,k]<2 or can[j,k]<5:continue\n  addtree")
s=s.replace("print('buildings',","""# plaza alignments from orthophoto and on-map tree row
trees=[v for v in trees if not(253<v[0]<295 and -82<v[1]<-49)]
for v in [[114,57,10],[127,55,8.5],[105,49,10],[101,42,12],[105,27,8],[99,26,8.5],[92,25,8],[86,24,8],[80,23,7.5],[156,20,10],[139,5,13],[129,9,11],[93,-8,14],[82,0,11],[162,12,9],[141,29,7.5],[152,-1,9],[188,-3,9],[77,47,12],[97,57,13],[133,64,13],[74,-20,14],[92,5,12],[254,-60,8],[291,-54,8],[295,-58,9]]:
 trees.append([*v,3])
print('buildings',""")
s=s.replace("(N,.026)","(N,.011)").replace("quality=91,subsampling=0","quality=88").replace("17,",".17," if False else "17,")
p.write_text(s)
p=Path('world.js');s=p.read_text().replace('cap(poly,hs,h,roofcolor,roofs);','if(near&&id!=54509111)roofcolor=0x65636a;cap(poly,hs,h,roofcolor,roofs);').replace('if(!wang&&H>4&&!top)','if(!wang&&!lib&&!staller&&H>4&&!top)')
p.write_text(s)
