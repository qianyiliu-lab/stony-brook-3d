// Student Activities Center: local survey grid follows the long axis of the hip roof.
// Companion to OSM shell 55446707 and terrain in world.js.
// The detailed facades below cover the 19 northern edges of the simplified shell.
D.skipSACWall=(pts,i,top)=>!top&&pts.length===44&&i>=24&&i<=42;
function addSAC(THREE,parent,D){
  'use strict';
  const T=THREE,{PI,sin,cos,abs,sqrt}=Math,TAU=PI*2;
  const root=new T.Group();root.name='Student Activities Center • two atria';parent.add(root);
  root.position.set(-30,0,51);root.rotation.y=-.159;
  const ground=(x,z)=>D.g(-30+cos(.159)*x-sin(.159)*z,51+sin(.159)*x+cos(.159)*z);
  let seed=4769;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const V=(x,y,z)=>new T.Vector3(x,y,z),C=x=>new T.Color(x);
  const trim=0xe1e1d8,zinc=0xa5afb3,lead=0x52595a,green=0x235a52,ink=0x203137;
  const materials=new Map();
  function surface(name,options={}){
    const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.76,...options});
    m.name=name;materials.set(m,{p:[],n:[],uv:[],c:[],i:[]});return m;
  }
  function canvas(w,h,paint){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    paint(cv.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
  }
  const plain=surface('SAC • stone, brick trim and furniture');
  const metal=surface('SAC • architectural metal',{roughness:.44,metalness:.24});
  const brick=surface('SAC • running bond',{map:canvas(1024,512,(c,w,h)=>{
    c.fillStyle='#988270';c.fillRect(0,0,w,h);
    for(let j=0;j<40;j++)for(let k=-1;k<32;k++){
      const x=k*32+(j%2)*16,y=j*12.8,r=rnd()*25-12;
      c.fillStyle='rgb('+(147+r)+','+(67+r*.94)+','+(44+r*.88)+')';c.fillRect(x,y,30.95,11.94);
      c.fillStyle='#452d265b';c.fillRect(x,y+10.7,31,1.2);
    }
    const pixels=c.getImageData(0,0,w,h);
    for(let k=0;k<pixels.data.length;k+=4){const f=17*rnd()-8;for(let i=0;i<3;i++)pixels.data[k+i]+=f}
    c.putImageData(pixels,0,0);
  })});
  // Distant treeline is painted procedurally into the glazing. Each pane uses
  // a contiguous sub-region so highlights follow the curve across mullions.
  const glass=surface('SAC • insulating glass',{roughness:.24,metalness:.08,
    map:canvas(2048,512,(c,w,h)=>{
      const grad=c.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#89bacc');grad.addColorStop(.47,'#567c8a');grad.addColorStop(.81,'#1e3e44');
      grad.addColorStop(1,'#384d4b');c.fillStyle=grad;c.fillRect(0,0,w,h);
      for(let i=0;i<20;i++){
        const x=i*107+rnd()*37,y=128+220*rnd();
        c.fillStyle='#1a353b66';c.fillRect(x-3,y,7,h-y);
        for(let j=0;j<390;j++){
          const a=rnd()*TAU,r=sqrt(rnd());
          c.fillStyle=j%5===2?'#6f703337':'#142e3263';
          c.beginPath();c.ellipse(x+cos(a)*101*r,y+sin(a)*107*r,3+17*rnd(),6+15*rnd(),0,0,TAU);c.fill();
        }
      }
      for(let i=0;i<95;i++){
        c.fillStyle='rgba(204,228,238,'+rnd()*.076+')';c.fillRect(rnd()*w,0,5+rnd()*51,h);
      }
      c.fillStyle='#aa775626';c.fillRect(0,350,w,162);
    }),
    emissive:0xf0a450,emissiveIntensity:.04,
    emissiveMap:canvas(1024,256,(c,w,h)=>{
      c.fillStyle='#533b2a';c.fillRect(0,0,w,h);
      for(let i=0;i<32;i++){
        c.fillStyle='#c5c3a8';c.fillRect(i*32+8,22,15,2);
        c.fillStyle='#29241d';c.fillRect(i*32+9,194+rnd()*14,17,38);
      }
    })});
  if(typeof glows!=='undefined')glows.push(glass);
  const windowFilm=surface('SAC • low-iron glazing',{roughness:.137,metalness:.18,transparent:true,opacity:.32,depthWrite:false,forceSinglePass:true});
  // Preserve the clear axial view. The coating reflects more campus light at grazing angles.
  windowFilm.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
      'float sacEdge=pow(1.0-clamp(abs(dot(normalize(vViewPosition),normal)),0.0,1.0),3.0);\n'+
      'diffuseColor.a=mix(diffuseColor.a,0.89,sacEdge*0.82);\n#include <opaque_fragment>')
  };
  windowFilm.customProgramCacheKey=()=> 'sac-low-iron-1';
  const letters=surface('SAC • building name',{alphaTest:.38,roughness:.5,emissive:0xddd1b5,emissiveIntensity:.48,
    map:canvas(2048,128,(c,w,h)=>{
      c.fillStyle='#fffdfa';c.textAlign='center';c.textBaseline='middle';c.font='92px Georgia,serif';
      const title='STUDENT ACTIVITIES CENTER';
      for(let i=0;i<title.length;i++)c.fillText(title[i],w*(i+.5)/title.length,h*.52);
    })});
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,24);
  const q=new T.Quaternion(),tr=new T.Matrix4(),nm=new T.Matrix3(),vec=V();
  function shape(geo,m,tint,x,y,z,w,h,d,angle=0,pitch=0,roll=0){
    const b=materials.get(m),base=b.p.length/3,col=C(tint);
    q.setFromEuler(new T.Euler(pitch,-angle,roll,'YXZ'));
    tr.compose(V(x,y,z),q,V(w,h,d));nm.getNormalMatrix(tr);
    const {position,normal,uv}=geo.attributes;
    for(let i=0;i<position.count;i++){
      vec.fromBufferAttribute(position,i).applyMatrix4(tr);b.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(normal,i).applyNormalMatrix(nm);b.n.push(vec.x,vec.y,vec.z);
      b.uv.push(uv.getX(i),uv.getY(i));b.c.push(col.r,col.g,col.b);
    }
    for(let i=0;i<geo.index.count;i++)b.i.push(base+geo.index.getX(i));
  }
  function box(x,y,z,w,h,d,c,m=plain,a=0,p=0,r=0){shape(cube,m,c,x,y,z,w,h,d,a,p,r)}
  function cyl(x,y,z,w,h,d,c,m=metal,p=0,a=0){shape(cylinder,m,c,x,y,z,w,h,d,a,p)}
  function quad(m,p,tint=0xffffff,u0=0,u1=1,v0=0,v1=1){
    const b=materials.get(m),base=b.p.length/3,c=C(tint);
    const n=V(...p[1]).sub(V(...p[0])).cross(V(...p[2]).sub(V(...p[0]))).normalize();
    for(const v of p){b.p.push(...v);b.n.push(n.x,n.y,n.z);b.c.push(c.r,c.g,c.b)}
    b.uv.push(u0,v0,u1,v0,u1,v1,u0,v1);b.i.push(base,base+1,base+2);if(p[2]!==p[3])b.i.push(base,base+2,base+3);
  }
  // A local frame with positive outward distance. u follows the facade.
  function face(x,z,a){
    const at=(u,y,o)=>[x+u*cos(a)+o*sin(a),y,z+u*sin(a)-o*cos(a)];
    const part=(u,y,o,w,h,d,c,m=plain,p=0)=>box(...at(u,y,o),w,h,d,c,m,a,p);
    const panel=(u,v,b,t,o,m,c=0xffffff,u0=0,u1=1,v0=0,v1=1)=>
      quad(m,[at(u,b,o),at(v,b,o),at(v,t,o),at(u,t,o)],c,u0,u1,v0,v1);
    return {part,panel,at};
  }
// The old opaque vestibule remains only at non-public rear entrances.
  // Public doors are modelled as two open leaves, a clear transom and fixed sidelights.
  function publicDoor(f,width,b,depth,slot=2.28){
    const {part,panel}=f,h=2.53,left=-width/2,right=width/2;
    part(0,b+h+.122,-depth/2,width+.19,.245,depth+.26,trim,metal);
    part(0,b+h+.273,-depth/2,width+.23,.076,depth+.29,0xa9b7b5,metal);
    part(0,b+.019,-depth/2,width,.038,depth+.03,0x524d45);
    for(let s of [-1,1]){
      const u=s*width/2;
      part(u,b+h*.5,-depth/2,.036,h,depth,0xd5e3e9,windowFilm);
      for(let o of [0,-depth/2,-depth])part(u,b+h*.5,o,.104,h,.104,trim,metal);
      for(let y of [.17,1.02,2.38])part(u,b+y,-depth/2,.12,.092,depth,trim,metal);
    }
    for(let plane of [0,-depth]){
      part(0,b+2.36,plane,width,.113,.105,trim,metal);
      for(const x of [-slot*.217,slot*.217])part(x,b+2.364,plane+.066,.304,.082,.051,0x858b88,metal);
      if(width>3)panel(left,right,b+2.42,b+h,plane,windowFilm,0xf6fdff);
      for(let s of [-1,1]){
        let span=.5*(width-slot),n=Math.max(1,Math.round(span/1.1));
        if(span>.025)for(let i=0;i<n;i++){
          const u=s*(slot/2+span*i/n),v=u+s*span/n,x=(u+v)*.5,w=span/n;
          panel(Math.min(u,v),Math.max(u,v),b+.14,b+2.35,plane,windowFilm,0xe0f2ff);
          for(const y of [.11,.99,2.26])part(x,b+y,plane,w,y<.2?.22:.118,.083,trim,metal);
          part(u,b+1.22,plane,.092,2.44,.102,trim,metal);
          if(w>.78)part(x+s*w*.31,b+1.03,plane+.082,.035,.438,.038,ink,metal);
        }
        part(s*slot/2,b+1.22,plane,.105,2.44,.122,trim,metal);
        if(plane===0&&depth>1){
          // Folded leaves, stainless panic hardware and dark rubber seals.
          const x=s*(slot/2-.073),z=-.49*slot/2;
          part(x,b+1.17,z,.023,2.31,slot/2-.076,0xc5dce2,windowFilm);
          for(const y of [.128,1.014,2.25])part(x,b+y,z,.084,.154,slot/2-.05,trim,metal);
          for(const d of [-.045,-slot/2+.076])part(x,b+1.173,d,.081,2.32,.082,trim,metal);
          part(x-s*.075,b+1.016,z,.048,.051,slot/2-.27,0x4a5557,metal);
          for(const delta of [-.30,.30])part(x-s*.052,b+1.016,z+delta,.084,.068,.078,0x75807f,metal);
          for(const dy of [.238,1.139,2.048])cyl(...f.at(x,b+dy,-.047),.047,.127,.047,lead);
        }
      }
    }
  }


  function bays(f,l,r,b,t,count,curved=false,offset=0,total=count,portal=null){
    const {part,panel}=f,W=r-l,mid=(l+r)/2,H=t-b,edge=t+1.61;
    const low=portal?portal[0]-portal[1]/2:0,high=portal?portal[0]+portal[1]/2:0,head=b+2.73;
    const field=(left,right,bottom)=>{
      if(right-left<.01)return;
      panel(left,right,bottom,t,0,windowFilm,0x95bfcf,offset/total,(offset+count)/total);
    };
    if(portal){field(l,low,b);field(low,high,head);field(high,r,b)}else field(l,r,b);
    const band=(y,dz,h,d,c,m)=>{
      if(portal&&y<head){
        if(low>l+.01)part((l+low)/2,y,dz,low-l+.02,h,d,c,m);
        if(high<r-.01)part((r+high)/2,y,dz,r-high+.02,h,d,c,m);
      }else part(mid,y,dz,W+.035,h,d,c,m)
    };
    for(let j=0;j<=4;j++)band(b+j*H/4,.046,j?.084:.16,.12,trim,metal);
    for(let j=0;j<=count;j++){
      const x=l+W*j/count;
      const edgeBottom=portal&&x>low+.01&&x<high-.01?head:b;
      part(x,(edgeBottom+t)/2,.062,.118,t-edgeBottom,.15,trim,metal);
      part(x,(edgeBottom+t)/2,.151,.038,t-edgeBottom,.036,zinc,metal);
      for(let side of [-1,1])part(x+side*.066,(edgeBottom+t)/2,.042,.012,t-edgeBottom,.033,0x485358,metal);
      if(j===count)break;
      const u=x+.5*W/count;
      if((j+offset)%2===0){
        cyl(...f.at(u,t+.77,.171),.355,.064,.355,trim,metal,PI/2,Math.atan2(f.at(1,0,0)[2]-f.at(0,0,0)[2],f.at(1,0,0)[0]-f.at(0,0,0)[0]));
      }else for(const y of [.52,1.015])part(u,t+y,.176,.24,.197,.063,trim,metal);
      part(x,t+.80,.163,.02,1.45,.012,0xc7c8bf,metal);
    }
    part(mid,t+.80,0,W+.046,1.61,.306,0xdadbd8,metal);
    for(const y of [t+.07,edge-.076])part(mid,y,.147,W+.04,.113,.232,trim,metal);
    band(b-.39,-.016,.8,.27,0xb5af9f,plain);
    if(curved){
      // North-facing signs read from world east to west.
      const beg=3,span=total-6;
      if(offset>=beg&&offset<beg+span)
        panel(l,r,t-H/4+.18,t-.16,.198,letters,0xffffff,1-(offset-beg)/span,1-(offset+1-beg)/span);
    }else if(W>24)panel(l+.11*W,r-.11*W,t-H/4+.18,t-.16,.198,letters,0xffffff,1,0);
  }
  function entry(f,width,b,depth){
    const {part,panel}=f,h=2.54;
    part(0,b+h/2,-depth/2,width+.13,h,depth,ink);
    part(0,b+h+.15,-depth/2,width+.45,.32,depth+.31,trim,metal);
    part(0,b+h+.34,-depth/2,width+.54,.075,depth+.37,zinc,metal);
    const n=Math.max(2,Math.round(width/1.05)),w=width/n;
    for(let i=0;i<n;i++){
      const u=-width/2+w*i,center=u+w/2;
      panel(u,u+w,b,b+h,.02,glass,0xacc4cc,i/n,(i+1)/n);
      for(let side of [-1,1])part(center+side*(w/2-.045),b+h/2,.056,.093,h,.11,trim,metal);
      for(let y of [.17,1.016,2.35])part(center,b+y,.059,w,.16,.096,trim,metal);
      part(center+((i%2)?.29:-.29),b+1.109,.147,.036,.537,.049,zinc,metal);
    }
    for(let j of [-1,1])part(j*(width/2+.049),b+1.26,-depth/2,.095,2.54,depth,0x537381,metal);
  }
  function facade(f,l,r,top,rows,n,omit=[],bottom=-1.68){
    const {part,panel}=f;
    panel(l,r,bottom,top,.036,brick,0xffffff,0,(r-l)/6.72,0,(top-bottom)/3.15);
    part((l+r)/2,top-.08,.113,r-l+.21,.31,.54,0xc1bcb2,metal);
    const step=(r-l)/n;
    for(let k=0;k<rows;k++)for(let i=0;i<n;i++){
      const x=l+(i+.5)*step;
      if(omit.some(([a,b,row])=>a<x&&x<b&&k>=row))continue;
      const y=top-2.14-k*3.61,w=Math.min(1.48,step*.54);
      part(x,y,.093,w+.14,2.31,.12,0x3e3f3f);
      panel(x-w/2,x+w/2,y-1.03,y+1.04,.165,glass,0xc8d0d2,i/n,(i+1)/n,.1,1);
      part(x,y+.126,.187,w+.08,.077,.082,ink,metal);
      part(x,y-1.15,.178,w+.247,.113,.331,0xafa89b);
      part(x,y+1.136,.24,w+.268,.173,.46,0x41585a,metal);
      if(i<n-1)part(x+.49*step,y+.11,.087,.325,.305,.13,0xd7c8b0);
      for(let u of [-1,1])part(x+u*w*.486,y,.196,.049,2.096,.071,0x263839,metal);
    }
  }
  // Main red-brick bar and return wing. The source OSM shell below these
  // surfaces provides the massing view before the detail layer is turned on.
  const nFront=face(0,-3.36,0);
  facade(nFront,-54.36,-27.585,12.33,3,8,[[-33,-27.5,2],[-54.36,-51.14,1]]);
  facade(nFront,-27.585,-19.155,12.33,2,3,[],3.20);
  facade(nFront,-19.155,-18.68,12.33,0,1);
  facade(nFront,-18.68,16.28,12.33,1,11,[],7.87);
  facade(nFront,16.28,19.98,12.33,3,1);
  facade(face(20.02,0,PI/2),-3.39,38.26,12.33,3,13);
  facade(face(-54.36,0,-PI/2),-18.34,3.36,12.33,1,6,[],6.85);
  facade(face(0,18.43,PI),5.19,54.36,12.33,3,15,[[41.8,55,1],[20,28,2]]);
  entry(face(-24.03,19.18,PI),6.42,ground(-24.03,19.18)+.055,.85);
  facade(face(0,38.37,PI),-20.02,5.19,12.33,1,8);
  facade(face(-5.58,0,-PI/2),-38.35,-18.43,12.33,3,6);
  for(const [x,z] of [[20,-3.35],[20,38.31],[-54.34,-3.35],[-54.34,18.42],[-5.19,38.32]]){
    box(x,5.55,z,.24,13.47,.24,0x903f2a);
  }
  const entryFloor=ground(-23,-6);
  publicDoor(face(-23.37,-4.79,0),8.43,.49,1.43);
  box(-30.83,entryFloor+3.78,-5.41,23.72,.18,4.24,green,metal,0,-.151);
  box(-30.83,entryFloor+3.45,-7.48,23.76,.31,.14,0x153e3a,metal);
  for(let i=0;i<32;i++)box(-42.1+i*.727,entryFloor+3.89,-5.40,.044,.082,4.18,0x37685d,metal,0,-.151);
  for(let x of [-42.21,-35.9,-29.5,-19.84]){
    box(x,entryFloor+1.67,-7.05,.11,3.34,.11,green,metal);
    box(x,entryFloor+.42,-7.05,.44,.84,.41,0x995043);
    box(x,entryFloor+.87,-7.05,.52,.091,.51,0xb5ab97);
  }
  for(let i=0;i<8;i++){
    const x=-41.441+i*3.038;
    box(x,entryFloor+3.46,-6.47,.121,.034,1.826,0x1c3937,metal,0,-.151);
    box(x,entryFloor+3.293,-7.192,.706,.047,.158,0xe7dfcd,metal)
  }
  // Circular regression through the 11 available nodes of the east atrium.
  const cx=-1.204,cz=.584,rad=17.85,N=18,half=1.37,delta=2*half/N;
  const top=8.69;
  for(let i=0;i<N;i++){
    const a=-half+i*delta,m=a+delta/2,r=rad*cos(delta/2),w=rad*sin(delta/2);
    const f=face(cx+r*sin(m),cz-r*cos(m),m);
    bays(f,-w,w,.535,top-1.61,1,true,i,N,i===N-2?[0,2*w]:null);
    const p=t=>[cx+rad*sin(t),top,cz-rad*cos(t)];
    const edge1=p(a),edge2=p(a+delta);
    quad(plain,[edge1,edge2,[edge2[0],top,-3.05],[edge1[0],top,-3.05]],0xbec0bf);
    if(i===N-2){
      const [x,y,z]=f.at(0,0,1.36);
      publicDoor(face(x,z,m),2*w,.49,1.36,2.09);
    }
  }
  // North-west atrium with two white metal vestibules.
  bays(face(0,-6.66,0),-72.26,-51.16,-.362,7.01,8,false,0,8,[-64.9,6.94]);
  bays(face(-72.29,0,-PI/2),-21.63,6.66,-.362,7.01,11,false,0,11,[-14.31,7.05]);
  publicDoor(face(-64.9,-8.71,0),6.94,-.398,2.05);
  publicDoor(face(-74.62,14.31,-PI/2),7.05,-.398,2.33);
  box(-61.76,8.55,5.52,21.1,.139,24.71,0xb6bab9);
  box(-51.16,4.10,-4.86,.19,8.94,3.60,0x8ca0a6,windowFilm);
  box(-51.11,7.81,-4.86,.35,1.63,3.63,trim,metal);
  for(let y of [-.18,1.52,3.37,5.17,7.0])box(-51.04,y,-4.84,.138,.079,3.61,trim,metal);
  for(let x of [-69.42,-65.64,-61.86,-58.08]){
    box(x,8.653,5.60,.071,.06,24.18,0xdfe0d9,metal);
  }
  box(-68.39,8.536,19.94,7.76,.167,3.46,0xb6bab9);
  box(-72.18,7.8,24.41,.37,1.61,5.89,0xaaa8a4);
  for(let j=0;j<9;j++)box(-72.01,3.76,21.76+.649*j,.20,7.12,.54,0x834b38);

  // Hipped roofs, standing seams, cylindrical vent housings and louvers.
  function hip(x0,x1,z0,z1,y,h,tint){
    const pitch=(z1-z0)/2,z=(z0+z1)/2;
    const rise=y+h,rx=x0+pitch,rv=x1-pitch;
    const a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],d=[x0,y,z1];
    const e=[rx,rise,z],f=[rv,rise,z];
    quad(metal,[a,b,f,e],tint);quad(metal,[d,e,f,c],tint);
    quad(metal,[a,e,d,d],tint);quad(metal,[b,c,f,f],tint);
    box((rx+rv)/2,rise+.03,z,rv-rx+.18,.166,.216,0x718283,metal);
    const slope=Math.atan2(h,pitch);
    for(let i=x0+.33;i<x1;i+=.58){
      const dist=Math.min(i-x0,x1-i,pitch);
      for(let j of [-1,1])box(i,y+h*.5*dist/pitch+.026,z+j*(pitch-dist/2),.047,.049,dist/cos(slope),0x848f8b,metal,0,j*slope);
    }
  }
  hip(-54.73,20.31,-3.71,18.75,12.36,3.86,0x96a29f);
  hip(-5.56,20.31,18.15,38.64,12.36,3.51,0x655e57);
  for(let x of [-38.3,-9.45,-2.92,3.57]){
    const y=14.07;
    cyl(x,y,1.29,3.09,7.53,3.09,0x7d8281,metal,PI/2);
    box(x,13.44,1.23,3.08,1.43,7.48,0x6c7473,metal);
    for(let k=0;k<10;k++)cyl(x,y,-2.48+k*.764,3.151,.063,3.151,0x5b6464,metal,PI/2);
    cyl(x,y,-2.552,2.892,.145,2.892,0x171e22,metal,PI/2);
    for(let k=-8;k<=8;k++){
      const d=k*.161;
      box(x,y+d,-2.649,2*sqrt(1.409**2-d*d),.057,.108,0x343e40,metal,0,-.34);
    }
  }
  box(-13.76,14.98,12.7,16.46,.25,6.86,lead,metal,0,.33);
  for(let i=0;i<11;i++)box(-21.16+i*1.48,15.16,12.81,1.41,.123,6.61,0xb4cacf,metal,0,.33);
  // Mechanical facilities on the flat roof over the courtyard's south side.
  for(const [x,z] of [[-39,40.2],[-37,44],[-31,44.8],[-24.2,43.2],[-12.1,45.6],[-4.5,43.8]]){
    box(x,8.861,z,1.53,.924,1.32,0xc3c6bd,metal);
    box(x,9.324,z,1.61,.111,1.412,0xd6dad6,metal);
    cyl(x,9.43,z,.84,.16,.84,0x465051);
    for(let k=-2;k<=2;k++)box(x+.13*k,9.525,z,.033,.052,.61,0x899598,metal);
    for(let k=0;k<5;k++)box(x,8.57+k*.131,z-.683,1.17,.061,.066,0x474b46,metal);
  }
  for(let i=0;i<8;i++)box(-36+1.11*i,8.65,42.33,1.09,.43,.579,0x808c88,metal);
  // Surface details conform to the plaza's gentle westward slope.
  function stoneRing(x,z,r,w,tint,h){
    const point=(i,r)=>{const t=TAU*i/96,u=x+r*cos(t),v=z+r*sin(t);return [u,ground(u,v)+h,v]};
    for(let i=0;i<96;i++)quad(plain,[point(i,r-w),point(i,r),point(i+1,r),point(i+1,r-w)],tint);
  }
  for(let r of [1.32,2.73,4.14,5.55,6.96,8.37,9.78,11.19,12.6,14.01]){
    stoneRing(-91.24,-20.31,r,Math.min(r,1.41),r<8?0x8a827b:0xa8a39c,.095);
  }
  for(let r of [7.28,14.12])stoneRing(-91.24,-20.31,r,.25,0xebdfcb,.111);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    for(let k=0;k<4;k++){
      const r=7.32+1.71*k,x=-91.24+r*cos(a),z=-20.31+r*sin(a);
      const u=-91.24+(r+1.71)*cos(a),v=-20.31+(r+1.71)*sin(a);
      const p=(x,z,s)=>[x-s*.11*sin(a),ground(x,z)+.119,z+s*.11*cos(a)];
      quad(plain,[p(x,z,-1),p(u,v,-1),p(u,v,1),p(x,z,1)],0xe9dcc4);
    }
  }
  function cafe(x,z,i){
    const y=ground(x,z)+.032,palette=[0x2c6659,0x455d70,0x97362d,0xc9c4b6];
    cyl(x,y+.773,z,1.31,.074,1.31,0xbfc1b8);
    cyl(x,y+.395,z,.168,.742,.168,lead);
    cyl(x,y+.047,z,.57,.085,.57,lead);
    for(let j=0;j<4;j++){
      const a=TAU*j/4+i*.226,s=sin(a),c=cos(a);
      box(x+.86*s,y+.47,z-.86*c,.525,.057,.448,green,metal,a);
      for(let k of [-1,1]){
        box(x+.84*s+k*.18*c,y+.264,z-.84*c+k*.18*s,.037,.462,.052,lead,metal,a);
        box(x+1.06*s+k*.18*c,y+.673,z-1.06*c+k*.18*s,.038,.439,.044,lead,metal,a);
      }
      for(let k=0;k<4;k++)box(x+1.07*s,y+.64+.077*k,z-1.07*c,.524,.061,.036,green,metal,a);
    }
    if(i%5===4)return;
    cyl(x,y+1.54,z,.049,2.47,.049,lead);
    const col=palette[i%palette.length];
    const p=(k,d,t)=>[x+sin(TAU*k/12)*d,y+t,z+cos(TAU*k/12)*d];
    for(let k=0;k<12;k++){
      const shade=C(col).multiplyScalar(k%2?.93:1.04);
      quad(plain,[p(k,.034,2.8),p(k+1,.034,2.8),p(k+1,.95,2.619),p(k,.95,2.619)],shade);
      quad(plain,[p(k,.95,2.619),p(k+1,.95,2.619),p(k+1,1.51,2.30),p(k,1.51,2.30)],shade);
      quad(plain,[p(k,1.51,2.30),p(k+1,1.51,2.30),p(k+1,1.51,2.23),p(k,1.51,2.23)],shade);
    }
    cyl(x,y+2.827,z,.104,.099,.104,lead);
  }
  [[-75.7,-12.8],[-71.8,-11.2],[-76.5,-8.75],[-79.14,.57],[-80,4.16],
    [21.13,-16.54],[24.65,-16.19],[24.79,-12.17],[20.83,-12.54],
    [-35,23.4],[-30,24],[-35,29.1],[-30,29.4],[-23,31.9],[-18,31.9]].forEach(([x,z],i)=>cafe(x,z,i));
  for(const [mat,b] of materials){
    const geo=new T.BufferGeometry();
    for(const [name,data,size] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.c,3]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
    geo.setIndex(b.i);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat);mesh.castShadow=mat!==letters&&!mat.transparent;mesh.receiveShadow=true;
    mesh.name=mat.name;root.add(mesh);
  }
  if(typeof addSACRooms==='function')addSACRooms(T,root,D,windowFilm,brick);
  return root;
}
