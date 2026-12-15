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
