// Source and reference measurements: frontage/. Bundled for file:// deployment.
// All modules share Staller Steps' orthogonal metre grid. u increases toward
// the visual arts wing, v toward the Academic Mall. +Y stays vertical.
function addStallerPass(T,parent,D){
 const title='Staller • arcade and gallery';
 if(parent.getObjectByName(title))return;
 const frameAngle=.157,co=cos(frameAngle),si=sin(frameAngle);
 const toWorld=(u,v)=>[93+co*u-si*v,-46+si*u+co*v];
 const toGrid=([x,z])=>[(x-93)*co+(z+46)*si,(z+46)*co-(x-93)*si];
 const surfaces=new Map();
 let rng=199437;
 const roll=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const one=a=>a[Math.floor(roll()*a.length)];
 const root=group(title,parent),L=group('Melville • library and glazed court',root),A=group('Staller • theatre and arts wing',root);
 const pc=facade[1],clay=facade[0],cstone=new T.Color().setRGB(2.79,2.765,3.02),concrete=new T.Color().setRGB(2.40,2.37,2.59);
 const common=new T.Color().setRGB(1.66,1.82,1.68),clinker=new T.Color().setRGB(1.23,1.37,1.26);
 const metal=mat('Gallery • dark aluminium',0xffffff,{metalness:.4,roughness:.38});
 const interior=mat('Gallery • shadowed reveals',0xffffff,{roughness:.78});
 const light=mat('Gallery • warm diffuser',0xfff0d8,{emissive:0xffc37b,emissiveIntensity:.45});
 const silver=mat('Gallery • anodized silver',0xffffff,{metalness:.54,roughness:.34});
 const clear=mat('Gallery • entry glazing',0xffffff,{roughness:.12,metalness:.18,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide,vertexColors:true});
 const glare=mat('Gallery • reflective glazing',0xffffff,{roughness:.15,metalness:.21,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide,vertexColors:true});
 const clerestory=mat('Gallery • roof glass',0xffffff,{roughness:.19,metalness:.44,side:T.DoubleSide,vertexColors:true});
 const damp=mat('Gallery • precast runoff',0xffffff,{roughness:.98,vertexColors:true,transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  map:canvas(1024,512,(ctx,w,h)=>{
   const shade=ctx.createLinearGradient(0,0,0,h);
   shade.addColorStop(0,'rgba(57,48,37,.18)');shade.addColorStop(.12,'rgba(75,66,51,.054)');
   shade.addColorStop(.49,'rgba(65,57,46,.012)');shade.addColorStop(.89,'rgba(68,65,53,.052)');
   shade.addColorStop(1,'rgba(40,34,27,.23)');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
   const hash=()=>{d=Math.imul(d^d>>>13,2246822519);return (d>>>0)/4294967296};
   let d=752497;
   for(let j=0;j<480;j++){
    let x=hash()*w,size=1+13*hash()**3,len=h*(.089+.77*hash()**2),t=hash()<.8;
    const gr=ctx.createLinearGradient(0,t?0:h,0,t?len:h-len);
    gr.addColorStop(0,'rgba(53,45,25,'+(.015+.068*hash())+')');gr.addColorStop(1,'rgba(42,35,26,0)');
    ctx.fillStyle=gr;ctx.fillRect(x,t?0:h-len,size,len)
   }
   for(let j=0;j<4500;j++){
    ctx.fillStyle='rgba(44,41,35,'+(.029+.115*hash())+')';
    let y=hash()**4*h;
    ctx.fillRect(w*hash(),j%4?h-y:y,.35+2*hash(),.31+3*hash())
   }
  })});
 const fabric=mat('Gallery • linen blinds',0xffffff,{roughness:.84,vertexColors:true,side:T.DoubleSide,map:canvas(256,512,(ctx,w,h)=>{
   ctx.fillStyle='#fcfaf3';ctx.fillRect(0,0,w,h);
   for(let i=0;i<512;i+=8){
    ctx.fillStyle=i%24?'#73624f48':'#56483c48';ctx.fillRect(0,i,w,1.1);
    ctx.fillStyle='#604e3812';ctx.fillRect(0,i+1,w,1.24)
   }
   for(let i=0;i<w;i+=4){ctx.fillStyle='rgba(150,140,120,'+roll()*.045+')';ctx.fillRect(i,0,1,h)}
 })});
 const grille=0x29262a,vent=0x4a4b4c,trim=0x302e2e,alloy=0xadadab,rubber=0x24262a;
 const colors=[0x7d9db2,0x7998ac,0x8babb8,0x6c8d9c,0x7497a8,0x7192a1];
 const mirrors=[];
 const raw=(t,k=1)=>C(t).multiplyScalar(k);
 function sf(root,mt,key=''){
  const id=root.id+'|'+mt.id+'|'+key;
  if(!surfaces.has(id))surfaces.set(id,{root,mt,part:new Surface(),key});
  return surfaces.get(id).part;
 }
 function plane(root,ou=0,ov=0,a=0){
  const c=cos(a),s=sin(a),ang=frameAngle+a;
  function p(x,y,z){
   const [X,Z]=toWorld(ou+c*x-s*z,ov+c*z+s*x);return [X,y,Z];
  }
  function B(x,y,z,w,h,d,col=cstone,mt=pc,geo=cube,yaw=0){
   if(Math.min(w,h,d)<=0)throw Error('Non-positive gallery element '+[x,y,z,w,h,d]);
   if(mt!==pc&&mt!==clay){
    const [X,Y,Z]=p(x,y,z);
    return box(root,X,Y,Z,w,h,d,ang+yaw,col,mt,geo);
   }
   const q=sf(root,mt),u=x-w*.5,v=y-h*.5,t=z-d*.5;
   const k=.947+.084*roll(),color=raw(col,k);
   const P=[p(u,v,t),p(u+w,v,t),p(u+w,v+h,t),p(u,v+h,t),
            p(u,v,t+d),p(u+w,v,t+d),p(u+w,v+h,t+d),p(u,v+h,t+d)];
   // Continuous physical brick scale and bond phase. Return faces use the
   // same elevation datum as the front. Undersides retain contact shading in GLB.
   const face=(a,b,c,d,w,h,x,y,k)=>q.quad(P[a],P[b],P[c],P[d],w/5,h/5,raw(color,k),x/5,y/5);
   face(4,5,6,7,w,h,u,v,1);
   face(1,0,3,2,w,h,-u-w,v,.95);
   face(5,1,2,6,d,h,-t-d,v,.92);
   face(0,4,7,3,d,h,t,v,.92);
   face(7,6,2,3,w,d,u,-t-d,.94);
   face(0,1,5,4,w,d,u,t,.68);
  }
  // A prism with a pitched top or base, used for monitors and sloping parapets.
  function wedge(x,w,z,d,b0,b1,t0,t1,col,mt){
   const q=sf(root,mt),l=x-w/2,r=x+w/2;
   let pts=[p(l,b0,z),p(r,b0,z),p(r,t0,z),p(l,t0,z),p(l,b1,z+d),p(r,b1,z+d),p(r,t1,z+d),p(l,t1,z+d)];
   const draw=(a,b,c,e,f=1)=>q.quad(pts[a],pts[b],pts[c],pts[e],w/5,d/5,raw(col,f));
   draw(4,5,6,7);draw(1,0,3,2);draw(5,1,2,6,.92);draw(0,4,7,3,.92);draw(7,6,2,3);draw(0,1,5,4,.63);
  }
  function pane(x,y,z,w,h,col,mt=glare,key=''){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
   if(mt===clear||mt===glare){
    if(root===L&&Math.abs(ou+23.93)<.01)key='East reading room';
    else if(root===L&&(Math.abs(ov-64.52)<.01||Math.abs(ov-60.9)<.01)&&Math.abs(a)<.01)key='South reading room';
    else if(root===A&&Math.abs(a)<.01&&z< -50)key='Theatre lobby';
    else if(root===A&&Math.abs(ou-48.55)<.01)key='Arts studios';
   }
   sf(root,mt,key).quad(p(l,b,z),p(r,b,z),p(r,t,z),p(l,t,z),w*.52,h*.47,col,x*.52,y*.47);
  }
  function runoff(x,y,z,w,h){
   const u=x-w/2,v=x+w/2,b=y-h/2,t=y+h/2;
   sf(root,damp).quad(p(u,b,z),p(v,b,z),p(v,t,z),p(u,t,z),w/5,1,0xffffff,roll(),0);
  }
  function frame(x,y,z,w,h,r=.063,d=.116,col=trim,mt=metal){
   for(const f of [-1,1]){
    B(x+f*(w-r)*.5,y,z,r,h,d,col,mt);
    B(x,y+f*(h-r)*.5,z,w-2*r,r,d,col,mt);
   }
  }
  function glazed(x,z,w,b,t,n,options={}){
   const {outer=.074,bar=.082,depth=.132,tint=null,view=glare,room=false,shade=.44,split=0,edge=trim}=options;
   const h=t-b,y=(t+b)*.5,unit=(w-outer)/n;
   frame(x,y,z,w,h,outer,depth,edge);
   if(split)B(x,split,z,w-outer*2,.055,depth*.9,edge,metal);
   if(room){
    B(x,y,z-.86,w+.012,h+.009,.06,one([0x26313a,0x252c31,0x202a32,0x2b3538]),interior);
    for(const f of [-1,1]){
     B(x,y+f*(h-.064)*.5,z-.425,w,.084,.82,f>0?0x716f69:0x434240,interior);
     B(x+f*(w-.048)*.5,y,z-.43,.062,h,.83,0x4f5050,interior)
    }
   }
   for(let j=0;j<n;j++){
    const q=x+unit*(j+.5-n*.5);
    if(j)B(q-unit*.5,y,z+.016,bar,h-.032,depth,edge,metal);
    pane(q,y,z-.022,unit-.021,h-.052,tint||one(colors),view);
    if(room&&roll()<shade){
     let high=(h-.12)*one([.19,.46,.78,.9,.99,1,1]);
     pane(q,t-.06-high*.5,z-.244,unit-.045,high,one([0xb6b6aa,0xc2bfad,0x918f85,0xc4c4b9,0x999d94]),fabric);
     B(q,t-.06-high,z-.239,unit-.066,.026,.033,0x666964,interior);
    }else if(room&&roll()<.24){
     B(q,t-.18,z-.57,unit*.75,.027,.12,0x91836b,light)
    }
   }
  }
  function inscription(idx,x,y,z,w,h,d,col){
   const shapes=campusInscription[idx].map(([ring,...holes])=>{
    const unpack=a=>Array.from({length:a.length/2},(_,i)=>new T.Vector2(w*a[i*2]/1e6,h*a[i*2+1]/1e6));
    let contour=new T.Shape(unpack(ring));contour.holes=holes.map(l=>new T.Path(unpack(l)));return contour;
   });
   const g=new T.ExtrudeGeometry(shapes,{depth:d,bevelEnabled:true,bevelSegments:3,bevelSize:idx===2?.00205:.00148,bevelThickness:.00148,curveSegments:6});
   // A pale bevel catches the sky. Recessed sidewalls and the reverse
   // face receive less bounce from the sand-coloured brick behind the sign.
   const colors=new Float32Array(g.attributes.position.count*3);
   const pos=g.attributes.position,nor=g.attributes.normal;
   for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),t=pos.getZ(j)/d;
      const k=.92+.054*cos(x*37+y*4)+.019*cos(y*63.+17*x);
      const f=clamp(.41+.41*t+.33*nor.getZ(j),.26,1.07)*k;
      colors.set([.982*f,.992*f,1.009*f],j*3)
   }
   g.setAttribute('color',new T.BufferAttribute(colors,3));
   let m=mat(['Melville • cast bronze name' ,'Melville • cast bronze wordmark','Staller • anodized silver letters'][idx],col,{roughness:idx===2?.346:.39,metalness:idx===2?.353:.21,vertexColors:true});
   const label=mesh(root,['Frank Melville Jr. Memorial','LIBRARY','STALLER CENTER FOR THE ARTS'][idx],g,m);
   label.position.set(...p(x,y,z));label.rotation.y=-ang;
  }
  return {p,B,wedge,pane,frame,glazed,inscription,runoff,root};
 }
 function hatch(root,ring,y,col=0x5a595f,holes=[]){cap(ring.map(([x,z])=>toWorld(x,z)),holes.map(h=>h.map(([x,z])=>toWorld(x,z))),y,col,roofs)}
 function ribbon(root,a,b,y0,y1,hue,mt,d='.32'){
  const len=hypot(a[0]-b[0],a[1]-b[1]),r=plane(root,...a,atan2(b[1]-a[1],b[0]-a[0]));
  r.B(len/2,(y0+y1)*.5,-Number(d)/2,len+.04,y1-y0,Number(d),hue,mt);return r;
 }
 const local={T,A,L,plane,hatch,ribbon,toGrid,toWorld,roll,one,raw,pc,clay,common,clinker,cstone,concrete,interior,grille,metal,silver,clear,glare,clerestory,trim,vent,rubber,alloy,light,fabric};
 libraryFrontage(local,D.b.find(o=>o.id===54723529));
 theatreFrontage(local,D.b.find(o=>o.id===54721788));
 for(const {root,mt,part,key} of surfaces.values()){
  const obj=mesh(root,(root===A?'Staller • ':'Melville • ')+(key||mt.name),part.geom(),mt,!mt.transparent);
  if(mt.transparent){
   obj.renderOrder=1;obj.receiveShadow=false;
   if(key)mirrors.push({key,obj,low:mt===clear})
  }
  if(mt===pc||mt===clay){
   const edges=new T.LineSegments(new T.EdgesGeometry(obj.geometry,30),new T.LineBasicMaterial({color:0x305d6a}));
   edges.name=obj.name+' • layout';build.add(edges)
  }
 }
 D.galleryReflections=()=>galleryReflections(T,mirrors,toWorld);
 return root;
}

// Frank Melville Jr. Memorial Library. The east 15 ft grid and south 25 ft
// grid are separate structures. 2024 LAS returns put the east columns at
// v=-18.25,-13.65,-4.43,-.11,13.96,18.28,27.55,41.2,45.7,50.53,54.93.
function libraryFrontage(F,b){
 const {T,L,plane,hatch,ribbon,toGrid,roll,one,raw,pc,cstone,concrete,metal,silver,interior,
        grille,clear,glare,clerestory,trim,vent,rubber,alloy,light,fabric}=F;
 const deck=20.80,p=b.p.map(toGrid),eastStep=4.572,southStep=7.62;
 // Keep the surveyed jogs at the cores and loading dock, align only the
 // endpoints of the two entrance elevations to the column lines.
 p[4][0]=p[5][0]=-74.1-4.5*southStep;
 p[6][0]=p[7][0]=-74.1+3.5*southStep;
 p[5][1]=p[6][1]=64.52;
 p[7][1]=p[8][1]=60.90;
 p[12][0]=p[13][0]=-23.93;
 p[11][1]=p[12][1]=4.6+11*eastStep;
 p[13][1]=p[14][1]=4.6-6*eastStep;
 const court=[[-99.96,-27.18],[-39.13,-27.18],[-39.13,37.05],[-99.96,37.05]];
 const base=plane(L),{B}=base;
 hatch(L,p,deck,0x585861,[court]);
 const shade=raw(cstone,.68),shadow=raw(cstone,.59),plinth=raw(cstone,.79);
 const sand=0x9b947f,coping=0x736f68;
 // The service side continues below the main reading-room datum. Perimeter
 // openings replace wall geometry. The entrances have no solid backing wall.
 for(let i=0;i<p.length;i++){
  if([5,7,12].includes(i))continue;
  const a=p[i],b=p[(i+1)%p.length],w=hypot(b[0]-a[0],b[1]-a[1]);
  const front=plane(L,...a,atan2(b[1]-a[1],b[0]-a[0]));
  const {B,glazed}=front;
  const wide=w>14,n=Math.max(1,Math.round(w/(i===17?7.62:eastStep))),s=w/n;
  B(w/2,deck+.027,-.14,w+.04,.093,.395,0x504f4d,metal);
  B(w/2,-2.43,-.22,w+.022,5.82,.44,plinth);
  if(!wide){
   B(w/2,10.63,-.20,w+.022,20.34,.40,cstone);
   for(let h of [3.55,5.02,8.56,11.61,15.32,19.62])B(w/2,h,.004,w,.021,.012,sand,interior);
   continue
  }
  B(w/2,18.06,-.23,w,5.48,.46,cstone);
  for(let j=0;j<n;j++){
   const x=s*(j+.5);
   B(j*s,7.9,-.54,.459,14.88,1.53,cstone);
   for(let k=0,n=i===17?5:3;k<n;k++){
    let q=x+s*((k+.5)/n-.5);
    glazed(q,.08,.66,16.63,18.86,1,{outer:.056,room:false,shade:.1});
    B(q,17.75,.018,.655,2.17,.015,one([0x45545d,0x455866,0x677681]),interior)
   }
   let h0=.44;
   for(let [low,high] of [[.62,3.52],[5.04,7.25],[8.93,10.85],[12.65,14.42]]){
    B(x,(low+h0)/2,-.39,s+.032,low-h0,.81,cstone);
    glazed(x,-.22,s-.33,low-.04,high+.04,i===17?5:3,{room:true,bar:.089,shade:.55});
    B(x,low,-.16,s-.27,.061,.49,coping,metal);
    h0=high
   }
   B(x,(15.37+h0)*.5,-.47,s+.02,15.37-h0,.97,cstone)
  }
  B(w,7.92,-.5,.456,14.9,1.48,cstone)
 }
 function entryFace(isEast){
  const P=isEast?plane(L,-23.93,4.60,-pi/2):plane(L,-74.10,64.52,0);
  const {B,pane,frame,glazed,inscription,runoff}=P;
  const step=isEast?eastStep:southStep;
  const xmin=(isEast?-11:-4.5)*step, xmax=(isEast?6:3.5)*step;
  const center=(xmin+xmax)*.5,W=xmax-xmin,door=isEast?-1.82:-1.67;
  const stations=Array.from({length:isEast?18:9},(_,j)=>xmin+j*step).filter(t=>Math.abs(t)>.01);
  const top=15.29,slotLow=16.39,slotHigh=18.57,slotPitch=1.524;
  // The precast attic has three tall punched openings per eastern module.
  // Construct physical jambs, top and sill instead of rendering a flat decal.
  B(center,(slotLow+top)/2,-.252,W,slotLow-top,.504,cstone);
  B(center,(deck+slotHigh)/2,-.252,W,deck-slotHigh,.504,cstone);
  B(center,20.829,-.171,W+.07,.095,.44,0x595857,metal);
  B(center,19.91,.002,W,.016,.010,sand,interior);
  runoff(center,(deck+slotHigh)/2,.003,W,deck-slotHigh);
  B(center,15.34,.005,W,.022,.016,sand,interior);
  let slots=Math.round(W/slotPitch);
  for(let j=0;j<=slots;j++){
   const w=slotPitch-.659,x=xmin+j*slotPitch,edge=j===0?1:j===slots?-1:0;
   B(x+edge*w*.25,(slotLow+slotHigh)/2,-.252,edge?w/2:w,slotHigh-slotLow,.504,cstone);
   if(j%3===0&&!edge)B(x,18.4,.004,.012,4.97,.009,0xaaa18f,interior);
   if(j===slots)break;
   let q=x+slotPitch*.5;
   glazed(q,-.147,.681,slotLow-.008,slotHigh+.008,1,{outer:.049,room:true,shade:.36,depth:.079});
   B(q,slotLow+.016,-.059,.68,.058,.201,sand,metal)
  }
  const pillar=.447;
  for(let i=0;i<stations.length;i++){
   let x=stations[i],isDoorPost=Math.abs(x)<(isEast?4.59:3.82);
   const depth=isDoorPost?2.125:1.806;
   B(x,7.59,.064-depth*.5,pillar,15.43,depth,cstone);
   B(x,.56,.064-depth*.5,pillar+.009,.30,depth+.016,plinth);
   runoff(x,1.879,.073,pillar,2.901);
   for(let t of [3.56,7.52,11.51])B(x,t,.067,pillar+.006,.017,.015,sand,interior);
   if(i===stations.length-1)continue;
   let width=stations[i+1]-x,opening=width-pillar,mid=x+width*.5;
   let entry=isEast&&Math.abs(mid)<.01,n=Math.round(width/1.524),corner=i===0||i===stations.length-2;
   let gateway=entry||Math.abs(mid)<10;
   // Actual soffit setback under the overhanging north reading room.
   const glassZ=entry?door:corner?-.65:-1.25;
   B(mid,4.328,-.376,opening+.018,1.553,.733,cstone);
   runoff(mid,4.327,-.006,opening,1.549);
   B(mid,4.481,-.007,opening,.016,.014,sand,interior);
   B(mid,3.708,-1.39,opening+.019,.306,2.632,shade);
   B(mid,3.56,-.114,opening,.048,.22,plinth);
   if(!entry){
    glazed(mid,glassZ,opening+.046,.47,3.56,n,{room:false,bar:.078,outer:.071,view:clear,depth:.141,split:gateway?2.82:0});
    if(!gateway&&roll()<.63){
     // Interior vertical blinds are individual rotated fins behind the pane.
     let length=(opening-.14)*one([.42,.74,.82,1,1]),m=Math.ceil(length/.159);
     B(mid,3.455,glassZ-.325,opening,.064,.064,alloy,silver);
     for(let j=0;j<m;j++){
      const q=mid-opening*.5+.13+j*.151;
      B(q,1.978,glassZ-.325,.166,2.87,.015,one([0xc2bfb3,0xbcb9ad,0xd2ccbd,0xc6c4b8]),interior,cube,.39+.28*roll())
     }
    }
    if(i%2===0){
     B(mid,3.53,-.53,.49,.084,.37,vent,metal);
     B(mid,3.484,-.53,.395,.029,.30,0xac9a6e,light)
    }
   }else{
    const jamb=1.16,w=opening*.5-jamb;
    // Doors are parked in the open position. The clear passage and header
    // remain unobstructed in both the realtime model and the exported mesh.
    for(let f of [-1,1]){
     let q=(jamb+w*.5)*f;
     glazed(q,door,w,.48,2.89,2,{view:clear,outer:.081,bar:.064,depth:.13});
     B(q,1.47,door+.016,w-.08,.084,.128,trim,metal);
     B(q,.586,door+.034,w-.06,.178,.146,grille,metal);
     let leaf=(jamb+.593)*f;
     frame(leaf,1.656,door+.145,1.176,2.344,.066,.091,trim);
     pane(leaf,1.671,door+.115,1.132,2.286,0x87a6af,clear);
     B(leaf,1.50,door+.171,1.144,.079,.071,trim,metal);
     B(leaf,.590,door+.179,1.13,.132,.085,trim,metal);
     B(f*1.324,1.492,door+.266,.035,.59,.046,alloy,silver);
     for(let b of [1.25,1.734])B(f*1.324,b,door+.225,.042,.042,.123,alloy,silver);
     B((opening*.5-.454)*f,1.614,door+.116,.212,.325,.037,0x28587d,metal);
     B((opening*.5-.454)*f,1.712,door+.142,.093,.024,.029,0xe2f0f5,interior)
    }
    glazed(0,door,opening+.036,2.87,3.571,6,{view:clear,outer:.064,bar:.058});
    B(0,2.904,door+.093,4.846,.218,.241,rubber,metal);
    B(0,2.942,door+.259,.295,.102,.14,grille,metal);
    B(0,.464,door+.055,4.84,.045,.477,alloy,silver);
    B(0,.359,door+.785,opening,.279,1.435,shadow);
    B(0,.492,door+.785,3.968,.022,1.195,0x514f49,interior);
    for(let k=0;k<5;k++){
     let pitch=opening/5,x=(k-2)*pitch;
     P.wedge(x,pitch-.011,door+1.499,isEast?2.28:2.215,.178,.174,.498,isEast?.434:.546,raw(concrete,.91+.089*roll()),pc);
     B(x,.476,door+1.52,pitch-.01,.05,.045,sand,metal)
    }
    for(let j=0;j<27;j++)B(0,.506,door+.273+j*.041,3.824,.008,.017,0x7c766b,interior);
    for(let f of [-1,1]){
     B(f*2.83,3.52,-.834,.38,.089,.33,vent,metal);
     B(f*2.83,3.465,-.834,.272,.025,.25,0xc6a673,light)
    }
    inscription(0,0,4.714,.016,entry&&isEast?3.98:4.27,.236,.039,0x2b2929);
    inscription(1,0,4.086,.018,2.394,.406,.055,0x272326)
   }
   // Level one. The entrance bay is divided 2/1/1/2 with wider picture
   // windows over the vestibule. Concrete splines separate the fixed lights.
   let weights=entry?(isEast?[2,1,1,2]:[1.5,1,1,1.5]):Array(n).fill(1);
   let pos=x+pillar*.5,den=weights.reduce((m,k)=>m+k);
   for(let j=0;j<weights.length;j++){
    let w=opening*weights[j]/den,q=pos+w/2;
    glazed(q,-.169,w-.063,5.057,7.284,1,{outer:.061,room:true,shade:.52,depth:.126});
    if(j)B(pos,6.18,-.203,.086,2.312,.391,j===2&&entry?shadow:cstone);
    B(q,5.045,-.073,w,.041,.232,coping,metal);
    pos+=w
   }
   B(mid,8.024,-.318,opening+.018,1.529,.625,cstone);
   runoff(mid,8.024,-.003,opening,1.529);
   B(mid,8.025,-.004,opening,.024,.017,sand,interior);
   B(mid,8.595,-1.254,opening+.02,.392,2.39,plinth);
   let openBalcony=isEast&&!entry;
   if(openBalcony){
    B(mid,9.108,-.122,opening-.127,1.047,.244,cstone);
    runoff(mid,9.108,.003,opening-.127,1.047);
    B(mid,9.659,-.117,opening-.082,.071,.295,sand,metal);
    for(let a of [-1,1])B(mid+a*(opening*.5-.25),9.134,-.24,.069,.83,.119,vent,metal)
   }
   glazed(mid,openBalcony?-1.628:-.604,opening+.017,8.773,10.806,n,{room:true,bar:.115,shade:.39});
   B(mid,11.142,-1.19,opening+.026,.747,2.046,shade);
   B(mid,12.042,-.534,opening+.014,1.102,.733,cstone);
   runoff(mid,12.042,-.164,opening,1.102);
   B(mid,12.552,-.43,opening,.087,.81,sand,metal);
   glazed(mid,-.612,opening+.023,12.568,14.318,n,{room:true,bar:.109,shade:.29});
   B(mid,14.798,-1.023,opening+.012,.977,1.775,concrete);
   B(mid,15.235,-.592,opening,.128,1.17,plinth);
  }
 }
 entryFace(true);
 entryFace(false);
 // The 2016 first-floor plan identifies the portal directly beneath the
 // north-south Galleria. The long projecting shopfront remains glazed.
 {
  const origin=-43.23,front=plane(L,origin,60.90);
  const {B,pane,glazed,frame,runoff,inscription}=front;
  const left=p[7][0]-origin,right=p[8][0]-origin,post=3.892;
  const gate=1.411,door=-.326;
  const W=right-left,center=(right+left)/2;
  B(center,-2.357,-.146,W,5.481,.334,shade);
  B(center,20.846,-.195,W+.052,.122,.449,coping,metal);
  B(center,19.704,-.221,W,2.228,.447,cstone);
  B(center,15.486,-.244,W,1.808,.49,cstone);
  B(center,14.628,-.662,W,.289,1.336,plinth);
  for(let j=0;j<8;j++){
   const w=W/8,q=left+(j+.5)*w;
   glazed(q,-.124,.684,16.39,18.616,1,{room:true,shade:.18,outer:.052});
   for(let f of [-1,1])B(q+f*(.685+w)*.25,17.495,-.214,(w-.672)*.5,2.245,.434,cstone)
  }
  for(let x of [-post,post,right-.215]){
   B(x,7.481,-.771,.439,14.291,1.649,cstone);
   B(x,.626,-.771,.457,.391,1.672,plinth);
   runoff(x,2.237,.059,.444,3.381)
  }
  for(let [x,w,n] of [[0,2*post-.424,5],[(post+right-.215)/2,right-.215-post-.431,3]]){
   for(let [b,t] of [[3.518,5.065],[7.283,8.791],[10.831,12.601]]){
    B(x,(b+t)/2,-.367,w+.025,t-b,.732,cstone);
    B(x,b+.128,-.904,w+.038,.272,1.848,plinth);
    runoff(x,(b+t)/2,.004,w,t-b)
   }
   for(let [b,t,v] of [[5.049,7.29,-.167],[8.77,10.847,-.461],[12.586,14.528,-.592]]){
    glazed(x,v,w,b,t,n,{room:true,outer:.076,bar:.084,shade:.381});
    B(x,b-.043,v+.027,w,.092,.223,coping,metal)
   }
   if(x>0)glazed(x,-.518,w,.468,3.55,n,{view:clear,outer:.079,bar:.075,split:2.848})
  }
  for(let f of [-1,1]){
   let w=post-.218-gate,x=f*(gate+w*.5);
   glazed(x,door,w,.453,2.882,2,{view:clear,outer:.073,depth:.136});
   B(x,1.482,door+.052,w-.081,.093,.126,trim,metal);
   B(x,.541,door+.043,w,.167,.109,grille,metal);
   let q=f*(gate+.637);
   frame(q,1.643,door+.145,1.247,2.367,.071,.098,trim);
   pane(q,1.687,door+.122,1.124,2.184,0x739aaa,clear);
   B(q,1.492,door+.189,1.203,.077,.073,trim,metal);
   B(q,.583,door+.179,1.183,.139,.068,grille,metal);
   B(1.584*f,1.473,door+.257,.046,.586,.047,alloy,silver);
   for(let h of [1.231,1.71])B(1.584*f,h,door+.223,.046,.046,.113,alloy,silver);
   B(3.171*f,1.61,door+.128,.214,.306,.037,0x28587d,metal);
   B(3.171*f,1.696,door+.151,.119,.039,.023,0xeaebed,interior);
   B(2.75*f,3.47,-.736,.402,.074,.392,vent,metal);
   B(2.75*f,3.429,-.736,.315,.029,.301,0xe8c28a,light)
  }
  glazed(0,door,post*2-.438,2.851,3.511,6,{view:clear,outer:.059,bar:.056});
  B(0,2.869,door+.129,5.421,.187,.204,rubber,metal);
  B(0,2.867,door+.252,.321,.102,.116,grille,metal);
  B(0,.425,door+.009,5.419,.031,.418,alloy,silver);
  B(0,.317,.61,6.961,.244,1.56,shadow);
  for(let j=0;j<24;j++)B(0,.447,.035+j*.042,3.927,.014,.018,0x544d47,interior);
  inscription(0,0,4.695,.029,4.131,.229,.037,0x292726);
  inscription(1,0,4.081,.027,2.367,.416,.052,0x272323)
 }
 // An actual roof well. LiDAR separates four levels (4.96, 12.9, 15.9 and
 // 20.8 m). The earlier continuous high roof hid the glazed galleria.
 const rect=(x1,z1,x2,z2)=>[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
 for(let j=0;j<4;j++){
  let P=court[j],Q=court[(j+1)%4],w=hypot(Q[0]-P[0],Q[1]-P[1]);
  const floor=j===3?4.85:11.95;
  let f=ribbon(L,P,Q,floor,deck,plinth,pc,.215);
  f.B(w*.5,20.86,-.073,w+.076,.134,.315,0x4c4d4e,metal);
  for(let h of [14.1,17.9]){
   let n=Math.round(w/4.56);
   for(let i=0;i<n;i++){
    let x=w*(i+.5)/n;
    f.B(x,h,.031,w/n-.217,1.744,.05,one([0x374652,0x40505c,0x596b7a]),interior);
    for(let s of [-1,1])f.B(x+s*w/n/6,h,.091,.072,1.746,.085,trim,metal);
    f.B(x,h-.88,.083,w/n-.174,.074,.166,0x655f58,metal);
   }
  }
 }
 hatch(L,rect(-99.98,-27.2,-89.5,37.09),4.92,0x726961);
 B(-89.57,8.831,4.93,.272,7.97,64.29,shade);
 const opal=mat('Melville • opal roof diffuser',0xb1cdd1,{side:T.DoubleSide,transparent:true,opacity:.56,
  roughness:.37,metalness:.082,depthWrite:false,emissive:0xb6deef,emissiveIntensity:.138});
 function cover(x1,z1,x2,z2,y,c,glass=true,skylight=false){
  const w=x2-x1,d=z2-z1,x=(x1+x2)/2,z=(z1+z2)/2;
  if(skylight){
   const glassPane=mesh(L,'Melville • raised Galleria skylight',new T.PlaneGeometry(w,d),opal,false);
   glassPane.position.set(...base.p(x,y-.012,z));glassPane.rotation.order='YXZ';
   glassPane.rotation.y=-.157;glassPane.rotation.x=-pi/2;
   glassPane.renderOrder=2;
   for(let f of [-1,1]){
    B(x,13.441,z+f*(d/2-.071),w,.111,.157,alloy,silver);
    B(x,13.962,z+f*(d/2-.071),w,.112,.183,alloy,silver);
    const edge=plane(L,x,z+f*(d/2-.04),f>0?0:pi);
    edge.glazed(0,0,w,12.846,14.016,8,{outer:.056,bar:.055,depth:.063,view:glare});
    for(let j=0;j<9;j++)B(x+f*(w/2-.179),13.87,z1+2.61+j*6.861,.074,.041,3.386,0xd7e8e9,light)
   }
  }else B(x,y-.19,z,w,.364,d,c,interior);
  if(!glass)return;
  for(let i=0;i<2;i++){
   let n=Math.round((i?d:w)/(i?1.56:1.21));
   for(let j=0;j<=n;j++){
    B(i?x:x1+j*w/n,y+.051,i?z1+j*d/n:z,i?w+.109:.088,.137,i?.065:d+.062,i?0xa5adae:0x899ba2,silver)
   }
  }
 }
 cover(-89.67,-27.17,-48.83,37.075,12.84,0x415967);
 cover(-48.83,-27.17,-39.02,-25.34,12.84,0x415967);
 cover(-48.83,35.19,-39.02,37.075,12.84,0x415967);
 cover(-48.83,-25.34,-39.06,35.19,14.02,0x65808a,true,true);
 for(let x of [-48.9,-39.18])B(x,13.48,4.934,.253,1.2,60.294,plinth);
 const core=rect(-74.22,-16.71,-55.07,24.95);
 hatch(L,core,15.963,0x585860);
 for(let j=0;j<4;j++){
  let a=core[j],b=core[(j+1)%4],w=hypot(a[0]-b[0],a[1]-b[1]);
  let r=ribbon(L,a,b,12.82,15.969,concrete,pc,.285);
  r.B(w/2,16.016,-.08,w+.125,.14,.33,0x797a75,metal);
 }
 for(let x of [-69.8,-59.48])for(let z of [-7.36,12.36]){
  B(x,16.158,z,2.39,.327,1.159,0x797876,metal);
  B(x,16.35,z,2.017,.119,.879,0x2f3237,metal)
 }
 // Six eastern and seven western sloped monitors are individually located
 // from building returns. The ridges reach about 24.2 m above the mall datum.
 for(let [x,locations] of [[-30.85,[-11.15,-2,11.72,20.86,29.98,48.22]],[-108.77,[-34.12,-20.47,-11.28,-2.12,6.96,16.13,25.33]]]){
  for(let z of locations){
   B(x,21.095,z,5.124,.616,5.019,0xc1bdb1,metal);
   base.wedge(x,5.05,z-2.445,4.89,21.38,21.38,21.525,24.183,concrete,pc);
   base.wedge(x,4.986,z-2.443,4.903,21.525,24.183,21.571,24.23,0x4b646e,clerestory);
   for(let j=-2;j<=2;j++){
    base.wedge(x+j*1.219,.064,z-2.46,4.933,21.54,24.19,21.612,24.29,0xb1b4ad,clerestory);
   }
   for(let j=0;j<=3;j++)B(x,21.583+j*.886,z-2.456+j*1.634,5.15,.088,.076,0x9ea29e,silver)
  }
 }
 for(let z of [-34.5,44.01])for(let j=0;j<6;j++){
  let x=(z<0?-81.4:-96.7)+j*7.62;
  B(x,20.992,z,2.77,.395,2.775,0xb0afa9,metal);
  B(x,21.27,z,2.561,.191,2.551,0x52636b,metal);
  for(let f of [-1,1]){
   B(x+1.337*f,21.31,z,.128,.217,2.728,0xa8aba8,silver);
   B(x,21.31,z+1.34*f,2.713,.217,.129,0xa8aba8,silver)
  }
 }
 for(let [x,z]of [[-58.5,-38],[-60.9,-40],[-61,41.5],[-58,43.5],[-37,54],[-96,-43.6]]){
  B(x,21.097,z,1.36,.61,1.11,0x979696,metal);
  B(x,21.465,z,1.543,.116,1.315,0xb7b6ae,silver);
  B(x,21.594,z,.75,.195,.75,grille,metal,pole);
  for(let i=-3;i<=3;i++)B(x+i*.078,21.706,z,.026,.037,.539,0xabaca6,silver)
 }
}

// Staller Center for the Arts. Roof elevations and stair landings use the
// measured local datum, rather than an extrusion of the whole OSM polygon.
function theatreFrontage(F,b){
 const {T,A,plane,hatch,ribbon,toGrid,roll,one,raw,pc,clay,common,clinker,cstone,concrete,metal,silver,interior,
        grille,clear,glare,clerestory,trim,vent,rubber,alloy,light}=F;
 const stage=plane(A),{B,glazed,frame,pane,inscription,runoff}=stage,p=b.p.map(toGrid);
 const lobby=-4.17,musicRoof=8.07,artsRoof=12.62,hallRoof=13.12,flyRoof=17.98;
 const bronze=0x312f30,beam=0x3f3e40,capTone=0x514841,paving=raw(cstone,1.13);
 const rect=(x1,z1,x2,z2)=>[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
 const side=plane(A,48.55,0,pi/2);
 const east=plane(A,76.70,0,-pi/2);
 // Recital block and lower portions of the main theatre. Openings to the
 // two-story lobby are omitted from the perimeter at construction time.
 const shallow=[[48.55,-54.4],[48.55,-92.49],[44.94,-92.49],[44.94,-97.38],
      [16.15,-97.38],[16.15,-98.43],p[6],p[7],p[8],p[9],p[10],[-15.56,-54.4]];
 hatch(A,shallow,musicRoof,0x59585f,[rect(16.55,-96.97,44.60,-61.76)]);
 const perimeter=(a,b,y0,y1,band=false)=>{
  let w=hypot(a[0]-b[0],a[1]-b[1]),r=ribbon(A,a,b,y0,y1,common,clay,.366);
  r.B(w/2,y1+.057,-.117,w+.076,.145,.459,capTone,metal);
  if(band){
   const count=Math.max(1,Math.round(w/5.84)),sw=w/count;
   for(let j=0;j<count;j++){
    let x=(j+.5)*sw;
    r.glazed(x,.094,sw-.804,y1-4.246,y1-2.63,3,{bar:.102,depth:.099});
    r.B(x,y1-3.399,.023,sw-.91,1.575,.051,one([0x3d4c57,0x55646a,0x70685a]),interior);
    r.B(x,y1-4.283,.069,sw-.727,.08,.206,vent,metal)
   }
  }
  return r;
 };
 for(let j=0;j<shallow.length-1;j++){
  // The fly tower is continuous with the main house beneath the stage grid.
  if(j!==3)perimeter(shallow[j],shallow[j+1],-9.37,musicRoof,[7,8,10].includes(j))
 }
 const up=rect(16.18,-97.44,44.98,-61.33);
 const high=rect(16.18,-109.13,44.98,-97.3);
 for(let [ring,h,floor] of [[up,hallRoof,musicRoof-.4],[high,flyRoof,-8.35]]){
  hatch(A,ring,h,0x53545a);
  for(let j=0;j<4;j++){
   let a=ring[j],d=ring[(j+1)%4];
   const wall=perimeter(a,d,h===flyRoof&&j===1?hallRoof-.5:floor,h);
   let w=hypot(a[0]-d[0],a[1]-d[1]);
   for(let x=4.22;x<w-.65;x+=8.26)wall.B(x,(h+musicRoof)*.5,.008,.029,h-musicRoof,.018,0xa49484,interior);
  }
 }
 // The west acoustic wing has four separate high ribbon windows over the
 // masonry return to the auditorium and a deep shadowed joint at the end.
 B(-.78,-2.935,-54.63,29.58,11.71,.46,common,clay);
 B(-.78,6.45,-54.63,29.58,3.24,.46,common,clay);
 for(let i=0;i<4;i++){
  const q=-6.99+5.27*i;
  B(q-2.634,3.874,-54.63,.711,1.929,.46,common,clay);
  glazed(q,-54.62,4.59,2.94,4.87,3,{room:true,shade:.49,bar:.087,split:3.48,depth:.15});
  B(q,2.936,-54.52,4.639,.078,.432,0x736459,metal);
 }
 B(-12.6,3.884,-54.63,5.96,1.935,.461,common,clay);
 B(12.05,3.884,-54.63,1.486,1.935,.461,common,clay);
 B(-.79,8.117,-54.547,29.68,.135,.558,capTone,metal);
 for(let [x,w]of [[13.49,6.42],[46.18,4.8]]){
  B(x,-.46,-54.565,w,17.084,.638,common,clay);
  B(x,8.127,-54.575,w+.035,.157,.755,capTone,metal);
  B(x-w/2+.188,1.964,-54.24,.034,12.05,.022,0xc3afa1,interior)
 }
 // Soffit and lintel with a soldier course and paired light-colored joints.
 B(30.42,5.422,-53.156,27.99,5.428,3.201,new T.Color().setRGB(1.749,2.303,1.953),clay);
 runoff(30.42,5.422,-51.552,27.99,5.428);
 B(30.42,8.186,-53.042,28.27,.153,3.358,capTone,metal);
 B(30.42,2.614,-53.086,27.97,.213,3.094,shadeColor(),pc);
 B(30.42,2.673,-51.563,27.987,.318,.06,clinker,clay);
 function shadeColor(){return raw(concrete,.64)}
 for(let j=0;j<267;j++)B(16.52+j*.1044,2.673,-51.524,.012,.31,.02,0xa78e7b,interior);
 for(let x of [17.16,26.47,27.009,35.91,36.437,43.9]){
  B(x,5.461,-51.554,.029,5.323,.012,0x988773,interior)
 }
 inscription(2,30.94,5.38,-51.529,10.9,.522,.047,0xeae6d7);
 for(let j=0;j<6;j++){
  let q=19.32+j*4.316;
  B(q,4.12,-51.311,.214,.195,.59,beam,metal);
  B(q,4.172,-50.986,.451,.231,.329,0x3b3d40,metal);
  B(q,4.066,-50.918,.349,.038,.196,0xbca07b,light)
 }
 // Mullion hierarchy includes transoms, deep returns and slim applied caps.
 for(let [x,w] of [[18.89,5.14],[42.18,4.27]]){
  glazed(x,-54.43,w,lobby+.045,2.567,2,{outer:.093,depth:.176,bar:.089,view:clear,split:.565});
  for(let h of [-3.46,-2.41,-.99,1.91])B(x,h,-54.393,w,.077,.113,bronze,metal)
 }
 for(let [x,f]of [[21.45,-1],[40.1,1]]){
  let r=plane(A,x,-53.587,-pi*.5*f);
  r.glazed(0,0,1.74,lobby+.04,2.567,1,{outer:.096,depth:.109,bar:.088,view:clear,split:.565});
  B(x,-.811,-52.736,.188,6.766,.21,bronze,metal)
 }
 // Two central leaves are swung inward. No full-width pane behind the door.
 const doorU=30.5,doorV=-52.75,leaf=1.115;
 for(const f of [-1,1]){
  const a=f<0?21.45:doorU+2*leaf,b=f<0?doorU-3*leaf:40.1;
  let w=b-a;
  glazed((a+b)*.5,doorV,w,lobby+.079,-1.621,3,{view:clear,outer:.101,bar:.083,split:-3.384});
  B((a+b)/2,lobby+.074,doorV,w,.166,.23,0x8b8072,metal)
 }
 for(let j of [-2.5,-1.5,1.5]){
  let q=doorU+j*leaf;
  frame(q,-2.933,doorV+.055,leaf,2.475,.109,.16,bronze);
  pane(q,-2.934,doorV+.027,leaf-.16,2.313,0x536a73,clear);
  B(q,-3.403,doorV+.114,leaf-.16,.123,.118,bronze,metal);
  B(q,-4.052,doorV+.109,leaf-.134,.231,.104,bronze,metal);
  B(q,-3.35,doorV+.187,leaf-.208,.041,.055,alloy,silver);
 }
 // Of five leaves the third and fourth open on the approach at u=30.50.
 for(let f of [-1,1]){
  let r=plane(A,doorU+f*leaf,doorV-.526,pi/2);
  r.frame(0,-2.933,0,leaf,2.475,.109,.111,bronze);
  r.pane(0,-2.934,0,leaf-.144,2.286,0x5d707a,clear);
  r.B(0,-3.43,0,leaf-.149,.132,.105,bronze,metal);
  r.B(0,-3.38,.093,leaf-.222,.061,.067,alloy,silver)
 }
 B(doorU-leaf*.5,-4.184,doorV,5*leaf,.067,.42,0x7c7b72,silver);
 B(30.775,-.826,-52.588,18.67,1.475,.608,paving);
 runoff(30.775,-.826,-52.28,18.67,1.475);
 B(30.775,-.874,-52.279,18.59,.022,.019,0x968878,interior);
 for(let i=0;i<4;i++){
  let w=(40.1-21.45)/4,q=21.45+w*(i+.5);
  glazed(q,doorV,w,-.126,2.621,2,{view:glare,outer:.088,depth:.17,bar:.061,split:1.7});
  B(q-w/2,1.173,doorV+.041,.162,2.805,.215,bronze,metal)
 }
 // Door to the external upper stair.
 for(let f of [-1,1]){
  let x=23.899+f*.548;
  frame(x,.105,doorV+.134,1.094,2.225,.084,.093,trim);
  pane(x,.111,doorV+.142,.924,2.07,0x35404b,glare);
  B(x,-.032,doorV+.192,.947,.094,.069,trim,metal)
 }
 // Graphic panels are original, fixed programme art. No borrowed posters.
 function poster(x,y,z,w,h,title,col,wide=false){
  const map=canvas(wide?1024:256,wide?256:384,(ctx,W,H)=>{
   ctx.fillStyle=wide?'#f8e9c9':'#dab981';ctx.fillRect(0,0,W,H);
   if(wide){
    let sky=ctx.createLinearGradient(0,0,W,H);sky.addColorStop(0,'#e3b269');sky.addColorStop(.57,'#d9894b');sky.addColorStop(1,'#973045');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#241933';ctx.textBaseline='middle';
    ctx.font='bold 36px Arial';ctx.fillText('S T A L L E R     /     M A I N   S T A G E',40,45);
    ctx.font='italic bold 140px Georgia';ctx.fillText('In Concert',29,153,588);
    ctx.save();ctx.translate(706,238);ctx.rotate(-.574);
    for(let i=0;i<16;i++) {
     ctx.fillStyle='#362337';ctx.fillRect(i*40,-131,40,192);
     ctx.fillStyle='#f3cf8d';ctx.fillRect(i*40+1,-130,38,187)
    }
    for(let i=0;i<15;i++)if(![2,6].includes(i%7)){
     ctx.fillStyle='#381731';ctx.fillRect(i*40+27,-132,24,114)
    }
    ctx.restore();
    ctx.fillStyle='rgba(41,21,21,.24)';
    for(let i=0;i<H;i+=3)ctx.fillRect(0,i,W,.71);
    for(let i=0;i<W;i+=3)ctx.fillRect(i,0,.59,H)
   }else{
    ctx.fillStyle=col;ctx.fillRect(13,12,W-26,H-24);
    ctx.fillStyle='#f9e7c8';ctx.textAlign='center';
    ctx.font='bold 13px Arial';ctx.fillText('ST A L L E R',W/2,44);
    ctx.save();ctx.beginPath();ctx.rect(16,57,W-32,193);ctx.clip();
    for(let j=0;j<12;j++){
     ctx.beginPath();ctx.ellipse(W*.5,H*.406,97,38,j*.207,0,2*pi);ctx.strokeStyle=j%3?'#ffe1aa':'#eba267';ctx.lineWidth=3;ctx.stroke()
    }ctx.restore();
    ctx.font='bold 43px Arial';ctx.fillText(title,W/2,307,W-42);
    ctx.font='14px Arial';ctx.fillText('CENTER FOR THE ARTS',W/2,344)
   }
  },false);
  let mt=mat('Staller • programme '+title,0xffffff,{map,emissive:0xffe6c8,emissiveMap:map,emissiveIntensity:wide?.53:.11});
  const o=mesh(A,'Staller • '+title,new T.PlaneGeometry(w,h),mt,false);
  o.position.set(...stage.p(x,y,z));o.rotation.y=-.157;
  B(x,y,z-.073,w+.092,h+.082,.112,wide?0x393335:0xa58457,metal)
 }
 poster(32.08,-.823,-52.1,6.99,1.365,'STALLER',null,true);
 for(let i=0;i<6;i++){
  let x=27.24+i*2.288;
  poster(x,.853,-53.039,.804,1.23,['LIVE','JAZZ','DANCE','ART','MUSIC','FILM'][i],['#705644','#433a3d','#7c3936','#846747','#514438','#533c33'][i]);
  B(x,1.975,-53.094,.016,1.078,.016,grille,metal)
 }
 // Exterior board-formed concrete staircase. Laser returns follow the rising
 // flights, the landing at -1.00 and the convex balustrade out to v=-47.4.
 const U0=13.24,U1=20.82,steps=20,run=(U1-U0)/steps,rise=3.17/steps;
 const stair=plane(A,0,0,pi/2);
 stair.wedge(-50.703,2.373,-U1,U1-U0,-1.462,lobby-.46,-1.178,lobby-.177,concrete,pc);
 for(let j=0;j<steps;j++){
  let x=U0+run*(j+.5),h=lobby+(j+1)*rise;
  B(x,h-.166,-50.699,run+.004,.332,2.229,paving);
  B(x-run*.5+.013,h+.004,-50.699,.031,.017,2.109,0x78705f,metal)
 }
 for(let v of [-51.892,-49.489]){
  stair.wedge(v,.233,-U1,U1-U0,-1.48,lobby-.48,-.008,lobby+.96,paving,pc);
  stair.wedge(v,.239,-U1,U1-U0,-.936,lobby+.072,-.918,lobby+.091,raw(concrete,.62),pc)
 }
 for(let x of [U0-.116,U1+.162]){
  B(x,x<U0?lobby+.35:-2.581,-50.69,.327,x<U0?1.42:3.178,2.168,concrete)
 }
 B(23.45,-1.235,-51.062,5.625,.476,3.623,paving);
 B(23.45,-.523,-49.584,5.633,.989,.332,paving);
 B(25.972,-.527,-50.705,.533,1.06,2.441,paving);
 B(25.905,-2.707,-49.134,.293,2.989,3.547,concrete);
 B(23.564,-2.804,-48.57,4.683,2.923,.269,raw(concrete,.832));
 B(21.647,-2.792,-48.425,.313,2.953,1.917,concrete);
 B(23.591,-2.881,-48.425,4.192,2.732,.039,raw(concrete,.825));
 runoff(23.564,-2.804,-48.396,4.683,2.91);
 runoff(23.564,-3.784,-48.392,4.683,.773);
 B(23.791,-1.248,-49.45,4.233,.491,4.233,0xc8bda9,plain,new T.CylinderGeometry(.5,.5,1,48));
 // Circular return and the formwork lines of the stair balcony.
 for(let j=0;j<52;j++){
  let q=pi*(j+.5)/52,x=23.791-2.094*cos(q),z=-49.45+2.094*sin(q);
  let section=plane(A,x,z,pi/2-q);
  section.B(0,-.715,0,.129,1.47,.159,raw(paving,.957+.074*roll()));
  section.B(0,-.763,.081,.134,.018,.006,0x958d7e,interior)
 }
 // Green canvas umbrella and slatted picnic table at the stair's foot.
 // Each gore bows between radial spars, with a separate vent cap.
 {
  const frame=new T.Group(),[X,,Z]=stage.p(17.68,0,-47.453);
  frame.name='Staller • terrace seating';
  frame.position.set(X,g(X,Z)+.03,Z);frame.rotation.y=-.197;
  A.add(frame);
  const r=new Fabric(T,frame);
  const oak=r.surface('Staller • oiled picnic slats',{roughness:.593});
  const steel=r.surface('Staller • park steel',{metalness:.437,roughness:.364});
  const sail=r.surface('Staller • parasol cloth',{roughness:.964,side:T.DoubleSide});
  const tub=(a,b,p=.019,shade=0x323539)=>r.rod(steel,shade,a,b,p,p,9);
  for(let j=-4;j<=4;j++){
   const col=one([0x77654d,0x584e41,0x594f46,0x6a584b]);
   if(!j){for(let f of [-1,1])r.block(oak,col,.467*f,.766,0,.863,.041,.071,0,.008)}
   else r.block(oak,col,0,.766,j*.079,1.819,.041,.071,0,.007)
  }
  for(let f of [-1,1]){
   for(let j=0;j<3;j++)r.block(oak,0x51453a,0,.463,(.579+j*.106)*f,1.826,.047,.101,0,.009);
   let x=.638*f;
   for(let s of [-1,1]){
    tub([x,.028,s*.544],[x,.708,s*.203],.031);
    tub([x,.403,s*.779],[x,.416,s*.232],.033);
    tub([x,.39,s*.767],[x,.091,s*.565],.021);
    tub([x,.052,s*.491],[x*.17,.72,s*.227],.019)
   }
   tub([x,.719,-.331],[x,.719,.331],.026);
   tub([x,.016,-.553],[x,.016,.553],.026)
  }
  tub([0,.034,0],[0,2.613,0],.022,0x817365);
  tub([0,1.71,0],[0,1.868,0],.046,0x253533);
  for(let i=0;i<8;i++){
   const ang=i*pi*.25;
   let pt=(f,t)=>[f*1.339*(cos(ang)*(1-t)+cos(ang+pi*.25)*t),
      2.62-.554*f+.081*f*(1-f)-.085*f*t*(1-t),
      f*1.339*(sin(ang)*(1-t)+sin(ang+pi*.25)*t)];
   tub([0,2.564,0],pt(1,0),.008);
   tub([0,1.78,0],pt(.679,0),.009);
   for(let j=0;j<6;j++)for(let k=0;k<4;k++){
    let a=.062+j*.938/6,b=a+.938/6,c=k*.25;
    r.quad(sail,pt(a,c),pt(a,c+.25),pt(b,c+.25),pt(b,c),i%2?0x307166:0x256964,1,
      [a,c],[.97,.99,.89,.86])
   }
  }
  r.rod(sail,0x335a4f,[0,2.577,0],[0,2.675,0],.212,.027,8);
  r.flush()
 }
 for(let x of [15.97,16.627,26.75,27.43]){
  let v=x<20?-48.65:-49.105,c=x>27||x<16?0x245287:0x253638;
  B(x,lobby+.49,v,.546,.963,.546,0x171b1f,metal,pole);
  for(let j=0;j<22;j++){
   let a=j*pi/11;
   B(x+.278*sin(a),lobby+.498,v+.278*cos(a),.052,.92,.042,c,metal,cube,-a)
  }
  for(let h of [.057,.935])B(x,lobby+h,v,.597,.083,.597,c,metal,pole)
 }
 // Arts wing. The high window band is carried over a real open undercroft.
 const wing=[[48.55,-92.49],[48.55,22.66],p[18],p[19],p[20],p[21],p[0],p[1]];
 hatch(A,wing,artsRoof,0x5a5a60);
 for(let j=1;j<wing.length;j++){
  let a=wing[j],d=wing[(j+1)%wing.length];
  if(j===6)continue;
  perimeter(a,d,-10.55,artsRoof,hypot(d[0]-a[0],d[1]-a[1])>10)
 }
 perimeter([48.55,-92.49],[48.55,-54.4],musicRoof-.24,artsRoof,true);
 const facadeBand=(r,begin,end,base,n,high)=>{
  let pitch=(end-begin)/n;
  const middle=(end+begin)/2,span=end-begin;
  r.B(middle,base+.484,-.247,span+.02,.968,.494,common,clay);
  r.B(middle,high-.941,-.247,span+.02,1.883,.494,common,clay);
  r.B(middle,high+.043,-.167,span+.059,.145,.52,capTone,metal);
  for(let j=0;j<n;j++){
   let x=begin+(j+.5)*pitch;
   for(let f of [-1,1])r.B(x+f*(pitch/2-.185),(base+high-.910)/2,-.247,.372,high-base-2.85,.494,common,clay);
   r.glazed(x,-.165,pitch-.708,base+.93,high-1.84,3,{room:true,shade:.49,bar:.102,depth:.154});
   r.B(x,base+.952,-.086,pitch-.657,.071,.301,vent,metal)
  }
 };
 facadeBand(side,-54.45,22.66,8.02,13,artsRoof);
 facadeBand(east,-22.74,92.46,8.02,19,artsRoof);
 east.B(34.861,1.895,-.344,115.24,12.266,.688,common,clay);
 east.B(72.82,-6.742,-.344,39.41,6.761,.688,clinker,clay);
 for(let h of [1.29,5.13])for(let i=0;i<18;i++){
  const q=-19.31+i*6.21;
  east.glazed(q,.124,4.83,h-1.02,h+.887,3,{depth:.119});
  east.B(q,h-.035,.051,4.759,1.811,.074,0x3b4a50,interior)
 }
 // The rear face of the covered arcade sits 6.9 m behind the upper lintel.
 side.B(-15.93,8.086,-3.499,77.079,.266,7.119,shadeColor());
 side.B(-15.93,1.412,-7.042,77.072,13.108,.274,clinker,clay);
 for(let j=0;j<13;j++){
  let z=-51.484+j*5.912;
  side.B(z,7.859,-3.496,.137,.28,6.902,0x685f53,interior);
  for(let x of [-1.655,-5.008]){
   side.B(z-.63,7.928,x,.548,.08,.551,grille,metal);
   side.B(z-.63,7.885,x,.417,.037,.411,0xbf9463,light)
  }
  if(j>1){
   side.glazed(z,-6.692,5.27,.76,4.298,3,{bar:.105,split:3.14});
   side.B(z,2.446,-6.82,5.214,3.584,.066,0x28363e,interior)
  }
 }
 for(let v of [-37,-19.4,-3.22,14.82]){
  B(49.12,4.233,v,1.246,7.736,1.172,common,clay);
  B(49.12,.683,v,1.385,.364,1.261,concrete)
 }
 for(let v of [-50.71,-46.47]){
  B(54.77,1.92,v,.257,11.93,.327,0x967864,metal)
 }
 B(47.17,-.53,-54.174,1.052,7.31,.223,clinker,clay);
 B(47.08,-2.49,-54.036,.77,3.035,.089,0x44352f,interior);
 B(47.09,-1.1,-53.991,.88,.155,.38,0x47352e,metal);
 B(47.12,-2.516,-53.9,.062,.411,.052,alloy,silver);
 // Two inset teaching-studio projections, with the narrow paired strips
 // visible from the steps below the long clerestory.
 for(let [v,w]of [[-27.65,17.393],[.8,18.467]]){
  side.B(v,4.626,-3.477,w,1.128,6.949,common,clay);
  side.B(v,6.644,-3.477,w,2.941,6.904,common,clay);
  for(let i=0;i<3;i++){
   let x=v+(i-1)*w*.308;
   side.glazed(x,.12,w*.247,6.254,7.638,4,{split:7.138});
   side.B(x,6.946,.051,w*.25,1.42,.08,0x473e33,interior);
   if(i!==0){
    let q=x-Math.sign(i)*w*.171;
    side.glazed(q,.123,.948,5.17,7.63,1,{depth:.146});
    side.B(q,6.411,.047,.883,2.421,.066,0x354148,interior)
   }
  }
 }
 // Upper walk. The platform at the northern end is a cantilever, so its
 // underside remains clear for the route at the foot of the lawn.
 B(49.909,.302,-9.335,11.884,.433,63.935,concrete);
 B(44.346,-1.842,-2.694,.571,4.577,49.561,common,clay);
 B(44.219,-.041,-9.327,.624,1.105,63.84,common,clay);
 B(44.352,.489,-9.332,.834,.072,63.879,0x746961,metal);
 B(44.148,.308,-34.439,9.521,.422,13.467,concrete);
 B(39.622,-.254,-34.47,.465,1.475,13.438,common,clay);
 for(let z of [-41.038,-27.956])B(45.277,-.243,z,11.78,1.479,.445,common,clay);
 for(let x of [41.46,45.238,49.014])B(x,-.116,-34.397,.28,.554,13.379,plinthClr());
 function plinthClr(){return raw(concrete,.69)}
 const rail=(r,x0,x1,z)=>{
  let w=x1-x0,h=.53,n=Math.round(w/.145);
  for(let i=0;i<=n;i++){
   const heavy=!(i%12)||i===n;
   r.B(x0+w*i/n,h+.536,z,heavy?.058:.024,1.107,heavy?.061:.025,heavy?alloy:0x939597,silver)
  }
  for(let y of [.115,1.102])r.B((x0+x1)*.5,h+y,z,w+.062,.052,.066,alloy,silver);
 };
 rail(side,-41.176,-27.814,9.068);
 rail(side,-27.814,21.32,4.508);
 rail(stage,39.483,51.079,-41.176);
 rail(stage,39.483,44.08,-27.814);
 // North-light monitors on the workshops align with the original individual
 // ridges. Their glazed faces point north, not toward the ceremonial lawn.
 for(let z of [-81.66,-77.09,-72.52,-67.95,-63.38,-54.24,-49.67,-35.95,-31.38,-22.24,-17.67,-13.1,-8.53,-3.96,.61,5.18,9.75,14.32]){
  let x=62.718;
  stage.wedge(x,11.88,z,3.914,12.574,12.574,15.133,13.222,0x727679,clerestory);
  stage.wedge(x,11.93,z-.011,3.979,15.11,13.16,15.189,13.291,0x929391,clerestory);
  let row=plane(A,x,z,pi);
  row.pane(0,13.986,.038,11.451,1.964,0x557183,clerestory);
  row.frame(0,13.97,.063,11.673,2.104,.108,.159,0x616366,metal);
  for(let j=-3;j<=3;j++)row.B(j*1.435,13.977,.03,.077,2.021,.142,0x69696a,metal);
 }
 for(let [x,z,h] of [[57.6,-44.37,artsRoof],[68.51,-57.78,artsRoof],[71.39,-18.8,artsRoof],[54.85,-32.75,artsRoof],[40.8,-58,musicRoof],[19.73,-57.83,musicRoof],[15.01,-75.4,musicRoof],[-9.71,-57.92,musicRoof]]){
  B(x,h+.501,z,2.656,1.031,1.793,0x9b9993,metal);
  B(x,h+1.069,z,2.769,.117,1.85,0xb8b6ae,silver);
  for(let t of [-.657,.657]){
   B(x+t,h+1.25,z,.922,.287,.928,0xb8b4a9,silver,pole);
   B(x+t,h+1.404,z,.818,.057,.818,0x3c4246,metal,pole);
   for(let i=-2;i<=2;i++)B(x+t+i*.113,h+1.45,z,.031,.042,.631,alloy,silver)
  }
 }
}

// Four local environmental captures. A finite-distance projection keeps the
// return of the opposite building registered while walking along the windows.
// Matching static UVs retain this scene context when exported to portable GLB.
function galleryReflections(T,panes,toWorld){
 const maps={
  'Theatre lobby':[30.5,.28,-50.35,0,1,49],
  'East reading room':[-21,6.12,4.6,1,0,60],
  'South reading room':[-74.1,6.1,65.17,0,1,40],
  'Arts studios':[43,5.27,-9,-1,0,56]
 };
 const wide=innerWidth<740?672:1536,high=Math.round(wide*.625);
 const out=new T.WebGLRenderTarget(wide,high,{type:T.UnsignedByteType,colorSpace:T.SRGBColorSpace});
 const saved=renderer.getRenderTarget(),skyPosition=sky.position.clone(),time=lightState;
 const lens=106,Tan=Math.tan(lens*Math.PI/360);
 const cam=new T.PerspectiveCamera(lens,wide/high,.62,5500);
 const gl=new Uint8Array(wide*high*4),sheets=new Map(),view=new T.Vector3();
 const sizes=new T.Vector2(1/(2*Tan*wide/high),1/(2*Tan));
 const images=[];
 try{
  light(.27);
  shadows(93,-42,110);
  for(const [key,[u,y,v,du,dv,range]] of Object.entries(maps)){
   const [x,z]=toWorld(u,v),[dx,dz]=toWorld(u+du,v+dv);
   const origin=new T.Vector3(x,y,z),face=new T.Vector3(dx-x,0,dz-z).normalize();
   const side=new T.Vector3(-face.z,0,face.x);
   cam.position.copy(origin);cam.lookAt(origin.clone().add(face));sky.position.copy(origin);
   renderer.setRenderTarget(out);renderer.render(scene,cam);
   renderer.readRenderTargetPixels(out,0,0,wide,high,gl);
   const tex=canvas(wide,high,ctx=>{
    const frame=ctx.createImageData(wide,high);
    for(let j=0;j<high;j++){
     let start=(high-j-1)*wide*4;
     frame.data.set(gl.subarray(start,start+wide*4),j*wide*4)
    }
    for(let j=3;j<frame.data.length;j+=4)frame.data[j]=255;
    ctx.putImageData(frame,0,0)
   },false);
   tex.name='Survey reflection • '+key;
   sheets.set(key,{origin,face,side,range,tex});
  }
 }finally{
  renderer.setRenderTarget(saved);sky.position.copy(skyPosition);light(time);out.dispose()
 }
 for(let {key,obj,low}of panes){
  const {origin,face,side,range,tex}=sheets.get(key);
  const mat=obj.material=obj.material.clone();
  mat.name=key+(low?' • clear glazing':' • gallery glass');
  mat.map=tex;mat.roughness=.122;mat.metalness=.305;
  mat.opacity=low?(key==='Theatre lobby'?.467:.334):.605;
  mat.userData={environment:key};mat.needsUpdate=true;
  const {position,uv,color}=obj.geometry.attributes;
  for(let j=0;j<uv.count;j++){
   view.fromBufferAttribute(position,j).sub(origin);
   let factor=1/range+(1/(key==='Theatre lobby'?27:43));
   uv.setXY(j,.5+view.dot(side)*factor*sizes.x,.5+view.y*factor*sizes.y);
   color.setXYZ(j,.48+color.getX(j)*.76,.55+color.getY(j)*.74,.62+color.getZ(j)*.65)
  }
  uv.needsUpdate=color.needsUpdate=true;
  mat.customProgramCacheKey=()=>'gallery v2 '+key+low;
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{
    galleryOrigin:{value:origin},galleryFace:{value:face},gallerySide:{value:side},galleryFocal:{value:sizes},
    galleryRange:{value:range},galleryNight:skyU.night,galleryEntry:{value:low?1:0}
   });
   shader.vertexShader='varying vec3 galleryPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\ngalleryPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
   shader.fragmentShader=`
    varying vec3 galleryPosition;
    uniform vec3 galleryOrigin,galleryFace,gallerySide;
    uniform float galleryRange,galleryNight,galleryEntry;
    uniform vec2 galleryFocal;
   `+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 galleryIncident=normalize(galleryPosition-cameraPosition);
    vec3 reflectedRay=reflect(galleryIncident,galleryFace);
    float f=dot(reflectedRay,galleryFace);
    vec3 paneDelta=galleryPosition-galleryOrigin;
    vec3 hit=paneDelta+reflectedRay*((galleryRange-dot(paneDelta,galleryFace))/max(.18,f));
    vec2 mUV=.5+galleryFocal*vec2(dot(hit,gallerySide),hit.y)/galleryRange;
    // Small-scale roll in the glass between the metal restraints.
    float sector=floor(dot(paneDelta,gallerySide)*.66);
    mUV+=.0008*vec2(sin(2.2*paneDelta.y+.83*sector),sin(1.7*dot(paneDelta,gallerySide)-.56*sector));
    vec2 limit=vec2(1.)-smoothstep(vec2(.37),vec2(.5),abs(mUV-.5));
    float reflectWeight=smoothstep(.055,.32,f)*limit.x*limit.y;
    float fresnel=pow(1.-clamp(f,0.,1.),3.);
    vec3 site=texture2D(map,clamp(mUV,.001,.999)).rgb;
    site*=vec3(.84,.937,1.05)*(1.-.936*galleryNight);
    diffuseColor.rgb*=mix(vec3(.08,.14,.174),site*.52+.028,reflectWeight);
    diffuseColor.a*=mix(.47,1.+.47*fresnel,reflectWeight);
   `).replace('#include <opaque_fragment>',`
    vec3 environmental=site*(.924+.281*fresnel)+vec3(.017,.022,.025);
    outgoingLight=mix(outgoingLight,environmental,reflectWeight*(.68+.115*galleryEntry));
    #include <opaque_fragment>
   `);
  };
  images.push(tex);
 }
 return images;
}

const campusInscription=[
// Frank Melville Jr. Memorial
[[[-500000,467936,-465651,467936,-465651,319824,-487270,319824,-487270,178548,-466932,178548,-466932,30436,-487270,30436,-487270,-291504,-500000,-291504]],[[-431071,123047,-432236,130623,-433011,134733,-434171,139486,-435325,142759,-436098,144101,-436873,144773,-437823,144681,-438898,143272,-439907,140454,-440851,136227,-441516,132133,-441939,128963,-442735,121566,-443466,112760,-444132,102546,-444728,91007,-445126,81559,-445588,67897,-445973,53020,-446281,36927,-446513,19618,-446667,1094,-446744,-18646,-446753,-28971,-446753,-291504,-458584,-291504,-458584,278158,-446753,278158,-446753,184570,-445873,204496,-445260,216592,-444626,227736,-443971,237928,-443295,247170,-442599,255461,-441515,266113,-440363,274853,-439549,279675,-438698,283693,-437810,286907,-436886,289318,-435925,290925,-434927,291729,-433798,291626,-432746,290568,-431113,287760]],[[-390497,33529,-390497,-291504,-402434,-291504,-402434,-207031,-403348,-225512,-403981,-236732,-404632,-247072,-405303,-256533,-405993,-265113,-406701,-272814,-407428,-279634,-408175,-285573,-408959,-290735,-409783,-295160,-410648,-298848,-411552,-301798,-412497,-304010,-413483,-305485,-414509,-306223,-415748,-306114,-416783,-305055,-418103,-302234,-419356,-297800,-419957,-294978,-421108,-288126,-422191,-279661,-422707,-274824,-423689,-263941,-424601,-251455,-425022,-244747,-425778,-230612,-426423,-215521,-426703,-207617,-427180,-191092,-427376,-182470,-427684,-164511,-427880,-145595,-427964,-125723,-427928,-102277,-427859,-90581,-427754,-79304,-427614,-68445,-427439,-58004,-427229,-47981,-426984,-38377,-426705,-29191,-426390,-20424,-426040,-12075,-425655,-4144,-425236,3368,-424781,10462,-424292,17138,-423492,26367,-422606,34744,-421965,39871,-421285,44632,-420564,49026,-419804,53055,-418165,60013,-417285,62943,-415406,67703,-414407,69534,-412834,71594,-410596,73059,-402434,73242,-402442,92723,-402512,102819,-402651,112188,-402859,120830,-403137,128744,-403484,135931,-403901,142391,-404387,148123,-404942,153160,-405573,157575,-406281,161359,-407067,164513,-407931,167035,-408872,168928,-409891,170189,-411566,170898,-412507,170715,-414342,169250,-416112,166321,-417817,161926,-418645,159180,-419455,156067,-420644,150711,-421419,146683,-422926,137527,-423658,132401,-424730,124023,-424730,262858,-421870,272616,-419960,278028,-417090,284505,-414210,288968,-412292,290799,-409418,291829,-407588,291296,-406422,290347,-405300,288924,-404222,287027,-403187,284656,-402196,281810,-401248,278490,-400344,274696,-399484,270427,-398667,265684,-397893,260467,-397164,254775,-396477,248609,-395835,241969,-394952,231120,-394156,219067,-393669,210288,-393216,200914,-392799,190945,-392416,180381,-392068,169222,-391755,157468,-391476,145118,-391233,132174,-391024,118634,-390850,104499,-390711,89769,-390606,74444,-390536,58524],[-408592,-35156,-409917,-35837,-410728,-37048,-411483,-38863,-412180,-41285,-412820,-44311,-413402,-47942,-413928,-52179,-414395,-56998,-414802,-62379,-415151,-68340,-415442,-74881,-415675,-82002,-415850,-89703,-415966,-97983,-416024,-106843,-416026,-115746,-415979,-123910,-415885,-131610,-415744,-138848,-415556,-145623,-415321,-151935,-415039,-157784,-414529,-165690,-413920,-172328,-413469,-175990,-412982,-179042,-412458,-181483,-411898,-183314,-411301,-184535,-410668,-185145,-409926,-185078,-409125,-183928,-408357,-181629,-407622,-178181,-406920,-173583,-406250,-167835,-405613,-160938,-405009,-152892,-404443,-143747,-403943,-133930,-403514,-123534,-403157,-112558,-402871,-101002,-402657,-88866,-402514,-76150,-402443,-62855,-402434,-35156]],[[-342270,69568,-342257,-291504,-354162,-291504,-354162,-26042,-354192,22825,-354244,48256,-354324,67970,-354431,82451,-354577,94597,-354762,104891,-354987,113335,-355114,116862,-355297,121213,-355708,129168,-356181,136126,-356717,142087,-357008,144694,-357310,147021,-357945,150744,-358622,153226,-359342,154467,-359717,154622,-360174,154450,-361050,153072,-361877,150315,-362654,146180,-363382,140666,-364060,133774,-364688,125504,-365267,115856,-365794,104889,-366257,92845,-366653,79742,-366984,65582,-367249,50364,-367447,34088,-367579,16754,-367645,-1638,-367654,-291504,-379484,-291504,-379484,278158,-367654,278158,-367654,194824,-366638,212580,-365948,223393,-365248,233388,-364538,242563,-363817,250920,-363087,258458,-361971,268229,-360818,276250,-360025,280675,-359213,284362,-358381,287312,-357529,289525,-356658,291000,-355768,291737,-354917,291770,-354140,291297,-352658,288932,-351272,284675,-350615,281837,-349982,278526,-349374,274741,-348790,270484,-348229,265754,-347693,260551,-347181,254875,-346694,248725,-346230,242103,-345791,235008,-345375,227455,-344986,219476,-344623,211065,-344285,202224,-343974,192952,-343429,173114,-343195,162549,-342806,140125,-342650,128266,-342416,103256,-342338,90104]],[[-331271,500000,-319440,500000,-319440,69173,-305811,278158,-292054,278158,-310149,16764,-290636,-291504,-304985,-291504,-319440,-54036,-319440,-291504,-331271,-291504]],[[-262125,467936,-245924,467936,-234686,61523,-223374,467936,-207205,467936,-207205,-291504,-219236,-291504,-219236,263997,-230612,-145508,-238686,-145508,-250061,263997,-250061,-291504,-262125,-291504]],[[-158298,-5208,-158298,-56966,-185969,-56966,-185908,-64857,-185735,-79887,-185494,-93915,-185186,-106941,-184810,-118965,-184367,-129986,-183856,-140006,-183278,-149024,-182964,-153158,-182633,-157040,-181924,-164054,-181151,-170066,-180314,-175076,-179413,-179084,-178449,-182090,-177420,-184094,-176328,-185096,-175290,-185155,-174351,-184621,-172455,-181950,-171499,-179814,-169569,-173939,-168107,-168132,-166627,-161111,-164631,-149844,-162609,-136401,-161588,-128864,-160044,-116536,-160044,-256836,-161094,-262754,-163194,-273476,-165295,-282712,-167395,-290464,-168446,-293783,-169496,-296720,-171597,-301420,-173697,-304553,-175798,-306119,-177472,-306238,-178693,-305624,-179880,-304396,-181032,-302553,-182148,-300097,-183230,-297026,-184277,-293341,-185289,-289042,-186266,-284128,-187207,-278601,-188114,-272459,-188986,-265703,-189823,-258333,-190625,-250349,-191392,-241751,-192124,-232538,-192820,-222727,-193472,-212405,-194081,-201589,-194646,-190279,-195168,-178474,-195646,-166174,-196081,-153379,-196472,-140090,-196820,-126306,-197125,-112028,-197386,-97255,-197603,-81987,-197777,-66225,-197907,-49968,-197994,-33216,-198038,-15970,-198038,1488,-197995,18438,-197910,34923,-197781,50942,-197611,66496,-197397,81584,-197140,96207,-196841,110365,-196499,124057,-196115,137284,-195687,150045,-195217,162341,-194704,174172,-194149,185537,-193550,196437,-192909,206871,-192226,216831,-191510,226196,-190762,234937,-189981,243053,-189169,250545,-188324,257413,-187446,263656,-186537,269275,-185595,274270,-184621,278640,-183615,282386,-182576,285508,-181505,288005,-180402,289878,-179267,291127,-178100,291751,-176962,291750,-175898,291118,-174861,289855,-173852,287959,-172869,285431,-171915,282271,-170987,278479,-170087,274055,-169214,269000,-168368,263312,-167550,256992,-166758,250041,-165994,242457,-165258,234241,-164549,225394,-163867,215914,-163213,205839,-162600,195320,-162027,184374,-161495,173002,-161004,161201,-160554,148974,-160144,136319,-159776,123238,-159449,109728,-159162,95792,-158917,81429,-158712,66638,-158548,51420,-158426,35774,-158344,19702],[-170467,55339,-170536,74099,-170659,85818,-170844,96906,-171090,107363,-171397,117190,-171766,126386,-172197,134951,-172435,138997,-172686,142860,-173216,149839,-173783,155820,-174388,160805,-175031,164792,-175712,167783,-176430,169777,-177578,170898,-178822,169851,-179601,167990,-180340,165197,-181038,161474,-181696,156820,-182314,151236,-182892,144720,-183165,141113,-183427,137288,-183914,129023,-184350,119939,-184735,110036,-185070,99314,-185354,87773,-185587,75413,-185842,55339]],[[-149328,500000,-137498,500000,-137498,-291504,-149328,-291504]],[[-130781,278158,-118940,278158,-109712,-115560,-100527,278158,-88654,278158,-103236,-291504,-116231,-291504]],[[-81968,278158,-70137,278158,-70137,-291504,-81968,-291504]],[[-81968,500000,-70137,500000,-70137,351400,-81968,351400]],[[-58754,500000,-46923,500000,-46923,-291504,-58754,-291504]],[[-35540,500000,-23709,500000,-23709,-291504,-35540,-291504]],[[24637,-5208,24637,-56966,-3035,-56966,-2974,-64857,-2800,-79887,-2560,-93915,-2251,-106941,-1876,-118965,-1433,-129986,-922,-140006,-344,-149024,-30,-153158,301,-157040,1010,-164054,1783,-170066,2620,-175076,3521,-179084,4486,-182090,5514,-184094,6606,-185096,7644,-185155,8584,-184621,10479,-181950,11436,-179814,13365,-173939,14827,-168132,16307,-161111,18303,-149844,20325,-136401,21346,-128864,22891,-116536,22891,-256836,21840,-262754,19740,-273476,17639,-282712,15539,-290464,14489,-293783,13438,-296720,11338,-301420,9237,-304553,7137,-306119,5463,-306238,4241,-305624,3054,-304396,1903,-302553,786,-300097,-296,-297026,-1343,-293341,-2354,-289042,-3331,-284128,-4273,-278601,-5180,-272459,-6052,-265703,-6889,-258333,-7691,-250349,-8458,-241751,-9190,-232538,-9885,-222727,-10538,-212405,-11146,-201589,-11712,-190279,-12234,-178474,-12712,-166174,-13147,-153379,-13538,-140090,-13886,-126306,-14190,-112028,-14451,-97255,-14669,-81987,-14843,-66225,-14973,-49968,-15060,-33216,-15104,-15970,-15104,1488,-15061,18438,-14975,34923,-14847,50942,-14676,66496,-14462,81584,-14206,96207,-13907,110365,-13565,124057,-13180,137284,-12753,150045,-12283,162341,-11770,174172,-11214,185537,-10616,196437,-9975,206871,-9292,216831,-8576,226196,-7828,234937,-7047,243053,-6234,250545,-5389,257413,-4512,263656,-3602,269275,-2661,274270,-1687,278640,-680,282386,358,285508,1429,288005,2532,289878,3667,291127,4835,291751,5973,291750,7037,291118,8073,289855,9083,287959,10065,285431,11020,282271,11947,278479,12848,274055,13721,269000,14566,263312,15385,256992,16176,250041,16940,242457,17676,234241,18386,225394,19068,215914,19721,205839,20335,195320,20908,184374,21440,173002,21931,161201,22381,148974,22790,136319,23158,123238,23486,109728,23772,95792,24018,81429,24222,66638,24386,51420,24509,35774,24591,19702],[12467,55339,12398,74099,12275,85818,12091,96906,11845,107363,11537,117190,11168,126386,10738,134951,10499,138997,10248,142860,9719,149839,9151,155820,8546,160805,7903,164792,7223,167783,6504,169777,5356,170898,4112,169851,3333,167990,2594,165197,1896,161474,1238,156820,620,151236,43,144720,-231,141113,-493,137288,-979,129023,-1415,119939,-1801,110036,-2135,99314,-2419,87773,-2653,75413,-2908,55339]],[[57713,467936,70443,467936,70443,-217773,70399,-243754,70320,-260373,70203,-276432,70046,-291930,69850,-306867,69615,-321243,69341,-335059,69027,-348313,68675,-361008,68283,-373141,67852,-384713,67382,-395725,66872,-406176,66324,-416066,65736,-425396,65109,-434166,64443,-442387,63737,-450059,62991,-457184,62204,-463761,61377,-469789,60510,-475269,59602,-480202,58655,-484586,57667,-488423,56638,-491711,55570,-494451,54461,-496643,53312,-498287,52123,-499383,50893,-499931,47692,-500000,47692,-352051,50159,-351917,51091,-350849,51962,-348713,52772,-345509,53522,-341236,54212,-335896,54841,-329487,55409,-322010,55918,-313494,56365,-303988,56748,-293479,57067,-281969,57322,-269457,57513,-255943,57641,-241426,57713,-217773]],[[109895,123047,108730,130623,107955,134733,106794,139486,105641,142759,104868,144101,104093,144773,103143,144681,102068,143272,101059,140454,100115,136227,99450,132133,99027,128963,98231,121566,97500,112760,96834,102546,96237,91007,95840,81559,95378,67897,94993,53020,94684,36927,94453,19618,94299,1094,94222,-18646,94213,-28971,94213,-291504,82382,-291504,82382,278158,94213,278158,94213,184570,95093,204496,95706,216592,96340,227736,96995,237928,97670,247170,98367,255461,99451,266113,100603,274853,101417,279675,102268,283693,103155,286907,104080,289318,105041,290925,106038,291729,107167,291626,108220,290568,109853,287760]],[[107347,-94727,119252,-94727,119252,-291504,107347,-291504]],[[155964,467936,172165,467936,183403,61523,194715,467936,210884,467936,210884,-291504,198853,-291504,198853,263997,187477,-145508,179403,-145508,168028,263997,168028,-291504,155964,-291504]],[[259791,-5208,259791,-56966,232120,-56966,232181,-64857,232354,-79887,232595,-93915,232903,-106941,233279,-118965,233722,-129986,234232,-140006,234811,-149024,235125,-153158,235456,-157040,236165,-164054,236938,-170066,237775,-175076,238676,-179084,239640,-182090,240669,-184094,241761,-185096,242799,-185155,243738,-184621,245634,-181950,246590,-179814,248520,-173939,249982,-168132,251461,-161111,253457,-149844,255480,-136401,256501,-128864,258045,-116536,258045,-256836,256995,-262754,254894,-273476,252794,-282712,250693,-290464,249643,-293783,248593,-296720,246492,-301420,244392,-304553,242291,-306119,240617,-306238,239396,-305624,238209,-304396,237057,-302553,235941,-300097,234859,-297026,233812,-293341,232800,-289042,231823,-284128,230882,-278601,229975,-272459,229103,-265703,228266,-258333,227464,-250349,226697,-241751,225965,-232538,225269,-222727,224617,-212405,224008,-201589,223443,-190279,222921,-178474,222443,-166174,222008,-153379,221617,-140090,221269,-126306,220964,-112028,220703,-97255,220486,-81987,220312,-66225,220182,-49968,220095,-33216,220051,-15970,220051,1488,220094,18438,220179,34923,220307,50942,220478,66496,220692,81584,220949,96207,221248,110365,221590,124057,221974,137284,222402,150045,222872,162341,223385,174172,223940,185537,224539,196437,225180,206871,225862,216831,226579,226196,227327,234937,228107,243053,228920,250545,229765,257413,230643,263656,231552,269275,232494,274270,233468,278640,234474,282386,235513,285508,236584,288005,237687,289878,238822,291127,239989,291751,241127,291750,242191,291118,243228,289855,244237,287959,245220,285431,246174,282271,247102,278479,248002,274055,248875,269000,249721,263312,250539,256992,251331,250041,252094,242457,252831,234241,253540,225394,254222,215914,254875,205839,255489,195320,256062,184374,256594,173002,257085,161201,257535,148974,257945,136319,258313,123238,258640,109728,258927,95792,259172,81429,259377,66638,259541,51420,259663,35774,259745,19702],[247622,55339,247553,74099,247430,85818,247245,96906,246999,107363,246692,117190,246323,126386,245892,134951,245654,138997,245403,142860,244873,149839,244306,155820,243701,160805,243058,164792,242377,167783,241659,169777,240511,170898,239267,169851,238488,167990,237749,165197,237051,161474,236392,156820,235775,151236,235197,144720,234924,141113,234662,137288,234175,129023,233739,119939,233354,110036,233019,99314,232735,87773,232502,75413,232247,55339]],[[303078,183594,303952,202543,304568,214191,305210,225050,305878,235121,306572,244403,307292,252897,308039,260603,308810,267511,309602,273563,310413,278751,311243,283075,312092,286533,312960,289127,313848,290857,314755,291721,316385,291297,317861,288932,318564,287040,319243,284675,319898,281837,320530,278526,321138,274741,321722,270484,322282,265754,322819,260551,323332,254875,323821,248725,324286,242103,324728,235008,325146,227455,325538,219476,325903,211065,326243,202224,326556,192952,327105,173114,327340,162549,327732,140125,327889,128266,328124,103256,328202,90104,328271,69568,328284,55339,328284,-291504,316379,-291504,316379,5534,316443,39551,316402,61083,316329,74134,316220,86143,316074,97109,315892,107032,315674,115913,315279,127279,314796,136571,314418,141698,313996,145971,313529,149389,313017,151952,312461,153661,311543,154622,311129,154455,310335,153117,309589,150442,308891,146429,308240,141078,307637,134390,307081,126364,306573,117000,306115,106337,305712,94481,305364,81429,305071,67183,304833,51741,304650,35103,304522,17271,304448,-1757,304432,-291504,292528,-291504,292523,17091,292490,38626,292424,58056,292325,75380,292193,90598,292027,103710,291829,114717,291598,123618,291469,127279,291331,130590,291015,136571,290647,141698,290228,145971,289757,149389,289234,151952,288660,153661,287702,154622,287282,154455,286479,153112,285725,150426,285019,146398,284361,141027,283752,134313,283192,126256,282681,116857,282219,106138,281814,94241,281467,81190,281177,66984,280946,51624,280772,35109,280656,17439,280598,-1385,280591,-291504,268687,-291504,268687,278158,280591,278158,280591,194824,281435,212055,282022,222614,282629,232431,283256,241505,283903,249836,284570,257425,285256,264271,285962,270372,286687,275712,287430,280290,288191,284105,288970,287156,289767,289445,290582,290971,291416,291734,292315,291718,293245,290828,294147,289048,295021,286378,295868,282817,296687,278367,297478,273026,298241,266795,298976,259697,299669,251864,300317,243319,300920,234062,301478,224093,301991,213412,302460,202019]],[[356947,291829,358702,291131,359831,289890,360928,288029,361992,285547,363023,282444,364021,278721,364987,274377,365920,269413,366821,263828,367689,257623,368524,250797,369327,243351,370097,235284,370834,226597,371879,212402,372839,197004,373427,186142,373973,174804,374477,162988,374939,150696,375359,137927,375737,124681,376073,110958,376367,96759,376619,82082,376829,66929,376997,51299,377123,35192,377207,18608,377254,-7161,377207,-32962,377123,-49566,376997,-65693,376829,-81343,376619,-96517,376367,-111214,376073,-125434,375737,-139177,375359,-152443,374939,-165232,374477,-177545,373973,-189381,373427,-200740,372839,-211622,371879,-227051,370834,-241216,370097,-249886,369327,-257936,368524,-265367,367689,-272179,366821,-278371,365920,-283945,364987,-288899,364021,-293233,363023,-296949,361992,-300045,360928,-302522,359831,-304380,358702,-305618,356947,-306315,355187,-305618,354054,-304380,352953,-302522,351885,-300045,350850,-296949,349848,-293233,348878,-288899,347941,-283945,347036,-278371,346164,-272179,345325,-265367,344519,-257936,343745,-249886,343004,-241216,341953,-227051,340987,-211622,340395,-200740,339846,-189381,339339,-177545,338874,-165232,338452,-152443,338072,-139177,337734,-125434,337438,-111214,337185,-96517,336973,-81343,336804,-65693,336678,-49566,336593,-32962,336546,-7161,336593,18608,336678,35192,336804,51299,336973,66929,337185,82082,337438,96759,337734,110958,338072,124681,338452,137927,338874,150696,339339,162988,339846,174804,340395,186142,340987,197004,341953,212402,343004,226597,343745,235284,344519,243351,345325,250797,346164,257623,347036,263828,347941,269413,348878,274377,349848,278721,350850,282444,351885,285547,352953,288029,354054,289890,355187,291131],[357424,161451,356463,161451,355537,160093,354670,157377,353862,153303,353112,147871,352420,141081,351787,132933,351213,123426,350948,118164,350698,112582,350246,100517,349859,87252,349537,72787,349279,57121,349086,40255,348957,22189,348884,-7161,348957,-36517,349086,-54594,349279,-71475,349537,-87161,349859,-101652,350246,-114948,350698,-127048,350948,-132650,351213,-137912,351787,-147418,352420,-155567,353112,-162357,353862,-167789,354670,-171863,355537,-174579,356463,-175937,356947,-176107,357424,-175937,358335,-174579,359189,-171863,359986,-167789,360725,-162357,361408,-155567,362033,-147418,362600,-137912,362863,-132650,363111,-127048,363560,-114948,363945,-101652,364266,-87161,364523,-71475,364715,-54594,364843,-36517,364916,-7161,364843,22189,364715,40255,364523,57121,364266,72787,363945,87252,363560,100517,363111,112582,362863,118164,362600,123426,362033,132933,361408,141081,360725,147871,359986,153303,359189,157377,358335,160093]],[[413369,123047,412204,130623,411428,134733,410268,139486,409115,142759,408342,144101,407567,144773,406616,144681,405542,143272,404532,140454,403589,136227,402924,132133,402501,128963,401705,121566,400974,112760,400308,102546,399711,91007,399314,81559,398852,67897,398467,53020,398158,36927,397927,19618,397773,1094,397696,-18646,397686,-28971,397686,-291504,385856,-291504,385856,278158,397686,278158,397686,184570,398567,204496,399180,216592,399814,227736,400469,237928,401144,247170,401841,255461,402924,266113,404077,274853,404891,279675,405742,283693,406629,286907,407554,289318,408515,290925,409512,291729,410641,291626,411694,290568,413326,287760]],[[419255,278158,431085,278158,431085,-291504,419255,-291504]],[[419255,500000,431085,500000,431085,351400,419255,351400]],[[477156,33529,477156,-291504,465220,-291504,465220,-207031,464306,-225512,463673,-236732,463021,-247072,462351,-256533,461661,-265113,460953,-272814,460226,-279634,459478,-285573,458695,-290735,457870,-295160,457006,-298848,456101,-301798,455156,-304010,454171,-305485,453145,-306223,451906,-306114,450871,-305055,449551,-302234,448298,-297800,447697,-294978,446546,-288126,445463,-279661,444946,-274824,443965,-263941,443052,-251455,442632,-244747,441875,-230612,441231,-215521,440951,-207617,440474,-191092,440278,-182470,439970,-164511,439773,-145595,439689,-125723,439725,-102277,439795,-90581,439900,-79304,440040,-68445,440215,-58004,440425,-47981,440669,-38377,440949,-29191,441264,-20424,441614,-12075,441998,-4144,442418,3368,442873,10462,443362,17138,444162,26367,445048,34744,445689,39871,446369,44632,447089,49026,447849,53055,449489,60013,450369,62943,452247,67703,453247,69534,454820,71594,457057,73059,465220,73242,465211,92723,465142,102819,465003,112188,464795,120830,464517,128744,464170,135931,463753,142391,463267,148123,462712,153160,462081,157575,461373,161359,460587,164513,459723,167035,458781,168928,457762,170189,456088,170898,455146,170715,453312,169250,451542,166321,449837,161926,449009,159180,448198,156067,447009,150711,446235,146683,444728,137527,443995,132401,442924,124023,442924,262858,445784,272616,447694,278028,450564,284505,453444,288968,455361,290799,458236,291829,460066,291296,461231,290347,462353,288924,463432,287027,464466,284656,465458,281810,466405,278490,467309,274696,468170,270427,468987,265684,469760,260467,470490,254775,471176,248609,471819,241969,472701,231120,473498,219067,473985,210288,474437,200914,474855,190945,475238,180381,475586,169222,475899,157468,476177,145118,476421,132174,476630,118634,476804,104499,476943,89769,477048,74444,477117,58524],[459061,-35156,457737,-35837,456925,-37048,456171,-38863,455474,-41285,454834,-44311,454251,-47942,453726,-52179,453259,-56998,452852,-62379,452503,-68340,452212,-74881,451979,-82002,451804,-89703,451688,-97983,451630,-106843,451628,-115746,451675,-123910,451769,-131610,451910,-138848,452098,-145623,452332,-151935,452614,-157784,453125,-165690,453733,-172328,454184,-175990,454672,-179042,455196,-181483,455756,-183314,456352,-184535,456985,-185145,457728,-185078,458528,-183928,459296,-181629,460031,-178181,460734,-173583,461403,-167835,462040,-160938,462645,-152892,463211,-143747,463711,-133930,464140,-123534,464497,-112558,464782,-101002,464997,-88866,465140,-76150,465211,-62855,465220,-35156]],[[488169,500000,500000,500000,500000,-291504,488169,-291504]]],
// LIBRARY
[[[-500000,500000,-475491,500000,-475491,-386198,-387243,-386198,-387243,-500000,-500000,-500000]],[[-361506,500000,-336997,500000,-336997,-500000,-361506,-500000]],[[-288192,500000,-222086,499749,-215478,497740,-210786,494914,-207785,492403,-202083,485873,-196785,477334,-191890,466785,-187398,454228,-185303,447195,-183308,439661,-181415,431634,-179635,423173,-177974,414289,-176431,404981,-175008,395250,-173702,385095,-172516,374517,-171448,363515,-170499,352089,-169668,340240,-168956,327967,-168363,315270,-167533,288606,-167295,274639,-167162,252893,-167435,219741,-167921,199113,-168649,179664,-169620,161394,-170834,144302,-172290,128389,-173990,113655,-175930,100112,-178100,87835,-180499,76838,-183125,67120,-185980,58682,-189063,51522,-192374,45642,-195914,41041,-197769,39220,-195538,36358,-191266,29540,-187245,21263,-183478,11525,-179963,326,-176700,-12332,-173690,-26450,-170932,-42028,-168434,-58989,-166242,-77032,-164363,-96133,-162797,-116292,-161545,-137509,-160605,-159785,-159979,-183118,-159666,-207510,-159643,-228415,-159772,-244683,-160030,-260476,-160417,-275792,-160932,-290634,-161577,-305000,-162351,-318890,-163254,-332305,-164286,-345244,-165446,-357708,-166736,-369697,-168155,-381209,-169702,-392247,-171379,-402808,-173184,-412895,-175119,-422505,-177180,-431616,-179352,-440155,-181634,-448125,-184026,-455525,-186526,-462357,-189136,-468619,-191855,-474311,-194683,-479435,-197620,-483989,-203823,-491390,-207088,-494236,-213946,-498221,-217538,-499360,-223133,-500000,-288192,-500000],[-263683,-22503,-263683,-388770,-221905,-388593,-217283,-387180,-212982,-384354,-209000,-380114,-205339,-374462,-201999,-367396,-198979,-358917,-196280,-349025,-194462,-340676,-193343,-334650,-191327,-321478,-190011,-310619,-188518,-294833,-187324,-277554,-186428,-258781,-185831,-238515,-185532,-216755,-185532,-193775,-185831,-171854,-186428,-151481,-187324,-132654,-188518,-115375,-189610,-103431,-190431,-95952,-192297,-82153,-194462,-69902,-196280,-61683,-198979,-51932,-201999,-43573,-205339,-36608,-209000,-31036,-212982,-26857,-217283,-24070,-221905,-22677,-224337,-22503],[-263683,388770,-263683,87441,-225159,87586,-220959,88745,-217046,91062,-213419,94538,-210079,99172,-207025,104966,-204257,111917,-201776,120028,-199576,129332,-197647,139873,-195994,151634,-194616,164613,-193514,178812,-192687,194229,-192136,210866,-191861,228721,-191861,247413,-192136,265134,-192687,281664,-193514,297001,-194616,311145,-195994,324098,-197647,335859,-199576,346427,-201776,355806,-204257,364010,-207025,371043,-210079,376903,-213419,381591,-217046,385107,-220959,387451,-227366,388770]],[[-31697,-31076,-28755,-37797,-26811,-43583,-24880,-50415,-22962,-58291,-21057,-67212,-19166,-77177,-17289,-88188,-15422,-100254,-13555,-113441,-9814,-143211,-6064,-177508,-3244,-206202,23536,-500000,-2838,-500000,-25987,-243463,-29346,-208151,-31563,-187256,-33761,-168476,-35941,-151813,-38102,-137266,-40246,-124836,-42371,-114522,-43427,-110159,-46804,-99015,-49294,-92867,-51977,-87743,-54851,-83644,-57917,-80570,-61175,-78521,-66421,-77368,-93144,-77368,-93144,-500000,-117653,-500000,-117653,500000,-60378,499930,-52979,498247,-49464,496564,-42805,491516,-39660,488151,-33740,479737,-30964,474689,-28312,469080,-25783,462910,-23377,456179,-21095,448887,-18935,441035,-16899,432621,-14986,423659,-13193,414140,-11519,404051,-9964,393390,-8530,382158,-7215,370356,-6019,357983,-4943,345038,-3986,331523,-3150,317437,-2432,302779,-1834,287551,-1356,271752,-998,255382,-758,238441,-624,211959,-904,177646,-1401,156027,-2148,135413,-3143,115803,-4387,97197,-5880,79597,-7622,63001,-8586,55079,-9610,47459,-11825,33114,-14265,19960,-16929,7998,-19818,-2771,-22931,-12348,-26269,-20733,-29832,-27926],[-93144,388770,-93144,33862,-60124,34039,-55967,35452,-52080,38278,-48464,42518,-45119,48170,-42045,55236,-39241,63715,-36708,73607,-34447,84901,-32467,97532,-30770,111490,-29356,126773,-28225,143383,-27376,161318,-26811,180580,-26528,201168,-26528,222748,-26811,243315,-27376,262537,-28225,280412,-29356,296941,-30770,312124,-32467,325961,-34447,338452,-35542,344192,-36708,349590,-39241,359342,-42045,367700,-45119,374665,-48464,380237,-52080,384417,-55967,387203,-60124,388596]],[[91853,500000,119664,500000,188724,-500000,163244,-500000,146736,-243463,65052,-243463,48545,-500000,22676,-500000],[105719,366695,72432,-130947,139084,-130947]],[[301136,-31076,304078,-37797,306022,-43583,307954,-50415,309871,-58291,311776,-67212,313667,-77177,315545,-88188,317411,-100254,319278,-113441,323019,-143211,326769,-177508,329589,-206202,356369,-500000,329995,-500000,306846,-243463,303487,-208151,301271,-187256,299073,-168476,296893,-151813,294731,-137266,292587,-124836,290462,-114522,289406,-110159,286029,-99015,283539,-92867,280856,-87743,277982,-83644,274916,-80570,271658,-78521,266412,-77368,239689,-77368,239689,-500000,215180,-500000,215180,500000,272456,499930,279854,498247,283369,496564,290028,491516,293173,488151,299094,479737,301869,474689,304521,469080,307050,462910,309456,456179,311738,448887,313898,441035,315934,432621,317847,423659,319641,414140,321315,404051,322869,393390,324304,382158,325619,370356,326814,357983,327890,345038,328847,331523,329684,317437,330401,302779,330999,287551,331477,271752,331836,255382,332075,238441,332209,211959,331929,177646,331432,156027,330685,135413,329690,115803,328446,97197,326953,79597,325211,63001,324247,55079,323223,47459,321008,33114,318569,19960,315904,7998,313015,-2771,309902,-12348,306564,-20733,303002,-27926],[239689,388770,239689,33862,272709,34039,276866,35452,280753,38278,284369,42518,287714,48170,290789,55236,293593,63715,296126,73607,298387,84901,300366,97532,302063,111490,303477,126773,304609,143383,305457,161318,306023,180580,306306,201168,306306,222748,306023,243315,305457,262537,304609,280412,303477,296941,302063,312124,300366,325961,298387,338452,297291,344192,296126,349590,293593,359342,290789,367700,287714,374665,284369,380237,280753,384417,276866,387203,272709,388596]],[[347158,500000,373532,500000,423754,88727,473665,500000,500000,500000,435911,-23789,435911,-500000,411286,-500000,411286,-23789]]],
// STALLER CENTER FOR THE ARTS
[[[-470788,451043,-470788,323797,-471655,332395,-473352,347888,-475001,361108,-476601,372056,-477383,376678,-478155,380794,-479680,387378,-480806,390876,-481549,392522,-482284,393619,-483375,394237,-485174,392784,-486283,390202,-487321,386329,-488288,381165,-489183,374710,-490007,366963,-490759,357926,-491109,352923,-491439,347622,-492035,336203,-492545,323693,-492971,310091,-493311,295399,-493567,279616,-493737,262742,-493822,244777,-493833,235385,-493769,212475,-493656,198429,-493486,185363,-493260,173279,-492977,162176,-492638,152054,-492242,142913,-491784,134706,-491231,126985,-490576,119652,-489820,112706,-488963,106147,-488004,99976,-486945,94192,-485784,88796,-480615,66480,-479010,58191,-477518,48586,-476473,40517,-475811,34727,-474572,22159,-473995,15381,-472925,837,-471967,-15024,-471323,-27784,-470739,-41329,-470381,-50822,-469743,-70915,-469206,-92487,-468772,-115538,-468594,-127617,-468313,-152885,-468134,-179630,-468057,-207854,-468093,-240843,-468162,-257314,-468266,-273253,-468404,-288662,-468577,-303540,-468785,-317887,-469027,-331703,-469303,-344988,-469615,-357742,-469960,-369965,-470341,-381657,-470756,-392818,-471205,-403448,-471689,-413547,-472480,-427701,-473345,-440622,-473961,-448529,-474610,-455872,-475291,-462650,-476004,-468863,-476749,-474512,-477527,-479595,-478337,-484114,-480053,-491457,-481898,-496540,-483872,-499365,-484908,-499929,-486249,-499758,-487911,-497821,-489626,-493948,-491393,-488138,-492296,-484507,-493207,-480402,-495054,-470796,-496934,-459332,-498847,-446008,-499815,-438649,-499815,-304379,-498420,-320271,-497495,-330019,-495659,-347480,-494748,-355194,-492939,-368589,-491149,-379166,-489374,-386906,-488492,-389720,-487614,-391831,-486741,-393239,-485871,-393942,-484790,-393859,-483552,-392491,-482388,-389754,-481299,-385648,-480285,-380174,-479346,-373331,-478481,-365120,-477692,-355541,-476978,-344592,-476501,-335575,-476210,-329199,-475696,-315570,-475473,-308318,-475093,-292936,-474937,-284807,-474691,-267674,-474565,-254056,-474476,-234878,-474473,-216114,-474537,-199362,-474665,-183573,-474858,-168745,-475114,-154879,-475435,-141975,-475820,-130033,-476269,-119052,-476784,-108992,-477379,-99599,-478057,-90833,-478816,-82693,-479657,-75179,-480581,-68291,-481587,-62030,-482674,-56394,-487838,-34574,-489436,-26312,-490916,-17016,-492277,-6688,-493520,4674,-494374,13872,-495409,27041,-495883,34013,-496740,48731,-497124,56492,-497819,73123,-498130,82007,-498680,100913,-499135,121336,-499494,143275,-499638,154814,-499853,179030,-499925,191706,-499988,211432,-500000,225057,-499963,248554,-499896,263689,-499797,278399,-499665,292684,-499499,306545,-499300,319982,-499068,332994,-498803,345582,-498505,357745,-498173,369484,-497809,380799,-497411,391689,-496981,402154,-496517,412196,-495759,426461,-494935,439604,-494355,447647,-493750,455116,-493120,462010,-492465,468330,-491784,474075,-491079,479245,-490349,483842,-488814,491310,-487178,496481,-485443,499354,-484076,500000,-483274,499806,-481660,498257,-480033,495159,-478393,490511,-477568,487606,-476736,484369,-475059,476751,-473364,467611]],[[-464771,482648,-426376,482648,-426376,372754,-442485,372754,-442485,-481202,-448652,-481202,-448652,372754,-464771,372754]],[[-413570,482648,-406605,482648,-389309,-481202,-395691,-481202,-399825,-233939,-420283,-233939,-424417,-481202,-430895,-481202],[-410098,354162,-418434,-125491,-401742,-125491]],[[-382684,482648,-376545,482648,-376545,-371514,-354444,-371514,-354444,-481202,-382684,-481202]],[[-347998,482648,-341860,482648,-341860,-371514,-319759,-371514,-319759,-481202,-347998,-481202]],[[-313313,482648,-284616,482648,-284616,372754,-307175,372754,-307175,87482,-285560,87482,-285560,-22206,-307175,-22206,-307175,-371514,-284071,-371514,-284071,-481202,-313313,-481202]],[[-252449,-29229,-251712,-35707,-251225,-41285,-250742,-47869,-250261,-55461,-249784,-64059,-249311,-73664,-248840,-84277,-248373,-95907,-247905,-108617,-246969,-137311,-246029,-170368,-245323,-198025,-238616,-481202,-245221,-481202,-251019,-233939,-251860,-199904,-252415,-179763,-252966,-161663,-253512,-145602,-254053,-131581,-254590,-119600,-255122,-109659,-255387,-105453,-256232,-94713,-256856,-88787,-257528,-83848,-258248,-79898,-259016,-76935,-259832,-74959,-261146,-73848,-267838,-73848,-267838,-481202,-273976,-481202,-273976,482648,-259632,482581,-257779,480959,-256899,479337,-255231,474471,-254443,471227,-252960,463118,-252265,458252,-251601,452846,-250968,446899,-250365,440412,-249794,433383,-249253,425815,-248743,417705,-248264,409067,-247815,399892,-247395,390167,-247006,379892,-246647,369067,-246317,357691,-246018,345765,-245748,333288,-245509,320261,-245299,306684,-245120,292557,-244970,277879,-244850,262651,-244760,246873,-244700,230544,-244667,205020,-244737,171948,-244862,151110,-245048,131241,-245298,112340,-245609,94407,-245983,77442,-246419,61446,-246661,53811,-246917,46467,-247472,32639,-248083,19961,-248750,8432,-249474,-1948,-250254,-11179,-251090,-19261,-251982,-26194],[-267838,375439,-267838,33361,-259568,33531,-258527,34893,-257554,37617,-256648,41704,-255810,47152,-255040,53962,-254338,62134,-253704,71669,-253138,82555,-252642,94730,-252217,108182,-251863,122913,-251579,138922,-251367,156210,-251225,174775,-251154,194619,-251154,215418,-251225,235242,-251367,253769,-251579,270998,-251863,286930,-252217,301564,-252642,314901,-253138,326940,-253412,332473,-253704,337676,-254338,347074,-255040,355131,-255810,361844,-256648,367215,-257554,371243,-258527,373928,-259568,375271]],[[-176940,408283,-176940,270915,-178118,292825,-178919,306213,-179733,318627,-180560,330066,-181400,340530,-182252,350019,-183117,358533,-183995,366102,-184887,372745,-185792,378438,-186711,383183,-187644,386979,-188590,389825,-189550,391723,-190524,392672,-191499,392692,-192443,391903,-193359,390325,-194246,387957,-195105,384801,-195935,380855,-196737,376120,-197510,370596,-198255,364282,-198971,357180,-199659,349288,-200318,340608,-200949,331138,-201551,320879,-202125,309831,-202670,297993,-203187,285377,-203671,272047,-204123,258013,-204543,243276,-204931,227835,-205286,211690,-205609,194842,-205900,177290,-206158,159035,-206384,140075,-206578,120413,-206740,100046,-206869,78976,-206966,57203,-207030,34725,-207067,-310,-207030,-35234,-206966,-57644,-206869,-79355,-206740,-100366,-206578,-120680,-206384,-140294,-206158,-159210,-205900,-177426,-205609,-194944,-205286,-211764,-204931,-227884,-204543,-243306,-204123,-258029,-203671,-272053,-203187,-285378,-202670,-297993,-202125,-309831,-201551,-320879,-200949,-331138,-200318,-340608,-199659,-349288,-198971,-357180,-198255,-364282,-197510,-370596,-196737,-376120,-195935,-380855,-195105,-384801,-194246,-387957,-193359,-390325,-192443,-391903,-191499,-392692,-190524,-392672,-189550,-391723,-188590,-389825,-187644,-386979,-186711,-383183,-185792,-378438,-184887,-372745,-183555,-362425,-182252,-349949,-181400,-340421,-180560,-329924,-179733,-318460,-178919,-306027,-178118,-292626,-176940,-270709,-176940,-407044,-178161,-423660,-178990,-433833,-179832,-443284,-180685,-452011,-181551,-460016,-182429,-467298,-183769,-476864,-185133,-484727,-186058,-489065,-186996,-492680,-187947,-495572,-188911,-497741,-189887,-499187,-190877,-499910,-192016,-499869,-193271,-498824,-194491,-496732,-195678,-493595,-196830,-489412,-197948,-484183,-199031,-477908,-200081,-470588,-201096,-462222,-202077,-452810,-203024,-442353,-203937,-430849,-204816,-418300,-205660,-404706,-206470,-390065,-207246,-374379,-207986,-357669,-208680,-340148,-209328,-321863,-209930,-302815,-210485,-283004,-210994,-262429,-211457,-241092,-211873,-218990,-212244,-196126,-212568,-172498,-212845,-148106,-213077,-122952,-213262,-97034,-213401,-70353,-213493,-42908,-213545,-310,-213493,42397,-213401,69906,-213262,96646,-213077,122615,-212845,147815,-212568,172245,-212244,195905,-211873,218796,-211457,240916,-210994,262267,-210485,282848,-209930,302660,-209328,321701,-208680,339973,-207986,357475,-207246,374185,-206470,389895,-205660,404559,-204816,418174,-203937,430743,-203024,442264,-202077,452737,-201096,462164,-200081,470543,-199031,477874,-197948,484159,-196830,489395,-195678,493585,-194491,496727,-193271,498822,-192016,499869,-190869,499910,-189867,499194,-188880,497761,-187907,495611,-186949,492745,-186006,489162,-185077,484863,-183710,477071,-182373,467666,-181499,460501,-180638,452619,-179792,444021,-178960,434706,-178141,424674]],[[-167458,482648,-138761,482648,-138761,372754,-161320,372754,-161320,87482,-139705,87482,-139705,-22206,-161320,-22206,-161320,-371514,-138216,-371514,-138216,-481202,-167458,-481202]],[[-128121,482648,-119853,482648,-99726,-323590,-99726,482648,-93773,482648,-93773,-481202,-102041,-481202,-122158,325036,-122158,-481202,-128121,-481202]],[[-87844,482648,-49448,482648,-49448,372754,-65558,372754,-65558,-481202,-71725,-481202,-71725,372754,-87844,372754]],[[-43521,482648,-14824,482648,-14824,372754,-37382,372754,-37382,87482,-15767,87482,-15767,-22206,-37382,-22206,-37382,-371514,-14279,-371514,-14279,-481202,-43521,-481202]],[[17343,-29229,18080,-35707,18567,-41285,19051,-47869,19531,-55461,20008,-64059,20482,-73664,20952,-84277,21419,-95907,21887,-108617,22824,-137311,23763,-170368,24469,-198025,31176,-481202,24571,-481202,18773,-233939,17932,-199904,17377,-179763,16826,-161663,16281,-145602,15739,-131581,15202,-119600,14670,-109659,14406,-105453,13560,-94713,12936,-88787,12264,-83848,11544,-79898,10777,-76935,9961,-74959,8647,-73848,1954,-73848,1954,-481202,-4184,-481202,-4184,482648,10160,482581,12013,480959,12894,479337,14561,474471,15349,471227,16832,463118,17527,458252,18191,452846,18824,446899,19427,440412,19999,433383,20539,425815,21049,417705,21529,409067,21978,399892,22397,390167,22786,379892,23145,369067,23475,357691,23774,345765,24044,333288,24283,320261,24493,306684,24673,292557,24822,277879,24942,262651,25032,246873,25092,230544,25125,205020,25055,171948,24931,151110,24744,131241,24495,112340,24183,94407,23809,77442,23373,61446,23131,53811,22875,46467,22320,32639,21709,19961,21042,8432,20318,-1948,19539,-11179,18703,-19261,17811,-26194],[1954,375439,1954,33361,10224,33531,11265,34893,12238,37617,13144,41704,13982,47152,14752,53962,15454,62134,16088,71669,16655,82555,17151,94730,17576,108182,17930,122913,18213,138922,18425,156210,18567,174775,18638,194619,18638,215418,18567,235242,18425,253769,18213,270998,17930,286930,17576,301564,17151,314901,16655,326940,16380,332473,16088,337676,15454,347074,14752,355131,13982,361844,13144,367215,12238,371243,11265,373928,10224,375271]],[[58864,482648,84944,482648,84944,372754,65002,372754,65002,88721,82998,88721,82998,-20967,65002,-20967,65002,-481202,58864,-481202]],[[113098,500000,114854,498805,115987,496682,117090,493496,118163,489248,119206,483939,120219,477568,121202,470134,122156,461639,123079,452082,123973,441463,124836,429782,125670,417040,126473,403235,127247,388368,128351,364078,129373,337779,129999,319343,130580,300183,131116,280301,131608,259696,132055,238368,132457,216316,132814,193542,133127,170045,133395,145825,133619,120882,133797,95215,133931,68826,134021,41714,134071,-310,134021,-42223,133931,-69267,133797,-95594,133619,-121202,133395,-146092,133127,-170263,132814,-193717,132457,-216453,132055,-238470,131608,-259769,131116,-280350,130580,-300213,129999,-319358,129373,-337784,128351,-364078,127247,-388368,126473,-403235,125670,-417040,124836,-429782,123973,-441463,123079,-452082,122156,-461639,121202,-470134,120219,-477568,119206,-483939,118163,-489248,117090,-493496,115987,-496682,114854,-498805,113098,-500000,111337,-498809,110200,-496692,109094,-493516,108017,-489281,106970,-483988,105953,-477636,104966,-470225,104009,-461756,103082,-452228,102185,-441641,101318,-429996,100481,-417292,99674,-403529,98897,-388708,97787,-364491,96763,-338229,96136,-319815,95554,-300677,95017,-280814,94525,-260227,94077,-238914,93674,-216878,93316,-194116,93003,-170631,92734,-146420,92510,-121485,92331,-95825,92197,-69441,92107,-42332,92057,-310,92107,41714,92197,68826,92331,95215,92510,120882,92734,145825,93003,170045,93316,193542,93674,216316,94077,238368,94525,259696,95017,280301,95554,300183,96136,319343,96763,337779,97787,364078,98897,388368,99674,403235,100481,417040,101318,429782,102185,441463,103082,452082,104009,461639,104966,470134,105953,477568,106970,483939,108017,489248,109094,493496,110200,496682,111337,498805],[113098,394237,111867,393305,111074,391650,110302,389166,109551,385854,108822,381715,108115,376748,107429,370952,106764,364329,106121,356878,105500,348599,104900,339493,104321,329558,103764,318795,103229,307205,102466,288267,101763,267759,101334,253335,100934,238308,100566,222680,100228,206450,99921,189618,99645,172184,99399,154148,99184,135510,99000,116270,98847,96428,98724,75984,98632,54938,98570,33290,98536,-310,98570,-33764,98632,-55325,98724,-76292,98847,-96665,99000,-116444,99184,-135629,99399,-154220,99645,-172217,99921,-189621,100228,-206430,100566,-222646,100934,-238268,101334,-253295,101763,-267729,102466,-288267,103229,-307168,103764,-318736,104321,-329477,104900,-339393,105500,-348482,106121,-356744,106764,-364181,107429,-370791,108115,-376575,108822,-381533,109551,-385664,110302,-388969,111074,-391448,111867,-393101,113098,-394030,114327,-393101,115119,-391448,115889,-388969,116638,-385664,117365,-381533,118070,-376575,118754,-370791,119416,-364181,120057,-356744,120676,-348482,121273,-339393,121848,-329477,122402,-318736,122934,-307168,123692,-288267,124390,-267729,124818,-253295,125215,-238268,125582,-222646,125918,-206430,126224,-189621,126499,-172217,126743,-154220,126957,-135629,127140,-116444,127293,-96665,127415,-76292,127507,-55325,127568,-33764,127602,-310,127568,33290,127507,54938,127415,75984,127293,96428,127140,116270,126957,135510,126743,154148,126499,172184,126224,189618,125918,206450,125582,222680,125215,238308,124818,253335,124390,267759,123692,288267,122934,307205,122402,318795,121848,329558,121273,339493,120676,348599,120057,356878,119416,364329,118754,370952,118070,376748,117365,381715,116638,385854,115889,389166,115119,391650,114327,393305]],[[165205,-29229,165941,-35707,166428,-41285,166912,-47869,167392,-55461,167869,-64059,168343,-73664,168813,-84277,169281,-95907,169748,-108617,170685,-137311,171624,-170368,172331,-198025,179037,-481202,172432,-481202,166635,-233939,165793,-199904,165238,-179763,164688,-161663,164142,-145602,163600,-131581,163064,-119600,162531,-109659,162267,-105453,161421,-94713,160797,-88787,160126,-83848,159406,-79898,158638,-76935,157822,-74959,156508,-73848,149815,-73848,149815,-481202,143677,-481202,143677,482648,158022,482581,159875,480959,160755,479337,162423,474471,163210,471227,164693,463118,165388,458252,166052,452846,166686,446899,167288,440412,167860,433383,168401,425815,168911,417705,169390,409067,169839,399892,170258,390167,170648,379892,171007,369067,171336,357691,171636,345765,171905,333288,172145,320261,172354,306684,172534,292557,172684,277879,172803,262651,172893,246873,172953,230544,172987,205020,172917,171948,172792,151110,172605,131241,172356,112340,172044,94407,171670,77442,171234,61446,170993,53811,170736,46467,170182,32639,169571,19961,168903,8432,168180,-1948,167400,-11179,166564,-19261,165672,-26194],[149815,375439,149815,33361,158085,33531,159126,34893,160100,37617,161005,41704,161843,47152,162613,53962,163315,62134,163950,71669,164516,82555,165012,94730,165437,108182,165791,122913,166074,138922,166287,156210,166429,174775,166499,194619,166499,215418,166429,235242,166287,253769,166074,270998,165791,286930,165437,301564,165012,314901,164516,326940,164242,332473,163950,337676,163315,347074,162613,355131,161843,361844,161005,367215,160100,371243,159126,373928,158085,375271]],[[200431,482648,238826,482648,238826,372754,222717,372754,222717,-481202,216550,-481202,216550,372754,200431,372754]],[[244754,482648,250893,482648,250893,87482,273208,87482,273208,482648,279346,482648,279346,-481202,273208,-481202,273208,-22206,250893,-22206,250893,-481202,244754,-481202]],[[291569,482648,320266,482648,320266,372754,297707,372754,297707,87482,319322,87482,319322,-22206,297707,-22206,297707,-371514,320811,-371514,320811,-481202,291569,-481202]],[[362398,482648,369363,482648,386659,-481202,380277,-481202,376143,-233939,355686,-233939,351551,-481202,345073,-481202],[365871,354162,357534,-125491,374227,-125491]],[[414812,-29229,415549,-35707,416036,-41285,416519,-47869,417000,-55461,417477,-64059,417950,-73664,418420,-84277,418888,-95907,419355,-108617,420292,-137311,421232,-170368,421938,-198025,428645,-481202,422040,-481202,416242,-233939,415401,-199904,414846,-179763,414295,-161663,413749,-145602,413208,-131581,412671,-119600,412139,-109659,411874,-105453,411029,-94713,410405,-88787,409733,-83848,409013,-79898,408245,-76935,407429,-74959,406115,-73848,399423,-73848,399423,-481202,393284,-481202,393284,482648,407629,482581,409482,480959,410362,479337,412030,474471,412818,471227,414300,463118,414995,458252,415660,452846,416293,446899,416896,440412,417467,433383,418008,425815,418518,417705,418997,409067,419446,399892,419866,390167,420255,379892,420614,369067,420943,357691,421243,345765,421512,333288,421752,320261,421962,306684,422141,292557,422291,277879,422411,262651,422501,246873,422560,230544,422594,205020,422524,171948,422399,151110,422212,131241,421963,112340,421652,94407,421278,77442,420841,61446,420600,53811,420344,46467,419789,32639,419178,19961,418511,8432,417787,-1948,417007,-11179,416171,-19261,415279,-26194],[399423,375439,399423,33361,407692,33531,408734,34893,409707,37617,410613,41704,411450,47152,412220,53962,412923,62134,413557,71669,414123,82555,414619,94730,415044,108182,415398,122913,415682,138922,415894,156210,416036,174775,416107,194619,416107,215418,416036,235242,415894,253769,415682,270998,415398,286930,415044,301564,414619,314901,414123,326940,413849,332473,413557,337676,412923,347074,412220,355131,411450,361844,410613,367215,409707,371243,408734,373928,407692,375271]],[[425735,482648,464130,482648,464130,372754,448021,372754,448021,-481202,441854,-481202,441854,372754,425735,372754]],[[497267,451043,497267,323797,496400,332395,494702,347888,493053,361108,491453,372056,490671,376678,489899,380794,488374,387378,487248,390876,486505,392522,485770,393619,484679,394237,482881,392784,481771,390202,480733,386329,479766,381165,478871,374710,478047,366963,477295,357926,476945,352923,476615,347622,476020,336203,475509,323693,475083,310091,474743,295399,474488,279616,474317,262742,474232,244777,474222,235385,474285,212475,474398,198429,474568,185363,474794,173279,475077,162176,475416,152054,475812,142913,476270,134706,476823,126985,477478,119652,478234,112706,479091,106147,480050,99976,481110,94192,482271,88796,487440,66480,489044,58191,490536,48586,491581,40517,492243,34727,493482,22159,494059,15381,495129,837,496087,-15024,496731,-27784,497316,-41329,497673,-50822,498311,-70915,498848,-92487,499282,-115538,499461,-127617,499741,-152885,499920,-179630,499997,-207854,499961,-240843,499892,-257314,499788,-273253,499650,-288662,499477,-303540,499270,-317887,499027,-331703,498751,-344988,498440,-357742,498094,-369965,497713,-381657,497299,-392818,496849,-403448,496365,-413547,495574,-427701,494710,-440622,494093,-448529,493444,-455872,492763,-462650,492050,-468863,491305,-474512,490527,-479595,489717,-484114,488001,-491457,486156,-496540,484182,-499365,483146,-499929,481805,-499758,480143,-497821,478428,-493948,476662,-488138,475759,-484507,474847,-480402,473000,-470796,471120,-459332,469208,-446008,468239,-438649,468239,-304379,469635,-320271,470559,-330019,472395,-347480,473306,-355194,475115,-368589,476906,-379166,478681,-386906,479562,-389720,480440,-391831,481313,-393239,482183,-393942,483264,-393859,484502,-392491,485666,-389754,486755,-385648,487769,-380174,488708,-373331,489573,-365120,490363,-355541,491076,-344592,491553,-335575,491844,-329199,492358,-315570,492581,-308318,492961,-292936,493117,-284807,493363,-267674,493489,-254056,493578,-234878,493581,-216114,493517,-199362,493389,-183573,493197,-168745,492940,-154879,492619,-141975,492234,-130033,491785,-119052,491270,-108992,490675,-99599,489998,-90833,489238,-82693,488397,-75179,487473,-68291,486468,-62030,485380,-56394,480216,-34574,478618,-26312,477138,-17016,475777,-6688,474534,4674,473680,13872,472645,27041,472172,34013,471314,48731,470930,56492,470236,73123,469924,82007,469374,100913,468919,121336,468560,143275,468416,154814,468201,179030,468129,191706,468066,211432,468054,225057,468091,248554,468158,263689,468257,278399,468390,292684,468555,306545,468754,319982,468986,332994,469251,345582,469549,357745,469881,369484,470245,380799,470643,391689,471074,402154,471537,412196,472295,426461,473119,439604,473699,447647,474304,455116,474934,462010,475590,468330,476270,474075,476975,479245,477705,483842,479240,491310,480876,496481,482611,499354,483978,500000,484780,499806,486394,498257,488021,495159,489661,490511,490486,487606,491318,484369,492995,476751,494690,467611]]],
];
/* Fixed architectural lettering. DejaVu Sans.
Fonts are (c) Bitstream (see below). DejaVu changes are in public domain.
Glyphs imported from Arev fonts are (c) Tavmjong Bah (see below)

Bitstream Vera Fonts Copyright
------------------------------

Copyright (c) 2003 by Bitstream, Inc. All Rights Reserved. Bitstream Vera is
a trademark of Bitstream, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of the fonts accompanying this license ("Fonts") and associated
documentation files (the "Font Software"), to reproduce and distribute the
Font Software, including without limitation the rights to use, copy, merge,
publish, distribute, and/or sell copies of the Font Software, and to permit
persons to whom the Font Software is furnished to do so, subject to the
following conditions:

The above copyright and trademark notices and this permission notice shall
be included in all copies of one or more of the Font Software typefaces.

The Font Software may be modified, altered, or added to, and in particular
the designs of glyphs or characters in the Fonts may be modified and
additional glyphs or characters may be added to the Fonts, only if the fonts
are renamed to names not containing either the words "Bitstream" or the word
"Vera".

This License becomes null and void to the extent applicable to Fonts or Font
Software that has been modified and is distributed under the "Bitstream
Vera" names.

The Font Software may be sold as part of a larger software package but no
copy of one or more of the Font Software typefaces may be sold by itself.

THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT,
TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL BITSTREAM OR THE GNOME
FOUNDATION BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING
ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF
THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE
FONT SOFTWARE.

Except as contained in this notice, the names of Gnome, the Gnome
Foundation, and Bitstream Inc., shall not be used in advertising or
otherwise to promote the sale, use or other dealings in this Font Software
without prior written authorization from the Gnome Foundation or Bitstream
Inc., respectively. For further information, contact: fonts at gnome dot
org. 

Arev Fonts Copyright
------------------------------

Copyright (c) 2006 by Tavmjong Bah. All Rights Reserved.

Permission is hereby granted, free of charge, to any person obtaining
a copy of the fonts accompanying this license ("Fonts") and
associated documentation files (the "Font Software"), to reproduce
and distribute the modifications to the Bitstream Vera Font Software,
including without limitation the rights to use, copy, merge, publish,
distribute, and/or sell copies of the Font Software, and to permit
persons to whom the Font Software is furnished to do so, subject to
the following conditions:

The above copyright and trademark notices and this permission notice
shall be included in all copies of one or more of the Font Software
typefaces.

The Font Software may be modified, altered, or added to, and in
particular the designs of glyphs or characters in the Fonts may be
modified and additional glyphs or characters may be added to the
Fonts, only if the fonts are renamed to names not containing either
the words "Tavmjong Bah" or the word "Arev".

This License becomes null and void to the extent applicable to Fonts
or Font Software that has been modified and is distributed under the 
"Tavmjong Bah Arev" names.

The Font Software may be sold as part of a larger software package but
no copy of one or more of the Font Software typefaces may be sold by
itself.

THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL
TAVMJONG BAH BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.

Except as contained in this notice, the name of Tavmjong Bah shall not
be used in advertising or otherwise to promote the sale, use or other
dealings in this Font Software without prior written authorization
from Tavmjong Bah. For further information, contact: tavmjong @ free
. fr.

$Id: LICENSE 2133 2007-11-28 02:46:28Z lechimp $

*/
