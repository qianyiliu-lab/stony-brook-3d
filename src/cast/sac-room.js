/* Student Activities Center, public floor.
 * The lobby and the arc of the dining room are registered to the two fixed vestibules,
 * not to an assumed uniform scale on the printed event diagrams. Source notes in sac.md.
 * Coordinates local to sac.js. X east along ridge, Z south, Y relative to site datum.
 */
function addSACRooms(T,parent,D,exterior,clay) {
  if(!D.rooms)return;
  const root=new T.Group();root.name='SAC • Atrium, market & dining';parent.add(root);
  const R=new Fabric(T,root),walls=[],lights=[],views=[];
  const {sin,cos,hypot,atan2,PI,min,max,abs,sqrt}=Math,TAU=2*PI;
  const L=-.398,H=.490,hall=6.74,cafe=6.78,spine=3.92,stepRise=(H-L)/6;
  const cx=-1.204,cz=.584,radius=17.85,half=1.37,N=18,delta=2*half/N;
  const edge=radius*cos(.5*delta),portalAngle=half-1.5*delta;
  let state=66151;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const flat=(x,z)=>[-30+cos(.159)*x-sin(.159)*z,51+sin(.159)*x+cos(.159)*z];
  const grade=(x,z)=>D.outdoorY(...flat(x,z));
  const clip=(v,a=0,b=1)=>min(b,max(a,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const surface=(name,opts={})=>R.surface('SAC interior • '+name,{side:T.DoubleSide,...opts});
  const solid=surface('mineral finish'),framing=surface('powder coat',{roughness:.44,metalness:.16});
  const silver=surface('satin aluminium',{metalness:.48,roughness:.39});
  const oak=surface('oak'),walnut=surface('veneer'),seat=surface('upholstery'),hide=surface('leather');
  const stone=surface('terrazzo',{roughness:.38}),rug=surface('carpet');
  const windowPane=surface('glass guard',{opacity:.22,transparent:true,depthWrite:false,forceSinglePass:true});
  const brick=surface('fired masonry',{map:lobbyBrick(),roughness:.89});
  brick.bumpMap=brick.map;brick.bumpScale=.008;
  const porcelain=surface('ceramic',{roughness:.28});
  const diffuser=surface('opal downlights',{emissive:0xffe1ab,emissiveIntensity:2.6,roughness:.44});
  const cove=surface('recessed amber channel',{emissive:0xffa336,emissiveIntensity:2.1,roughness:.52});
  const glow=surface('cove spill',{emissive:0xffdb9a,emissiveIntensity:.49,roughness:.74});
  const chalk=0xe3ded4,taupe=0xc2b4a6,black=0x2b2e31,slate=0x455052,wood=0x89624a,steel=0xbac1bf;
  const box=(m,c,x,y,z,w,h,d,a=0,bevel=0,base=.91)=>R.block(m,c,x,y,z,w,h,d,a,bevel,1,base);
  const cyl=(m,c,x,y,z,r,h,ends=16,rt=r)=>R.rod(m,c,[x,y-h/2,z],[x,y+h/2,z],r,rt,ends);
  function frame(x,z,a=0){
    const ct=cos(a),st=sin(a);
    const at=(u,y,v)=>[x+ct*u-st*v,y,z+st*u+ct*v];
    return {
      at,
      block:(m,c,u,y,v,w,h,d,b=0,base=.91)=>box(m,c,...at(u,y,v),w,h,d,a,b,base),
      tube:(m,c,p,q,r,r2=r,n=8)=>R.rod(m,c,at(...p),at(...q),r,r2,n),
      post:(m,c,u,y,v,r,h,n=16,rt=r)=>cyl(m,c,...at(u,y,v),r,h,n,rt),
      solid:(u,v,w,d,bottom=-30,top=30)=>{const [X,_,Z]=at(u,0,v);walls.push([X,Z,w,d,a,bottom,top])}
    };
  }

  function wall(x,z,w,d,a=0,y=-30,top=30){walls.push([x,z,w,d,a,y,top])}
  function barrier(x,z,u,v,depth,bottom=-30,top=30){
    wall((x+u)/2,(z+v)/2,hypot(u-x,v-z),depth,atan2(v-z,u-x),bottom,top)
  }
  function paint(w,h,draw){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    draw(cv.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(cv);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
    return tex
  }
  // Quad UVs are fixed for signage and radial contacts, metre-based for tiled finishes.
  function mapped(m,A,B,C,E,tint=0xffffff){
    const b=R.part(m),p=new T.Vector3().fromArray(A);
    const n=new T.Vector3().fromArray(B).sub(p).cross(new T.Vector3().fromArray(E).sub(p)).normalize();
    const i=R.pt(b,...A,n.x,n.y,n.z,tint,0,0);
    R.pt(b,...B,n.x,n.y,n.z,tint,1,0);R.pt(b,...C,n.x,n.y,n.z,tint,1,1);R.pt(b,...E,n.x,n.y,n.z,tint,0,1);
    b.i.push(i,i+1,i+2,i,i+2,i+3)
  }
  const groundShadow=surface('ambient contact',{transparent:true,depthWrite:false,roughness:1,forceSinglePass:true,
    map:paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(20,12,9,.51)');g.addColorStop(.5,'rgba(35,25,22,.19)');g.addColorStop(1,'rgba(20,12,9,0)');
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
  });
  function shade(x,y,z,w,d,a=0){
    const {at}=frame(x,z,a);y+=.008;
    mapped(groundShadow,at(-w,y,d),at(w,y,d),at(w,y,-d),at(-w,y,-d));
  }
  const signs=new Map();
  function panel(text,x,y,z,w,h,a,bg='#303639',fg='#faf7ef',sub='',lit=.12){
    const id=[text,bg,fg,sub].join('|');
    if(!signs.has(id)){
      const size=w/h>5?1024:768,ht=clip(Math.round(size*h/w),96,768);
      const tex=paint(size,ht,(c,W,Y)=>{
        c.fillStyle=bg;c.fillRect(0,0,W,Y);
        c.textAlign='center';c.textBaseline='middle';
        c.fillStyle=fg;c.font='600 '+Math.floor(min(Y*(sub?.42:.55),1.53*W/max(1,text.length)))+'px "Segoe UI", sans-serif';
        c.fillText(text,W/2,sub?.34*Y:.47*Y,W*.93);
        if(sub){
          c.font='400 '+Math.ceil(min(Y*.205,1.49*W/sub.length))+'px "Segoe UI", sans-serif';
          c.fillText(sub,W/2,.735*Y,W*.91)
        }
      });
      signs.set(id,surface('wayfinding / '+text,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:lit,roughness:.54}))
    }
    const {at}=frame(x,z,a);
    mapped(signs.get(id),at(-w/2,y-h/2,0),at(w/2,y-h/2,0),at(w/2,y+h/2,0),at(-w/2,y+h/2,0));
  }
  function lamp(name,x,y,z,power,r,color=0xffddae){
    const o=new T.PointLight(color,power,r,2);o.position.set(x,y,z);o.name='SAC • '+name;
    root.add(o);lights.push(o)
  }
  function student(u,v,angle,y,avatar,activity,seatY){
    const [x,z]=flat(u,v);
    D.interiorPeople.push({x,z,yaw:angle-.159,floor:y,seat:seatY,avatar,activity,desk:y+(activity==='type'?.765:.754)})
  }
  // All doorways use a corridor with solid side returns. A shallow apron joins the surveyed plaza.
  const portals=[];
  function doorway(u,v,a,w,depth,y,slot,length){
    const f=frame(u,v,a),{at,block}=f,ct=cos(a),st=sin(a);
    const walk=(x,z)=>[(x-u)*ct+(z-v)*st,(z-v)*ct-(x-u)*st];
    const out=(du,t)=>{const [x,_,z]=at(du,0,-t);return grade(x,z)+.018};
    const apron=(du,d)=>mix(y,out(du,length),clip(-d/length));
    portals.push({walk,apron,w,depth,length,y});
    for(const s of [-1,1]){
      f.solid(s*(w+slot)/4,0,(w-slot)/2,.135);
      f.solid(s*(w+slot)/4,depth,(w-slot)/2,.135);
      f.solid(s*w/2,depth/2,.115,depth+.10);
      f.solid(s*(slot/2-.071),.54,.10,1.08);
      block(silver,steel,s*(w*.5-.024),y+.054,.5*depth,.064,.086,depth);
    }
    block(rug,0x555150,0,y+.047,.5*depth,w-.138,.021,depth-.08);
    for(let i=1;i<16;i++)block(framing,0x3f4346,0,y+.059,depth*i/16,w-.16,.004,.009);
    block(silver,steel,0,y+.032,0,w,.048,.098);
    block(silver,steel,0,y+.032,depth,w,.048,.098);
    for(let i=0;i<14;i++){
      const p=w*(i/14-.5),q=p+w/14;
      const a=at(p,out(p,length),-length),b=at(q,out(q,length),-length);
      R.quad(stone,at(p,y+.003,0),at(q,y+.003,0),b,a,0xbebbb5,1,[p,.73]);
      if(i%3===0)R.rod(solid,0x8c8a85,at(p,y+.004,0),a,.004,.004,5)
    }
    for(const s of [-1,1]){
      const x=s*w/2;
      R.quad(solid,at(x,y-.27,0),at(x,y+.003,0),at(x,out(x,length),-length),at(x,out(x,length)-.17,-length),0xb1aaa0);
    }
  }
  doorway(-64.9,-8.71,0,6.94,2.05,L,2.28,1.60);
  doorway(-74.62,14.31,-PI/2,7.05,2.33,L,2.28,1.89);
  doorway(-23.37,-4.79,0,8.43,1.43,H,2.28,1.87);
  const frontR=edge+1.36;
  doorway(cx+frontR*sin(portalAngle),cz-frontR*cos(portalAngle),portalAngle,2*radius*sin(delta/2),1.36,H,2.09,1.62);
  function facadeWall(start,end,pivot,gap,line,axis){
    for(const [a,b] of [[start,pivot-gap/2],[pivot+gap/2,end]]){
      if(b-a<.03)continue;
      if(axis==='x')wall((a+b)/2,line,b-a,.22);
      else wall(line,(a+b)/2,.22,b-a)
    }
  }
  facadeWall(-72.29,-51.16,-64.9,6.94,-6.66,'x');
  facadeWall(-6.66,27.56,14.31,7.05,-72.29,'z');
  facadeWall(-51.16,-18.68,-23.37,8.43,-3.36,'x');
  wall(-51.16,-5,.22,3.45);
  const stairX=-56.61,upperX=-54.31,stairLo=.47,stairHi=7.66;
  const lobbyRight=v=>v<17.98?upperX:upperX-(v-17.98)*1.077;
  const loftY=4.074,flightStart=-3.18,flightEnd=3.42,flightLeft=12.04,flightRight=14.18;
  function floor(u,v,y){
    if(u>=flightLeft&&u<=flightRight&&v>=flightStart&&v<=flightEnd){
      return H+(loftY-H)*clip(Math.floor((v-flightStart)*21/(flightEnd-flightStart))+1,1,21)/21;
    }
    if(y>2.36&&u>=-15.84&&u<=16.40&&v>=-3.30&&v<=10.94)return loftY;
    for(const a of portals){
      const [x,d]=a.walk(u,v);
      if(abs(x)<=a.w*.5+.12&&d>=-a.length&&d<=a.depth+.048){
        return d<0?a.apron(x,d):a.y+.057
      }
    }
    if(u>=-72.42&&u<=upperX+.002&&v>=-6.76&&v<=27.58&&u<=lobbyRight(v)+.13){
      if(u>=stairX&&v>=stairLo&&v<=stairHi){
        return L+stepRise*clip(Math.floor((u-stairX)*6/(upperX-stairX))+1,1,6)
      }
      if(u>=-57.65&&v>=stairHi&&v<=17.94){
        if(v>=16.22)return (H+L)*.5;
        if(u>=-55.96)return mix(H,(H+L)/2,clip((v-9.22)/7));
        if(v>=10.30)return mix(L,(H+L)/2,clip((v-10.30)/5.92))
      }
      return L
    }
    if(u>=upperX&&u<=-51.10&&v>=-6.76&&v<=-3.33)return L;
    if(u>=upperX&&u<=-18.38&&v>=-3.45&&v<=9.22)return H;
    if(u>=-18.48&&u<=16.42&&v>=-3.27&&v<=10.94)return H;
    if(v<=-3.10&&hypot(u-cx,v-cz)<=radius+.085)return H;
    return null
  }

  // Floor plates and inlays. Slab boundaries follow the site control lines.
  function floorPlate(x0,x1,z0,z1,y,tint,right=null,material=stone){
    const rightAt=z=>right?min(x1,right(z)):x1;
    const step=1.12;
    for(let z=z0;z<z1-.001;z+=step){
      const v=min(z+step,z1);
      for(let x=x0;x<rightAt(z)-.001;x+=step){
        const a=min(x+step,rightAt(z)),b=min(x+step,rightAt(v)),l=min(x,rightAt(v));
        const near=abs(x-x0)<.08||abs(z-z0)<.08;
        const ao=[near?.82:.994,l===b?.78:1,x===x0?.78:1,near?.82:1];
        const col=new T.Color(tint).multiplyScalar(.952+rand()*.078);
        R.quad(material,[x,y,z],[l,y,v],[b,y,v],[a,y,z],col,1,[z,x],ao)
      }
    }
  }
  floorPlate(-72.29,upperX,-6.66,17.98,L,0xaaa298);
  floorPlate(-72.29,upperX,17.98,27.51,L,0xa69e90,lobbyRight);
  floorPlate(upperX,-51.16,-6.66,-3.36,L,0xbfb3a6);
  floorPlate(upperX,-18.38,-3.36,9.15,H,0xb1a99b);
  floorPlate(-18.38,16.31,-3.21,10.85,H,0xbdb3a1);
  for(let j=0;j<=16;j++){
    const x=-71.36+j*.98,zmax=min(27.50,17.98+(upperX-x)/1.077);
    box(solid,0xbfb4a4,x,L+.0009,(zmax-6.66)/2,.0048,.0018,zmax+6.66);
  }
  for(let j=0;j<34;j++){
    const v=-6.22+j*.992,r=lobbyRight(v);
    box(solid,0xbfb4a4,(r-72.29)/2,L+.0012,v,r+72.29,.0023,.004);
  }
  for(const [v,col,w] of [[-3.19,0x9b7f71,.26],[2.35,0x504c49,.39],[9.39,0x9b7f71,.27],[14.32,0x504c49,.39],[19.43,0x9b7f71,.27],[24.89,0x514e4b,.39]]){
    const r=lobbyRight(v);
    box(stone,col,(r-72.26)/2,L+.0031,v,r+72.26,.0058,w)
  }
  for(let x of [-70.39,-66.65,-63.57,-60.42,-57.06]){
    const z=min(27.49,17.9+(upperX-x)/1.077);
    box(stone,x===-63.57?0x504c49:0xaa897b,x,L+.0038,(z-6.62)/2,x===-63.57?.34:.20,.007,z+6.62)
  }
  function footwall(x,z,w,d,y,p,a=0){
    box(solid,0x3e3937,x,y+.094,z,w,.187,d,a,.009,.64);
    box(silver,steel,x,y+.188,z,w,.011,d+.004,a);
    if(p)wall(x,z,w,d,a)
  }
  // North-west glass atrium. White tapered columns and consistent dado line.
  for(let x of [-71.89,-69.52,-61.23,-58.59,-55.96,-53.32,-51.51]){
    cyl(solid,0xf1f0eb,x,(L+hall)/2,-6.32,.172,hall-L,20,.155);
    cyl(silver,0x9a9d9d,x,L+.095,-6.32,.186,.187);
    wall(x,-6.32,.36,.36);
  }
  for(let z of [-4.12,-1.5,1.10,3.70,6.30,8.90,19.10,21.53]){
    cyl(solid,0xf0efeb,-71.93,(L+hall)/2,z,.184,hall-L,20,.156);
    cyl(silver,0x919592,-71.93,L+.092,z,.194,.186);
    wall(-71.93,z,.37,.37)
  }
  for(const [u,v,w,d] of [[-70.33,-6.521,3.86,.23],[-56.29,-6.521,10.26,.23],[-72.135,2.04,.26,17.28],[-72.135,19.75,.26,3.77]]){
    footwall(u,v,w,d,L,false)
  }
  function brickFace(x,z,w,y0,y1,a){
    const f=frame(x,z,a);
    R.quad(brick,f.at(-w/2,y0,0),f.at(w/2,y0,0),f.at(w/2,y1,0),f.at(-w/2,y1,0),0xfff7ee,6.36,[x*.73,z*.48],[.76,.76,1,1])
  }
  // East wall is physically split at the upper landing. No material is hidden over the passage.
  for(const [lo,hi] of [[-3.35,stairLo],[9.19,17.98]]){
    const v=.5*(lo+hi);
    brickFace(upperX-.028,v,hi-lo,L,hall,PI/2);
    box(solid,taupe,upperX+.024,(hall+L)/2,v,.092,hall-L,hi-lo);
    wall(upperX,v,.21,hi-lo);
  }
  brickFace(upperX-.032,(stairLo+9.19)/2,9.19-stairLo,3.33,hall,PI/2);
  box(solid,taupe,upperX+.042,(hall+3.33)/2,4.83,.12,hall-3.33,8.76);
  box(solid,0xc5b9a5,upperX-.04,3.32,4.83,.26,.09,8.78,0,.016);
  box(solid,0xb0a698,-52.74,(hall+L)/2,-3.37,3.17,hall-L,.12);
  wall(-52.74,-3.37,3.17,.12);
  const back=end=>lobbyRight(end);
  const start=17.98,end=27.51,dx=back(end)-back(start),dz=end-start;
  const diagonal=frame((back(end)+back(start))/2,(start+end)/2,atan2(dz,dx)),length=hypot(dx,dz);
  diagonal.block(solid,0xcfc6b9,0,(L+hall)/2,0,length,hall-L,.16);
  diagonal.block(solid,0x433d39,0,L+.10,.09,length,.20,.06);
  diagonal.solid(0,0,length,.21);
  box(solid,0xc4b6a5,(back(end)-72.29)/2,(hall+L)/2,end,back(end)+72.29,hall-L,.18);
  wall((back(end)-72.29)/2,end,back(end)+72.29,.19);
  box(solid,0xd8cbb9,-72.04,(L+hall)/2,24.58,.115,hall-L,5.9);
  for(let i=0;i<15;i++)box(walnut,0x78523b,-71.934,2.72,21.85+i*.376,.112,5.74,.096);
  // Six stone risers, two returns of the ramp, tactile nosings and guardrails.
  const run=(upperX-stairX)/6;
  for(let j=0;j<6;j++){
    const y=L+stepRise*(j+1),x=stairX+(j+.5)*run;
    box(stone,0xb1aca5,x,(L+y)/2,(stairLo+stairHi)/2,run+.002,y-L,stairHi-stairLo);
    box(stone,0x64635e,x,y-.023,(stairLo+stairHi)/2,run+.027,.048,stairHi-stairLo,.0,.008);
    box(silver,0xc6bca8,x-run*.48,y+.004,(stairLo+stairHi)/2,.051,.007,stairHi-stairLo);
    for(let t of [.061,.102])box(solid,0x353535,x-run*.5+t,y+.005,4.05,.014,.008,7.12)
  }
  function rail(P,Q,count){
    const r=.022;
    for(let k=0;k<=count;k++){
      const p=P.map((v,i)=>mix(v,Q[i],k/count));
      R.rod(silver,0x797d7a,[p[0],p[1]-.96,p[2]],p,.023,.023,10);
      if(k===0||k===count)R.rod(silver,0x55595b,[p[0],p[1]-.08,p[2]],p,.029,.03,10)
    }
    R.rod(silver,steel,P,Q,r+.005,r+.005,12);
    for(let y of [.28,.46])R.rod(silver,0x838988,[P[0],P[1]-y,P[2]],[Q[0],Q[1]-y,Q[2]],.012,.012,8)
  }
  for(let z of [.60,7.53]){
    rail([stairX-.16,L+1.01,z],[upperX+.18,H+1.01,z],3);
    barrier(stairX-.14,z,upperX+.19,z,.06)
  }
  const midway=(L+H)/2;
  function slope(x1,x2,v1,v2,y1,y2){
    R.quad(stone,[x1,y1,v1],[x1,y2,v2],[x2,y2,v2],[x2,y1,v1],0xd0c4ae,1,[x1,v1]);
    for(const x of [x1,x2]){
      R.quad(solid,[x,L-.08,v1],[x,L-.08,v2],[x,y2,v2],[x,y1,v1],0xc5b7a6);
      R.rod(silver,steel,[x,y1+.004,v1],[x,y2+.004,v2],.014,.014,8)
    }
  }
  slope(-57.64,-55.96,10.30,16.22,L+.005,midway);
  slope(-55.96,upperX,9.22,16.22,H,midway);
  box(stone,0xd4caba,-55.97,(midway+L)/2,17.10,3.32,midway-L,1.78);
  box(stone,0xd4caba,-55.14,(H+L)/2,8.44,1.66,H-L,1.57);
  for(let [x,z0,z1,top,h] of [[-57.66,10.36,17.95,1.025,.25],[-55.96,7.73,16.19,1.335,.155]]){
    box(solid,0xe4ded0,x,(top+L)*.5,(z0+z1)/2,h,top-L,z1-z0,0,.016);
    box(solid,0x676862,x,top,(z0+z1)/2,h+.06,.063,z1-z0+.016,0,.017);
    wall(x,(z0+z1)/2,h+.035,z1-z0);
    box(solid,0xb0a99d,x,L+.12,(z0+z1)/2,h+.024,.234,z1-z0)
  }
  box(solid,0xd1cabb,-56.79,(L+H+.85)*.5,7.68,1.68,H-L+.85,.155);
  wall(-56.79,7.68,1.68,.18);
  rail([-57.46,L+.95,10.37],[-57.46,midway+.95,16.12],4);
  rail([-54.53,H+.93,9.28],[-54.53,midway+.95,16.13],5);
  wall(-55.98,17.98,3.35,.17);
  box(solid,0xd5c9b8,-55.98,.29,17.98,3.35,1.44,.18);
  // Deep square coffers. The warm return sits behind the lower lip, independent of daylight.
  box(solid,0x949da6,-63.31,hall+.48,10.40,18.10,.17,34.19);
  box(solid,0xded8ce,-52.70,hall+.08,-5.0,3.32,.16,3.37);
  const xs=[-67.87,-64.04,-60.21],zs=Array.from({length:7},(_,i)=>-3.84+i*3.62);
  const hw=1.27;
  for(const [x1,x2] of [[-72.34,xs[0]-hw],[xs[0]+hw,xs[1]-hw],[xs[1]+hw,xs[2]-hw],[xs[2]+hw,upperX+.023]]){
    box(solid,0xa1a7ae,(x1+x2)*.5,hall+.205,10.42,x2-x1,.41,34.23);
  }
  for(const x of xs){
    let last=-6.70;
    for(const z of zs){
      const back=z-hw;
      box(solid,0xa1a7ae,x,hall+.205,(back+last)/2,2*hw,.41,back-last);
      const active=z<17.9||x<-61;
      if(active){
        box(glow,0xffe3b3,x,hall+.385,z,2*hw,.028,2*hw);
        for(const s of [-1,1]){
          box(cove,0xffd179,x+s*(hw-.017),hall+.21,z,.028,.352,2*hw);
          box(cove,0xffd179,x,hall+.21,z+s*(hw-.017),2*hw,.352,.028);
          box(solid,0xc8c7bd,x+s*(hw-.064),hall+.048,z,.122,.095,2*hw);
          box(solid,0xc8c7bd,x,hall+.048,z+s*(hw-.064),2*hw,.095,.122)
        }
      }else box(solid,0xa1a7ae,x,hall+.11,z,2*hw,.22,2*hw);
      last=z+hw
    }
    box(solid,0xa1a7ae,x,hall+.205,(27.54+last)/2,2*hw,.41,27.54-last)
  }
  function downlight(x,y,z,small=false){
    const r=small?.054:.089;
    cyl(silver,0x988e7e,x,y-.009,z,r*1.32,.019,12);
    cyl(diffuser,0xfffbec,x,y-.022,z,r,.008,12)
  }
  for(let x of [-70.84,-65.96,-62.12,-56.19])for(let j=0;j<9;j++){
    const z=-5.52+j*3.62;
    if(x<lobbyRight(z)-.39)downlight(x,hall,z,true)
  }
  lamp('Lobby • northwest ceiling',-65.80,4.53,-.51,29,14,0xfff1d7);
  lamp('Lobby • tables',-63.81,4.53,10.20,30,15,0xffefd5);
  lamp('Lobby • desk',-66.12,4.55,21.17,24,13,0xffefd5);
  // A fresh geometric interpretation of the colored cycling relief above the information hall.
  // Five separate figures are assembled from painted discs, tubular frames and bent profiles.
  box(solid,0xf7f2e7,-54.451,5.025,7.19,.16,2.86,19.23,0,.024,.92);
  function race(i,z){
    const f=frame(-54.57,z,PI/2),paint=[0xb94532,0x1e6194,0xe6a328,0x2f7d72,0x612d58];
    const y=3.704,c=paint[i];
    function segment(x1,y1,x2,y2,r,c,oz=.11){
      f.tube(framing,c,[x1,y+y1,oz],[x2,y+y2,oz],r,r,9);
    }
    function disc(x,h,r,d,col,depth=.058){
      f.tube(framing,col,[x,y+h,d],[x,y+h,d+depth],r,r,32)
    }
    for(const x of [-.784,.784]){
      disc(x,.54,.521,0,0x1f303a);
      disc(x,.54,.498,.06,paint[(i+(x>0?3:1))%5],.023);
      for(let k=0;k<5;k++){
        const a=k*TAU/5+.8*i,b=a+TAU/5;
        const at=(v,h)=>f.at(x+cos(v)*h,y+.54+sin(v)*h,.089);
        for(let l=0;l<8;l++){
          const s=mix(a,b,l/8),t=mix(a,b,(l+1)/8);
          R.quad(framing,at(s,.067),at(s,.487),at(t,.487),at(t,.067),paint[(k+i+(x>0?1:2))%5])
        }
      }
      disc(x,.54,.078,.096,0xf1bc37,.023)
    }
    for(const [x1,y1,x2,y2] of [[-.79,.54,-.60,1.36],[-.60,1.36,.44,1.31],[.44,1.31,.78,.54],[.78,.54,.02,.45],[.02,.45,-.60,1.36],[.02,.45,.44,1.31],[-.61,1.36,-.94,1.42]]){
      segment(x1,y1,x2,y2,.032,0x26363e)
    }
    const leg=.75*sin(i*1.6);
    segment(.40,1.44,-.045,1.03+leg*.19,.089,0x293145,.16);
    segment(-.045,1.03+leg*.19,.05+leg*.31,.48+leg*.21,.065,0x783b33,.16);
    segment(.45,1.42,.09,1.02-leg*.17,.101,0x292b30,.23);
    segment(.09,1.02-leg*.17,.04-leg*.28,.44-leg*.18,.069,0x232527,.23);
    segment(.47,1.43,-.16,2.05,.173,0x26313a,.177);
    segment(.42,1.53,-.15,2.04,.129,c,.26);
    segment(-.17,2.02,-.33,1.56,.066,0x223e48,.26);
    segment(-.33,1.56,-.89,1.43,.057,0x31383b,.26);
    disc(-.425,2.13,.175,.16,0x343536,.133);
    segment(-.64,2.23,-.27,2.32,.072,paint[(i+2)%5],.29)
  }
  for(let n=0;n<5;n++)race(n,-.52+3.83*n);

  // Upholstered tub chairs, turned tables and tubular dining chairs are modelled at full scale.
  function discTop(m,col,x,y,z,r,n=24){
    const b=R.part(m),o=R.pt(b,x,y,z,0,1,0,col,x,z);
    for(let i=0;i<=n;i++){
      const a=TAU*i/n,u=x+r*cos(a),v=z-r*sin(a);
      R.pt(b,u,y,v,0,1,0,col,u,v);
      if(i)b.i.push(o,o+i,o+i+1)
    }
  }
  function seatPad(f,y,w,d,mat,col){
    const n=20,rows=[[-.125,.78],[-.106,.93],[-.073,1],[-.018,.982],[0,.873]],b=R.part(mat);
    const pts=rows.map(([dy,scale])=>Array.from({length:n},(_,i)=>{
      const a=TAU*i/n,round=v=>Math.sign(v)*Math.pow(abs(v),.70);
      return f.at(w*scale*round(cos(a)),y+dy,d*scale*round(sin(a)))
    }));
    const base=b.p.length/3;
    for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
      const p=pts[j][i],dv=R.p.fromArray(pts[min(rows.length-1,j+1)][i]).sub(R.q.fromArray(pts[max(0,j-1)][i]));
      const du=R.r.fromArray(pts[j][(i+1)%n]).sub(R.q.fromArray(pts[j][(i+n-1)%n]));
      const v=R.q.crossVectors(dv,du).normalize(),k=R.pt(b,...p,v.x,v.y,v.z,col,p[0],p[2]+j*.046,.78+.21*j/(rows.length-1));
      if(j){const next=base+j*n+(i+1)%n;b.i.push(k-n,k,next,k-n,next,next-n)}
    }
    const top=base+(rows.length-1)*n;
    for(let i=1;i<n-1;i++)b.i.push(top,top+i+1,top+i,base,base+i,base+i+1)
  }
  function lounge(x,z,a,color,wing=false,person=null){
    const f=frame(x,z,a),y=L,n=22;
    const textile=wing?seat:hide,hSeat=y+.438;
    shade(x,y,z,.69,.58,a);
    f.solid(0,0,.756,.76);
    f.post(silver,0x85878a,0,y+.209,0,.043,.307,12);
    for(let t=0;t<4;t++){
      const angle=a+t*PI/2+.53;
      R.rod(silver,steel,[x,y+.108,z],[x+.372*cos(angle),y+.032,z+.372*sin(angle)],.023,.017,8);
      cyl(framing,black,x+.363*cos(angle),y+.015,z+.363*sin(angle),.023,.028,8)
    }
    seatPad(f,hSeat,.366,.352,textile,color);
    const profile=[[.286,.0],[.388,.06],[.422,.30],[.428,.89],[.408,.988],[.379,1],[.34,.958],[.314,.73],[.289,.11]];
    const at=(i,j)=>{
      const [r,t]=profile[j],ang=(wing?2.091:2.262)*(i/n*2-1),c=max(0,cos(ang));
      const upper=(wing?.621:.693)+(wing?.567:.216)*c**1.47;
      const shift=wing?-.116*t*t*c+.094*t*t*(1-c):-.013*c;
      return f.at((r+(wing?.064*c:0)*t*t)*sin(ang),y+.23+t*(upper-.23),-.87*r*cos(ang)+shift-.036)
    };
    const b=R.part(textile),start=b.p.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<profile.length;j++){
      const p=at(i,j);
      const tangent=R.p.fromArray(at(min(i+1,n),j)).sub(R.q.fromArray(at(max(i-1,0),j)));
      const rise=R.r.fromArray(at(i,min(j+1,profile.length-1))).sub(R.q.fromArray(at(i,max(0,j-1))));
      const normal=R.q.crossVectors(rise,tangent).normalize();
      const k=R.pt(b,...p,normal.x,normal.y,normal.z,color,i/n*1.64,j*.104,j>6?.78:j<2?.61:1);
      if(i&&j){const prev=k-profile.length;b.i.push(prev-1,prev,k,prev-1,k,k-1)}
    }
    for(let i=1;i<=n;i++)R.rod(textile,color,at(i-1,5),at(i,5),.006,.006,5,false);
    for(let edge of [0,n])for(let j=1;j<profile.length-1;j++){
      const p=at(edge,0);
      R.quad(textile,p,at(edge,j),at(edge,j+1),at(edge,j+1),color)
    }
    if(person)student(x+.048*sin(-a),z+.048*cos(a),-a,y,person[0],person[1],hSeat)
  }
  function chair(x,z,a,y,color=0x3d4140,person=null,tall=false){
    const f=frame(x,z,a),h=y+(tall?.672:.453);
    f.solid(0,0,.469,.497);
    shade(x,y,z,.392,.37,a);
    // Wood shell, flexible slotted back and separate chrome sled.
    f.block(framing,color,0,h-.025,0,.428,.049,.416,.017,.62);
    for(let s of [-1,1]){
      const x=s*.18;
      for(let end of [-1,1]){
        f.tube(silver,steel,[s*.216,y+.028,end*.204],[x,h-.043,end*.153],.011,.014,7);
        f.post(framing,black,s*.216,y+.016,end*.204,.015,.029,7)
      }
      f.tube(silver,steel,[x,h-.043,.13],[x,h-.014,-.196],.015,.015,7);
      f.tube(silver,steel,[x,h-.019,-.196],[s*.175,h+.299,-.234],.013,.013,7);
      if(tall)f.tube(silver,steel,[x,y+.231,.165],[x,y+.231,-.165],.011)
    }
    if(tall)f.tube(silver,steel,[-.18,y+.231,.164],[.18,y+.231,.164],.012);
    const rim=(u,v)=>f.at(u,h+v,-.189-.13*v+.032*(u/.21)**2);
    for(let k=0;k<6;k++){
      const l=(k-3)*.069,r=l+.069;
      R.quad(framing,rim(l,.015),rim(r,.015),rim(r,.296),rim(l,.296),color);
      if(k<2||k>3)R.quad(framing,rim(l,.296),rim(r,.296),rim(r,.335),rim(l,.335),color);
      R.quad(framing,rim(l,.335),rim(r,.335),rim(r,.385),rim(l,.385),color)
    }
    if(person)student(x,z,-a,y,person[0],person[1],h)
  }
  function drum(x,z,r=.438){
    shade(x,L,z,r*1.55,r*1.55);
    cyl(framing,0x332e2a,x,L+.041,z,r*.88,.078,24);
    cyl(oak,0xbb946f,x,L+.226,z,r,.383,36);
    discTop(oak,0xc7a582,x,L+.42,z,r,36);
    wall(x,z,r*1.82,r*1.82);
    if(r>.4){
      cyl(silver,steel,x,L+.424,z,.047,.014,16);
      discTop(framing,black,x,L+.434,z,.033,12)
    }
  }
  function desk(x,z,a,len,seats=3,tall=false){
    const f=frame(x,z,a),y=L,h=y+(tall?.941:.75);
    f.solid(0,0,len,.847);shade(x,y,z,len*.6,.824,a);
    f.block(walnut,0xa67a58,0,h-.039,0,len,.078,.849,.009);
    for(let s of [-1,1]){
      f.block(walnut,0x956c4b,s*(len*.5-.055),(h+y)*.5-.02,0,.095,h-y-.044,.839,.009,.69);
      for(let j=0;j<seats;j++){
        const local=(j-(seats-1)/2)*.601,[u,_,v]=f.at(local,0,s*.664);
        chair(u,v,a+(s>0?PI:0),y,(j+(s>0?1:0))%2?0x484c4c:0x838480,null,tall)
      }
    }
    f.block(silver,steel,0,h+.004,0,.284,.01,.128);
    for(let k of [-1,1])f.block(framing,black,.064*k,h+.011,0,.087,.006,.078)
  }
  // Wall-side seating clusters leave both vestibules and the route to the ramp unobstructed.
  for(const [x,z,theme] of [[-65.09,2.36,0],[-62.74,6.15,1],[-69.91,19.94,2],[-68.73,23.41,1]]){
    drum(x,z,.404);
    for(let i=0;i<4;i++){
      const a=PI*.25+i*PI*.5;
      const rgb=[[0x434849,0x565c5a],[0x343537,0x525253],[0x9f2633,0x404c52]][theme][i%2];
      const guest=z===2.36&&i===2?[6,'read']:z===6.15&&i===1?[3,'phone']:null;
      lounge(x+sin(a)*.97,z-cos(a)*.97,a,rgb,theme===2&&i%2===0,guest)
    }
  }
  drum(-63.05,-4.17,.401);
  for(let j of [-1,1])lounge(-63.05+j*.894,-4.11,j*PI/2,0xa32832,true);
  desk(-69.95,-.43,PI/2,2.47);
  desk(-70.08,8.28,PI/2,2.51);
  desk(-61.7,1.63,0,1.72,2);
  desk(-63.59,17.89,PI/2,2.58,3,true);
  desk(-63.59,20.22,PI/2,1.82,2);
  // Wall power bar at the north windows.
  box(oak,0xb69875,-55.42,L+.936,-5.899,5.95,.076,.61,0,.019);
  wall(-55.42,-5.9,5.95,.61);
  for(const x of [-58.15,-55.42,-52.67])box(framing,0x3c4242,x,L+.445,-5.89,.067,.881,.445);
  for(let n=0;n<5;n++)chair(-57.44+n*.884,-5.25,PI,L,0x494e50,null,true);

  // Reception, public notices and the coffee island on the window side.
  function monitor(f,u,y,v,screen=false){
    f.block(framing,0x25292a,u,y+.021,v,.224,.039,.174,.009);
    f.block(silver,0x666e70,u,y+.147,v,.055,.25,.065,.007);
    f.block(framing,0x202324,u,y+.304,v,.462,.285,.046,.009);
    f.block(solid,screen?0x536c76:0x1f282b,u,y+.304,v+.025,.433,.253,.008);
    f.block(silver,0x727779,u,y+.301,v-.024,.034,.022,.004)
  }
  function cup(f,x,y,z,shade=0xe9dfd0,n=1){
    f.post(porcelain,shade,x,y+.053,z,.035,.108,12,.044);
    f.post(framing,0xac7854,x,y+.056,z,.04,.043,12,.042);
    f.post(framing,0xf0eae1,x,y+.113,z,.046,.013,12);
    for(let j=1;j<n;j++)f.post(porcelain,shade,x,y+.113+j*.012,z,.0454,.0114,12)
  }
  function laptop(x,y,z,a){
    const f=frame(x,z,a);
    f.block(silver,0x777f82,0,y+.009,0,.323,.016,.217,.005);
    f.block(framing,0x2e3435,0,y+.019,-.022,.284,.004,.134);
    f.block(silver,0x959b9a,0,y+.020,.072,.104,.002,.048);
    f.block(silver,0x92999c,0,y+.122,-.109,.323,.212,.013,.004);
    f.block(framing,0x202d3a,0,y+.122,-.102,.311,.201,.006);
    f.block(porcelain,0xb9cecf,0,y+.122,-.098,.294,.175,.003)
  }
  function tumbler(x,y,z){
    cyl(framing,0x525651,x,y+.379,z,.231,.755,24);
    cyl(silver,0x93918c,x,y+.713,z,.236,.097,24);
    cyl(framing,0x2a3030,x,y+.78,z,.224,.073,24,.183);
    discTop(framing,0x242829,x,y+.819,z,.164,24);
    wall(x,z,.446,.446);shade(x,y,z,.44,.39);
  }
  function printStand(f,x,y,z){
    f.block(silver,0xc8c6bf,x,y+.494,z,.059,.967,.057);
    f.block(framing,0x4a4b49,x,y+.053,z,.674,.063,.316);
    f.block(solid,0x262526,x,y+1.235,z,.726,1.13,.091,.012);
    f.block(solid,0xf2e5cd,x,y+1.235,z+.048,.679,1.075,.022);
    for(let i=0;i<7;i++)f.block(framing,i===0?0x822935:0x4d5f61,x,y+.864+i*.112,z+.061,.505-(i%2)*.092,.046,.008)
  }
  const counter=frame(-68.47,26.18,PI);
  counter.solid(0,0,4.69,.839);
  counter.block(walnut,0x8b644a,0,L+.502,0,4.69,1.004,.839,.076,.62);
  counter.block(solid,0xe0d4be,0,L+1.015,0,4.86,.089,.911,.026);
  counter.block(framing,0x6e2a30,0,L+.583,.423,4.22,.41,.029);
  panel('INFORMATION',-68.47,L+.617,25.732,2.32,.378,PI,'#6d292e');
  panel('Student Activities Center',-68.47,2.98,27.38,5.46,.698,PI,'#68242c');
  monitor(counter,-1.61,L+1.068,.074);monitor(counter,1.56,L+1.068,.074);
  student(-68.47,26.92,PI,L,5,'stand');
  for(let i=0;i<3;i++)tumbler(-71.34,L,18.39+i*.54);
  printStand(frame(-58.47,16.78,PI/2),0,L,0);
  const kiosk=frame(-61.58,-1.67,0),kbase=L+1.023;
  kiosk.solid(0,0,3.73,2.19);
  kiosk.block(walnut,0x6e5544,0,L+.537,0,3.62,1.056,2.07,.061,.66);
  kiosk.block(stone,0xa7a09a,0,kbase,0,3.71,.081,2.115,.02);
  kiosk.block(solid,0x302f2d,0,L+1.886,-.866,3.58,1.69,.133,.014);
  kiosk.block(framing,0x453a31,0,L+2.778,0,3.78,.312,2.21,.042);
  kiosk.block(silver,steel,0,L+2.94,0,3.84,.031,2.26);
  for(let s of [-1,1])kiosk.post(silver,steel,s*1.733,L+1.794,.892,.041,1.736,12);
  for(let i=0;i<3;i++){
    kiosk.block(solid,0xdfc6a3,-1.03+i*1.03,L+1.974,-.762,.984,.714,.049,.012);
    for(let j=0;j<5;j++)kiosk.block(solid,j===4?0xa75636:0x74523e,-1.03+i*1.03,L+1.763+j*.113,-.729,.758-j%2*.128,.036,.017)
  }
  // The kiosk is drawn from the published tenant list, without reusing a commercial logo.
  panel("DUNKIN' EXPRESS",-61.58,L+2.771,-.551,3.44,.289,0,'#452c25','#f3ad63','',.54);
  panel('COFFEE',-63.493,L+2.776,-1.67,1.98,.296,PI/2,'#452c25','#ffe9c6','',.4);
  const shelf=kbase+.045;
  for(let i=0;i<2;i++){
    const u=-1.21+i*.56;
    kiosk.block(silver,0xb0b5b5,u,shelf+.267,.11,.446,.53,.409,.028);
    kiosk.block(framing,black,u,shelf+.234,.326,.36,.261,.015);
    kiosk.block(framing,0x404444,u,shelf+.455,.331,.341,.069,.019);
    kiosk.post(silver,steel,u,shelf+.186,.368,.039,.169,12);
  }
  for(let n=0;n<3;n++)cup(kiosk,-1.32+.154*n,shelf,.801,0xf8f3e8,8-n);
  monitor(kiosk,.165,shelf,.637,true);
  kiosk.block(windowPane,0xd0f0f8,1.09,shelf+.263,.711,1.148,.529,.036);
  kiosk.block(windowPane,0xd0f0f8,1.09,shelf+.519,.413,1.149,.026,.666);
  for(let i=0;i<3;i++){
    const h=shelf+.042+i*.164;
    kiosk.block(solid,0xa9866c,1.089,h,.379,1.121,.017,.535);
    for(let j=0;j<6;j++)kiosk.post(porcelain,[0xae6b3f,0xcd9457,0x91552d][i],.66+.167*j,h+.044,.504,.069,.061,10,.059)
  }
  for(let u of [.514,1.667])kiosk.block(silver,steel,u,shelf+.26,.701,.023,.515,.029);
  kiosk.block(diffuser,0xffe4be,0,L+2.602,.479,2.94,.021,.096);
  cup(frame(-63.59,17.54,.42),.06,L+.986,.1);
  laptop(-63.57,L+.949,18.39,-PI/2);
  cup(frame(-65.09,2.36),.046,L+.426,.199);
  cup(frame(-68.73,23.41),.186,L+.426,.063);
  student(-62.034,.114,PI,L,0,'stand');
  // Digital notice boards, wayfinding and a pair of recessed doors to adjacent event space.
  const doorMid=diagonal.at(1.04,0,.142),doorAngle=atan2(dz,dx);
  const directory=frame(doorMid[0],doorMid[2],doorAngle);
  directory.block(framing,0x342c27,0,L+1.45,0,3.6,2.927,.172,.02);
  for(let s of [-1,1]){
    directory.block(walnut,0x654837,.711*s,L+1.212,.098,1.404,2.418,.057);
    directory.block(solid,0x243643,s*.774,L+1.664,.138,.471,.765,.028);
    directory.block(silver,steel,s*.162,L+1.124,.196,.037,.667,.051);
    directory.block(silver,steel,s*.709,L+.118,.141,1.396,.236,.023)
  }
  const signSpot=directory.at(0,L+2.688,.098);
  panel('Y Lobby   /   Auditorium',...signSpot,3.13,.359,doorAngle,'#443f3c');
  for(let i=0;i<2;i++){
    const k=diagonal.at(-4.40+i*1.79,2.41,.145);
    diagonal.block(framing,0x27272a,-4.40+i*1.79,2.41,.12,1.73,.987,.083,.016);
    const t=diagonal.at(-4.40+i*1.79,2.41,.171);
    panel(i?'TODAY AT SAC':'CAMPUS LIFE',...t,1.624,.876,doorAngle,i?'#7b2a36':'#3a5562','#f3eadf',i?'Programs    /    Events':'Welcome to Stony Brook',.45)
  }
  // Public circulation spine. Its south wall is fitted out with an alternating exhibit and seat rail.
  box(solid,0xe4ded2,-36.36,spine+.11,2.91,36.04,.221,12.62);
  box(solid,0xc5b9a8,-36.34,(H+spine)/2,9.115,36.04,spine-H,.14,0,0,.80);
  footwall(-36.34,9.037,36.04,.088,H,true);
  for(const [a,b] of [[upperX,-27.61],[-19.14,-18.35]]){
    box(solid,0xddd8ce,(a+b)/2,(H+spine)/2,-3.236,b-a,spine-H,.131,0,0,.82);
    footwall((a+b)/2,-3.142,b-a,.059,H,true)
  }
  // Light strips trace the two walking lanes. Diffusing lenses sit below the soffit.
  for(let i=0;i<10;i++){
    const x=-52.5+3.56*i;
    for(const z of [1.02,6.02]){
      box(silver,0x847e72,x,spine-.029,z,2.53,.052,.334);
      box(diffuser,0xffedd0,x,spine-.062,z,2.405,.034,.254)
    }
    box(framing,0xa9a69d,x+1.78,spine-.008,2.8,.022,.016,11.98);
    box(stone,0x806b5a,x+1.78,H+.003,2.88,.135,.005,12.03);
    if(i%2===0)downlight(x,spine,3.63)
  }
  for(const z of [.78,6.78])box(stone,0x625855,-36.34,H+.004,z,35.93,.005,.19);
  for(let i=0;i<3;i++){
    const x=-48.67+10.48*i;
    box(walnut,0x9b7356,x,H+1.65,8.959,5.77,3.27,.102);
    box(oak,0xb99876,x,H+.449,8.452,4.96,.114,.616,0,.042,.76);
    wall(x,8.452,4.96,.616);
    for(let j=-1;j<=1;j++)box(framing,black,x+2.035*j,H+.191,8.458,.075,.387,.555);
    for(let j=-1;j<=1;j++){
      const u=x+j*1.613;
      box(solid,0x282c2e,u,H+1.976,8.856,1.31,1.622,.064,0,.015);
      box(solid,0xe6ded2,u,H+1.976,8.812,1.242,1.557,.032);
      const swatches=[0x314e58,0x86323a,0x87643f,0x58716b];
      for(let k=0;k<9;k++){
        const len=.125+rand()*.70;
        box(framing,swatches[(i+k+1+j)%4],u+(rand()-.5)*.193,H+1.455+k*.137,8.786,len,.089,.016)
      }
    }
    shade(x,H,8.414,2.82,.581)
  }
  function hangingSign(x,z,y,w,title,sub,a=PI/2){
    const f=frame(x,z,a);
    f.block(framing,0x31343a,0,y,0,w,.555,.113,.017);
    for(let i of [-1,1])f.post(silver,steel,i*w*.365,(y+.28+spine)*.5,0,.013,spine-y-.28,8);
    panel(title,...f.at(0,y,.06),w-.064,.482,a,'#3f4244','#fffaf0',sub,.26);
    panel('Main Lobby',...f.at(0,y,-.06),w-.064,.482,a+PI,'#3f4244','#fffaf0','Information    /    Plaza',.26);
  }
  hangingSign(-47.63,4.17,3.169,3.57,'SAC Food Court','Market    /    Dining');
  hangingSign(-21.84,4.18,3.181,3.5,'Food Court','Seating    /    Grill    /    Deli');
  lamp('Walkway • west',-44.81,3.51,4.08,24,12);
  lamp('Walkway • east',-27.25,3.45,3.17,22,12);

  // Acoustical baffles and a cool-lit marketplace set into the public gallery.
  const screens=[];
  function menu(text,categories,back='#f0ece2',dark='#313b41'){
    const tex=paint(640,410,(c,w,h)=>{
      c.fillStyle=back;c.fillRect(0,0,w,h);
      c.fillStyle=dark;c.font='600 39px "Segoe UI"';c.fillText(text,34,61,w*.85);
      c.fillRect(34,81,377,3);
      c.font='24px "Segoe UI"';
      for(let j=0;j<categories.length;j++){
        const y=137+j*52;
        c.fillText(categories[j],34,y,329);
        c.fillStyle='#948e87';c.fillRect(35,y+12,225-j*12,3);
        c.fillStyle=dark
      }
      const dot=(x,y,rx,ry,col,a=0)=>{
        c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fillStyle=col;c.fill()
      };
      const tea=text.includes('drinks'),cold=text.startsWith('Cold'),bread=text==='Pastries';
      c.fillStyle=tea?(cold?'#254953':'#743c2e'):bread?'#cd904c':'#3f5832';
      c.fillRect(426,0,214,410);
      if(tea){
        for(let i=0;i<2;i++){
          const x=486+i*83,y=65+i*83;
          dot(x+6,y+175,52,13,'#14090045');
          const cup=c.createLinearGradient(x-52,y,x+52,y);
          cup.addColorStop(0,cold?'#9f4028':'#9a795b');cup.addColorStop(.28,cold?'#f89843':'#ffedca');
          cup.addColorStop(.61,cold?'#c9672b':'#e2d5bb');cup.addColorStop(1,cold?'#712115':'#856f5a');
          c.fillStyle=cup;c.beginPath();c.moveTo(x-51,y);c.lineTo(x+51,y);c.lineTo(x+41,y+172);c.lineTo(x-41,y+172);c.fill();
          c.fillStyle=i?'#627d65':'#904628';c.fillRect(x-46,y+62,92,56);
          dot(x,y+89,15,16,'#ecdbb2');
          dot(x,y,52,11,'#f0d4b3');dot(x,y-2,44,7,cold?'#da7637':'#46241b');
          if(cold){
            c.fillStyle='#faddb5';c.fillRect(x+9,y-48,5,51);
            for(let k=0;k<5;k++)dot(x-31+k*15,y-1+3*sin(k*3),7,5,'#ffeac576')
          }
        }
      }else if(bread){
        for(let j=0;j<3;j++){
          const x=513+cos(j*4)*19,y=72+j*123;
          dot(x,y+16,81,41,'#3d200d48',-.23);
          for(let i=-3;i<=3;i++){
            const u=x+i*22,v=y+i*i*3;
            dot(u,v,23,42-i*i*1.95,'#743614',i*.367);
            dot(u+1,v-2,20,38-i*i*2.03,'#c3773d',i*.367);
            dot(u-4,v-7,9,27-i*i*1.426,'#e7af67',i*.367)
          }
        }
      }else{
        for(let j=0;j<2;j++){
          const x=j?497:574,y=j?310:90;
          dot(x-12,y+19,118,115,'#1f271d81');dot(x,y,113,114,'#fffcf4');dot(x,y,102,103,'#a0916c');
          for(let i=0;i<108;i++){
            const a=2.4*i,r=88*sqrt(i/108);
            dot(x+r*cos(a),y+r*sin(a),7+6*sin(i)**2,12+4*cos(i)**2,['#829045','#606d36','#ea993c','#77a043','#cc513a','#eee6c9'][(i+j+2)%6],a)
          }
        }
      }
    });
    const material=surface('menu / '+text,{map:tex,emissiveMap:tex,emissive:0xfff8f1,emissiveIntensity:.66,roughness:.35});
    screens.push(material);return material
  }
  const boards=[
    menu('Hot drinks',['House coffee','Cappuccino','Latte','Espresso','Black tea']),
    menu('Cold drinks',['Cold brew','Iced latte','Iced tea','Sparkling water','Lemonade']),
    menu('Pastries',['Chocolate croissant','Butter croissant','Muffins','Fresh bagels','Cookies']),
    menu('Salads and bowls',['Greens','Grains','Toppings','House dressing','Fresh fruit'],'#e6ebdc','#314637'),
    menu('Corner Deli',['Sandwiches','Wraps','Toasted subs','Toppings','Sides'],'#e9e2ca','#473627'),
    menu('Fresh bowls',['Grains and rice','Noodles','Stir-fry','Seasonal vegetables','Sauces'],'#e6e9da','#3b4739')
  ];
  function menuRow(f,y,v,w,count,first=0){
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*w,h=w*.64;
      f.block(framing,0x1f2225,x,y,v,w-.012,h+.046,.11,.008);
      mapped(boards[(first+j)%boards.length],f.at(x-w*.472,y-h/2,v+.057),f.at(x+w*.472,y-h/2,v+.057),f.at(x+w*.472,y+h/2,v+.057),f.at(x-w*.472,y+h/2,v+.057))
    }
  }
  function showcase(f,u,y,v,w){
    f.block(framing,0x353436,u,y+.449,v,w,.892,.742,.047,.59);
    f.block(walnut,0x8f6548,u,y+.374,v+.375,w-.097,.508,.019);
    f.block(stone,0xe0dbcf,u,y+.911,v,w+.067,.089,.83,.012);
    f.block(windowPane,0xb8d6dd,u,y+1.305,v+.346,w,.696,.024);
    f.block(windowPane,0xc2dcdb,u,y+1.674,v,w,.025,.721);
    for(let s of [-1,1]){
      f.block(silver,steel,u+s*(w*.5-.06),y+1.316,v+.34,.033,.72,.033);
      f.block(windowPane,0xc1cfcd,u+s*(w*.5-.04),y+1.3,v,.025,.713,.692);
    }
    f.block(silver,steel,u,y+1.674,v+.361,w,.044,.047);
    f.block(diffuser,0xfbead0,u,y+1.654,v+.3,w-.092,.018,.036);
    for(let level=0;level<3;level++){
      const h=y+.98+level*.219;
      f.block(porcelain,0xb4aca1,u,h,v,w-.121,.017,.616);
      const n=Math.floor(w/.209);
      for(let i=0;i<n;i++){
        const a=u+.194*(i-(n-1)*.5);
        f.post(porcelain,level%2?0xbe7736:0xd49750,a,h+.048,v+.162,.078,.077,10,.058);
        f.post(porcelain,level%2?0xc08742:0xa76c37,a,h+.05,v-.063,.078,.085,9,.053);
        if(i%2===0)f.block(solid,0xe9dfc6,a,h+.035,v+.302,.148,.067,.023);
      }
    }
  }
  function cooler(f,x,z,w,n){
    f.block(framing,0x2b343e,x,H+1.06,z,w,2.119,.661,.033,.68);
    f.solid(x,z,w,.671);
    const labels=[0xc8cfbd,0x7f3d34,0x376987,0x92422e,0xd69f4f,0x67835f];
    for(let k=0;k<5;k++){
      const y=H+.255+k*.343;
      f.block(solid,0xb2bbbb,x,y,z+.428,w-.099,.027,.29);
      for(let j=0;j<n;j++){
        const u=x+(j-(n-1)*.5)*(w-.18)/n;
        const hue=labels[(k+Math.floor(j/3))%labels.length];
        f.post(porcelain,hue,u,y+.137,z+.424,.054,.225,7,.047);
        f.post(framing,0xf5eee7,u,y+.253,z+.424,.033,.025,7);
        f.post(porcelain,0xeae4d8,u,y+.13,z+.424,.055,.052,7)
      }
    }
    f.block(windowPane,0xb7d8ed,x,H+1.035,z+.55,w-.07,1.788,.032);
    for(let i=0;i<4;i++)f.block(silver,0x606a70,x+w*(i/3-.5),H+1.06,z+.57,.051,1.92,.066);
    f.block(diffuser,0xe9f6ff,x,H+1.911,z+.472,w-.15,.031,.06)
  }
  const market=frame(-39.84,-1.10,0);
  market.block(silver,0x585653,0,H+2.958,-.192,13.013,.495,.957,.029);
  market.block(framing,0xe1a337,0,H+2.976,.296,12.873,.438,.051);
  panel('SAC  MARKET',-39.84,H+2.952,-.759,4.69,.387,0,'#e1a337','#272d30');
  market.block(walnut,0x8b6a4a,0,H+.488,-.192,12.92,.937,.826,.032,.48);
  market.block(porcelain,0xe3dfd6,0,H+.927,-.146,13.02,.114,.98,.027);
  market.solid(0,-.105,13.06,1.04);
  showcase(market,.413,H,-.132,2.65);
  menuRow(market,H+2.251,-1.784,1.37,4);
  menuRow(kiosk,L+1.974,-.669,.992,3);
  for(let x of [-3.88,4.69])monitor(market,x,H+.99,-.021,true);
  for(let i=0;i<5;i++)cup(market,-2.32+i*.126,H+.99,.026,0xeee2cc,i+3);
  for(let i of [-1,1]){
    market.block(silver,0x93908a,i*4.09,H+.58,-1.611,3.71,1.085,.742,.046);
    market.block(silver,0xc7bfb5,i*4.09,H+1.51,-1.701,2.19,.863,.62,.042);
    market.block(framing,black,i*4.09,H+1.54,-1.37,1.38,.44,.034);
    market.block(silver,0x85898d,i*4.09,H+1.54,-1.328,1.52,.047,.098);
    market.block(silver,0xcbc6bd,i*6.34,H+1.788,.091,.09,1.70,.08)
  }
  cooler(frame(-30.09,-2.664),0,0,4.05,17);
  cooler(frame(-50.28,-2.664),0,0,3.78,16);
  student(-42.46,-1.972,0,H,11,'stand');
  student(-37.58,-.024,PI,H,8,'phone');
  student(-47.41,8.45,PI,H,2,'read',H+.507);
  // Curved glass edge of the food court. The last two bays face a secondary door.
  function arcPoint(a,y,r=radius){return [cx+r*sin(a),y,cz-r*cos(a)]}
  function arcCap(m,c,y,top=false){
    const b=R.part(m),normal=top?-1:1;
    const o=R.pt(b,cx,y,-3.16,0,normal,0,c,cx,-3.16);
    for(let i=0;i<=N;i++){
      const p=arcPoint(-half+i*delta,y);
      R.pt(b,...p,0,normal,0,c,p[0],p[2],.924);
      if(i)top?b.i.push(o,o+i,o+i+1):b.i.push(o,o+i+1,o+i)
    }
  }
  arcCap(stone,0xcec4ad,H);
  arcCap(solid,0xd9d5c9,cafe,true);
  for(let i=0;i<N;i++){
    const a=-half+i*delta,b=a+delta,m=a+.5*delta;
    const p=arcPoint(a,H),q=arcPoint(b,H),column=arcPoint(a,H,17.52);
    if(i!==N-2)barrier(p[0],p[2],q[0],q[2],.171);
    for(let r of [16.36,10.67]){
      const rr=rad=>[cx+rad*sin(a),H+.004,cz-rad*cos(a)];
      const rs=rad=>[cx+rad*sin(b),H+.004,cz-rad*cos(b)];
      if(rr(r)[2]<-3.16&&rs(r)[2]<-3.16)R.quad(stone,rr(r),rs(r),rs(r+.167),rr(r+.167),0x836c59)
    }
    if(i%2===0){
      cyl(solid,0xeeeadd,column[0],(cafe+H)/2,column[2],.158,cafe-H,18,.15);
      cyl(silver,0x808c88,column[0],H+.104,column[2],.183,.20,16);
      wall(column[0],column[2],.329,.329)
    }
    for(let rad of [6.75,10.12,13.49,16.68]){
      const start=max(rad-3.31,3.16/cos(m)),s=arcPoint(m,cafe-.036,start),t=arcPoint(m,cafe-.036,rad);
      if(start<rad-.07)R.beam(solid,0xbcbdb9,[s[0],s[2]],[t[0],t[2]],.097,[cafe-.035,.073]);
      if(i%2===0&&t[2]<-3.4){
        downlight(t[0],cafe,t[2]);
        if(rad===13.49||rad===10.12&&i%4===0){
          cyl(framing,0x4c5050,t[0],5.52,t[2],.013,2.51,7);
          cyl(framing,0x535353,t[0],4.23,t[2],.264,.311,18,.108);
          cyl(diffuser,0xffebc1,t[0],4.066,t[2],.257,.007,18)
        }
      }
    }
  }
  for(const [x1,x2] of [[-18.66,-18.35],[16.25,16.43]]){
    box(solid,taupe,(x1+x2)*.5,3.497,-3.11,x2-x1,6.11,.497);
    wall((x1+x2)*.5,-3.11,x2-x1,.512)
  }
  const divider=[[-3.31,.78],[3.04,4.86],[7.23,10.86]];
  for(let [a,b] of divider){
    box(solid,0xd5ccbc,-18.36,(H+spine)/2,(a+b)/2,.229,spine-H,b-a);
    wall(-18.36,(a+b)/2,.233,b-a)
  }
  for(let [a,b] of [[.78,3.04],[4.86,7.23]]){
    const z=(a+b)*.5;
    box(solid,taupe,-18.36,3.604,z,.264,.668,b-a);
    for(let v of [a,b])box(silver,steel,-18.36,1.873,v,.267,2.763,.084);
    box(silver,steel,-18.36,3.26,z,.278,.107,b-a);
    panel('Dining',-18.502,3.58,z,b-a-.135,.427,PI*.5,'#6b262e','#f7efe3')
  }
  // The serving floor is below the Loft. Its stair is a genuine opening in both slabs.
  const lowerCeiling=3.817;
  box(solid,0xd4ccba,-17.021,5.434,-3.09,2.871,2.811,.192);
  function soffit(x1,x2,z1,z2){
    box(solid,0xe6e1d6,(x1+x2)/2,(loftY+lowerCeiling)/2,(z1+z2)/2,x2-x1,loftY-lowerCeiling,z2-z1)
  }
  soffit(-18.34,flightLeft,-3.20,10.91);
  soffit(flightRight,16.41,-3.2,10.91);
  soffit(flightLeft,flightRight,flightEnd,10.91);
  box(solid,0xd3c9b9,16.33,(H+lowerCeiling)/2,3.84,.19,lowerCeiling-H,14.17);
  wall(16.33,3.84,.20,14.19);
  box(solid,0xd6c9af,-1.02,(H+lowerCeiling)/2,10.84,34.70,lowerCeiling-H,.21);
  wall(-1.02,10.84,34.70,.21);
  for(let x=-17.8;x<16.22;x+=1.22){
    const z0=x>flightLeft&&x<flightRight?flightEnd:-3.2;
    box(framing,0xb1afa5,x,lowerCeiling-.004,(z0+10.91)*.5,.021,.012,10.91-z0)
  }
  for(let j=0;j<11;j++){
    const z=-2.59+j*1.224;
    const x1=z<flightEnd?flightLeft:16.33;
    box(framing,0xb1afa5,(x1-18.38)*.5,lowerCeiling-.004,z,x1+18.38,.012,.018);
    if(j%2===0)for(let i=0;i<11;i++){
      const x=-16.97+i*2.952;
      if(x>flightLeft-.5&&z<flightEnd)continue;
      box(silver,0xb9b5ae,x,lowerCeiling-.02,z,1.05,.023,.588);
      box(diffuser,0xfff9ed,x,lowerCeiling-.034,z,.986,.008,.516)
    }
  }
  // A self-service island and a ceramic retail wall. Worktops have separate reveal bands.
  const island=frame(-5.77,1.142,0);
  island.block(solid,0xe3dac7,0,(H+lowerCeiling)*.5,0,14.92,lowerCeiling-H,4.239,.044,.62);
  island.solid(0,.147,14.96,7.20);
  for(const side of [-1,1]){
    const a=side>0?0:PI,f=frame(-5.77,side>0?3.79:-2.14,a);
    f.block(walnut,0x79523c,0,H+.474,0,15.12,.945,.951,.043,.62);
    f.block(stone,0xd8cab5,0,H+.966,0,15.32,.094,1.10,.012);
    f.block(solid,0x928775,0,3.444,0,15.53,.501,1.34);
    f.block(diffuser,0xffdca3,0,3.191,.511,15.28,.016,.083);
    f.block(silver,steel,0,H+1.573,.428,14.94,.043,.057);
    f.block(windowPane,0xbad6d9,0,H+1.354,.434,14.92,.412,.022);
    f.block(windowPane,0xbad6d9,0,H+1.573,.172,14.92,.023,.481);
    for(let j=0;j<10;j++)f.tube(silver,steel,[j*1.637-7.332,H+1.03,.238],[j*1.637-7.332,H+1.578,.431],.022);
    for(let j=0;j<19;j++){
      const u=j*.759-6.842;
      f.block(silver,steel,u,H+1.026,.053,.628,.028,.42,.014);
      for(let k=0;k<3;k++)tray(f,u+(k-1)*.185,H+1.041,.085,j*3+k);
      if(j%4===2){
        f.block(oak,0xf4e3c6,u,H+1.09,.379,.299,.109,.023);
        panel(['Herbs','Grains','Tofu','Greens','Peppers'][j>>2],...f.at(u,H+1.09,.392),.277,.083,a,'#d4d0ae','#30362b')
      }
    }
    menuRow(f,H+2.096,-.537,1.30,5,side>0?3:4);
    panel(side>0?'Healthy By Nature':'Corner Deli',...f.at(0,3.45,.681),4.86,.43,a,'#8b7d69','#fff8e7','',.38)
  }
  const grill=frame(1.06,8.91,PI);
  grill.block(walnut,0x82593e,0,H+.477,0,24.80,.945,.968,.026,.53);
  grill.block(stone,0xdbceba,0,H+.976,0,24.96,.092,1.148,.012);
  grill.solid(0,-.52,24.94,2.091);
  grill.block(framing,0x6e3d36,0,3.46,0,25.13,.621,1.14);
  grill.block(diffuser,0xffdbab,0,3.146,.468,24.69,.021,.093);
  for(const [u,name] of [[-8.32,'Flame'],[-.12,'WokWork'],[8.17,'Seawolves Pizza']]){
    const f=frame(1.06-u,8.91,PI);
    panel(name,...f.at(0,3.461,.579),4.6,.486,PI,'#643a31','#fff2cd');
    menuRow(f,H+2.106,-1.41,1.34,4,2);
    showcase(f,-1.86,H,.04,2.283);
    monitor(f,2.1,H+1.04,.18,true);
    for(let n=0;n<3;n++)cup(f,1.47-n*.168,H+1.025,.181,0xffffff,8)
  }
  lamp('Market • counters',-7.35,3.224,5.77,19,10,0xffe8ca);
  lamp('Market • grill',6.71,3.26,3.05,21,13,0xffe2bd);

  // Dining groups deliberately leave a continuous central aisle, a window-side walk
  // and a cross-aisle from the glazed exterior vestibule to the Loft stair.
  const diners=[
    [0,-3,0,3,'meal'],[0,-3,2,10,'meal'],[0,2,1,4,'phone'],
    [1,-4,1,2,'read'],[1,-1,0,7,'meal'],[1,-1,1,9,'meal'],
    [2,1,2,1,'phone'],[2,3,3,8,'meal'],[3,-2,0,5,'read']
  ];
  function fourTop(x,z,a,y,round,col,guests=[]){
    const f=frame(x,z,a),h=y+.754;
    shade(x,y,z,.947,.934,a);
    f.solid(0,0,.835,.847);
    if(round){
      cyl(framing,0x504941,x,h-.026,z,.487,.053,24);
      discTop(oak,col,x,h+.002,z,.481)
    }else{
      f.block(framing,0x493f37,0,h-.026,0,.833,.048,.833,.022,.67);
      f.block(oak,col,0,h-.002,0,.826,.009,.826,.004)
    }
    cyl(silver,0x7d7770,x,y+.029,z,.267,.056,12,.184);
    cyl(silver,0x9b9897,x,y+.372,z,.062,.691,10,.046);
    for(let i=0;i<4;i++){
      const angle=a+i*PI*.5;
      const actor=guests.find(s=>s[2]===i);
      const r=actor?.765:.635+rand()*.112;
      const back=rand()<.134?0x832e2e:0x464644;
      chair(x+r*sin(angle),z-r*cos(angle),angle+(rand()-.5)*.15,y,back,actor?actor.slice(3):null);
      if(actor){
        const g=frame(x,z,angle);
        cup(g,-.279,h+.006,-.128,0xf5f2df);
        if(actor[4]==='meal'){
          g.block(framing,0x59372a,0,h+.015,-.153,.35,.017,.24,.007);
          g.post(porcelain,0xe4e0ce,.026,h+.036,-.151,.093,.025,12,.104);
          g.post(porcelain,0xba6439,.026,h+.059,-.151,.074,.021,9,.061);
          for(let k=0;k<3;k++)g.post(porcelain,0x537c43,.022+cos(k*2)*.041,h+.076,-.153+sin(k*2)*.032,.022,.017,6,.019)
        }
      }
    }
  }
  let tableCount=0;
  for(let j=0;j<5;j++){
    const z=-5.81-j*2.36;
    for(let k=-6;k<=6;k++){
      if(k===0)continue;
      const x=cx+Math.sign(k)*(1.749+(abs(k)-1)*2.398);
      if(hypot(x-cx,z-cz)>16.26||x>11.13&&z>-8.36)continue;
      fourTop(x,z,(rand()-.5)*.11,H,abs(k)>2&&j>1,tableCount++%3?0xc7a475:0xbc9e71,
        diners.filter(p=>p[0]===j&&p[1]===k))
    }
  }
  lamp('Dining • glass bays',-3.66,5.46,-8.82,33,13,0xffe7bc);
  lobbyDetails();
  serviceDetail();
  for(const w of walls)if(w[6]>=29)w[6]=loftY-.24;
  // An open stair connects the two public dining levels. The sloped strings,
  // nosings and handrails follow the same 21 steps used by the navigation mesh.
  const stairW=flightRight-flightLeft,stairCenter=(flightLeft+flightRight)/2;
  const loftRun=(flightEnd-flightStart)/21,loftRise=(loftY-H)/21;
  for(let k=0;k<21;k++){
    const z=flightStart+(k+.5)*loftRun,y=H+(k+1)*loftRise;
    box(solid,0xb1aca4,stairCenter,y-loftRise*.5,z,stairW,loftRise,loftRun);
    box(stone,0xcdc2ad,stairCenter,y-.014,z-.008,stairW,.029,loftRun+.017);
    box(framing,0x4c4843,stairCenter,y+.001,z-loftRun*.5+.024,stairW,.003,.036);
    box(walnut,0x846849,stairCenter,(y+H-.087)*.5,z,stairW-.14,max(.006,y-H-.091),loftRun+.003);
    if(k%4===0)for(let x of [flightLeft+.052,flightRight-.052]){
      cyl(framing,slate,x,y+.474,z,.026,.957,8);
      box(diffuser,0xffdeb7,x,y-.089,z-loftRun*.5-.008,.056,.028,.023)
    }
  }
  for(const s of [-1,1]){
    const x=stairCenter+s*(stairW*.5-.052);
    wall(x,(flightEnd+flightStart)*.5,.105,flightEnd-flightStart);
    for(const y of [.178,.461,.726,.948]){
      R.rod(y>.8?oak:silver,y>.8?0xb58a61:steel,[x,H+loftRise*.5+y,flightStart],[x,loftY+loftRise*.5+y,flightEnd],y>.8?.036:.015,y>.8?.036:.015,10)
    }
  }
  const upperSolids=walls.length,loftCeil=7.577;
  floorPlate(-15.83,flightLeft,-3.19,10.82,loftY+.002,0x83695d,null,rug);
  floorPlate(flightRight,16.32,-3.19,10.82,loftY+.002,0x83695d,null,rug);
  floorPlate(flightLeft,flightRight,flightEnd,10.82,loftY+.002,0x83695d,null,rug);
  function glassRail(x,z,u,v){
    const len=hypot(u-x,v-z),f=frame((x+u)/2,(z+v)/2,atan2(v-z,u-x)),n=Math.ceil(len/1.32);
    f.solid(0,0,len,.127);
    f.block(walnut,0x815639,0,loftY+1.067,0,len,.059,.095,.018);
    f.block(silver,0x908d84,0,loftY+.072,0,len,.118,.077);
    for(let j=0;j<=n;j++){
      const s=(j/n-.5)*len;
      f.block(silver,steel,s,loftY+.545,0,.041,.998,.063);
      if(j<n)f.block(windowPane,0xb9d0c9,s+len/n*.5,loftY+.561,0,len/n-.044,.889,.023)
    }
  }
  glassRail(-15.81,-3.144,flightLeft,-3.144);
  glassRail(flightRight,-3.144,16.34,-3.144);
  glassRail(flightLeft-.066,-3.144,flightLeft-.066,flightEnd);
  glassRail(flightRight+.066,-3.144,flightRight+.066,flightEnd);
  for(let [x,z,w,d] of [[-15.77,3.82,.22,14.04],[16.28,3.82,.24,14.04],[.256,10.78,32.17,.22]]){
    const high=loftCeil-loftY;
    box(solid,0xd7cdbb,x,loftY+high*.5,z,w,high,d);
    box(walnut,0x745641,x,loftY+.489,z,w+.049,.977,d+.049);
    box(oak,0xbb976d,x,loftY+.981,z,w+.094,.043,d+.094);
    wall(x,z,w,d)
  }
  // Meeting tables, lockable wall cabinets and a laptop bar overlooking the drum.
  box(solid,0xd6d2c9,.258,loftCeil+.075,3.814,32.34,.15,14.08);
  box(solid,0xcfc2ad,.258,7.189,-3.149,32.34,.865,.124);
  for(let i=0;i<9;i++){
    const x=-14.12+i*3.612;
    box(solid,0xbdb2a4,x,loftCeil-.059,3.804,.164,.127,13.97);
    for(let z of [-1.389,1.878,5.145,8.412]){
      downlight(x,loftCeil-.13,z);
      if(z===8.412)box(cove,0xffdfa1,x,loftCeil-.174,9.921,3.032,.035,.049)
    }
  }
  for(let i=0;i<3;i++){
    const x=-11.293+8.303*i;
    box(oak,0xbc9465,x,loftY+.729,-2.539,6.756,.069,.697,0,.017);
    wall(x,-2.539,6.754,.694);
    for(let j=0;j<7;j++){
      const u=x+(j-3)*.947;
      if(j%3===0)box(silver,slate,u,loftY+.348,-2.539,.089,.7,.593);
      chair(u,-1.981,PI+rand()*.047-.0235,loftY,0x725542,i===1&&j===5?[0,'type']:null)
    }
    laptop(x+1.912,loftY+.765,-2.392,0);
    cup(frame(x,-2.392),1.65,loftY+.765,.098)
  }
  for(let i=0;i<7;i++){
    const x=-13.356+i*3.77;
    fourTop(x,2.033,PI*.25,loftY,true,0xb99869,i===5?[[0,0,0,10,'phone']]:[]);
    fourTop(x,5.193,0,loftY,false,0xb58e61);
    box(walnut,0x6a4d3a,x,loftY+.431,10.224,3.616,.856,.801,0,.018);
    box(solid,0xc7b598,x,loftY+.863,10.224,3.655,.042,.848,0,.009);
    wall(x,10.224,3.658,.856);
    for(let k=-2;k<=2;k++){
      box(oak,0x855f48,x+k*.714,loftY+.474,9.812,.702,.734,.034);
      box(silver,steel,x+k*.714,loftY+.695,9.787,.144,.013,.028)
    }
  }
  panel('The Loft',16.132,loftY+1.745,6.21,3.278,.738,PI*.5,'#572b2d','#fff2de','STUDENT ACTIVITIES CENTER   /   221');
  box(framing,0x652d31,11.067,3.76,-3.246,1.974,.434,.067,0,.013);
  panel('The Loft',11.067,3.76,-3.282,1.958,.42,PI,'#652d31','#fcf6e7','LEVEL 2');
  lamp('Loft • communal lounge',-.99,6.924,4.397,33,16,0xffddaa);
  loftDetails();
  for(const w of walls.slice(upperSolids))if(w[5]<=-29)w[5]=loftY-.192;

  // A separate buff-colour bond is used in the lobby. Exposed exterior brick
  // keeps its darker red albedo. The joints have the local scale of a brick course.
  function lobbyBrick(){
    let n=3218;
    const sample=()=>((n=Math.imul(n,1103515245)+12345>>>0)/4294967296);
    const map=paint(1024,512,(ctx,w,h)=>{
      ctx.fillStyle='#baac93';ctx.fillRect(0,0,w,h);
      for(let j=0;j<40;j++)for(let k=-1;k<32;k++){
        const x=k*32+(j%2)*16,z=j*12.8,m=sample()-.5;
        const r=159+47*m,g=102+35*m+sample()*9,b=75+23*m;
        ctx.fillStyle='rgb('+r+','+g+','+b+')';ctx.fillRect(x+.46,z+.43,30.97,11.48);
        ctx.fillStyle='rgba(62,39,28,.32)';ctx.fillRect(x+.48,z+.37,30.67,1.26);
        ctx.fillStyle='rgba(238,198,156,.23)';ctx.fillRect(x+.83,z+10.94,30.03,.94)
      }
      const image=ctx.getImageData(0,0,w,h),pixels=image.data;
      for(let i=0;i<pixels.length;i+=4){
        const a=19*(sample()-.5);
        for(let j=i;j<i+3;j++)pixels[j]+=a
      }
      ctx.putImageData(image,0,0)
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(1,2.02);return map
  }
  function lobbyDetails(){
    // Poster rail, printer alcove, return bins and lit exit signs.
    for(const [x,z,a] of [[-64.87,-6.42,0],[-72.07,14.31,-PI/2],[-23.37,-3.14,0]]){
      const f=frame(x,z,a),base=x>-32?H:L;
      f.block(framing,0x435247,0,base+2.828,0,.51,.244,.071,.014);
      f.block(silver,0x8c8a7e,0,base+2.807,-.155,.082,.078,.32);
      panel('EXIT',...f.at(0,base+2.826,.038),.464,.204,a,'#174b35','#a0ff98','',1.07)
    }
    const printer=frame(-59.847,15.988,PI*.5);
    printer.solid(0,0,.73,.67);
    printer.block(framing,0x363e40,0,L+.143,0,.697,.257,.629,.033,.56);
    printer.block(solid,0xe4e2dc,0,L+.597,0,.716,.751,.648,.035,.74);
    for(let j=0;j<3;j++){
      const h=L+.294+j*.139;
      printer.block(framing,0x6f7472,0,h,.329,.614,.124,.014);
      printer.block(solid,0xc6cbca,0,h,.341,.603,.115,.012);
      printer.block(framing,0x424746,0,h+.031,.353,.271,.024,.021)
    }
    printer.block(framing,0x323736,-.081,L+.821,.299,.457,.213,.088);
    printer.block(silver,0x6c787a,0,L+.972,-.032,.711,.056,.523,.022);
    printer.block(solid,0xf6f4eb,.003,L+1.031,-.018,.689,.067,.469,.024);
    printer.block(solid,0xd4d6d5,-.087,L+1.097,-.039,.471,.074,.354,.016);
    printer.block(framing,black,.236,L+.959,.324,.246,.168,.06,.011);
    printer.block(porcelain,0x456374,.236,L+.964,.356,.207,.139,.008);
    for(let s of [-1,1])for(let t of [-1,1])printer.post(framing,0x252627,s*.253,L+.041,t*.242,.024,.081,8);
    shade(-59.847,L,15.988,.69,.531);
    for(const [x,z,a,w,title,subtitle] of [
      [-58.02,16.26,PI*.5,1.102,'Print station','Student services'],
      [-52.78,-3.532,PI,2.474,'SAC','Ground floor   /   Information'],
      [-18.509,-1.372,PI*.5,2.582,'Food Court','Seating   /   Market   /   Loft']
    ]){
      const f=frame(x,z,a),h=x>-28?H+1.871:L+1.834;
      f.block(framing,0x303437,0,h,0,w,.603,.072,.019);
      if(x===-58.02)for(let k of [-1,1])f.post(silver,steel,.369*k,h-.469,-.194,.019,.61,8);
      panel(title,...f.at(0,h,.042),w-.047,.549,a,'#4c4141','#f9f2e3',subtitle)
    }
    // A second low chair and red wing seats make reading clusters of two
    // different sizes, preserving the path around the west vestibule.
    lounge(-68.857,16.994,-.62,0xb72d3d,true);
    lounge(-67.273,17.428,1.29,0x3c4044);
    drum(-68.326,17.578,.327);
    const pin=diagonal.at(-5.981,0,.141),lectern=frame(pin[0],pin[2],atan2(dz,dx));
    lectern.block(framing,0x303338,0,L+1.294,0,1.184,1.643,.084,.021);
    lectern.block(solid,0xfbedd9,0,L+1.295,.047,1.084,1.554,.021);
    for(let j=0;j<5;j++)lectern.block(framing,[0x723943,0x495f6f,0x556241,0xae7247,0x723943][j],0,L+.704+j*.229,.061,.944,.172,.013);
    panel('Campus life',...lectern.at(0,L+1.89,.066),.988,.215,atan2(dz,dx),'#e6ddc8','#3f4142');
    // The kiosk carries two separate listings and an open laptop at the bar.
    kiosk.block(solid,0x495841,-1.237,L+2.275,.923,.895,.211,.036,.014);
    panel('Craft',...kiosk.at(-1.237,L+2.275,.944),.842,.177,0,'#425e49','#f2f2d7');
    for(let x of [-58.71,-55.445,-52.959]){
      const f=frame(x,-5.877);
      cup(f,.1,L+.976,.021);
      if(x< -55)laptop(x-.24,L+.976,-5.97,0)
    }
    for(let [x,z,a] of [[-64.94,-10.25,0],[-76.434,14.33,-PI/2],[-23.39,-6.62,0]]){
      const f=frame(x,z,a),level=grade(x,z);
      const width=x<-30?6.21:7.71;
      f.block(silver,0x697171,0,level+.019,0,width,.014,.136);
      for(let i=-2;i<=2;i++)f.block(framing,0x373a39,0,level+.028,i*.024,width-.061,.004,.011)
    }
    // Narrow joint lines around the coffer field break up the ceiling reflections.
    for(let j=0;j<7;j++){
      const x=-71.21+j*2.68;
      for(let i=0;i<11;i++){
        const z=-5.32+i*2.78;
        if(x<lobbyRight(z)-.28&&xs.every(k=>abs(k-x)>hw+.07))downlight(x,hall-.003,z,true)
      }
    }
  }

  function tray(f,u,y,z,index){
    // Sloped stainless pans. Multiple height levels keep the counters readable at eye level.
    const tones=[0x688040,0x9ab550,0x952821,0xe5b74d,0xe2ccb5,0xcf6740,0x667743,0xe8dfc3];
    const tint=tones[(index*5+Math.floor(index/7))%tones.length];
    f.block(silver,0x757b76,u,y+.007,z,.177,.017,.348);
    const p=(x,h,v)=>f.at(u+x,y+h,z+v),jitter=j=>.51+.48*sin(index*1.917+j*7.133);
    for(let j=0;j<3;j++)for(let k=0;k<5;k++){
      const xx=(j-1.5)*.052,vv=(k-2.5)*.064;
      const point=(x,v)=>p(xx+.052*x,.021+.037*jitter(j+x+4*(k+v)),vv+.064*v);
      const k0=(j+k*3+index)%17,col=k0===5?0xf3e5b9:k0===11?0xa8493a:tint;
      R.quad(porcelain,point(0,0),point(0,1),point(1,1),point(1,0),col,.25,[0,0],[.694+jitter(j+k)*.24,.883,.96,.894]);
      if(k===4)R.quad(porcelain,p(xx,.015,vv+.064),p(xx+.052,.015,vv+.064),point(1,1),point(0,1),col,.25,[0,0],[.52,.51,.84,.86]);
      if(j===2)R.quad(porcelain,p(xx+.052,.015,vv+.064),p(xx+.052,.015,vv),point(1,0),point(1,1),col,.25,[0,0],[.62,.51,.83,.85])
    }
    if(index%5===0){
      f.tube(silver,steel,[u-.015,y+.063,z+.048],[u+.051,y+.162,z-.134],.008,.006,7);
      f.block(silver,steel,u-.015,y+.057,z+.059,.045,.011,.069)
    }
  }
  function serviceDetail(){
    // Acute shadows at tile joints and separate stainless shelf trims.
    function splash(f,x,y,z,w,h){
      f.block(porcelain,0xe3dbce,x,y+h*.5,z,w,h,.021);
      const cols=Math.floor(w/.305);
      for(let j=1;j<cols;j++)f.block(solid,0xc4bdaf,x+(j/cols-.5)*w,y+h*.5,z+.012,.0047,h,.003);
      for(let j=1;j<h/.153;j++)f.block(solid,0xc1baad,x,y+j*.153,z+.012,w,.0047,.003)
    }
    for(const side of [-1,1]){
      const a=side>0?0:PI,f=frame(-5.77,side>0?3.79:-2.14,a);
      splash(f,0,H+1.014,-.518,14.886,1.626);
      f.block(stone,0xcbb89c,0,H+.715,.559,15.16,.047,.273,.009);
      f.block(silver,0xb4ac9d,0,H+.681,.545,15.045,.019,.263);
      f.block(framing,0x312d2a,0,H+.059,.481,15.104,.118,.031);
      f.block(silver,steel,0,H+.901,.473,15.087,.037,.023);
      for(let i=0;i<10;i++){
        const u=(i-4.5)*1.48;
        f.block(walnut,0x5c4131,u,H+.389,.482,1.451,.498,.028);
        f.block(framing,0x302b28,u,H+.421,.498,1.157,.372,.019);
        f.block(porcelain,0xc5bdae,u,H+.255,.533,1.175,.018,.085);
        for(let j=0;j<6;j++){
          const x=u+(j-2.5)*.163,hh=.228+.038*sin(i*1.76+j*.429);
          f.post(porcelain,0xf1ebda,x,H+.262+hh*.5,.535,.061,hh,9,.047);
          for(let k=0;k<3;k++)f.post(porcelain,0xcfcabf,x,H+.275+k*.053,.535,.062-.003*k,.009,9)
        }
      }
      for(let j=0;j<12;j++){
        const x=(j-5.5)*1.219;
        downlight(...f.at(x,3.188,.191),true);
        if(j%3===0)f.block(silver,steel,x,H+1.873,-.483,.064,1.622,.031)
      }
    }
    const wallGrid=frame(-.968,10.71,PI);
    splash(wallGrid,0,H+.53,.072,31.092,2.47);
    for(let x of [-12.796,-8.466,-4.136,.194,4.524,8.854,13.184]){
      wallGrid.block(silver,0x8c9293,x,H+1.49,.217,2.721,.804,.326,.048);
      wallGrid.block(framing,0x363d43,x,H+1.536,.396,2.582,.515,.043);
      for(let s of [-1,1]){
        wallGrid.block(silver,steel,x+s*.735,H+1.573,.441,.747,.039,.058);
        wallGrid.block(diffuser,0xffc08b,x+s*1.314,H+1.588,.427,.04,.051,.032)
      }
    }
    for(let i=0;i<14;i++){
      const x=(i-6.5)*1.716;
      grill.block(framing,0x302923,x,H+.438,.49,1.674,.622,.031);
      grill.block(oak,0x7c5239,x,H+.448,.512,1.624,.562,.019);
      grill.block(silver,steel,x,H+.583,.542,.239,.024,.044)
    }
    grill.block(framing,0x362f2e,0,H+.079,.471,24.73,.149,.051);
    for(let s of [-1,1]){
      for(let j=0;j<6;j++){
        const x=s*(1.397+j*.744);
        market.block(framing,0x3c322f,x,H+.538,.233,.708,.484,.029);
        market.block(walnut,0x88604a,x,H+.535,.253,.687,.449,.026)
      }
      const register=s<0?-3.88:4.69;
      market.block(framing,0x393a3a,register,H+1.106,.235,.561,.145,.264,.013);
      market.post(framing,0x282d31,register+.273,H+1.414,.163,.022,.781,8);
      market.block(framing,black,register+.273,H+1.789,.163,.189,.098,.095,.009);
      market.block(porcelain,0x5a7683,register+.273,H+1.789,.214,.165,.071,.008);
      for(let k=0;k<8;k++){
        const u=register+.442+k*.109;
        market.block(walnut,0x5b4e44,u,H+1.041,.272,.107,.082,.117);
        market.block(solid,k%3===1?0xd4b749:0xf1ebd0,u,H+1.139,.249,.092,.151,.025);
        market.block(porcelain,k%2?0x739542:0xc86e43,u,H+1.137,.265,.066,.046,.009)
      }
    }
    for(let j=-7;j<=7;j++){
      market.block(solid,0xc6bda9,j*.852,H+.529,.237,.013,.827,.027);
      market.block(silver,0x554843,j*.852,H+.096,.242,.843,.143,.028)
    }
    // Muted chequer-board service floor with darker borders and stainless drains.
    for(let i=0;i<78;i++){
      const x=-18.054+.441*i;
      box(solid,0x968d80,x,H+.003,3.83,.0035,.005,13.961)
    }
    for(let j=0;j<32;j++){
      const z=-3.098+.441*j;
      box(solid,0x968d80,-1.064,H+.003,z,34.49,.005,.0035);
      if(j===2||j===19||j===24)box(stone,0x615346,-1.064,H+.004,z,34.49,.007,.106)
    }
    for(let x of [-14.69,-5.754,2.933,12.264]){
      box(silver,0x74777a,x,H+.008,7.659,.199,.011,.196);
      for(let i=-2;i<=2;i++)box(framing,black,x+.036*i,H+.016,7.659,.016,.006,.168)
    }
    // The sloping stair carries a continuous timber string and a contrasting lower band.
    for(let s of [-1,1]){
      const x=s>0?flightRight-.056:flightLeft+.056;
      R.rod(oak,0x805d42,[x,H,flightStart],[x,loftY,flightEnd],.044,.044,10);
      box(framing,0x494340,x,H+.084,(flightEnd+flightStart)*.5,.044,.164,flightEnd-flightStart)
    }
  }
  function loftDetails(){
    // Cork bulletin boards and scalloped acoustic panels, kept above the cabinet rail.
    for(let i=0;i<6;i++){
      const x=-12.29+4.666*i;
      box(framing,0x695244,x,loftY+1.991,10.582,3.542,1.596,.121,0,.024);
      box(seat,0x9f8269,x,loftY+1.991,10.507,3.436,1.519,.049);
      for(let k=0;k<9;k++){
        const xx=x+(k%3-1)*1.064,z=10.471,y=loftY+1.512+Math.floor(k/3)*.48;
        box(solid,[0xe8dcc9,0xc2cbb8,0xcbb7a2][(i+k)%3],xx,y,z,.953,.418,.019);
        box(solid,[0x465c6a,0x6d3a39,0x405854][(i+k)%3],xx-.319,y,z-.012,.248,.354,.011);
        for(let n=0;n<3;n++)box(solid,0x6c685b,xx+.097,y+.088-n*.092,z-.016,.465+.038*n,.024,.009)
      }
    }
    for(let z of [-1.386,2.011,5.408,8.805]){
      for(let j=0;j<10;j++){
        box(oak,0xa78161,-15.639,loftY+1.957,z+(j-4.5)*.182,.08,1.626,.081,0,.018);
      }
      box(cove,0xffd299,-15.618,loftY+2.848,z,.101,.034,1.842)
    }
    box(oak,0x9a744f,-1.765,loftY+.032,-3.247,27.618,.111,.151,0,.019);
  }


  R.flush();
  views.push(
    {name:'学生活动中心大厅',en:'SAC Lobby',eye:[-70.99,L+1.626,23.654],aim:[-58.156,1.832,4.105],fov:68},
    {name:'学生活动中心北入口',en:'SAC North entrance',eye:[-64.90,L+1.63,-10.21],aim:[-64.90,L+1.74,1],fov:65},
    {name:'活动中心市集',en:'SAC Market',eye:[-32.163,H+1.63,5.621],aim:[-42.44,H+1.80,-1.41],fov:63},
    {name:'学生活动中心餐厅',en:'SAC Dining',eye:[-14.09,H+1.64,-4.09],aim:[1,H+2.05,-9.66],fov:67},
    {name:'餐厅二层',en:'SAC Loft',eye:[10.98,loftY+1.59,3.91],aim:[-3.9,loftY+1.17,-1.39],fov:65}
  );
  const room={id:'sac',root,origin:[-30,51,.159],floor,walls,views,lights,drawDistance:178};
  room.onFrame=(camera,night)=>{
    const p=camera.position,[x,z]=room.local(p.x,p.z);
    const indoor=floor(x,z)!=null&&p.y<hall;
    exterior.opacity=indoor?.185:.485;
  };
  return D.rooms.add(room);
}
