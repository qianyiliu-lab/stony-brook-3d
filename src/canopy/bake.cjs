/*
 * Bake branchlets for the WebGL campus. Each cell is an orthographic view of
 * a new, procedurally grown twig or branch cluster. Its blades use the same
 * CC0 leaf material as the site, including the CGBookcase vein normal scans.
 * RG = signed local normals mapped to [0,1]. B = linear reflectance with
 * occlusion. All three are multiplied by coverage A before hardware mipmaps.
 * A smaller, near-only texture holds colour change, transmission and vein
 * contrast. These are estimates from CC0 material scans, not measured BTDFs.
 *
 * 8x8 cells. Rows 0..2: 4 single leaves then 4 short spurs, maple/oak/oak.
 * Row 3: 8 conifer terminals with individually projected spiral needles.
 * Rows 4..7: 4 medium branchlets then 4 full clumps, in the same order.
 */
'use strict';
const fs=require('fs'),path=require('path'),{PNG}=require('pngjs'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const old=PNG.sync.read(fs.readFileSync(path.join(root,'woodland','art','sprays.png')));
const sources=require('../woodland/sources.json');
const normals=['MapleLeaf01_1K_Normal.png','OakLeaf01_1K_front_Normal.png','OakLeaf02_1K_front_Normal.png'].map(file=>{
 const art=path.join(root,'woodland','art',file),raw=path.join(root,'woodland','raw',file);
 const url=Object.keys(sources).find(k=>k.endsWith('/'+file));
 const data=fs.readFileSync(fs.existsSync(art)?art:raw);
 if(crypto.createHash('sha256').update(data).digest('hex')!==sources[url])throw Error('Check '+file);
 return PNG.sync.read(data)
});
const scans=['MapleLeaf01_1K','OakLeaf01_1K_front','OakLeaf02_1K_front'].map(base=>{
 const file=base+'_BaseColor.png';
 const url=Object.keys(sources).find(k=>k.endsWith('/'+file));
 const earlier=path.join(root,'woodland','raw',file);
 const data=fs.readFileSync(fs.existsSync(earlier)?earlier:path.join(__dirname,'raw',file));
 if(crypto.createHash('sha256').update(data).digest('hex')!==sources[url])throw Error('Check '+file);
 return PNG.sync.read(data)
});
const tissue=['BaseColor','Normal'].map(type=>{
 const file='AutumnLeaf01_1K_'+type+'.png';
 const expected=require('./sources.json')['https://cgbookcase.b-cdn.net/textures/thumbnails/AutumnLeaf01_1K/'+file];
 const data=fs.readFileSync(path.join(__dirname,'raw',file));
 if(crypto.createHash('sha256').update(data).digest('hex')!==expected)throw Error('Check '+file);
 return PNG.sync.read(data);
});
const outDir=path.resolve(__dirname,'proof');
fs.mkdirSync(outDir,{recursive:true});
const {sin,cos,atan2,hypot,min,max,PI,abs,sqrt}=Math;
const N=192,SS=2,P=N*SS,atlas=new PNG({width:N*8,height:N*8}),info=[];
const lamina=new PNG({width:N*8,height:N*4});
let state=1;
const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
const range=(a,b)=>a+(b-a)*random(),symmetric=a=>range(-a,a),clamp=(v,a=0,b=1)=>max(a,min(v,b));
const vec=(x,y,z)=>({x,y,z}), offset=(p,a,d,dz=0)=>vec(p.x+d*cos(a),p.y+d*sin(a),p.z+dz);
const lerp=(p,q,t)=>vec(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,p.z+(q.z-p.z)*t);
function make(row,col){
 state=182910+row*13244397+col*497631;
 const species=row%4,needle=species===3,mode=(row>=4?2:0)+(col>=4?1:0),variant=col%4;
 const ops=[];
 function stem(p,q,r,tip=r*.56){
  ops.push({type:'stem',p,q,r,tip,shade:range(.089,.149)});
 }
 function blade(p,angle,h,d,brightness,roll,pitch,kind=species){
  const sign=random()>.5?1:-1;
  // An oblique blade presents a narrower outline. The midrib may twist
  // independently of the local plane normal, particularly near the tip.
  const tilt=Math.sqrt(max(.035,1-roll*roll)),c=cos(angle),s=sin(angle);
  const w=d*tilt,twist=symmetric(.209),arch=symmetric(.212);
  const bend=symmetric(.104),ridge=range(.114,.327);
  const ripple=symmetric(.106),phase=range(0,2*PI);
  const scars=[];
  if(mode<=1)for(let i=0,n=mode===0?5+variant*3:2;i<n;i++){
   const u=range(.104,.884),v=range(.198,.883);
   scars.push([u,v,range(.002,.012),range(.12,.50),i%11===3&&variant===3])
  }
  ops.push({type:'leaf',p,angle,h,w,kind,brightness,roll,pitch,c,s,sign,twist,arch,bend,ridge,ripple,phase,scars});
 }
 function sprig(start,tip,n,size,depth,wide=1){
  const a0=atan2(tip.y-start.y,tip.x-start.x),len=hypot(tip.y-start.y,tip.x-start.x);
  const curve=symmetric(.134),w=mode===1?.0092:mode===2?.0052:.0024,phase=symmetric(.13);
  const lateral=t=>offset(lerp(start,tip,t),a0+PI/2,curve*len*sin(PI*t),phase*len*sin(PI*t));
  for(let i=0;i<3;i++)stem(lateral(i/3),lateral((i+1)/3),w*(1-.186*i),w*(.814-.186*i));
  const opposite=species===0;
  const baseRoll=symmetric(.44),incline=symmetric(.38);
  for(let k=0;k<n;k++){
   const end=k===n-1,side=k%2===0?1:-1;
   if(!end&&mode>=2&&random()<.094)continue;
   const t=end?1:clamp(.075+.83*(opposite?Math.floor(k/2)*2+.66:k+.56)/(n-1)+symmetric(.033),.06,.942);
   const p=lateral(t),q=lateral(t-.061);
   const angle=atan2(p.y-q.y,p.x-q.x)+(end?symmetric(.228):side*range(.63,1.445)*wide);
   const scale=size*range(.728,1.247)*(.931+.108*t);
   const pitch=clamp(incline+symmetric(.78),-.936,.908);
   const roll=clamp(baseRoll+symmetric(.755),-.969,.969);
   const width=range(.704,1.202);
   const axial=scale*sqrt(max(.17,1-pitch*pitch));
   const lift=scale*symmetric(.383),neck=scale*range(.051,.198);
   const socket=offset(p,angle,neck,lift*.25+.001);
   const foot=offset(socket,angle,axial*.135,lift*.12);
   stem(p,foot,scale*.014,scale*.01);
   const k0=(species===1||species===2)&&random()<.24?3-species:species;
   const oak=mode===1&&(k0===1||k0===2);
   blade(socket,angle,axial*(oak?1.149:1),scale*width*(oak?k0===1?.795:.713:1),
         depth*range(.641,1.279)*(.871+.21*t),roll,pitch,k0)
  }
 }
 function evergreen(){
  // A curved central shoot with shorter lateral forks. The needle tips
  // spiral in 3D about each shoot before projection into the tile.
  const root=vec(.5,.034,.4),tip=vec(.5+symmetric(.112),.895,.464+symmetric(.08));
  const length=mode===3?.0231:mode===2?.0328:col<4?.074:.061;
  function axis(p,q,main,order=0){
   const angle=atan2(q.y-p.y,q.x-p.x),span=hypot(q.x-p.x,q.y-p.y);
   const curve=symmetric(.125),dz=symmetric(.092),phase=range(0,2*PI);
   const path=t=>offset(lerp(p,q,t),angle+PI/2,curve*span*sin(t*PI),dz*span*sin(t*PI));
   const radius=(main?.0056:order===2?.00198:.0038)*(mode===3?.653:1);
   for(let i=0;i<7;i++){
    stem(path(i/7),path((i+1)/7),radius*(1-.09*i),radius*(.91-.09*i))
   }
   const n=Math.floor(span*range(182,265)*(mode===3?2.31:mode===2?1.82:1));
   const tone=range(.819,1.142);
   for(let i=0;i<n;i++){
    if(random()<.06)continue;
    const t=(main?.091:.031)+(main?.906:.961)*(i+.72)/n;
    const foot=path(t),previous=path(t-.013);
    const a=atan2(foot.y-previous.y,foot.x-previous.x),phi=phase+2.39996*i+symmetric(.227);
    const yaw=range(.667,1.427)-.39*t**6;
    const len=length*range(.675,1.282)*(.897+.21*sin(t*PI));
    const end=offset(offset(foot,a,len*cos(yaw)),a+PI/2,len*sin(yaw)*cos(phi),len*sin(yaw)*sin(phi));
    const nx=cos(a+PI/2)*cos(phi),ny=sin(a+PI/2)*cos(phi);
    const width=range(.00152,.00221)*(mode>=2?.47:1),shade=range(.29,.683)*tone*(.914+.211*t);
    ops.push({type:'needle',p:foot,q:end,r:width,tip:width*.39,shade,nx,ny})
   }
   return path;
  }
  function fan(base,end,count,scale){
   const path=axis(base,end,true);
   for(let i=0;i<count;i++){
    const t=.041+.798*(i+range(.22,.75))/count,origin=path(t),prev=path(t-.022);
    const drift=i%2===0?-1:1;
    const a=atan2(origin.y-prev.y,origin.x-prev.x)+drift*range(.604,1.323);
    const point=offset(origin,a,scale*range(.293,.468)*(1.-.29*t),scale*symmetric(.197));
    point.x=clamp(point.x,.114,.886);point.y=min(point.y,.896);
    const branch=axis(origin,point,false,1);
    const forks=4+((i+variant)%3);
    for(let j=0;j<forks;j++){
     const v=.058+.872*(j+range(.13,.76))/forks;
     const p=branch(v),from=branch(v-.05);
     const angle=atan2(p.y-from.y,p.x-from.x)+(j%2?-1:1)*range(.463,1.07);
     const q=offset(p,angle,scale*range(.087,.209)*(1.-.29*v),scale*symmetric(.111));
     q.x=clamp(q.x,.065,.935);q.y=clamp(q.y,.071,.934);
     axis(p,q,false,2);
    }
   }
  }
  if(mode===2){
   fan(vec(.5,.052,.39),vec(.50+symmetric(.111),.891,.474),9+variant%3,1);
   return
  }
  if(mode===3){
   // Coarse stencils have more than one overlapping branch system. Keep
   // the stagger of living shoots, even as clusters shrink to a few pixels.
   const base=vec(.51,.28,.46);
   fan(base,vec(.5+symmetric(.07),.928,.49),9,.76);
   for(let i=0;i<6;i++){
    const level=i>>1,s=i%2===0?-1:1;
    const p=offset(base,PI/2+.19*s,.117*level,symmetric(.14));
    const q=vec(.5+s*range(.243,.395),.178+.304*level+symmetric(.079),.477+symmetric(.249));
    fan(p,q,7,range(.381,.537));
   }
   return
  }
  const main=axis(root,tip,true);
  const count=5+col%4;
  for(let i=0;i<count;i++){
   const t=.062+.814*(i+range(.153,.869))/count;
   const joint=main(t),prev=main(t-.02);
   const a=atan2(joint.y-prev.y,joint.x-prev.x)+(i%2===0?-1:1)*range(.493,1.051);
   const len=range(.257,.426)*(1-.324*t);
   const branch=offset(joint,a,len,symmetric(.141));
   branch.x=clamp(branch.x,.096,.904);branch.y=min(branch.y,.899);
   axis(joint,branch,false);
  }
 }
 if(needle)evergreen();
 else if(mode===0){
  const a=PI/2+symmetric(.041),p=vec(.50,.051,.3),r=.008;
  stem(vec(.5,.023,.292),offset(p,a,.149),r,r*.71);
  blade(p,a,.936,.99,range(.853,1.044),symmetric(.38),symmetric(.214))
 }else if(mode===1){
  const stemTip=vec(.514+symmetric(.115),.58+symmetric(.074),.319+symmetric(.021));
  sprig(vec(.5,.037,.3),stemTip,variant===0?5:7,.394,1);
 }else if(mode===2){
  const p=vec(.5,.039,.36),q=vec(.5+symmetric(.084),.796,.396);
  const leaves=5,reach=.164,density=6+variant%3;
  sprig(p,q,leaves+2,reach,.93);
  for(let i=0;i<density;i++){
   const t=(i+.46)/density,side=i%2===0?1:-1;
   const start=lerp(p,q,.095+.67*t);
   const angle=PI/2+(range(.73,1.578)-.29*t)*side;
   const end=offset(start,angle,range(.173,.401)*(1-.183*t),symmetric(.174));
   sprig(start,end,leaves,reach*range(.87,1.2),range(.854,1.15));
  }
  const u=lerp(p,q,.196),v=offset(u,PI/2+symmetric(.54),.321,.205);
  sprig(u,v,leaves,reach*1.01,1);
 }else{
  const core=vec(.5,.495,.52);
  const phase=range(0,PI*2),n=10,reach=.084;
  // Spread branch axes over a ball. Smaller forks in front of and behind
  // one another give variable coverage and soft mottling at the coarse mips.
  const branches=[];
  for(let i=0;i<n;i++){
   const z=(i+.5)/n*2-1,r=sqrt(1-z*z),a=phase+2.399963*i+symmetric(.134);
   const ray=range(.164,.346),seed=offset(core,a,ray*r,z*ray);
   branches.push({seed,a,r,z});
  }
  for(let j=0;j<4;j++){
   const a=phase+j*1.587+symmetric(.4),r=range(.07,.43),z=j===1?-.69:.731;
   branches.push({seed:offset(core,a,range(.17,.268)*r,.33*z),a,r,z})
  }
  for(const {seed,a,r,z} of branches){
   const start=lerp(core,seed,.64),base=offset(seed,a,.047*r,.047*z);
   stem(core,start,.0054,.0034);
   stem(start,base,.0035,.0025);
   const shade=range(.798,1.158)*(.965+.179*z);
   for(let j=0;j<3;j++){
    const b=a+(j-1.5)*.952+symmetric(.49);
    const end=offset(base,b,range(.052,.145),symmetric(.062));
    sprig(base,end,7,reach*range(.91,1.122),shade)
   }
  }
 }
 // Fit the projection without chopping off the small terminal leaves.
 let minX=0,maxX=1,minY=0,maxY=1;
 const pad=(x,y)=>{minX=min(minX,x);maxX=max(maxX,x);minY=min(minY,y);maxY=max(maxY,y)};
 for(const b of ops)if(b.type==='leaf')for(const t of [.03,.22,.53,.77,.90,1.])for(const edge of [-1,1]){
  const d=edge*b.w*(t>.92?.264:t<.06?.216:.571);
  pad(b.p.x+b.c*b.h*t+b.s*d,b.p.y+b.s*b.h*t-b.c*d)
 }
 const rootAligned=mode!==3;
 const fit=mode===0?(row===2&&col===1?.878:.913):.954/max(rootAligned?2*max(maxX-.5,.5-minX):maxX-minX,maxY-minY);
 const shifted=p=>vec(.5+fit*(p.x-(rootAligned?.50:.5*(minX+maxX))),rootAligned?.022+fit*(p.y-(mode?minY:0)):.50+fit*(p.y-.5*(maxY+minY)),p.z);
 let layer=new Float32Array(P*P).fill(-10),red=new Float32Array(P*P),green=new Float32Array(P*P),blue=new Float32Array(P*P);
 const pigment=new Float32Array(P*P),transmission=new Float32Array(P*P),vascular=new Float32Array(P*P);
 function drawStem(b){
  const p=shifted(b.p),q=shifted(b.q),x=q.x-p.x,y=q.y-p.y,k=x*x+y*y;
  if(k<1e-10)return;
  const m=max(.64/P,b.r*fit);
  for(let j=max(Math.floor((min(q.y,p.y)-m)*P),1);j<min((max(q.y,p.y)+m)*P,P-1);j++)
  for(let i=max(Math.floor((min(q.x,p.x)-m)*P),1);i<min((max(q.x,p.x)+m)*P,P-1);i++){
    const u=(i+.5)/P-p.x,v=(j+.5)/P-p.y,t=clamp((u*x+v*y)/k),w=max(.49/P,(b.r+(b.tip-b.r)*t)*fit);
    if((u-x*t)**2+(v-y*t)**2>w*w)continue;
    const z=p.z+(q.z-p.z)*t,idx=j*P+i;
    if(z<layer[idx])continue;
    layer[idx]=z;
    red[idx]=.5+.401*(b.nx||0);green[idx]=.5+.401*(b.ny||0);
    blue[idx]=b.shade*(b.type==='needle'?.789+.4*t:1);
    if(mode<2){
     pigment[idx]=b.type==='needle'?clamp(.147+.561*t+.36*b.shade):.5;
     transmission[idx]=b.type==='needle'?.447+.338*t:0;
     vascular[idx]=0
    }
  }
 }
 function drawLeaf(b){
  const {c,s,sign,roll,pitch,kind,phase,bend,arch,ripple,ridge,twist,brightness}=b;
  const h=b.h*fit,w=b.w*fit,p=shifted(b.p),e=p.x+c*h,f=p.y+s*h,radius=w*.748;
  const cut=old.width/4,vein=normals[kind],tone=mode<2?.528:.556;
  for(let j=max(Math.floor((min(f,p.y)-radius)*P),1);j<min((max(f,p.y)+radius)*P,P-1);j++){
   const y=(j+.5)/P-p.y;
   for(let i=max(Math.floor((min(e,p.x)-radius)*P),1);i<min((max(e,p.x)+radius)*P,P-1);i++){
    const x=(i+.5)/P-p.x,t=(x*c+y*s)/h;
    if(t<0||t>1)continue;
    const lateral=(x*s-y*c)/w;
    const center=bend*sin(t*PI);
    const variance=1+twist*sin((t-.44)*PI)+ripple*sin(phase+10*t)+.042*sin(30*t-2*phase);
    const edge=(lateral-center)/variance;
    if(abs(edge)>.502)continue;
    const u=clamp(.5+edge*sign,0,.99999);
    const v=t+arch*abs(edge)*sin(PI*t);
    if(v<0||v>=1)continue;
    const px=(u*cut)|0,py=((1-v)*cut)|0,j0=4*((kind*cut+py)*old.width+px);
    if(old.data[j0+3]<120)continue;
    const z=p.z+h*(t*pitch*.648+lateral*roll*.647+(.09*sin(PI*t)-.093*abs(edge)));
    const idx=j*P+i;
    if(z<layer[idx])continue;
    // Pale speckling and the occasional naturally perforated tip.
    let freckle=1;
    for(const [a,b0,width,amount,hole]of b.scars){
     const d=((u-a)**2+(v-b0)**2)/(width*width);
     if(d<1)freckle*=hole&&d<.53?0:1-amount*(1-d)
    }
    if(freckle===0)continue;
    let sx=-roll,sy=-pitch,patina=1;
    if(mode<=1){
     const nu=clamp(kind===0?(u-.49)/(.928*.97)+.447:(u-.49)/(.928*.97)+.5,.001,.999);
     const nv=clamp(kind===0?(v-.038)/(.928*1.24)+.16:(v-.038)/.928,.001,.999);
     const index=4*((nu*vein.width|0)+((1-nv)*vein.height|0)*vein.width);
     sx+=(vein.data[index]/127.5-1)*1.237*sign;sy-=(vein.data[index+1]/127.5-1)*1.218;
     // Sample the pigment and fine relief inside one scan lobe only;
     // it contributes natural senescence, never a fourth species shape.
     const q=variant%2?1:0;
     const U=q?.267+(u-.5)*.117-(v-.50)*.221:.801+(u-.5)*.142-(v-.5)*.072;
     const V=q?.428+(v-.5)*.093+(u-.5)*.136:.547+(v-.5)*.102+.055*(u-.5);
     const ix=4*((U*tissue[0].width|0)+(V*tissue[0].height|0)*tissue[0].width);
     const grain=tissue[0].data,n=tissue[1].data;
     const luma=(grain[ix]*.561+grain[ix+1]*.337+grain[ix+2]*.102);
     patina=clamp(1+(luma-(q?178:151))*.00636,.449,1.32);
     sx+=(n[ix]/127.5-1)*.559;sy-=(n[ix+1]/127.5-1)*.559;
     const base=scans[kind].data;
     const R=base[index],G=base[index+1],B=base[index+2];
     // Keep high-frequency relief in narrow veins as the source scans are
     // projected down to the atlas. Compare a point to its two flanks, so
     // one bright edge at the blade's perimeter does not become a vein.
     const dx=4*Math.round(.007*vein.width),dy=4*vein.width*Math.round(.005*vein.height);
     const flanks=(index>=dy&&index+dy<base.length)?
       min(max(base[index+1-dx],base[index+1+dx]),max(base[index+1-dy],base[index+1+dy])):G;
     const ridgeLuma=clamp((G-flanks-1)*.032);
     const chroma=clamp(.0123*(R-G+(kind===0?25:34))+.0118*(G-(kind===0?146:105)));
     const midrib=clamp(.917*chroma+1.043*ridgeLuma);
     patina*=.986+.28*midrib;
     const tissueTint=(grain[ix+1]-grain[ix]+(q?30:89))*.0086;
     const dry=clamp(.5+.246*sin(phase)+.092*cos(7.13*u+3.775*v-phase)+.231*tissueTint
                        +.084*(t-.5)+.056*abs(edge)+.097*midrib);
     const thickness=clamp(.674+.011*(G-.428*R-.572*B-33)-.438*midrib);
     pigment[idx]=dry;
     transmission[idx]=clamp((.243+.737*thickness)*freckle,.083,.929);
     vascular[idx]=midrib
    }
    sx+=Math.tanh(27*edge)*ridge+twist*(t-.5)+ripple*cos(v*11+phase);
    sy+=.241*(t-.41)+arch*abs(edge)*1.67;
    let nx=sx*s+sy*c,ny=-sx*c+sy*s;
    if(mode>=2){
      nx+=.61*((i+.5)/P-.50);ny+=.635*((j+.5)/P-(mode===2?.57:.5));
    }
    const inv=.486/max(1,hypot(nx,ny));
    red[idx]=.5+nx*inv;green[idx]=.5+ny*inv;
    const detail=clamp((old.data[j0]/255-.838)*(mode===0?2.28:1.593)+.999,.42,1.385);
    blue[idx]=clamp(tone*detail*patina*brightness*freckle*(.816+.274*t-.112*abs(edge)),.054,.958);
    layer[idx]=z;
   }
  }
 }
 for(const op of ops)if(op.type==='leaf')drawLeaf(op);else drawStem(op);
 const taps=[];
 for(let n=0;n<16;n++){
  const d=(n+.81)/16*P*(mode===3?.193:.126),a=2.39996*n;
  taps.push([Math.round(cos(a)*d),Math.round(sin(a)*d),d/P]);
 }
 let coverage=0,sum=0,border=0;
 const q=(v,step=1)=>Math.min(255,Math.round(v*255/step)*step);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let r=0,g=0,b=0,a=0,p=0,t=0,w=0;
  for(let jj=0;jj<SS;jj++)for(let ii=0;ii<SS;ii++){
   const x=i*SS+ii,y=j*SS+jj,k=x+P*y;
   if(layer[k]<-9.99)continue;
   let shade=0;
   if(mode>0)for(const [di,dj,rad]of taps){
    if(x+di<0||x+di>=P||y+dj<0||y+dj>=P)continue;
    if(layer[k+di+P*dj]>layer[k]+.238*rad)shade+=.0625;
   }
   const occlusion=1.-(mode===1?.54:.749)*shade;
   r+=red[k];g+=green[k];b+=blue[k]*occlusion;a++;
   if(mode<2){p+=pigment[k];t+=transmission[k];w+=vascular[k]}
  }
  const k=4*((row*N+(N-1-j))*atlas.width+col*N+i),f=1/(SS*SS);
  coverage+=a*f;sum+=b*f;
  if(i===0||i===N-1||j===0||j===N-1)border+=a;
  atlas.data[k]=q(r*f,2);atlas.data[k+1]=q(g*f,2);atlas.data[k+2]=q(b*f,2);atlas.data[k+3]=q(a*f);
  if(mode<2){
   lamina.data[k]=q(p*f,4);lamina.data[k+1]=q(t*f,4);lamina.data[k+2]=q(w*f,4);lamina.data[k+3]=q(a*f)
  }
 }
  return {row,col,sprigs:ops.filter(o=>o.type!=='stem').length,coverage:+(coverage/N/N).toFixed(4),
        reflectance:+(sum/coverage).toFixed(4),border}
}
for(let row=0;row<8;row++){
 for(let col=0;col<8;col++)info.push(make(row,col));
 console.log(row,'coverage',info.slice(-8).map(cell=>cell.coverage.toFixed(3)).join(' '),'edge hits',info.slice(-8).reduce((s,c)=>s+c.border,0));
}
const png=PNG.sync.write(atlas,{deflateLevel:9}),digest=crypto.createHash('sha256').update(png).digest('hex');
const details=PNG.sync.write(lamina,{deflateLevel:9}),detailHash=crypto.createHash('sha256').update(details).digest('hex');
const js='// Canopy directional masks. See canopy/README.md and canopy/bake.cjs\nwindow.SBU_WOODLAND.sprigs="data:image/png;base64,'+png.toString('base64')+'";\n'+
  'window.SBU_WOODLAND.lamina="data:image/png;base64,'+details.toString('base64')+'";\n';
fs.writeFileSync(path.join(outDir,'atlas.png'),png);
fs.writeFileSync(path.join(outDir,'atlas-stats.json'),JSON.stringify({digest,bytes:png.length,detailHash,detailBytes:details.length,info},null,2));
fs.writeFileSync(path.join(outDir,'pack.js'),js);
if(process.argv.includes('--save')){
 fs.writeFileSync(path.join(__dirname,'sprigs.png'),png);
 fs.writeFileSync(path.join(__dirname,'lamina.png'),details)
}
console.log('Atlas',png.length,'bytes',digest,'lamina',details.length,'bytes',detailHash)

