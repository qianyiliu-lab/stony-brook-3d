from pathlib import Path
p=Path('export.cjs');s=p.read_text().replace(" const download=p.waitForEvent('download',{timeout:240000});","").replace("let link=document.createElement('a');link.download='StonyBrook.glb';link.href=URL.createObjectURL(new Blob([result],{type:'model/gltf-binary'}));link.click()","window.asset=new Blob([result]);console.log('GLB',asset.size)")
s=s.replace("let item=await download; await item.saveAs('StonyBrook.glb');","""const f=fs.openSync('StonyBrook.glb','w'),len=await p.evaluate(()=>asset.size);
 for(let k=0;k<len;k+=2097152){
 let buf=await p.evaluate(i=>new Promise(resolve=>{let r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(asset.slice(i,i+2097152))}),k);
 fs.writeSync(f,Buffer.from(buf,'base64'))
 }
 fs.closeSync(f);""");p.write_text(s)
p=Path('features.js');s=p.read_text().replace('x==156&&z==20','(x==156&&z==20)||(x==141&&z==29)').replace('w=i<3?.34:.09+.145*rnd()','w=i<3?.34:.095+.103*rnd()').replace('rad=i<3?0:.10+.22*rnd()','rad=i<3?0:.085+.185*rnd()').replace('i==3?1.46:rnd()*2-1','i==3?1.46:rnd()*1.6-.8')
s=s.replace('let vec=(k,j)=>[cos(t)*w*k+sin(t)*(rad+w*sin(tilt)*j),y+w*cos(tilt)*j,-sin(t)*w*k+cos(t)*(rad+w*sin(tilt)*j)];','''let vec=(k,j)=>[cos(t)*w*k+sin(t)*(rad+w*sin(tilt)*j),y+w*cos(tilt)*j,-sin(t)*w*k+cos(t)*(rad+w*sin(tilt)*j)];''')
s=s.replace('sf.quad(vec(-1,-1),vec(1,-1),vec(1,1),vec(-1,1));','''if(n>=50 && i>3){
 let q=sf.v.length/3;
 for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
 let p=vec(k,j),curv=(1-k*k-j*j)*w*.37;
 p[0]+=sin(t)*curv;p[2]+=cos(t)*curv;sf.v.push(...p);sf.uv.push((k+1)*.5,(j+1)*.5);sf.c.push(1,1,1)
 }
 for(let d of [0,1,3,4])sf.f.push(q+d,q+d+1,q+d+3,q+d+1,q+d+4,q+d+3)
 }else sf.quad(vec(-1,-1),vec(1,-1),vec(1,1),vec(-1,1));''')
s=s.replace("for(let [x,z,h,k]of D.trees){","""let branch=new T.CylinderGeometry(.32,.95,1,6);branch.rotateZ(.71);
 for(let [x,z,h,k]of D.trees){""").replace('if(!far||k===0)box','''if(hypot(x-110,z)<285||hypot(x+70,z-340)<83){
 for(let i=0;i<5;i++){
 let a=theta+i*2.39996;box(flora,x-h*.081*cos(a),y+(.375+.027*i)*h,z-h*.081*sin(a),h*.012,h*.25,h*.012,a,0x534333,bark,branch)
 }}
 if(!far||k===0)box''')
p.write_text(s)
p=Path('world.js');s=p.read_text().replace('if(staller&&len<14','if(wang&&!top&&ax>257&&ax<294&&az>-86)continue;\n if(staller&&len<14');p.write_text(s)
