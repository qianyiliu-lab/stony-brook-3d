function woodlandFloor(x,z){
 if(D.floorY)return D.floorY(x,z);
 return Math.hypot(x-117.88,z-41.98)<18.5?-.235:g(x,z)
}
// Four seats are observed OSM nodes. The east bank pair and north landing
// are positions visually matched to the NYS leaf-off ortho, to about a metre.
const rothSeats=[
 [-85.23,400.10,.972,.235,1],[-84.48,396.8,.966,.259,1],
 [-50.92,370.7,-.999,.015,0],[-51.65,362.4,-.992,-.122,0],
 [-55.15,333.76,-.946,.325,0],[-100.32,332.12,.995,.099,0],
 [-115.83,379.21,.999,-.037,0],[-116.22,381.66,.999,.022,1]
];
D.shoreSeats=rothSeats.map(([x,z,a,b,red],id)=>{
 const yaw=Math.atan2(a,b);
 return {id,x,z,yaw,red,facing:[Math.sin(yaw),Math.cos(yaw)],
  get floor(){return woodlandFloor(x,z)+.026},get h(){return this.floor+.455},get seatY(){return this.h}}
});
// Oriented clearance for both bank planting and the residence front hedges.
// A circle tests against the bench footprint plus a metre of open foot room.
D.shoreSeatNear=(x,z,radius=0)=>D.shoreSeats.some(seat=>{
 const [fx,fz]=seat.facing,dx=x-seat.x,dz=z-seat.z,
       across=Math.abs(dx*fz-dz*fx),along=dx*fx+dz*fz;
 const u=Math.max(0,across-.992),v=Math.max(0,-.406-along,along-1.061);
 return u*u+v*v<=radius*radius
});
function atEvergreen(x,z){
 return z>345&&z<370&&[[-90.5,365.5],[-94.8,357.9],[-109.8,349.2],[-31.3,349.3]]
  .some(([x1,z1])=>(x-x1)**2+(z-z1)**2<1.6)
}
function addWaterfront(parent,atlas,rng){
 if(!D.water?.[2]||!D.siteSurvey)return;
 const bank=group('Roth Pond • shoreline',parent),wood=new Surface(),metal=new Surface(),walk=new Surface(),curb=new Surface();
 // Traced from OSM 544681735/6, 717932462 and 635869123. Catmull-Rom
 // interpolation softens the corners. Widths are visual estimates.
 const loop=[[-56.27,313.99],[-73.95,292.22],[-100.25,309.59],[-100.96,314.51],
 [-104.53,339.18],[-82.87,363.65],[-79.6,370.1],[-78.36,378.51],[-86.61,383.78],
 [-89.74,393.87],[-91.23,398.67],[-91.79,414.07],[-71.98,422.29],[-64.5,424.21],
 [-56.63,426.11],[-38.72,417.62],[-40.75,404.12],[-39.72,397.01],[-44.07,384.84],[-48.31,367.99],[-46.07,355.67],
 [-47.94,336.1],[-48.95,333.4],[-50.29,329.87]];
 function path(points,width,loop=false,base=.022){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,0,z)),loop,'catmullrom',.198);
  const length=curve.getLength(),n=Math.ceil(length/.32);
  let prev=null;
  const steps=[-.536,-.5,-.346,-.16,0,.16,.346,.5,.536];
  for(let i=0;i<=n;i++){
   const t=i/n,u=curve.getPointAt(t),d=curve.getTangentAt(t),row=[];
   for(let j=0;j<steps.length;j++){
    const f=steps[j],x=u.x-f*d.z*width,z=u.z+f*d.x*width;
    const lift=base+(Math.abs(f)>.5?-.017:.008*(1-f*f*3));
    row.push([x,woodlandFloor(x,z)+lift,z])
   }
   if(prev)for(let k=0;k<steps.length-1;k++){
    const edge=k===0||k===steps.length-2;
    const col=edge?C(0x978e7a):C(0xffffff).multiplyScalar((.996-.10*Math.abs(steps[k]))*(.984+rng()*.032));
    (edge?curb:walk).quad(prev[k],prev[k+1],row[k+1],row[k],
      (steps[k+1]-steps[k])*width/2.36,length/n/2.36,col,steps[k]*width/2.36,(i-1)*length/n/2.36)
   }
   prev=row
  }
 }
 path(loop,2.86,true);
 path([[-104.5,339.18],[-114.31,337.99],[-132.25,335.84]],2.9,false,.014);
 path([[-49.60,331.64],[-57.10,334.50]],4.14,false,.042);
 path([[-48.95,333.40],[-34.97,333.36]],2.89,false,.015);
 // Two weathered timber and metal seat profiles, dimensioned to a 455 mm
 // sitting surface. Lower the four feet independently into irregular grade.
 for(const seat of D.shoreSeats){
  const {x,z,floor,red,facing:[dx,dz]}=seat;
  function B(batch,u,v,t,w,b,d,col,tilt=0){
   let points=[];
   for(let a of [-.5,.5])for(let [j,k] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
    let r=u+a*w,m=v+j*b*cos(tilt)-k*d*sin(tilt),n=t+j*b*sin(tilt)+k*d*cos(tilt);
    points.push([x+r*dz+n*dx,floor+m,z-r*dx+n*dz])
   }
   for(let [i,j,k,l] of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
    batch.quad(points[i],points[j],points[k],points[l],w,Math.max(b,d),col)
  }
  const frame=red?0x6d3029:0x343b38,cedar=red?[0xa43c30,0x963b30,0xa04a40]:[0x815032,0x916645,0x936444,0x936035];
  const pick=()=>cedar[Math.floor(rng()*cedar.length)];
  for(const side of [-1,1]){
   const u=side*.697;
   for(const s of [-1,1]){
    const t=s*.169;
    const offset=woodlandFloor(x+u*dz+t*dx,z-u*dx+t*dz)-floor;
    B(metal,u,.182+offset*.50,t,.061,.432-offset,.072,frame);
    B(metal,u,.024+offset,t,.154,.06,.182,frame)
   }
   B(metal,u,.383,0,.085,.074,.565,frame);
   B(metal,u,.613,-.248,.056,.55,.063,frame,-.173);
   B(metal,u,.496,.165,.051,.273,.053,frame);
   B(metal,u,.625,-.01,.056,.039,.416,frame);
   B(wood,u,.645,-.01,.070,.017,.428,pick());
   for(let j=0;j<5;j++){
    const y=.535+j*.080,k=-.176-j*.014;
    B(metal,u,y,k+.021,.013,.014,.006,0x767275,-.173);
    B(metal,u,y,k-.036,.012,.013,.011,0x423d36,-.173)
   }
   for(let j=0;j<7;j++)B(metal,u,.456,j*.072-.214,.014,.004,.014,0x888579)
  }
  B(metal,0,.236,-.102,1.412,.044,.052,frame);
  for(let j=0;j<7;j++)B(wood,0,.436,j*.072-.214,1.827,.038,.062,pick());
  for(let j=0;j<5;j++)B(wood,0,.535+j*.080,-.176-j*.014,1.817,.07,.037,pick(),-.173)
 }
 const grit=canvas(512,512,(ctx,W,H)=>{
  const pix=ctx.createImageData(W,H);
  for(let i=0;i<pix.data.length;i+=4){
   let x=(i/4)%W,y=Math.floor(i/4/W),u=90+25*(rng()+rng()-.97)+4*sin(tau*(x+2*y)/512);
   if(rng()<.022)u+=rng()*62;
   pix.data[i]=u+2;pix.data[i+1]=u+1;pix.data[i+2]=u;pix.data[i+3]=255
  }
  ctx.putImageData(pix,0,0)
 });
 groundFinish(bank,walk,'Roth • asphalt footpath',{map:grit,shadows:false});
 groundFinish(bank,curb,'Roth • trail edging',{shadows:false});
 groundFinish(bank,wood,'Roth • weathered seat boards',{roughness:.63});
 groundFinish(bank,metal,'Roth • bench castings',{roughness:.46,metalness:.31});
 // Low, uneven margins, interrupted for access and backed by the existing
 // grass tufts. Thin lapped blades and brown soil follow the actual shoreline.
 const riparian=new Surface(),shore=new Surface(),pebbles=new Surface(),water=D.water[2];
 const level=D.siteSurvey.pond;
 // A continuous band of dark wet soil fades into irregular ochre dry gravel.
 const shoreRand=(()=>{
  let seed=410628;
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 })();
 const bankMap=canvas(512,256,(ctx,W,H)=>{
  const pixels=ctx.createImageData(W,H),p=pixels.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const t=1-y/H,k=(y*W+x)*4,a=x*tau/W;
   let n=shoreRand()*.96+.075*sin(a*5+sin(a*2+y*.057))+.05*cos(a*9+y*.2);
   let e=1-.083*cos(a*3.0)-.087*sin(a*5)+.17*(n-.9);
   let lum=(.39+.601*t)*(.81+.52*n+.051*cos(a*8+sin(.21*y)));
   if(shoreRand()<.108)lum*=.39+shoreRand()*2.75;
   p[k]=100*lum;p[k+1]=87*lum;p[k+2]=66*lum;
   p[k+3]=255*clamp((e-t)*5,0,1)
  }
  ctx.putImageData(pixels,0,0)
 });
 function pebble(P,a){
  const r=.022+.170*(shoreRand()**2.1),wide=.5+shoreRand()*.42;
  const h=r*(.32+shoreRand()*.67);
  const color=C(shoreRand()<.42?0xae966d:0x869188).multiplyScalar(.237+.5*shoreRand());
  const spin=(x,y,z)=>[P[0]+r*(cos(a)*x-sin(a)*z),P[1]+y*h,P[2]+r*(sin(a)*x+cos(a)*z)];
  const outer=[],inner=[];
  for(let i=0;i<5;i++){
   let u=tau*i/5,ra=.82+.29*shoreRand(),ax=cos(u)*ra,az=sin(u)*ra*wide;
   outer.push(spin(ax,-.49,az));
   inner.push(spin(ax*.65,.54+.18*shoreRand(),az*.61))
  }
  for(let i=0;i<5;i++){
   const j=(i+1)%5;
   pebbles.quad(outer[i],inner[i],inner[j],outer[j],1,1,color)
  }
  pebbles.quad(...inner.slice(0,4).reverse(),1,1,color);
  const b=pebbles.v.length/3-4;
  pebbles.v.push(...inner[4]);pebbles.c.push(color.r,color.g,color.b);pebbles.uv.push(0,0);
  pebbles.f.push(b,b+3,b+4)
 }
 let offset=0;
 for(let i=1;i<water.length;i++){
  let [x,z]=water[i-1],[X,Z]=water[i],len=Math.hypot(X-x,Z-z);
  if(len<.01)continue;
  const ux=(X-x)/len,uz=(Z-z)/len;
  const n=Math.ceil(len/.35),outside=inside(x+ux*len*.5-uz*.46,z+uz*len*.5+ux*.46,water)?-1:1;
  const point=(f,dist,lift)=>{
   const a=x+ux*f-uz*dist*outside,b=z+uz*f+ux*dist*outside;
   return [a,woodlandFloor(a,b)+lift,b]
  };
  for(let j=0;j<n;j++){
   const t=j*len/n,s=(j+1)*len/n;
   const shade=C(0xffffff).multiplyScalar(.87+.165*rng());
   const span=v=>.27+.136*sin((offset+v)*.79)+.10*sin((offset+v)*2.58);
   const spread=span(s)+rng()*.014;
   shore.quad(point(t,-.19,.019),point(s,-.19,.019),point(s,span(s),.017),point(t,span(t),.017),
      (s-t)/1.41,.99,shade,(offset+t)/1.41,.005);
   if(shoreRand()<.54){
    const count=1+Math.floor(shoreRand()*4);
    for(let k=0;k<count;k++){
     const f=t+shoreRand()*(s-t);
     pebble(point(f,span(f)*shoreRand()-.018,.013),shoreRand()*tau)
    }
   }
   if(sin(x*.31+t*.46)+cos(z*.43+t*.231)+rng()<.99)continue;
   let P=point(t,spread+.08+rng()*.28,-.008);
   if(P[1]<level-.022)continue;
   const clear=D.shoreSeatNear(P[0],P[2],.542);
   for(let k=0;k<17;k++){
    const a=rng()*tau,h=.102+rng()*.29,r=.08+rng()*.33;
    let o=V(...P).add(V(.12*(rng()-.5),0,.12*(rng()-.5))),q=o.clone().add(V(r*cos(a),h,r*sin(a)));
    let u=V(-sin(a),0,cos(a)).multiplyScalar(.058+.071*rng());
    const tilt=.006+rng()*.052,tint=[0x536333,0x776c31,0x758036,0x968242][Math.floor(rng()*4)];
    if(clear)continue;
    woodlandBlade(riparian,o.clone().sub(u).toArray(),o.clone().add(u).toArray(),
        q.clone().add(u).toArray(),q.clone().sub(u).add(V(0,tilt,0)).toArray(),k%3===0?2:1,1,
        tint)
   }
  }
  offset+=len
 }
 groundFinish(bank,shore,'Roth • exposed shoreline',{map:bankMap,alphaTest:.3,shadows:false});
 groundFinish(bank,pebbles,'Roth • shore gravel',{shadows:false});
 groundFinish(bank,riparian,'Roth • bank vegetation',{map:atlas,alphaTest:.32});
}
function groundFinish(parent,batch,name,{map=null,roughness=.92,metalness=.0,alphaTest=0,shadows=true}={}){
 if(!batch.v.length)return;
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness,metalness,alphaTest});
 material.name=name;
 const obj=mesh(parent,name,batch.geom(),material,shadows);obj.receiveShadow=true;return obj
}
function woodlandBlade(batch,p,q,r,s,row,col,tint){
 const u=.25*col+.001,v=.25*row+.249;
 batch.quad(p,q,r,s,.248,-.248,tint,u,v)
}
// A cutout edge rather than a raised trim covers the contact between the
// scanned humus and grass. The generated alpha is portable in GLB as well.
function rootCollarMask(map){
 const w=map.image.width,h=map.image.height;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d');
 ctx.drawImage(map.image,0,0,w,h);
 const texture=ctx.getImageData(0,0,w,h),rgba=texture.data;
 const field=new Float32Array(w*h);
 let seed=2293748;
 for(const [frequency,weight]of [[7,.091],[16,.104],[35,.102],[79,.112],[184,.112],[442,.091]]){
  const stride=frequency+1;
  const noise=new Float32Array(stride*stride);
  for(let i=0;i<noise.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   noise[i]=(seed/2147483648-1)*weight;
  }
  for(let y=0;y<h;y++){
   const t=y*frequency/h,j=t|0,v=t-j;
   for(let x=0;x<w;x++){
    const s=x*frequency/w,i=s|0,u=s-i,m=i+j*stride;
    field[x+y*w]+=(noise[m]*(1-u)+noise[m+1]*u)*(1-v)+(noise[m+stride]*(1-u)+noise[m+stride+1]*u)*v;
   }
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=x+y*w,u=x/w-.5,v=y/h-.5;
  const r=Math.sqrt(u*u+v*v)*2;
  const density=Math.min(.964,.747+field[i]+.047*(.55-rgba[4*i+1]/99));
  rgba[4*i+3]=Math.round(255*clamp(.5+(density-r)*126,0,1))
 }
 ctx.putImageData(texture,0,0);
 map.image=cv;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
 map.needsUpdate=true
}

function addStemZones(parent,entries,atlas,rng,model,soilMap){
 const humus=new Surface(),grate=new Surface(),leaves=new Surface();
 const occ=[],opacity=[],index=[];
 const hard=(x,z)=>{
  if(Math.hypot(x-117.88,z-41.98)<18.5)return true;
  if(D.toBrook){
   const [u,v]=D.toBrook(x,z);
   if(u>18&&u<121&&Math.abs(v)<5.35)return true
  }
  return false
 };
 for(const [x,z,h,w,d,az,habit] of entries){
  const plaza=hard(x,z),small=habit==='small',base=woodlandFloor(x,z);
  if(!Number.isFinite(base))continue;
  const phase=rng()*tau;
  // At Harriman the main planted bed is already furnished by the facade
  // model. Respect the measured verge on the south side of the entry trees.
  const corner=Math.abs(x+207.674)<.02&&Math.abs(z+53.652)<.02;
  const r=corner?.399:plaza?clamp(.098*w,.65,1.05):clamp((small?.094:.072)*w+.113,.29,.93);
  const radius=(a,q=1)=>r*q*(plaza?1:
    1+.055*cos(2*a+phase)+.064*sin(3*a-phase)+.042*cos(7*a+phase*.626)*q);
  function ground(a,len,lift,irregular=false){
   const l=irregular?radius(a,len/r):len;
   let X=x+l*cos(a),Z=z+l*sin(a);
   let H=plaza?base:woodlandFloor(X,Z);
   return [X,H+lift,Z]
  }
  const start=occ.length/3;
  if(!model){
   const levels=plaza?[[.04,.4],[.5,.22],[1.23,0]]:[[.13,.49],[.52,.277],[1.24,.094],[2.15,.046],[3.32,0]];
   const m=16;
   for(let j=0;j<levels.length;j++){
    const [r1,alpha]=levels[j];
    for(let k=0;k<m;k++){
     let a=tau*k/m;
     let v=ground(a,r*r1,.009, !plaza);
     occ.push(...v);opacity.push(1,1,1,alpha);
     if(j){let i=start+(j-1)*m+k,b=start+(j-1)*m+(k+1)%m;index.push(i,b,i+m,b,b+m,i+m)}
    }
   }
  }
  // A single indexed, softly shaded mulch surface with continuous UVs.
  // Its outer edge passes below grade and is never a raised cylinder.
  const n=plaza?48:19,top=humus.v.length/3,s0=sin(phase),c0=cos(phase);
  const soilLevels=plaza?[0,.50,1.017]:[0,.452,.791,1.196];
  const soilRise=(q,a)=>{
    let flutes=.0018*cos(5*a+phase)+.0017*sin(9*a-2.338*phase);
    return plaza?.012-.004*q:.026-.0225*q-.073*Math.max(0,q-.971)+flutes*clamp(q*2,0,1)
  };
  const soilTint=.824+.418*rng();
  for(let j=0;j<soilLevels.length;j++)for(let k=0;k<(j?n:1);k++){
   const q=soilLevels[j],a=tau*k/n;
   const p=ground(a,r*q,soilRise(q,a),!plaza);
   const u=p[0]-x,v=p[2]-z;
   humus.v.push(...p);
   const step=(plaza?.238:.449)/r;
   humus.uv.push(.5+step*(u*c0+v*s0),.5+step*(v*c0-u*s0));
   const t=(j===0?.074:j===1?.27+.107*rng():j===2?.742+.181*rng():.874+.275*rng())*soilTint;
   humus.c.push(t*.855,t*.91,t*1.014);
   if(j>0){
    const i=top+1+(j-1)*n+k,b=top+1+(j-1)*n+(k+1)%n;
    if(j===1)humus.f.push(top,b,i);
    else humus.f.push(i-n,b-n,b,i-n,b,i)
   }
  }
  if(plaza){
   const inner=clamp(Math.max(.062*w,.059*d,.315*r),.32*r,.681*r);
   const radial=Math.max(2,Math.round((.921*r-inner)/.114));
   function strip(a,b,r0,r1,l0,l1,tint){
    grate.quad(ground(a,r0,l0),ground(b,r0,l0),ground(b,r1,l1),ground(a,r1,l1),1,1,tint)
   }
   for(let k=0;k<n;k++){
    const a=tau*k/n,b=tau*(k+1)/n,dark=C(0x44413c).multiplyScalar(.85+.23*rng());
    strip(a,b,r*.925,r+.039,.033,.033,0x827d70);
    strip(a,b,r+.039,r+.062,.033,.002,0x584f48);
    strip(a,b,inner-.014,inner,.012,.027,0x353331);
    for(let j=0;j<=radial;j++){
     const rad=inner+(r*.914-inner)*j/radial;
     strip(a,b,rad,rad+.019,.027,.027,dark);
    }
    strip(a,a+.027,inner,r*.936,.029,.029,dark)
   }
  }
  // Fallen leaves concentrate in small groups, pressed into the lee of the
  // collar. A raised midrib and two pitched panels hold the scan silhouette.
  const count=small?8:15;
  for(let j=0;j<count;j++){
   const cluster=j%5<3;
   const a=cluster?phase+(j%3)*2.149+(rng()-.5)*.557:tau*rng();
   const len=radius(a)*(cluster?.49+.53*rng():.58+1.109*rng());
   const angle=rng()*tau,size=.058+.074*rng(),ridge=.004+.008*rng();
   const X=x+len*cos(a),Z=z+len*sin(a);
   const row=Math.floor(rng()*3),shade=C([0x985328,0xad723e,0xc78b46,0x924123,0xcca954,0xb57c45,0x815137][Math.floor(rng()*7)]);
   const co=cos(angle),si=sin(angle);
   const gl=.71+.44*rng();
   const point=(i,j)=>{
    const u=X+size*(i*co-j*si),v=Z+size*(i*si+j*co);
    const dx=u-x,dz=v-z;
    const t=Math.atan2(dz,dx),q=Math.hypot(dx,dz)/radius(t);
    const H=plaza&&q<1.071?base:woodlandFloor(u,v);
    const lift=plaza?q<1.071?.032:0:Math.max(0,soilRise(q,t))*clamp((.973-q)/.193,0,1);
    return [u,H+lift+.0026+ridge*(i===0?1:.085)+.0018*j,v]
   };
   const k=leaves.v.length/3;
   const pts=[point(-.38,-.5),point(-.38,.5),point(0,-.5),point(0,.5),point(.38,-.5),point(.38,.5)];
   const yy=pts.map(p=>p[1]);
   if(Math.max(...yy)-Math.min(...yy)>.057)continue;
   for(let i=0;i<6;i++){
    leaves.v.push(...pts[i]);
    leaves.uv.push(.001+.124*Math.floor(i*.5),.25*row+(i%2?.001:.249));
    const f=(i===2||i===3?1.06:.872)*gl;
    leaves.c.push(shade.r*f,shade.g*f,shade.b*f)
   }
   leaves.f.push(k,k+1,k+3,k,k+3,k+2,k+2,k+3,k+5,k+2,k+5,k+4)
  }
 }
 const bed=groundFinish(parent,humus,'Ground contact • soil',{shadows:false,map:soilMap,alphaTest:.384});
 if(bed&&soilMap&&!model){bed.material.bumpMap=soilMap;bed.material.bumpScale=.022}
 groundFinish(parent,grate,'Ground contact • fluted iron',{roughness:.64,metalness:.36});
 groundFinish(parent,leaves,'Ground contact • autumn leaves',{map:atlas,alphaTest:.44,shadows:false});
 if(!model&&occ.length){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(occ,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(opacity,4));
  geo.setIndex(index);
  const mat=new T.MeshBasicMaterial({color:0x221b12,side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false});
  mat.name='Woodland • diffuse contact';
  const o=new T.Mesh(geo,mat);o.name='Tree soft contact • canopy shade';o.renderOrder=-2;parent.add(o)
 }
}
// CC0 trunks, branch hierarchies and leaf clusters preprocessed in woodland/.
// The WEBGL path does not fetch any resources. A GLB export uses named proxies.
function addCanopies(parent){
 const w=window.SBU_WOODLAND,woods=group('Near trees · measured canopy',parent),original=[];
 if(!w)return {woods,original,ready:Promise.resolve(),update(){}};
 const model=new URLSearchParams(location.search).has('model');
 const loader=new T.TextureLoader(),textures={},work=[],wind={value:0};
 const multisample={value:0};
 let baseAA=null;
 const look={value:V(.822,.682,.068)};
 const setLook=({saturation=look.value.x,transmission=look.value.y,fill=look.value.z}={})=>
   look.value.set(saturation,transmission,fill);
 setLook(D.canopyLook);
 const names=Object.keys(w.trees),parts=['bole','limb','leaf'];
 function tex(key,url){
  let t;
  work.push(new Promise((accept,reject)=>{t=loader.load(url,t=>{if(key==='root humus'&&t?.image)rootCollarMask(t);accept()},undefined,reject)}));
  const mask=key==='sprigs'||key==='lamina';
  if(!key.includes('nor_gl')&&!mask)t.colorSpace=T.SRGBColorSpace;
  if(key!=='atlas'&&!mask)t.wrapS=t.wrapT=T.RepeatWrapping;
  t.flipY=false;t.anisotropy=key==='atlas'?4:3;
  t.name='Grove • '+key;textures[key]=t;return t
 }
 const foil=tex('atlas',w.atlas),bedMap=tex('root humus',w.soil);
 // Keep the original atlas on the root beds, pond and interchange proxies.
 // Its grey colour channels are distinct from the linear masks used above.
 const sprigs=model?null:tex('sprigs',w.sprigs);
 const lamina=model?null:tex('lamina',w.lamina);
 if(sprigs)sprigs.anisotropy=lamina.anisotropy=2;
 if(!model)for(const [key,url]of Object.entries(w.texture))tex(key,url);
 const ready=Promise.all(work);
 // Apply identical woody deformation to the shadow, stem, and terminal leaf
 // vertices. A separate, small torsion about the petiole flexes each blade.
 const bends=`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
   #ifdef SBU_CLUSTER
    vec3 bud=sbuCluster.xyz;
   #elif defined(SBU_TERMINAL)
    vec3 bud=sbuCluster.xyz*(32767./24000.);
   #else
    vec3 bud=position;
   #endif
   transformed=bud;
   vec2 locationXZ=instanceMatrix[3].xz;
   float kind=floor(sbuForm*.25);
   float form=sbuForm-kind*4.;
   float pine=step(2.5,kind);
   float openForm=step(.6,form)*(1.-step(1.4,form));
   float seed=locationXZ.x*.87+locationXZ.y*.174;
   float h=clamp(bud.y,0.,1.);
   float q=kind*1.571+form*2.74+.72+.714*sin(seed);
   float a=.28*sin(q+3.52*h)*h;
   float co=cos(a),si=sin(a);
   vec2 xz=mat2(co,si,-si,co)*bud.xz;
   float rise=smoothstep(.122,.546,h);
   if(pine<.5){
    float young=step(.5,kind)*(1.-step(1.5,kind));
    float weight=(form<.5?1.009:(form<1.5?1.106:1.034));
    float xw=.127*sin(q+6.*xz.x+3.*h-2.*xz.y)+.048*sin(10.*xz.y+17.*xz.x);
    float zw=.124*cos(1.46*q+7.*xz.y-6.*xz.x)+.054*sin(11.*xz.x-11.*h);
    float trunk=mix(form<.5?.936:(form<1.5?.725:.84),form<.5?.975:(form<1.5?.89:.881),young);
    xz*=mix(trunk,weight,rise)+rise*vec2(xw,zw);
    float arch=form<.5?-.071:(form<1.5?.192:.046);
    transformed.y+=rise*(1.-h)*(.114*sin(4.*bud.x+3.18*bud.z+q)+.078*sin(11.*bud.z-5.*bud.x-q)+arch);
    transformed.y+=(kind<.5?.042:kind<1.5?0.:.013)*sin(3.14159*h);
   }else{
    float branch=1.29-.612*h+.051*sin(29.*h+q);
    xz.x*=branch;
    xz.y*=branch*(1.+.052*sin(3.*q+7.*xz.x+3.*h));
    transformed.y-=.136*sin(3.14159*pow(h,1.281));
   }
   if(h<.068){
    float foot=1.-clamp((h+.002)/.068,0.,1.);
    float phi=atan(bud.x,bud.z+.00001);
    float a0=foot*foot*(.057*sin(3.*phi+q)+.061*cos(phi*5.-.683*q));
    xz*=1.+a0;
    xz+=.108*foot*foot*sin(q+2.*phi)*vec2(-xz.y,xz.x);
   }
   transformed.xz=xz+mix(.036,.013,pine)*h*vec2(sin(q+3.1*h),cos(q-2.7*h));
   float gust=sin(.73*sbuWind+locationXZ.x*.117+locationXZ.y*.096);
   transformed.xz+=.0031*h*h*vec2(sin(sbuWind*1.34+seed)+.67*gust,cos(sbuWind*1.18+seed));
   #ifdef SBU_TERMINAL
    float flutter=sbuShoot.y*(.51+.36*gust);
    float phase=seed+57.*bud.z-24.*bud.x+6.3*sbuShoot.x+2.38*sbuShoot.y;
    vec2 drift=vec2(sin(4.13*sbuWind+phase),cos(5.18*sbuWind+phase));
    transformed.xz+=.00168*h*flutter*drift;
    float ow=length(instanceMatrix[0].xyz),oh=length(instanceMatrix[1].xyz),od=length(instanceMatrix[2].xyz);
    float breadth=sqrt(ow*od);
    #ifdef SBU_CLUSTER
     // Project a small ellipsoid around each measured branch tip. Deflect
     // its centre with the parent shoot, without shearing the entire patch.
     // The current view can be the main, reflected or shadow camera.
     mat3 basis=mat3(modelViewMatrix)*mat3(instanceMatrix);
     vec3 face=isOrthographic?vec3(0.,0.,1.):
       normalize(-(modelViewMatrix*(instanceMatrix*vec4(transformed,1.))).xyz);
     vec3 right=normalize(vec3(face.z+.000001,0.,-face.x));
     vec3 above=cross(face,right);
     vec3 diag=sbuAxis0*(32767./8192.),off=sbuAxis1*(32767./8192.);
     mat3 S=mat3(diag.x,off.x,off.y,off.x,diag.y,off.z,off.y,off.z,diag.z);
     float yScale=mix(.647,.48,pine);
     float xScale=mix(.989+.056*openForm,clamp(1.292-.61*h,.768,1.147),pine);
     mat3 spin=mat3(co,0.,si,0.,1.,0.,-si,0.,co);
     mat3 envelope=spin*mat3(xScale,0.,0.,0.,yScale,0.,0.,0.,xScale)*S;
     // Build the tangent frame in the tree, independent of camera roll.
     // Parallel transport from the crown's top is smooth all the way
     // around the horizon and does not spin in a near-vertical aerial.
     mat3 projection=basis*envelope;
     vec3 ray=normalize(cross(right*projection,above*projection));
     float k=1./max(.00001,1.+ray.y);
     vec3 xAxis=ray.y>-.9999?vec3(1.-ray.x*ray.x*k,-ray.x,-ray.x*ray.z*k):
         normalize(vec3(0.,ray.z,-ray.y));
     vec3 yAxis=cross(ray,xAxis);
     vec2 corner=position.xy-sbuCluster.xy;
     transformed+=envelope*(xAxis*corner.x+yAxis*corner.y);
     #ifndef SBU_ZPASS
      vec3 tangent=projection*(xAxis*cos(sbuCluster.w)+yAxis*sin(sbuCluster.w));
      sbuTangent=normalize(tangent-face*dot(face,tangent));
      vec3 span=vec3(ow,oh,od);
      vec3 shading=(spin*normal)/(span*span*vec3(1.,yScale,1.));
      vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*shading));
     #endif
    #else
     // Deform the shoot rather than stretching a whole blade across the
     // crown's twist field. Correct lengths on narrow or tall specimens.
     vec3 local=position-bud;
     local.xz=mat2(co,si,-si,co)*local.xz;
     vec3 span=vec3(ow,oh,od);
     vec3 dims=vec3(1.,mix(.647,.48,pine),1.);
     vec3 scale=clamp(breadth/(span*dims),vec3(.63),vec3(1.42));
     scale*=clamp(.75+1.976/breadth,.836,1.236);
     float roll=(.00094+.00031*gust)*flutter*sbuCluster.w;
     transformed+=local*scale;
     transformed.y+=h*(.00146*flutter*(.81*drift.x-.49*drift.y)+roll*drift.y);
     #ifndef SBU_ZPASS
      vec3 faceN=normal;
      faceN.xz=mat2(co,si,-si,co)*faceN.xz;
      faceN.x+=flutter*.088*drift.x;
      transformedNormal=normalMatrix*(mat3(instanceMatrix)*(faceN/(span*span*dims*scale)));
      vNormal=normalize(transformedNormal);
     #endif
    #endif
    if(openForm>.5&&sbuShoot.x>.819)transformed=vec3(0.);
    // A fine branch and its coarser replacement share a rank. Change the
    // two together, anchored to the wood, including in the depth pass.
    if(sbuFade!=0.){
     float rank=sbuFade>0.?sbuShoot.w:sbuShoot.z;
     float gate=fract(rank+.769*seed);
     if(sbuFade>0.?gate<sbuFade:gate>=-sbuFade)transformed=vec3(0.);
    }
    float age=.249*sin(10.*bud.x+8.3*bud.y+17.*bud.z+q)+.154*sin(29.*bud.x-15.*h+11.*bud.z-q);
    sbuSunlit=vec4(clamp(.52+.488*h+.34*sbuShoot.x,.49,1.38),pine,
      (age+.28*(sbuShoot.x-.49)+.29*(h-.51))*(1.-pine),sbuShoot.x);
   #endif
  #endif`;
 function sway(mat,leaf,depth=false,tier=''){
  const clustered=leaf&&tier!=='near';
  mat.onBeforeCompile=shader=>{
   shader.uniforms.sbuWind=wind;
   const varying='varying vec4 sbuSunlit;\n'+(clustered?'#define SBU_CLUSTER\nvarying vec3 sbuTangent;\n':'');
   shader.vertexShader='uniform float sbuWind;attribute float sbuForm;\n'+
    (leaf?'#define SBU_TERMINAL\nattribute vec4 sbuShoot;attribute float sbuFade;\n'+varying:'')+
    (leaf?'attribute vec4 sbuCluster;\n':'')+(clustered?'attribute vec3 sbuAxis0,sbuAxis1;\n':'')+
    (depth?'#define SBU_ZPASS\n':'')+
    shader.vertexShader.replace('#include <begin_vertex>',bends);
   if(!leaf&&!depth&&mat.isMeshStandardMaterial){
    // Project the repeating bark scans in tree space. This removes UV seams
    // at openings and forks without adding a geometry pass or extra materials.
    const local='varying vec3 sbuBarkP,sbuBarkN,sbuBarkTint;\n';
    shader.vertexShader=local+shader.vertexShader.replace('#include <project_vertex>',`
     vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     vec3 local=position*dim;
     float cell=fract(sin(dot(locationXZ,vec2(19.17,17.73)))*3471.61);
     float tile=(kind<.5?.891:kind<1.5?.872:kind<2.5?.642:1.276)*(.881+.219*cell);
     float toe=1.-smoothstep(0.,.031,h);
     local.y+=.39*length(local.xz)*toe;
     sbuBarkP=local*tile+vec3(cell,fract(1.846*cell),fract(5.64*cell));
     sbuBarkP.y*=-1.;
     sbuBarkN=normal;
     float pore=.915+.086*sin(q+2.74*local.y+5.082*local.x)+.055*sin(5.7*local.z-7.18*local.y);
     float damp=mix(.184,1.,smoothstep(-.001,.017,h));
     sbuBarkTint=pore*damp*mix(vec3(1.027,.912,.791),vec3(.984,1.022,1.147),cell);
     #include <project_vertex>`);
    shader.fragmentShader=local+shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 wBark=sbuBarkN*sbuBarkN;
     wBark*=wBark;wBark/=max(dot(wBark,vec3(1.)),.0001);
     vec2 uB=sbuBarkP.zy,vB=sbuBarkP.xz,tB=sbuBarkP.xy;
     vec3 bark=wBark.x*texture2D(map,uB).rgb+wBark.y*texture2D(map,vB).rgb+wBark.z*texture2D(map,tB).rgb;
     float barkGrey=dot(bark,vec3(.27,.64,.09));
     diffuseColor.rgb*=mix(bark,vec3(barkGrey),.257)*sbuBarkTint;
    `).replace('#include <normal_fragment_maps>',`
     #ifdef USE_NORMALMAP_TANGENTSPACE
      vec3 nm=vec3(0.);
      vec3 mapA=texture2D(normalMap,uB).xyz*2.-1.;
      vec3 mapB=texture2D(normalMap,vB).xyz*2.-1.;
      vec3 mapC=texture2D(normalMap,tB).xyz*2.-1.;
      mapA.xy*=normalScale;mapB.xy*=normalScale;mapC.xy*=normalScale;
      nm+=getTangentFrame(-vViewPosition,normal,uB)*mapA*wBark.x;
      nm+=getTangentFrame(-vViewPosition,normal,vB)*mapB*wBark.y;
      nm+=getTangentFrame(-vViewPosition,normal,tB)*mapC*wBark.z;
      normal=normalize(nm);
     #endif
    `)
   }else if(!leaf&&!depth){
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\ndiffuseColor.rgb=diffuseColor.rgb*vec3(1.03,1.04,1.03)+vec3(.021,.019,.016);')
   }
   if(clustered&&depth){
    shader.fragmentShader='varying vec4 sbuSunlit;\n'+shader.fragmentShader.replace('#include <map_fragment>',
     'diffuseColor *= texture2D(map,vMapUv,(-.648+.137*step(.5,vMapUv.x))*sbuSunlit.y);');
   }
   if(leaf&&!depth){
    shader.uniforms.sbuFoliage=look;
    shader.uniforms.sbuCoverage=multisample;
    if(!clustered)shader.uniforms.sbuLamina={value:lamina};
    if(clustered){
     shader.uniforms.sbuSky={value:sunDirection};
     shader.vertexShader='uniform vec3 sbuSky;\n'+shader.vertexShader.replace('#include <shadowmap_vertex>',`
       #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
        // Evaluate incoming light on the shell facing the sun. The centre
        // plane would bisect its own perpendicular, light-facing shadow.
        float shell=length((sbuSky*mat3(modelMatrix)*mat3(instanceMatrix))*envelope);
        worldPosition.xyz+=.546*shell*length(corner)*sbuSky;
       #endif
       #include <shadowmap_vertex>`);
    }
    // Two-sided diffuse transmission with a forward lobe at grazing
    // angles. Keep directLight's shadow and avoid luminous unlit crowns.
    const scatter=T.ShaderChunk.lights_lambert_pars_fragment.replace(
     'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',`
      float nl=dot(geometryNormal,directLight.direction);
      float toward=clamp(dot(-directLight.direction,geometryViewDir),0.,1.);
      float back=toward*toward*toward;
      float density=.079+1.282*sbuBlade.y;
      float glow=sbuFoliage.y*density*(.803*max(0.,-nl)+back*(.375+.922*abs(nl))+.057);
      float dotNL=max(0.,nl)+glow*sbuSunlit.x*mix(1.,.365,sbuSunlit.y);
      vec3 hs=normalize(directLight.direction+geometryViewDir+vec3(0.,.00001,0.));
      float wax=(.021-.014*sbuBlade.z)*pow(abs(dot(geometryNormal,hs)),23.);
      reflectedLight.directSpecular+=wax*directLight.color*max(0.,nl);
      reflectedLight.directSpecular+=material.diffuseColor*directLight.color*vec3(.088,.046,.008)*glow*(1.-sbuSunlit.y);
     `);
    shader.fragmentShader=(clustered?'':'uniform sampler2D sbuLamina;\n')+
    'vec3 sbuBlade;uniform vec3 sbuFoliage;uniform float sbuCoverage;\n'+varying+shader.fragmentShader
    .replace('#include <lights_lambert_pars_fragment>',scatter)
    .replace('#include <map_fragment>',`
      #ifdef SBU_CLUSTER
       vec4 foliage=texture2D(map,vMapUv,(-.648+.137*step(.5,vMapUv.x))*sbuSunlit.y);
      #else
       vec4 foliage=texture2D(map,vMapUv);
      #endif
      #ifdef SBU_CLUSTER
       sbuBlade=vec3(.5,.712,.04);
      #else
       vec4 film=texture2D(sbuLamina,vec2(vMapUv.x,vMapUv.y*2.));
       sbuBlade=clamp(film.rgb/max(.065,film.a),vec3(0.),vec3(1.));
      #endif
      float band=mix(.312,.095,sbuSunlit.y);
      float coverage=sbuCoverage>.5?smoothstep(max(.032,alphaTest-band),alphaTest+band,foliage.a):step(alphaTest,foliage.a);
      if(coverage<.092)discard;
      vec3 info=foliage.rgb/max(.065,foliage.a);
      vec2 localNormal=info.xy*2.-1.;
      float localLight=clamp(info.z*1.588,.119,1.472);
      #ifdef SBU_CLUSTER
       // At grazing elevations several layers of overlapping horizontal
       // leaves obscure the lit tips. The near mesh accounts for this itself.
       float elevation=dot(normalize(vViewPosition),viewMatrix[1].xyz);
       localLight*=.882+.118*smoothstep(-.058,.947,elevation);
      #endif
    `)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float lum=dot(diffuseColor.rgb,vec3(.252,.66,.088));
      float shift=sbuSunlit.z+(.343*(localLight-.706)+1.39*(sbuBlade.x-.5))*(1.-sbuSunlit.y);
      float red=smoothstep(1.41,2.57,diffuseColor.r/max(lum,.002));
      vec3 amber=mix(vec3(.494,1.191,.201),vec3(2.483,1.53,.109),red);
      amber=mix(amber,vec3(.86,1.35,.237),.73*red*smoothstep(.49,.913,-shift));
      vec3 scarlet=mix(vec3(2.173,.798,.128),vec3(3.571,.229,.082),red);
      vec3 autumn=mix(amber,scarlet,step(0.,shift));
      diffuseColor.rgb=mix(diffuseColor.rgb,autumn*lum,min(.697,.925*abs(shift)));
      float amberVein=.506*max(0.,sbuBlade.z-.03)*(1.-sbuSunlit.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.765,1.473,.511)*lum,amberVein);
      vec3 needles=mix(vec3(.962,.967,1.018),vec3(1.441,1.23,.679),sbuBlade.x);
      diffuseColor.rgb*=mix(vec3(1.),needles,sbuSunlit.y);
      #ifndef SBU_CLUSTER
       float wood=1.-smoothstep(.055,.273,sbuBlade.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.03,.68,.351),wood);
       if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.049,1.081,.712),.147*(1.-sbuSunlit.y));
      #endif
      diffuseColor.rgb=mix(vec3(lum),diffuseColor.rgb,sbuFoliage.x)*localLight;
    `)
    .replace('#include <alphatest_fragment>','')
    .replace('#include <normal_fragment_maps>',`
      #ifdef SBU_CLUSTER
       vec3 lookDir=normalize(vViewPosition);
       vec3 across=cross(lookDir,sbuTangent);
       vec3 curl=sbuTangent*localNormal.x+across*localNormal.y;
       float z=sqrt(max(.077,1.-dot(localNormal,localNormal)));
       normal=normalize(.805*normalize(vNormal)+.898*curl+.259*z*lookDir);
      #else
       vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
       vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
       vec3 d0=cross(dy,normal),d1=cross(normal,dx);
       vec3 T=d0*du.x+d1*dv.x,B=-(d0*du.y+d1*dv.y);
       float k=inversesqrt(max(1.e-22,max(dot(T,T),dot(B,B))));
       normal=normalize(normal+.818*k*(T*localNormal.x+B*localNormal.y));
      #endif
    `)
    .replace('#include <opaque_fragment>',`
      outgoingLight+=sbuFoliage.z*diffuseColor.rgb+reflectedLight.directSpecular;
      gl_FragColor=vec4(outgoingLight,coverage);`);
   }
  };
  mat.customProgramCacheKey=()=>leaf?(depth?'SBU-LD9':'SBU-L9')+(clustered?'C':'B'):(depth?'SBU-BD8':mat.isMeshStandardMaterial?'SBU-BC8':'SBU-B8');return mat
 }


 const materials=new Map;
 function material(name,tier,part){
  const plants=w.trees[name],key=part==='leaf'?tier+(name.startsWith('fir')?' needles':' leaves'):plants[part]+(tier==='near'?' normal':'');
  if(materials.has(key))return materials.get(key);
  let mat;
  if(part==='leaf'){
   let needle=name.startsWith('fir');
   let cutoff=({near:.414,mid:.355,far:.337,stand:.321,skyline:.289,proxy:.205})[tier]*(needle?(tier==='near'||model?.60:.837):1);
   mat=new T.MeshLambertMaterial({map:model?foil:sprigs,alphaTest:cutoff,vertexColors:true,side:T.DoubleSide});
   if(!model){
    mat.alphaToCoverage=true;
    mat.onBeforeRender=r=>{
     const target=r.getRenderTarget();
     if(!target&&baseAA===null)baseAA=r.getContext().getContextAttributes()?.antialias;
     multisample.value=(target?target.samples>0:baseAA)?1:0
    }
   }
  }else if(model){
   mat=new T.MeshStandardMaterial({color:0x615448,side:T.DoubleSide,roughness:.88});
  }else if(part==='limb'){
   mat=new T.MeshLambertMaterial({map:textures[plants[part]],color:0xb4a08b,side:T.DoubleSide});
  }else{
   const map=textures[plants[part]];
   const tint=name==='young'?0xbdb7b2:name==='spreading'?0xfffdf8:name==='broad'?0xf9ece8:0xe3d8c9;
   mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,color:tint,roughness:.873});
   if(name==='spreading')mat.color.multiplyScalar(1.646);
   if(tier==='near'){mat.normalMap=textures[plants[part].replace('_diff_','_nor_gl_')];mat.normalScale.set(.914,-.914);if(name==='spreading')mat.normalScale.multiplyScalar(1.468)}
  }
  mat.name='Woodland • '+key;
  if(!model)sway(mat,part==='leaf',false,tier);
  materials.set(key,mat);return mat
 }
 function decode(s,Index=Int16Array){
  const str=atob(s),data=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)data[i]=str.charCodeAt(i);
  return new Index(data.buffer)
 }
 function geometry(name,tier,part){
  const piece=w.trees[name][tier==='skyline'?'proxy':tier==='stand'?'far':tier];
  if(part==='leaf'){
   if(!model&&tier!=='near')return branchlets(name,tier,decode(w.hulls[name][tier]));
   return crown(name,tier,decode(piece.leaf))
  }
  if(tier==='stand'||tier==='skyline'){
    // At very small projected sizes, keep the stem and a few asymmetric
    // forks with conventional mesh silhouettes. Never face the camera.
    const count=tier==='stand'?5:3,ss=new Surface(),r=stream(names.indexOf(name)*742+51);
    const trunk=name.startsWith('fir')?.0159:.0186;
    function pole(x,y,z,u,v,q,d,D,n){
      const point=(X,Y,Z,R,k)=>[X+R*cos(tau*k/n),Y,Z+R*sin(tau*k/n)];
      for(let i=0;i<n;i++)ss.quad(point(x,y,z,d,i),point(u,v,q,D,i),point(u,v,q,D,i+1),point(x,y,z,d,i+1),.181,1)
    }
    pole(0,-.019,0,.012,.342,.006,trunk*1.29,trunk,count);
    pole(.012,.342,.006,.041,.689,-.024,trunk,.005,count);
    if(tier==='stand')for(let k=0;k<5;k++){
      const ang=k*2.399,span=.102+.126*r();
      pole(.014,.311+.04*k,0,span*cos(ang),.554+.16*r(),span*sin(ang),.008,.003,3)
    }
    return ss.geom()
  }
  if(tier==='proxy'){
   const geo=new T.CylinderGeometry(.007,.021,.668,7);geo.translate(0,.316,0);return geo
  }
  const [v,ix]=piece[part],a=decode(v),count=a.length/8;
  const tips=part==='limb'&&tier!=='far'&&piece.shoots?decode(piece.parent||piece.shoots,Uint16Array):null;
  const capacity=count+(tips?tips.length*7:0);
  let p=new Float32Array(capacity*3),n=new Float32Array(p.length),uv=new Float32Array(capacity*2);
  for(let j=0;j<count;j++){
   const i=j*8;
   for(let k=0;k<3;k++){
    p[j*3+k]=a[i+k]/24000;n[j*3+k]=a[i+3+k]/32000
   }
   uv[j*2]=a[i+6]/2048;uv[j*2+1]=a[i+7]/2048
  }
  let used=count,indices=decode(ix,Uint16Array);
  if(tips){
   // Fine shoots connect each spray to its nearest surviving branch. Their
   // roots use the exact quantised wood positions, including the wind transform.
   const bole=decode(piece.bole[0]),leaves=decode(piece.leaf);
   const base=V(),end=V(),axis=V(),side=V(),normal=V(),lateral=V();
   const loads=piece.load?decode(piece.load,Uint8Array):null;
   const faces=new Uint32Array(indices.length+tips.length*(loads?27:3));faces.set(indices);
   let ptr=indices.length;
   const vertex=(x,y,z,nx,ny,nz,u,v)=>{
     const j=used++;
     p[3*j]=x;p[3*j+1]=y;p[3*j+2]=z;n[3*j]=nx;n[3*j+1]=ny;n[3*j+2]=nz;
     uv[2*j]=u;uv[2*j+1]=v;return j
   };
   for(let k=0;k<tips.length;k++){
     const peer=piece.parent&&tips[k]>=32768,j=tips[k]*8;
     const wood=peer?leaves:j<bole.length?bole:a,src=peer?(tips[k]-32768)*4:j<bole.length?j:j-bole.length;
     base.set(wood[src],wood[src+1],wood[src+2]).multiplyScalar(1/24000);
     end.set(leaves[4*k],leaves[4*k+1],leaves[4*k+2]).multiplyScalar(1/24000);
     axis.subVectors(end,base);
     const length=axis.length(),size=leaves[4*k+3]/24000;
     if(length<.136*size)continue;
     axis.multiplyScalar(1/length);
     lateral.set(cos(k*2.399),.43,sin(k*2.399));
     side.crossVectors(axis,lateral).normalize();
     normal.crossVectors(axis,side);
     // Near shoots have a tapered triangular cross-section. A longer shoot
     // carries a second ring on its arc; there is no second, straight
     // silhouette between the same points when looking down the branch.
     const near=tier==='near',load=loads?loads[k]:1;
     const w=clamp(length*.0227,.000257,near?.00071:.00102)*Math.min(2.12,.66+.34*Math.sqrt(load));
     const tip=vertex(end.x,end.y,end.z,normal.x,normal.y,normal.z,.3,.7);
     if(near){
      const bent=length>1.286*size||(load>1&&length>.71*size);
      const bx=base.x+axis.x*length*.512,by=base.y+axis.y*length*.512+length*.063,bz=base.z+axis.z*length*.512;
      const bw=.04*length;
      const v0=used;
      for(let q=0;q<3;q++){
       const sine=q===1?.8660254:q===2?-.8660254:0,co=q?-.5:1;
       const dx=side.x*co+normal.x*sine,dy=side.y*co+normal.y*sine,dz=side.z*co+normal.z*sine;
       vertex(base.x+dx*w,base.y+dy*w,base.z+dz*w,dx,dy,dz,.21+.048*q,.34);
       if(bent)vertex(bx+side.x*bw+dx*.689*w,by+side.y*bw+dy*.689*w,bz+side.z*bw+dz*.689*w,dx,dy,dz,.21+.048*q,.562)
      }
      for(let q=0;q<3;q++){
       const a=v0+q*(bent?2:1),b=v0+(q===2?0:q+1)*(bent?2:1);
       if(bent){
        faces[ptr++]=a;faces[ptr++]=b;faces[ptr++]=a+1;
        faces[ptr++]=a+1;faces[ptr++]=b;faces[ptr++]=b+1;
        faces[ptr++]=a+1;faces[ptr++]=b+1;faces[ptr++]=tip
       }else{faces[ptr++]=a;faces[ptr++]=b;faces[ptr++]=tip}
      }
     }else{
      const left=vertex(base.x-side.x*w,base.y-side.y*w,base.z-side.z*w,normal.x,normal.y,normal.z,.21,.34);
      const right=vertex(base.x+side.x*w,base.y+side.y*w,base.z+side.z*w,normal.x,normal.y,normal.z,.32,.34);
      faces[ptr++]=left;faces[ptr++]=right;faces[ptr++]=tip
     }
   }
   if(used>capacity||ptr>faces.length)throw Error('Tree index overflow for '+name+' / '+tier);
   indices=used>=65535?faces.slice(0,ptr):new Uint16Array(faces.subarray(0,ptr));p=p.subarray(0,used*3);n=n.subarray(0,used*3);uv=uv.subarray(0,used*2)
  }
  const geo=new T.BufferGeometry;
  for(const [id,data,stride]of [['position',p,3],['normal',n,3],['uv',uv,2]])geo.setAttribute(id,new T.BufferAttribute(data,stride));
  geo.setIndex(new T.BufferAttribute(indices,1));return geo
 }
 function stream(key){
  let state=key>>>0;
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 }
 function branchlets(name,tier,data){
  const pairs=decode(w.hulls[name].pairs[tier],Uint8Array);
  const needle=name.startsWith('fir'),mid=tier==='mid',far=tier==='far',stand=tier==='stand';
  const shape=names.indexOf(name),rng=stream(1511+3277*shape);
  const n=data.length/14,vertices=4*n;
  const positions=new Float32Array(vertices*3),colours=new Float32Array(vertices*3);
  const axes=new Float32Array(vertices*3),sprays=new Float32Array(vertices*4);
  const uv=new Float32Array(vertices*2),phase=new Uint8Array(vertices*4);
  const diagonal=new Int16Array(vertices*3),offset=new Int16Array(vertices*3);
  const indices=new Uint16Array(6*n);
  const ratio=({
   broad:[.884,1.008,.923,.859],young:[1.021,1.034,.971,.794],
   spreading:[1.046,1.067,1.014,.951],fir:[1.223,1.267,1.217,1.19],firB:[1.192,1.218,1.126,1.018]
  })[name][mid?0:far?1:stand?2:3];
  const y0=name==='young'?.696:needle?.608:.557;
  const rad=V(),bent=V();
  // Each record is a sample centre, its basal diameter, the six independent
  // entries of a symmetric matrix, and four sky visibility measurements.
  for(let i=0;i<data.length;i+=14){
   const x=data[i]/24000,y=data[i+1]/24000,z=data[i+2]/24000;
   const scale=ratio*data[i+3]/24000,sky=data[i+10]/32767;
   rad.set(x,(y-y0)*.832+.093,z).normalize();
   bent.set(data[i+11],data[i+12],data[i+13]).multiplyScalar(1/32767);
   rad.addScaledVector(bent,.838).normalize();
   const col=(mid?0:4)+Math.floor(4*rng());
   const row=4+(needle?3:name==='young'?(rng()<.756?2:1):name==='spreading'?1:0);
   const angle=needle?Math.atan2(-x,-z)+(rng()-.5)*1.18:rng()*tau;
   const co=cos(angle),si=sin(angle),off=rng();
   const variation=(.773+.37*y)*(.864+.292*rng())*(.686+.804*Math.min(.673,sky))*
    (mid?1.0:far?1.023:stand?1.023:1.015)*(name==='young'?(mid?1.129:1.174):name==='broad'?1.058:name==='fir'?1.059:needle?1.018:1.042);
   const tint=(.49*sin(12*x+8.3*y+14*z)+.46*sin(27*x-16*y+9*z)+.217*cos(55*z-12*y)+(rng()-.5)*.74)*
     (needle?(mid?.681:.542):1);
   const j=i/14,start=j*4;
   for(let corner=0;corner<4;corner++){
    const u=(corner&1)?1:-1,v=corner<2?-1:1;
    const k=corner+start,a=k*2,b=k*3,c=k*4;
    const dy=(v*co+u*si)*.5,dx=(u*co-v*si)*.5;
    positions[b]=x+dx*scale;positions[b+1]=y+dy*scale;positions[b+2]=z;
    uv[a]=(col+.5+u*.497)*.125;uv[a+1]=(row+.5-v*.497)*.125;
    colours[b]=(1+.328*tint)*variation;colours[b+1]=(1-.187*tint)*variation;colours[b+2]=(1-.284*tint)*variation;
    axes[b]=rad.x;axes[b+1]=rad.y;axes[b+2]=rad.z;
    sprays[c]=x;sprays[c+1]=y;sprays[c+2]=z;sprays[c+3]=angle;
    phase[c]=off*255;phase[c+1]=(mid?.62:.38)*255;phase[c+2]=pairs[2*j];phase[c+3]=pairs[2*j+1];
    for(let m=0;m<3;m++){diagonal[b+m]=data[i+4+m];offset[b+m]=data[i+7+m]}
   }
   const k=6*j;
   indices[k]=start;indices[k+1]=start+1;indices[k+2]=start+2;
   indices[k+3]=start+1;indices[k+4]=start+3;indices[k+5]=start+2;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(positions,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('color',new T.BufferAttribute(colours,3));
  g.setAttribute('normal',new T.BufferAttribute(axes,3));
  g.setAttribute('sbuCluster',new T.BufferAttribute(sprays,4));
  g.setAttribute('sbuShoot',new T.BufferAttribute(phase,4,true));
  g.setAttribute('sbuAxis0',new T.BufferAttribute(diagonal,3,true));
  g.setAttribute('sbuAxis1',new T.BufferAttribute(offset,3,true));
  g.setIndex(new T.BufferAttribute(indices,1));
  return g
 }
 function crown(name,tier,data){
  const ambient=model?null:decode(w.hulls[name].near,Uint8Array);
  const pairs=model?null:decode(w.hulls[name].pairs.near,Uint8Array);
  const rn=stream(names.indexOf(name)*371+11677);
  const variationRng=stream(names.indexOf(name)*537+7871);
  const needle=name.startsWith('fir'),n=data.length/4,near=tier==='near';
  // The near tier uses six vertices per blade or folded spur. GLB keeps
  // exactly the original four-vertex proxies. Fill typed buffers directly
  // rather than growing and converting large per-component JS arrays.
  const capacity=n*(near?(needle?6:18):4);
  const positions=new Float32Array(3*capacity),uv=new Float32Array(2*capacity);
  const colours=new Float32Array(3*capacity),normals=new Float32Array(3*capacity);
  const flight=near?new Uint8Array(4*capacity):null,pivots=near?new Int16Array(4*capacity):null;
  const Index=capacity<65536?Uint16Array:Uint32Array;
  const indices=new Index(near?capacity*2:n*6);
  let used=0,ptr=0;
  function vertex(x,y,z,normal,u,v,r,g,b,off,flex,i,edge){
   const j=used++,a=j*2,k=j*3;
   positions[k]=x;positions[k+1]=y;positions[k+2]=z;
   normals[k]=normal.x;normals[k+1]=normal.y;normals[k+2]=normal.z;
   uv[a]=u;uv[a+1]=v;
   colours[k]=r;colours[k+1]=g;colours[k+2]=b;
   if(!near)return;
   const d=j*4;
   flight[d]=255*off;flight[d+1]=flex;flight[d+2]=pairs[2*i];flight[d+3]=pairs[2*i+1];
   pivots[d]=data[4*i];pivots[d+1]=data[4*i+1];pivots[d+2]=data[4*i+2];pivots[d+3]=32767*edge
  }
  function strip(){
   const e=used-4;
   indices[ptr++]=e;indices[ptr++]=e+1;indices[ptr++]=e+2;
   indices[ptr++]=e+1;indices[ptr++]=e+3;indices[ptr++]=e+2
  }
  const vertical=needle?.48:.647;
  const axis=V(),side=V(),norm=V(),rad=V(),up=V(),out=V(),center=V(),end=V();
  const tip=V();
  const wood=w.trees[name][tier];
  const joints=near&&wood.shoots?decode(wood.parent||wood.shoots,Uint16Array):null;
  const trunk=joints?decode(wood.bole[0]):null,branch=joints?decode(wood.limb[0]):null;
  for(let i=0;i<n;i++){
   const x=data[4*i]/24000,y=data[4*i+1]/24000,z=data[4*i+2]/24000;
   const off=rn(),row=needle?3:name==='young'?(rn()<.806?2:1):name==='spreading'?1:0;
   rad.set(x,(y-.527)*.78,z).normalize();
   out.set(x+(rn()-.5)*.38,(needle?-.16:.10)+rn()*.34-.17,z+(rn()-.5)*.38).normalize();
   if(joints){
    const k=joints[i]*8,peer=wood.parent&&joints[i]>=32768;
    const j=peer?(joints[i]-32768)*4:k<trunk.length?k:k-trunk.length;
    const a=peer?data:k<trunk.length?trunk:branch;
    tip.set(x-a[j]/24000,y-a[j+1]/24000,z-a[j+2]/24000);
    out.addScaledVector(tip.normalize(),.747).normalize()
   }
   const single=near&&!needle&&rn()<(name==='broad'?.54:.579);
   const blades=single?3:near&&!needle?2:1;
   const shade=(.693+.436*y)*(.738+.483*rn())*(.694+.418*clamp(1.83*(x*rad.x+(y-.527)*rad.y+z*rad.z),0,1))*
    (ambient?.791+.798*Math.min(.59,ambient[i]/255):1);
   const tint=.497*sin(10*x+8.3*y+17*z)+.49*sin(29*x-15*y+11*z)+.247*cos(55*z-12*y)+(rn()-.5)*.704;
   const size=data[4*i+3]/24000*(.827+.345*rn())*
    (near?(needle?(name==='fir'?2.81:3.063):single?1.114:(name==='broad'?2.217:2.228)):1.556)*(needle&&!near?1.39:1);
   for(let j=0;j<blades;j++){
    axis.copy(out);
    if(blades>1){
      const delta=(j-(blades-1)*.5)*(single?1.494:1.263)+(variationRng()-.5)*.634;
      const ux=axis.x*cos(delta)+axis.z*sin(delta);
      axis.z=axis.z*cos(delta)-axis.x*sin(delta);axis.x=ux;
      axis.y+=(rn()-.5)*.773;axis.normalize()
    }
    if(!near){
      axis.x+=rn()-.5;axis.z+=rn()-.5;axis.y+=.576*(rn()-.5);axis.normalize()
    }
    up.set(rn()-.5,single?.221:rn()-.42,rn()-.5);
    side.crossVectors(axis,up).normalize();
    norm.crossVectors(side,axis).normalize();
    const column=near?needle?Math.floor(variationRng()*8):(single?0:4)+Math.floor(variationRng()*4):3;
    const family=near&&(row===1||row===2)&&variationRng()<.264?3-row:row;
    const oak=single&&(family===1||family===2);
    const len=size*(.879+.264*rn())*(near?.833+.331*variationRng():1)*(oak?1.185:1);
    const width=len*(single?.355+rn()*.153:.418+rn()*.133)*(oak?family===1?.718:.623:1);
    const warp=single?.088+rn()*.080:near?.146:0;
    const start=near?.051:.384;
    const heat=tint+(rn()-.5)*.697;
    const bends=near?2:1;
    const transmission=clamp(.67*rn()+.33,0,1);
    const reverse=cos(i*1.664+j*2.41)>0?1:-1;
    const roll=variationRng()-.5,crimp=variationRng()-.5;
    if(single){
     // A crease across the midrib catches two distinct highlights.
     for(let k=-1;k<=1;k++){
       for(let edge=0;edge<2;edge++){
        const t=1-edge;
        const curl=.047+.19*(crimp+.5)+roll*.337*k*(t-.39);
        center.copy(axis).multiplyScalar((t-start+.104*k*roll)*len).addScaledVector(norm,(Math.abs(k)*curl+(.017+.251*crimp)*(t-start))*len);
        end.copy(center).addScaledVector(side,width*k*(1+.463*k*crimp*(t-.23)));
        up.copy(norm).multiplyScalar(.814).addScaledVector(side,-2.54*curl*k).addScaledVector(rad,.202);
        up.addScaledVector(axis,-.31*crimp);
        up.y+=.17;up.normalize();
        const variation=shade*(.836+t*.326-.067*Math.abs(k));
        vertex(x+end.x,y+end.y*vertical,z+end.z,up,(column+.5+k*.496*reverse)*.125,(family+.995-.99*t)*.125,
          (1+.316*heat)*variation,(1-.219*heat)*variation,(1-.249*heat)*variation,off,255*transmission*t,i,k)
       }
       if(k>-1)strip()
     }
     continue
    }
    for(let k=0;k<=bends;k++){
     let t=k/bends;
     // Let each spur twist about its own petiole. The bow is interpolated
     // between three sections, with its zero-crossing at the stem socket.
     const bow=near?warp*(.874+.826*crimp):0;
     const torsion=near?roll*(t-start)*1.123:0;
     center.copy(axis).multiplyScalar((t-start)*len).addScaledVector(norm,((k===1?bow:0)-2*bow*start)*len);
     const variation=shade*(.79+t*.333);
     for(const jSide of [-1,1]){
      end.copy(center).addScaledVector(side,width*jSide*cos(torsion));
      if(near)end.addScaledVector(norm,width*jSide*sin(torsion));
      up.copy(rad).multiplyScalar(near?.344:.811).addScaledVector(norm,near?.731:.247);
      if(near)up.addScaledVector(side,-.776*sin(torsion)).addScaledVector(axis,
       3.31*bow*(t-.5)-.357*roll*jSide);
      up.addScaledVector(axis,.221*t);up.y+=.19;
      up.normalize();
      const tile=near?.125:.25;
      vertex(x+end.x,y+end.y*(near?vertical:1),z+end.z,up,(column+.5+jSide*.496*reverse)*tile,(family+.995-.99*t)*tile,
        (1+.377*heat)*variation,(1-.191*heat)*variation,(1-.24*heat)*variation,off,255*transmission*t,i,jSide)
     }
     if(k)strip()
    }
   }
  }
  if(used>capacity||ptr>indices.length)throw Error('Leaf vertex overflow for '+name);
  const geo=new T.BufferGeometry();
  const attr=(buffer,n,normalized=false)=>new T.BufferAttribute(used===capacity?buffer:buffer.slice(0,n*used),n,normalized);
  geo.setAttribute('position',attr(positions,3));
  geo.setAttribute('uv',attr(uv,2));
  geo.setAttribute('color',attr(colours,3));
  geo.setAttribute('normal',attr(normals,3));
  if(near)geo.setAttribute('sbuShoot',attr(flight,4,true));
  if(near)geo.setAttribute('sbuCluster',attr(pivots,4,true));
  geo.setIndex(new T.BufferAttribute(ptr===indices.length?indices:indices.slice(0,ptr),1));
  return geo
 }


 const season=w.season;
 const colors=season.palette.map(s=>parseInt(s,16)),firs=season.pine.map(s=>parseInt(s,16));
 const anchors=new Map(season.anchors.map(([x,z,name,hue,form])=>[
  Math.round(x*100)*1000000+Math.round(z*100),{name,hue:parseInt(hue,16),form}
 ]));


 // The supplemental ESS plantings come from local 2024 laser returns.
 // Leave all existing upstream IDs intact, including removed Simons pool tree.
 const legacy=[],outlying=[];
 for(const o of parent.children){
  if(!o.isInstancedMesh)continue;
  if(!model&&o.material.name==='Trunks'){o.visible=false;continue}
  if(o.material.name!=='Autumn foliage')continue;
  const earlier=o.geometry.attributes.position.count<201;
  if(earlier&&model)continue;
  original.push(o);o.visible=false;
  const m=new T.Matrix4();
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);
   const e=m.elements;
   if(earlier){
    const x=Math.round(e[12]*10)*.1,z=Math.round(e[14]*10)*.1,h=e[5],a=x*5.632+z*1.117;
    if(Math.abs(x+329.8)<.05&&Math.abs(z+79.5)<.05)continue;
    const pine=sin(a*2.3821)>.961&&h>8;
    let width=pine?.467+.053*sin(a):.699+.084*sin(a);
    outlying.push([x,z,h,h*width,h*width*(.852+.12*cos(5.211*a)),a,pine?'conifer':'deciduous',e[13]]);
    continue
   }
   legacy.push([e[12],e[14],e[5],Math.hypot(e[0],e[2])*.72,Math.hypot(e[8],e[10])*.71,Math.atan2(e[2],e[0]),'deciduous'])
  }
 }
 const pose=new T.Object3D();
 function specimen(entry){
  let [x,z,h,dx,dz,az,habit]=entry;
  const seed=(Math.imul(Math.round(x*10),78341)^Math.imul(Math.round(z*10),98297)^1093841)>>>0;
  const rng=stream(seed);
  let needle=habit==='conifer'||atEvergreen(x,z),u=rng();
  let name=needle?(u<.5?'fir':'firB'):habit==='small'?(u<.41?'spreading':'young'):h>8.2?(u<.43?'broad':u<.722?'young':'spreading'):(u<.57?'young':u<.805?'spreading':'broad');
  const core=1-Math.min(1,Math.hypot(x-45,z-15)/655);
  let r=.327+.173*core+.181*sin(.028*x-.034*z)+.123*cos(.058*z+.023*x);
  r=clamp(r+.091*sin(.119*z-.104*x)+.589*(rng()-.5),0,.999);
  if(entry.length>7&&!needle&&!model)r=clamp(.859*r+.081*sin(.022*x-.013*z)-.019,0,.999);
  const swatch=needle?firs:colors;
  let col=C(swatch[Math.floor(r*swatch.length)]).multiplyScalar(.882+.31*rng());
  const tmp=pose;
  tmp.position.set(x,entry[7]??woodlandFloor(x,z),z);
  tmp.rotation.y=-az-(rng()<.5?pi:0);
  let form=needle?0:Math.floor(3*rng());
  if(Math.hypot(x-281.255,z+67.945)<.08||Math.hypot(x-267.127,z+68.876)<.08){
   name='young';form=2;col=C(x<272?0x688143:0x768f48);tmp.position.y=-5.361
  }
  const match=anchors.get(Math.round(x*100)*1000000+Math.round(z*100));
  if(match){name=match.name;col=C(match.hue);form=match.form}
  if(entry.length>7){
   const L=col.r*.252+col.g*.66+col.b*.088;
   const light=.829+.089*cos(.039*x+.064*z);
   col.setRGB((.924*col.r+.076*L)*light,(.924*col.g+.076*L)*light,(.924*col.b+.076*L)*light)
  }
  tmp.scale.set(dx,h,dz);tmp.updateMatrix();
  const shape=names.indexOf(name)*4+form;
  return {x,z,y:tmp.position.y+.57*h,h,spread:Math.max(dx,dz),radius:.74*Math.max(dx,dz,h),outer:entry.length>7,mat:tmp.matrix.clone(),col,name,shape,tier:'',key:rng()*.16+.92}
 }


 const pool=new Map;
 const proxyGroup=model?group('Survey trees • GLB proxies',parent):null;
 const margin=group('Landscaping • tree wells and Roth Pond',parent);
 addWaterfront(margin,foil,stream(262880));
 let wells;
 let trees=[],surveyCount=0,supplemental=0,wasX=1e9,wasZ=0,wasY=0,wasF=0;
 function replaceSurvey(entries=[]){
  if(wells){
   wells.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
   wells.removeFromParent()
  }
  wells=group('Root zones',margin);
  const patches=(season.surveyPatches||[]).filter(p=>!entries.some(r=>Math.hypot(r[0]-p[0],r[1]-p[1])<1.35));
  const sites=entries.concat(patches);
  supplemental=patches.length;
  addStemZones(wells,sites,foil,stream(523247),model,bedMap);
  if(pool.size){
   for(const p of pool.values())for(const o of p.meshes){o.removeFromParent();o.geometry.dispose();o.customDepthMaterial?.dispose();o.dispose()}
   pool.clear()
  }
  surveyCount=entries.length;
  trees=(model?sites:sites.concat(legacy,outlying)).filter(a=>a.length>=7&&a.slice(0,6).every(Number.isFinite)&&a[2]>.2&&a[3]>.2&&a[4]>.2).map(specimen);
  for(const name of names){
   const count=trees.filter(t=>t.name===name).length;
   if(!count)continue;
   for(const tier of model?['proxy']:['near','mid','far','stand','skyline']){
    const meshes=[];
    for(const part of parts){
     if((model||tier==='stand'||tier==='skyline')&&part==='limb')continue;
     const mesh=new T.InstancedMesh(geometry(name,tier,part),material(name,tier,part),count);
     mesh.name=(model?'Survey trees • ':'Campus trees • ')+name+' / '+tier+' / '+part;
     mesh.frustumCulled=false;mesh.castShadow=tier!=='skyline';mesh.receiveShadow=true;
     if(!model){
      const form=new T.InstancedBufferAttribute(new Uint8Array(count),1);
      mesh.geometry.setAttribute('sbuForm',form);
      if(part==='leaf')mesh.geometry.setAttribute('sbuFade',new T.InstancedBufferAttribute(new Int16Array(count),1,true));
      const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,
       map:part==='leaf'?sprigs:null,alphaTest:mesh.material.alphaTest});
      mesh.customDepthMaterial=sway(depth,part==='leaf',true,tier)
     }
     if(part==='leaf')mesh.setColorAt(0,C(0xffffff));
     mesh.userData.woodPart=part;
     meshes.push(mesh);(proxyGroup||woods).add(mesh)
    }
    pool.set(name+'/'+tier,{meshes,group:[],changed:false,extra:[],used:0,redraw:false,staged:false})
   }
  }
  wasX=1e9;assign()
 }
 // Move only trees whose level changed. Slot ownership is dense and stable
 // across a main pass and any planar reflection pass in the same frame.
 function put(p,slot,t){
   p.group[slot]=t;t.slot=slot;t.bucket=p;p.changed=true;
   for(const o of p.meshes){
    o.setMatrixAt(slot,t.mat);
    if(!model)o.geometry.attributes.sbuForm.setX(slot,t.shape);
    if(!model&&o.instanceColor)o.geometry.attributes.sbuFade.array[slot]=t.fade;
    if(o.instanceColor)o.setColorAt(slot,t.col)
   }
 }
 // Work in world space, including the reflected ray and the volume of the
 // directional shadow. No second tree allocation when the pool is rendered.
 const eye=new T.Frustum(),mirror=new T.Frustum(),vp=new T.Matrix4();
 const oldQ=new T.Quaternion(),sunDirection=V(),oldSun=V();
 let wasShape=0,wasZoom=0,active=0,potential=0,blended=0,nearBlend=false;
 function inView(planes,x,y,z,r){
   for(let j=0;j<6;j++){
     const p=planes[j],n=p.normal;
     if(x*n.x+y*n.y+z*n.z+p.constant< -r)return false
   }
   return true
 }
 function inShadow(planes,x,y,z,r,d){
   for(let j=0;j<6;j++){
     const p=planes[j],n=p.normal;
     // Enclose the projection of the whole crown onto the receiving ground.
     if(x*n.x+y*n.y+z*n.z+p.constant+Math.max(0,-n.dot(sunDirection)*d)< -r)return false
   }
   return true
 }
 function assign(){
  const c=camera.position,f=camera.fov,q=camera.quaternion,zoom=camera.zoom;
  const shape=camera.aspect;
  if(!model&&Math.abs(c.x-wasX)+Math.abs(c.y-wasY)+Math.abs(c.z-wasZ)<(nearBlend?.093:.44)&&Math.abs(f-wasF)<.24&&
     Math.abs(q.dot(oldQ))>.999991&&shape===wasShape&&zoom===wasZoom&&sun.position.equals(oldSun))return;
  wasX=c.x;wasY=c.y;wasZ=c.z;wasF=f;wasShape=shape;wasZoom=zoom;oldQ.copy(q);oldSun.copy(sun.position);
  const ratio=clamp(45/f*zoom,.71,2.13);
  const wet=!model&&c.y<66&&(
   (c.x>-245&&c.x<80&&c.z>190&&c.z<540)||
   (c.x>-42&&c.x<384&&c.z>-218&&c.z<186));
  if(!model){
   camera.updateMatrixWorld();
   vp.copy(camera.projectionMatrix);
   // Widen by a few pixels to cover the caching tolerance and leaf sway.
   vp.elements[0]*=.979;vp.elements[5]*=.979;
   eye.setFromProjectionMatrix(vp.multiply(camera.matrixWorldInverse));
   if(wet){
    vp.copy(camera.projectionMatrix);
    vp.elements[0]*=.718;vp.elements[5]*=.718;
    mirror.setFromProjectionMatrix(vp.multiply(camera.matrixWorldInverse))
   }
   sunDirection.subVectors(sun.position,sun.target.position).normalize()
  }

  const lightSpan=model?0:sun.shadow.camera.right*1.61+96;
  const sx=model?0:sun.target.position.x,sz=model?0:sun.target.position.z;
  active=potential=blended=0;nearBlend=false;
  for(const p of pool.values())p.used=0;
  for(const tree of trees){
   const X=tree.x,Y=tree.y,Z=tree.z,h=tree.h;
   const x=c.x-X,y=c.y-Y,z=c.z-Z;
   const distance=Math.sqrt(x*x+y*y+z*z),d=distance/tree.key/ratio;
   let next='',fade=0;
   if(model)next='proxy';
   else if(distance<2260){
    const R=tree.radius+1.48;
    const direct=inView(eye.planes,X,Y,Z,R);
    const reflected=!direct&&wet&&inView(mirror.planes,X,-Y,Z,R+16.2);
    const shade=!direct&&!reflected&&Math.abs(X-sx)<lightSpan&&Math.abs(Z-sz)<lightSpan&&
     inShadow(eye.planes,X,Y,Z,R,Math.min(167,(h+13)/Math.max(.132,sunDirection.y)));
    if(direct||reflected||shade){
     // Keep real trunks for trees visible in the lens or water. Off-axis
     // shadows keep the branching profile with simpler terminal detail.
     const a=clamp(Math.min(2.08*h,tree.spread*2.26),8.6,26);
     const b=clamp(Math.min(8.6*h,tree.spread*11),48,tree.outer?91:111);
     const e=clamp(14.5*h,104,221),g=clamp(28*h,188,457);
     const near=(tree.tier==='near'?1.104:1)*a;
     const mid=(tree.tier==='mid'?1.117:1)*b;
     const far=(tree.tier==='far'?1.116:1)*e;
     const stand=(tree.tier==='stand'?1.127:1)*g;
     if(shade){
      potential++;
      next=d<mid*.73?'mid':d<far?'far':d<stand?'stand':''
     }else{
      let edge=0,band=0,lower='';
      if(d<near&&(direct||distance<14.5)){
       next='near';edge=a;band=.194;lower='mid';
      }else if(d<mid){
       next='mid';edge=b;band=.139;lower='far';
      }else if(d<far){
       next='far';edge=e;band=.141;lower='stand';
      }else if(d<stand){
       next='stand';edge=g;band=.169;lower='skyline'
      }else next='skyline';
      if(lower&&d>edge*(1-band)){
       // Only the cheaper neighbouring foliage is staged. Keep the original
       // hysteresis and one canonical trunk per tree.
       const q=pool.get(tree.name+'/'+lower),slot=q.used++;
       if(q.extra[slot]!==tree){q.extra[slot]=tree;q.redraw=true}
       fade=clamp(Math.round(32767*(1+(d/edge-1)/band)),1,32767);
       blended++;
       if(next==='near'&&fade<32767)nearBlend=true
      }
     }
    }
   }
   if(next)active++;
   if(!model&&tree.fade!==fade){
    tree.fade=fade;
    if(tree.bucket&&next===tree.tier){
     const p=tree.bucket,o=p.meshes[p.meshes.length-1];
     o.geometry.attributes.sbuFade.array[tree.slot]=fade;
     p.staged=true
    }
   }
   if(next===tree.tier)continue;
   if(tree.bucket){
    const old=tree.bucket,last=old.group.pop();
    if(old.used||old.extra.length)old.redraw=true;
    if(last!==tree)put(old,tree.slot,last);
    tree.bucket=null
   }
   tree.tier=next;
   if(!next)continue;
   const p=pool.get(tree.name+'/'+next);
   put(p,p.group.length,tree)
  }
  for(const p of pool.values()){
   for(const o of p.meshes){
    const leaf=!model&&!!o.instanceColor;
    const rewrite=p.changed||(leaf&&p.redraw&&p.used>0);
    let update=leaf&&p.staged;
    if(leaf&&p.used){
     const attrs=o.geometry.attributes;
     for(let i=0;i<p.used;i++){
      const slot=p.group.length+i,t=p.extra[i];
      if(rewrite){
       o.setMatrixAt(slot,t.mat);
       o.setColorAt(slot,t.col);
       attrs.sbuForm.setX(slot,t.shape)
      }
      if(attrs.sbuFade.array[slot]!==-t.fade){
       attrs.sbuFade.array[slot]=-t.fade;update=true
      }
     }
    }
    o.count=p.group.length+(leaf?p.used:0);o.visible=o.count>0;
    if(leaf&&(rewrite||update))o.geometry.attributes.sbuFade.needsUpdate=true;
    if(rewrite){
     o.instanceMatrix.needsUpdate=true;
     if(!model)o.geometry.attributes.sbuForm.needsUpdate=true;
     if(o.instanceColor)o.instanceColor.needsUpdate=true
    }
   }
   p.extra.length=p.used;
   p.changed=p.redraw=p.staged=false
  }
 }


 replaceSurvey(D.measuredGrove||[]);
 return {original,woods,ready,replaceSurvey,setLook,update(t){wind.value=t;if(!model)assign()},
   get counts(){return {survey:surveyCount,supplemental,all:trees.length,active,potential,blended,outlying:outlying.length,byLOD:Object.fromEntries(Array.from(pool,([k,v])=>[k,v.group.length]))}}};
}
