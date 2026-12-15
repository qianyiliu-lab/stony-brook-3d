'use strict';
const T=THREE,V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c),pi=Math.PI,tau=pi*2,{cos,sin,atan2,hypot}=Math,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
let seed=936281;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.min(a.length-1,Math.floor(rnd()*a.length))];
function inside(x,z,p){
 let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[u,v]=p[j];if((b>z)!=(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c
}
const R=D.R,L=2*R/D.step+1;
function g(x,z){
 if(D.groundAt)return D.groundAt(x,z);
 let a=clamp((x+R)/D.step,0,L-1.01),b=clamp((z+R)/D.step,0,L-1.01),k=Math.floor(b)*L+Math.floor(a),f=a%1,j=b%1,H=D.ground;
 return mix(mix(H[k],H[k+1],f),mix(H[k+L],H[k+L+1],f),j)
}
D.g=g;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,.3,5500);
function group(n,parent=scene){const obj=new T.Group;obj.name=n;parent.add(obj);return obj}
const land=group("01   Long Island  /  Ground"),blocks=group("02   Footprints  /  Massing"),detail=group("03   Facades  /  Structure"),civic=group("04   Academic Mall  /  Landscape"),flora=group("05   Autumn  /  Canopy"),street=group("06   Campus  /  Street"),build=group("Drafting");
const mats=[],glows=[];
function mat(name,color,opts={}){let m=new T.MeshStandardMaterial({color,roughness:.84,...opts});m.name=name;mats.push(m);return m}
function canvas(w,h,fn,repeat=true){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;let c=cv.getContext('2d');fn(c,w,h);
 let m=new T.CanvasTexture(cv);m.anisotropy=8;m.colorSpace=T.SRGBColorSpace;if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping;return m
}
function mesh(parent,name,geo,mt,shadows=true){
 let o=new T.Mesh(geo,mt);o.name=name;o.castShadow=shadows;o.receiveShadow=true;parent.add(o);return o
}
class Surface{
 constructor(){this.v=[];this.uv=[];this.c=[];this.f=[]}
 quad(a,b,c,d,u=1,v=1,col=0xffffff,u0=0,v0=0){
  let n=this.v.length/3;this.v.push(...a,...b,...c,...d);this.uv.push(u0,v0,u+u0,v0,u+u0,v+v0,u0,v+v0);let m=C(col);for(let i=0;i<4;i++)this.c.push(m.r,m.g,m.b);
  this.f.push(n,n+1,n+2,n+2,n+3,n)
 }
 geom(){let h=new T.BufferGeometry();for(let [key,a,n]of [['position',this.v,3],['uv',this.uv,2],['color',this.c,3]])h.setAttribute(key,new T.Float32BufferAttribute(a,n));h.setIndex(this.f);h.computeVertexNormals();return h}
}
const boxes=new Map(),cube=new T.BoxGeometry();
function box(parent,x,y,z,w,h,l,angle,color,mt=solid,geo=cube){
 if(![x,y,z,w,h,l,angle].every(Number.isFinite))throw Error('invalid transform for '+mt.name+' at '+[x,y,z]);
 let k=parent.id+'_'+geo.id+'_'+mt.id;
 if(!boxes.has(k))boxes.set(k,{parent,geo,mt,a:[]});boxes.get(k).a.push([x,y,z,w,h,l,angle,color]);
}
function flush(){
 for(let {parent,geo,mt,a}of boxes.values()){
 let inst=new T.InstancedMesh(geo,mt,a.length),tmp=new T.Object3D();
 inst.name=mt.name+' × '+a.length;inst.castShadow=inst.receiveShadow=true;
 a.forEach(([x,y,z,w,h,l,angle,color],i)=>{tmp.position.set(x,y,z);tmp.scale.set(w,h,l);tmp.rotation.y=-angle;tmp.updateMatrix();inst.setMatrixAt(i,tmp.matrix);inst.setColorAt(i,C(color))});
 parent.add(inst)
 }boxes.clear()
}
const solid=mat('Architectural metal',0xffffff,{metalness:.12,roughness:.6}),plain=mat('Stone and concrete',0xffffff),glazing=mat('Tinted curtain wall',0xffffff,{metalness:.27,roughness:.24,emissive:0x162934,emissiveIntensity:.55}),opal=mat('Luminaires',0xfff8e7,{emissive:0xffb862,emissiveIntensity:1}),pole=new T.CylinderGeometry(.5,.5,1,8),lampBulb=new T.SphereGeometry(.5,8,5);
function noise(c,w,h,n){let img=c.getImageData(0,0,w,h);for(let i=0;i<img.data.length;i+=4){let a=rnd()*n-n/2;for(let k=0;k<3;k++)img.data[i+k]+=a}c.putImageData(img,0,0)}
function texture(wall){
 return canvas(512,512,(c,w,h)=>{
 c.fillStyle=wall?'#928375':'#d1cfc8';c.fillRect(0,0,w,h);
 let rows=wall?48:4,cols=wall?18:4;
 for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
 let t=wall?158+rnd()*83:204+rnd()*30;
 c.fillStyle='rgb('+[t,wall?t*.88:t*.98,wall?t*.83:t*.96]+')';c.fillRect((i+(wall?j%2*.5:0))*w/cols,j*h/rows,w/cols-1.2,h/rows-1.4)
 }noise(c,w,h,22)
 })
}
let brick=texture(true),stone=texture(false),facade=[brick,stone].map((map,j)=>mat(j?'Precast panels':'Brick bond',0xffffff,{map,vertexColors:true,side:T.DoubleSide}));
const wall=[new Surface(),new Surface()],windows=[new Surface(),new Surface(),new Surface()],roofs=new Surface();
function makeWindow(mode){
 let lit=[];
 let map=canvas(2048,256,(c,w,h)=>{
 for(let k=0;k<16;k++){
  let u=k*128;let gr=c.createLinearGradient(0,0,0,h);
  let bright=.45+rnd()*.52;
  gr.addColorStop(0,'#91b3c6');gr.addColorStop(.47,'#486774');gr.addColorStop(.62,'#3a4e51');gr.addColorStop(1,'#202e37');
  c.fillStyle=gr;c.fillRect(u,0,128,h);
  c.fillStyle='rgba(12,22,27,'+(1-bright)+')';c.fillRect(u,0,128,h);
  for(let i=0;i<26;i++){let a=rnd()*100;c.fillStyle='rgba(16,32,29,.12)';c.fillRect(u+rnd()*110,164-a*.5,15,a+74)}
  let shade=pick([0,0,0,18,49,91,172,215]);lit.push(rnd()>.47?rnd()*.65+.32:.02);
  c.fillStyle='rgba(194,186,163,.59)';c.fillRect(u,0,128,shade);
  for(let j=1;j<shade;j+=4){c.fillStyle='#3a495438';c.fillRect(u,j,128,1)}
  c.fillStyle='#18232b';c.fillRect(u,0,5,h);c.fillRect(u,0,128,6);c.fillRect(u,h-9,128,9);c.fillRect(u,mode==1?65:181,128,4);
  c.fillStyle='#c1bfb4';c.fillRect(u+4,0,2,h);c.fillRect(u,mode==1?67:183,128,1);c.fillRect(u,h-5,128,3);
  c.fillStyle='rgba(8,14,18,.38)';c.fillRect(u,6,128,13)
 }noise(c,w,h,8)
 });
 let em=canvas(2048,256,c=>{c.fillStyle='#000';c.fillRect(0,0,2048,256);lit.forEach((a,k)=>{
 let x=k*128+8,gr=c.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#ffe7bd');gr.addColorStop(1,'#ba6e3f');
 c.globalAlpha=a;c.fillStyle=gr;c.fillRect(x,8,117,238);c.fillStyle='#000';c.fillRect(x,mode==1?64:180,117,5);c.fillRect(x+12,183,32,63);
 c.fillStyle='#fff9da';c.fillRect(x+30,36,64,6)
 })});
 let m=mat('Glass and blinds '+mode,0xffffff,{map,emissiveMap:em,emissive:0xffffff,emissiveIntensity:.08,metalness:.025,roughness:.31,side:T.DoubleSide,vertexColors:true});glows.push(m);return m
}
let wm=windows.map((_,i)=>makeWindow(i));
function cap(p,holes,h,color,s){
 let coords=[p,...holes].map(list=>list.map(([x,z])=>new T.Vector2(x,z)));
 let tri=T.ShapeUtils.triangulateShape(coords[0],coords.slice(1)),a=coords.flat(),base=s.v.length/3,col=C(color);
 for(let pt of a){s.v.push(pt.x,h,pt.y);s.uv.push(pt.x/9,pt.y/9);s.c.push(col.r,col.g,col.b)}
 for(let [u,v,w]of tri)s.f.push(base+u,base+w,base+v)
}
const concrete=[54723529,54721788,60912000,60912002,60912003,60911995,54722289,60911990,60911991,54509111,60922552,835679665,884030734,60912004,54722854,54509740];
function architecture(b,poly=b.p,H=b.h,Y=b.y,top=false){
 if(b.id===55446707&&!top)poly=poly.filter((_,i)=>![40,41,45,46].includes(i));
 // Preserve the campus-wide stream of window variations when a bespoke
 // athletics model replaces a shell, including draws for its service units.
 const emit=!(typeof replacesAthletics==='function'&&replacesAthletics(b.id))&&
            !(typeof replacesEast==='function'&&replacesEast(b.id));
 let {id,n,x,z}=b;if(id==835693485||poly.length<3||!isFinite(H)||id===55446707&&top&&H>5)return;
 const near=hypot(x,z)<490,rock=concrete.includes(id)||n.includes('Garage'),lib=id==54723529,wang=id==60911998,staller=id==54721788,sac=id==55446707;
 let col=rock?pick([0xe4dcca,0xc8bfae,0xd9d5cf,0xccc9c0]):pick([0xbd8065,0xbe755f,0xbc7567,0x9c5949,0xc08b75,0xa9715e]);
 if(lib)col=0xded1ba;if(wang)col=0x9e5e51;
 let glasswall=[289263333,529707497,551685386,878797831].includes(id);
 if(!top && (id===60912001 || id===509971885)) H=id===60912001?5.55:5.3;
 let hs=top?[]:b.holes,h=H+Y,floors=lib&&!top?5:Math.max(1,Math.min(20,!top&&b.levels&&Math.abs(b.levels*3.7-H)<6?b.levels:Math.round((H-.5)/(rock?4.05:3.72)))),sf=(H-.54)/floors;
 let roofcolor=pick([0xaaa8a1,0xbebdb5,0x989b9c,0xc4c4bf,0x8e9294]);
 if(near&&id!=54509111)roofcolor=0x5f6169;
 if([60911995,551685386,54723530,884030734,509971885,510000932,60911996].includes(id))roofcolor=0xe6e5df;
 if(id===60912004)roofcolor=0x8c9f94;
 if(id===54509111)roofcolor=0xb6ad9f;
 if(id===54721788)col=0xc79876;if(emit)cap(poly,hs,h,roofcolor,roofs);
 let bottom=top?Y-.3:Math.min(Y-1,...poly.map(p=>g(...p)-.55));
 for(let pts of [poly,...hs]){
 for(let i=0;i<pts.length;i++){
 if(sac&&pts===poly&&D.skipSACWall?.(pts,i,top))continue;
 let [ax,az]=pts[i],[bx,bz]=pts[(i+1)%pts.length],len=hypot(ax-bx,az-bz),a=atan2(bz-az,bx-ax);if(len<.07)continue;
 let dir=inside((ax+bx)/2-sin(a)*.2,(az+bz)/2+cos(a)*.2,poly)?-1:1;if(pts!==poly)dir=-1;
 let at=(d,y,out)=>[ax+cos(a)*d-sin(a)*out*dir,y,az+sin(a)*d+cos(a)*out*dir];
 function strip(d1,d2,y1,y2,out,s,cc,u,v=1,u0=0){if(emit)s.quad(at(d1,y1,out),at(d2,y1,out),at(d2,y2,out),at(d1,y2,out),u,v,cc,u0)}
 function ledge(d,w,y,hh,depth,out,cc,mt=plain){if(!emit)return;let [x,Y,z]=at(d,y,out);box(detail,x,Y,z,w,hh,depth,a,cc,mt)}
 strip(0,len,bottom,h,0,wall[staller?0:+rock],col,len/5,(h-bottom)/5);
 if([55675447,55675448,60912001,509971885,510000932].includes(id))continue;
 ledge(len/2,len+.09,h+.09,.31,.32,0,rock?0xd7d7d0:0xafa8a1);
 if(len<2.15||H<2.6||sac&&!top&&pts===poly&&i>=24)continue;
 let curtain=glasswall||sac&&az<48&&ax>-51||wang&&bz>-90||staller&&ax<151&&az>-85;
 let step=curtain?1.52:lib?6.12:rock?3.1:3.45;
 let count=Math.max(1,Math.round((len-.7)/step)),sw=(len-.55)/count;
 if(lib&&!top){
  if(len<4.6)continue;
  let bays=Math.max(1,Math.round(len/5.85)),space=len/bays;
  for(let j=0;j<=bays;j++){
   let t=j*space;ledge(t,.50,Y+8.03,16.06,1.12,.42,0xdcd1bd);
   if(j===bays)continue;
   for(let k=0;k<3;k++){
    let q=t+space*(k+.5)/3;
    ledge(q,.87,Y+18.91,2.55,.13,.08,0x686862);
    strip(q-.348,q+.348,Y+17.76,Y+20.07,.158,windows[2],0xe0e6eb,.0625,1,Math.floor(rnd()*16)/16)
   }
   for(let l=0;l<4;l++){
    let low=Y+[.11,4.99,9.08,13.2][l],high=Y+[3.49,7.07,11.18,15.36][l];
    ledge(t+space*.5,space-.43,(high+low)*.5,high-low+.18,.1,.094,0x272f35);
    strip(t+.28,t+space-.28,low,high,.159,windows[0],l?0xe5f5ff:0xabbcbf,3/16,1,Math.floor(rnd()*16)/16)
    for(let m=1;m<3;m++)ledge(t+space*m/3,.085,(high+low)/2,high-low,.13,.175,0x42464c,solid)
   }
  }
  for(let y of [3.47,7.16,11.27,15.46])ledge(len/2,len,Y+y,.19,.61,.18,0xcfc3aa);
  ledge(len/2,len,Y+16.24,.62,1.04,.26,0xd5c9b3);
  continue
 }
 if(staller&&!top){
  if(len<13)continue;
  if(az<-92&&bz<-87&&ax>88&&bx<=148)continue;
  for(let k=0;k<3;k++){
   let y=Y+4.1*k+2.32;
   if(k<2&&az<-82)continue;
   let nb=Math.max(1,Math.round(len/6.01));
   for(let j=0;j<nb;j++){
    let u=len/nb;strip(j*u+.34,(j+1)*u-.34,y,y+1.52,.085,windows[0],0xdef1f7,4/16)
   }
  }
  ledge(len/2,len,Y+13.6,.18,.34,.09,0x857563);
  continue
 }
 if(wang&&!top&&ax>257&&ax<294&&az>-86)continue;
 if(staller&&len<14||rock&&len<4.2&&!lib||top&&len<5.5)continue;
 let width=curtain?.995:lib?.54:rock?.89:.62;
 if(near&&len>6&&rock&&!top)for(let j=0;j<=count;j++)ledge(.27+j*sw,.17,Y+H*.51,H*.97,.37,.10,0xddd6c9);
 for(let l=0;l<floors;l++){
 let y1=Y+sf*l+sf*(curtain?.05:lib?.21:.26),y2=Y+sf*(l+1)-sf*(curtain?.04:.15);
 let tint=l===0?0xc5c6c6:l==floors-1?0xfffdf5:0xf1f4f4;
 if(!curtain&&staller&&l>1&&az<-85&&l<floors-1)continue;
 let mode=curtain?1:rock?0:2;
 if(curtain||rock&&!lib){
 strip(.29,len-.29,y1,y2,.076,windows[mode],tint,count/16,1,Math.floor(rnd()*16)/16)
 }else for(let j=0;j<count;j++){
 let mid=.275+(j+.5)*sw,w=sw*width*.5;
 strip(mid-w,mid+w,y1,y2,.061,windows[mode],tint,1/16,1,Math.floor(rnd()*16)/16);
 }
 if(near&&(rock||curtain||len>12&&l==0))ledge(len*.5,len,y1-.072,.145,.29,.05,rock?0xb7b0a4:0x807a74);
 if(near&&curtain&&l===0)for(let j=1;j<count;j++)ledge(.275+j*sw,.087,Y+H*.5,H,.145,.13,0xb5b8b9,solid);
 }
 if(!top&&near&&len>27&&!lib&&!wang&&!staller&&!sac){
 let center=len*.45;ledge(center,6.5,Y+3.5,.24,2.28,1.03,0xe3dfd7);
 for(let s of [-1,1])ledge(center+2.85*s,.16,Y+1.7,3.4,.16,1.78,0x62676b);
 strip(center-2.7,center+2.7,Y,Y+3.4,.15,windows[1],0xbac7c9,.25);
 }
 }}
 if(![55675447,55675448,60912001,509971885,510000932].includes(id)&&!wang&&!lib&&!staller&&!sac&&H>4&&!top&&id!==54509111){
 let units=near?10:4;
 for(let j=0;j<units;j++){
 let u=x+(rnd()-.5)*40,v=z+(rnd()-.5)*40;
 if(!inside(u,v,poly)||hs.some(p=>inside(u,v,p))||b.extra.some(([p])=>inside(u,v,p)))continue;
 let w=1.7+rnd()*3.6,d=1.2+rnd()*2.4,ht=.45+rnd()*1.7;
 if(!emit)continue;
 box(detail,u,h+ht/2,v,w,ht,d,.158,0xababa3);
 box(detail,u,h+ht+.05,v,w+.14,.1,d+.18,.158,0xd5d3cc);
 box(detail,u,h+ht+.14,v,d*.73,.09,d*.73,.158,0x52595a,solid,pole)
 }}
}
function construct(){
 for(let b of D.b){
  // Their cutaway volumes and entrance bays must stay open for visitors.
  if((b.id===60912000||b.id===54509111)&&D.adminOverride)continue;
  if(typeof replacesQuad==="function"&&replacesQuad(b.id))continue;
  if(typeof replacesRoth==="function"&&replacesRoth(b.id))continue;
  if(b.id===54721788||b.id===54723529||(D.wangOverride&&b.id===60911998))continue;
  architecture(b);for(let [p,h] of b.extra)if(h-b.h>1.2)architecture(b,p,h-b.h,b.y+b.h,true)
 }
 addStallerPass(T,detail,D);
 if(typeof addQuadFrontage==="function")addQuadFrontage(T,detail,D);
 if(typeof addRothFrontage==="function")addRothFrontage(T,detail,D);
 if(typeof addEastSilhouette==='function')addEastSilhouette(T,detail,D);
 wall.forEach((w,j)=>mesh(blocks,facade[j].name,w.geom(),facade[j]));
 mesh(blocks,'Roof planes',roofs.geom(),mat('Roof membrane',0xffffff,{map:stone,vertexColors:true,side:T.DoubleSide}));
 windows.forEach((w,j)=>mesh(detail,'Glazing '+j,w.geom(),wm[j],false));
 for(let o of blocks.children){let lines=new T.LineSegments(new T.EdgesGeometry(o.geometry,20),new T.LineBasicMaterial({color:0x305d6a}));build.add(lines)}
}
function terrain(atlas,blue){
 const geom=D.terrainGeometry();
 let m=mat('Campus ground',0xffffff,{map:atlas,roughness:.95});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 cell=vMapUv*2880.;
 vec2 uv2=fract(cell*1.21);
 float fleck=fract(sin(dot(floor(cell*33.),vec2(12.9898,78.233)))*43758.5453);
 float edge=min(min(uv2.x,1.-uv2.x),min(uv2.y,1.-uv2.y));
 float paving=(diffuseColor.r>diffuseColor.g*.99 && diffuseColor.r>.28)?1.:0.;
 diffuseColor.rgb*=1.+(fleck-.5)*.14*(1.-smoothstep(.005,.055,fwidth(cell.x)))-paving*.22*(1.-smoothstep(.002,.013,edge))*(1.-smoothstep(.01,.09,fwidth(cell.x)));
 `)};
 let o=mesh(land,'Campus • 6 m terrain',geom,m,false);
 let draft=new T.MeshBasicMaterial({map:blue});D.surveyMaterial=draft;D.land=o;D.earth=m;
 let wat=new Surface();
 for(let poly of D.water){if(poly===D.water[2])continue;let x=0,z=0;for(let a of poly){x+=a[0];z+=a[1]}x/=poly.length;z/=poly.length;if(Math.abs(x)>1390||Math.abs(z)>1390)continue;
 cap(poly,[],poly===D.water[2]?D.siteSurvey.pond:g(x,z)+.08,0xffffff,wat)}
 let wm=mat('Pond ripples',0x688e90,{side:T.DoubleSide,roughness:.432,metalness:.013});
 wm.map=canvas(512,512,(c,w,h)=>{c.fillStyle='#e9ffff';c.fillRect(0,0,w,h);for(let j=0;j<3600;j++){c.fillStyle=pick(['#789da755','#ffffffc0','#58808733']);c.fillRect(rnd()*w,rnd()*h,rnd()*14,.8+rnd()*1.5)}});
 D.pond=mesh(land,'Roth Pond and water',wat.geom(),wm,false);
}
