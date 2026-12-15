from pathlib import Path
p=Path('features.js');s=p.read_text()
s=s.replace('Wang(i*1.86,2.76,23,.31,5.56,10.4,scarlet)','for(let z of [18,21,24,27])Wang(i*1.86,2.76,z,.31,5.56,.33,scarlet)')
s=s.replace('Wang(0,5.24,12,30,10.5,11','Wang(0,5.24,12,30,10.5,11').replace('Wang(0,10.6,12','Wang(0,3.3,17.52,28,6.6,.4,0x766158);Wang(0,10.6,12')
s=s.replace('Wang(0,2.96,17.68','Wang(0,2.96,17.81').replace('Wang(i*1.28+.64,2.41,17.98','Wang(i*1.28+.64,2.41,18.06')
s=s.replace('let admin=local',"""const promenade=local(277,-93,-6.45);
 promenade(0,.05,35,8,.1,11,0xbfb1a1);
 for(let i of [-1,1])promenade(3.71*i,.106,35,.19,.04,11,0x815247)
 for(let j=0;j<6;j++)promenade(0,.11,30.4+1.9*j,7.54,.04,.15,0x8f5b48)
 // scored paving and two planting strips west of the Academic Fountain
 const walk=local(116,40,0);
 walk(-46,.03,0,62,.05,11.75,0xcdbfae);
 for(let j=0;j<13;j++)walk(-17.25-4.92*j,.068,0,.24,.04,11.78,0x93543c)
 for(let u of [-5.51,0,5.51])walk(-46,.07,u,62,.03,.29,0x955745)
 for(let i=0;i<6;i++)for(let sign of [-1,1]){
 let b=local(61+7*i,11+1.1*i+sign*5,0);
 for(let k of [-.22,0,.22])b(0,.49,k,2.5,.09,.175,0x7e5130,solid)
 for(let k of [-.91,.91])b(k,.23,0,.12,.48,.51,0x373a40)
 }
 let admin=local""")
s=s.replace("let a=l*2.39996,r=193*Math.sqrt(rnd())","let a=l*2.39996,r=(125+78*rnd())*Math.sqrt(rnd())")
s=s.replace("l<220","l<123").replace('j<180','j<73').replace('m=49*Math.sqrt','m=52*Math.sqrt')
s=s.replace('leaves.name="Autumn foliage";',"""leaves.name="Autumn foliage";
 leaves.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\\n normal*=faceDirection;');};""")
s=s.replace('i<3?0:.175,tilt=i<3?.12:i==3?1.48:i%2?.85:-.61,w=i<3?.43:.27,y=i<3?.67:.61+.19*rnd()', 'i<3?0:.10+.22*rnd(),tilt=i<3?.14:i==3?1.46:rnd()*2-1,w=i<3?.34:.09+.145*rnd(),y=i<3?.655:.46+.39*rnd()')
s=s.replace('y-.47','y-.26').replace('y*1.25-.15,.19,1.11','y*1.13+.13,.51,1.15')
s=s.replace("let dense=treeGeo(13),sparse=treeGeo(5)","let lush=[treeGeo(55),treeGeo(58),treeGeo(57)],dense=treeGeo(19),sparse=treeGeo(6)")
s=s.replace("let y=g(x,z),far=hypot(x,z)>493,theta=rnd()*tau;","""if(x==156&&z==20 || z>-504&&z< -350&&x>-171&&x< -32)continue;
 let y=g(x,z),far=hypot(x,z)>493,theta=rnd()*tau;""")
s=s.replace("far?sparse:dense","far?sparse:(hypot(x-121,z)<210||hypot(x+70,z-340)<74?pick(lush):dense)")
s=s.replace('let w=h*(.72+.4*rnd());','let w=h*(.83+.45*rnd());')
s=s.replace("0x4b392b,bark,trunk)","0x665242,bark,trunk)")
s=s.replace(' for(let i=0;i<160;i++){',''' // Mulch, ground cover and spreading crowns in foreground areas
 for(let [x,z,h,k] of D.trees){
 if(x==156&&z==20 || k===3 || hypot(x-120,z)>204&&hypot(x+70,z-340)>76)continue;
 let y=g(x,z);
 if(Math.abs(g(x+1,z)-y)<.05)box(flora,x,y+.034,z,1.75,.083,1.75,0,0x59432d,plain,pole)
 }
 for(let i=0;i<160;i++){''')
p.write_text(s)
p=Path('world.js');s=p.read_text().replace('let count=Math.max','let count=Math.max').replace('0x65636a','0x5f6169').replace('0x487779','0x688e90').replace('rnd()*36','rnd()*14').replace('#58808772','#58808733').replace('if(staller&&len<14','if(staller&&len<14').replace('if(!curtain&&staller&&l>1&&az<-85)continue;','if(!curtain&&staller&&l>1&&az<-85&&l<floors-1)continue;').replace("let width=curtain?.995:lib?.54:rock?.89:.58;","let width=curtain?.995:lib?.54:rock?.89:.62;")
p.write_text(s)
p=Path('light.js');s=p.read_text().replace('0xffdfb9','0xf3dcc7').replace('0xffddb2','0xf5ddc7').replace('1.7-.11*w','1.78-.09*w')
p.write_text(s)
