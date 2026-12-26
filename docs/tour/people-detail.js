// Garment detail for the existing animated campus cast. Preserve the original UVs.
// A rest-space point stays on the same thread as a limb bends. The per-avatar
// mask is shared by all instances, including the two indexed LODs.
function enrichPeople(T,D,scene,people){
  if(!people?.actors?.length||people.group.userData.tailoring)return;
  const fitted=fitRestingHands(T,people);
  const roots=new Map(),masks=new Map(),materials=new Set();
  for(const P of people.actors){
    const {model:m}=P;
    if(!m?.tint||!m.g.attributes.wear)continue;
    // Alternate plain and embroidered finishes without allocating a per-actor map.
    const trimmed=(P.id*5+P.avatar*6)%9<5;
    const key=2*P.avatar+Number(trimmed);
    if(!masks.has(key)){
      const zone=new Uint8Array(m.tint.length*4);
      const xyz=m.g.attributes.position.array;
      if(!roots.has(P.avatar))roots.set(P.avatar,campusHairEdge(m));
      const edge=roots.get(P.avatar);
      const eye=m.row.joints[17],lift=eye[1],side=Math.abs(eye[0]);
      const hips=m.row.joints[0][1];
      // Sweaters, hoodies and polos have different collar heights. Avoid
      // printing over the lapels or stitching on a jacket or dress shirt.
      const knit=[0,8].includes(P.avatar), hoodie=[1,2].includes(P.avatar),polo=[4,5,11].includes(P.avatar);
      const cut=trimmed?(hoodie?255:knit?170:polo?85:0):0;
      for(let i=0;i<m.tint.length;i++){
        const part=m.tint[i],x=Math.abs(xyz[i*3]),y=xyz[i*3+1],z=xyz[i*3+2];
        zone[i*4]=part;
        if(part===1){
          zone[i*4+1]=cut;
          zone[i*4+2]=Math.round(255*Math.min(1,(lift-hips)/.84))
        }
        if(part===0&&y>lift-.12&&z>eye[2]-.046){
          const dy=y-lift;
          // Tints are anchored to the character's own eye centres.
          const cheek=Math.exp(-(((x-side-.009)/.023)**2+((dy+.028)/.021)**2));
          const nose=Math.exp(-((x/.012)**2+((dy+.033)/.013)**2));
          const socket=Math.exp(-(((x-side)/.024)**2+((dy+.003)/.013)**2));
          zone[i*4+1]=Math.round(255*Math.max(cheek,nose));
          zone[i*4+2]=Math.round(255*socket)
        }
        // Position of the collar, root and shoulder line varies by avatar.
        zone[i*4+3]=part===0?edge[i]:Math.round(255*hips/1.2)
      }
      masks.set(key,new T.BufferAttribute(zone,4))
    }
    P.mesh.traverse(o=>{
      if(!o.isSkinnedMesh||o.geometry.attributes.position!==m.g.attributes.position)return;
      o.geometry.setAttribute('tailoring',masks.get(key));
      materials.add(o.material)
    })
  }
  for(const mat of materials){
    const decorate=mat.onBeforeCompile,version=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>version+'-knit-2';
    mat.onBeforeCompile=function(s,r){
      decorate.call(this,s,r);
      s.vertexShader='attribute vec4 tailoring; varying vec4 clothPt; varying vec3 complexion;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        clothPt=vec4(position,tailoring.x);
        complexion=vec3(tailoring.yz/255.,tailoring.w*1.2/255.);
      `);
      s.fragmentShader=`
        varying vec4 clothPt;
        varying vec3 complexion;
        float textileLine(float x,float w,float dx){
          return 1.-smoothstep(max(0.,w-dx),w+dx,abs(x));
        }
        float textileWave(float phase,float freq){
          return sin(6.2831853*phase)*(1.-smoothstep(.22,.49,freq));
        }
      `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float family=floor(clothPt.w+.5);
        vec3 dress=clothPt.xyz;
        vec3 span=fwidth(dress);
        float cover=max(.00005,max(span.x,max(span.y,span.z)));
        float proximity=1.-smoothstep(.014,.045,cover);
        float hip=complexion.z;
        float h=dress.y-hip;
        float torso=abs(dress.x);

        float gain=1.;
        if(family==0.){
           // Taper small strays into the skin directly under the hairline.
           // At a distance, preserve only the soft contact darkening.
           if(hip>.47){
             float root=hip/1.2;
             float sweep=dress.x-.34*clamp(50.*dress.x,-1.,1.)*dress.z+.0033*sin(58.*dress.y+41.*dress.x)+.00091*sin(242.*dress.x+175.*dress.y)+.00035*sin(683.*dress.x+177.*dress.y);
             float tuft=textileWave(sweep*271.+.32*sin(512.*sweep),cover*372.);
             root-=.084+.034*sin(sweep*823.)+.072*sin(sweep*372.);
             float wisp=textileWave(sweep*712.+.17*tuft,cover*786.);
             float line=smoothstep(.75-.64*root,1.2,.7*wisp+.47*tuft+.3*root);
             float pigment=smoothstep(.514,.86,root+.082*line);
             diffuseColor.rgb*=mix(vec3(1.),vec3(.43,.345,.32),pigment*(.69+.31*line));
             diffuseColor.rgb*=1.-.29*line*smoothstep(.54,.81,root);
           }
           vec3 warm=vec3(1.068,.966,.957);
           diffuseColor.rgb*=mix(vec3(1.),warm,complexion.x)*mix(vec3(1.),vec3(.944,.93,.925),complexion.y);
           // Preserve the atlas pigment, soften the forehead highlight.
           roughnessFactor=max(.428,roughnessFactor*.96);
        }else if(family==1.||family==2.||family==5.||family==14.){
           float isJacket=family==1.?1.:0.;
           float isJean=family==2.?1.:0.;
           float wave=textileWave((dress.x+dress.z*.67+isJean*dress.y)*269.,cover*329.);
           float pick=textileWave(dress.y*312.,cover*312.);
           float tweed=textileWave((dress.y+.32*dress.z)*81.,cover*96.);
           gain+=(.114*wave+.077*pick+.041*tweed)*proximity;
           roughnessFactor=clamp(roughnessFactor+.017*wave+.037*pick+.041,.5,.97);
           if(isJacket>.5&&complexion.x>.1){
             float chest=complexion.y*.84;
             float dy=max(.0001,span.y*.62);
             float top=chest*.582;
             if(complexion.x>.5&&complexion.x<.82){
               float axis=h-top+.056*dress.z;
               float edging=textileLine(axis,.012,dy)+.62*textileLine(axis+.023,.002,dy)+.62*textileLine(axis-.023,.002,dy);
               vec3 accent=mix(diffuseColor.rgb,vec3(.59,.49,.38),.59);
               diffuseColor.rgb=mix(diffuseColor.rgb,accent,clamp(edging*proximity*.36,0.,.5));
             }
             // Small stitched sunrise emblem custom drawn for this tour.
             // The shoulder straps and a raised arm can occlude it normally.
             if(complexion.x>.82||complexion.x<.48){
               vec2 chestPoint=vec2(dress.x-.061,h-top);
               float pixelWidth=clamp(max(span.x,span.y)*.71,.00045,.009);
               float rad=length(chestPoint);
               float insigniaCoverage=1.-smoothstep(.028-pixelWidth,.028+pixelWidth,rad);
               float border=textileLine(rad-.024,.00175,pixelWidth);
               float arc=1.-smoothstep(.010-pixelWidth,.010+pixelWidth,length(chestPoint-vec2(-.003,.002)));
               float waves=textileLine(chestPoint.y+.008+.0025*sin(chestPoint.x*124.),.0018,pixelWidth)
                       +textileLine(chestPoint.y+.014+.002*sin(chestPoint.x*124.),.001,pixelWidth);
               vec3 trim=mix(vec3(.036,.077,.113),vec3(.77,.514,.19),arc*smoothstep(-.002,.001,chestPoint.y));
               trim=mix(trim,vec3(.767,.67,.51),saturate(max(border,waves)));
               float zone=insigniaCoverage*proximity*smoothstep(.028,.057,dress.z);
               diffuseColor.rgb=mix(diffuseColor.rgb,trim*(.91+.13*tweed),zone);
               roughnessFactor=mix(roughnessFactor,.772,zone);
             }
           }
        }else if(family==4.){
           float edge=dress.y-.029;
           float dy=max(.0001,span.y*.65);
           float sole=1.-smoothstep(-dy,dy,edge);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.472,.441),.64*sole);
           gain-=.28*textileLine(edge-.003,.0018,dy)*proximity;
           roughnessFactor=mix(roughnessFactor,.82,sole);
        }else if(family==3.||family==13.){
           float a=dress.x+.41*dress.z+.018*sin(28.*dress.y+7.*dress.x);
           float strand=textileWave((a+.0012*sin(a*178.))*239.,cover*407.)+.42*textileWave((a-.18*dress.z)*157.,cover*214.);
           float lock=textileWave((a+.009*sin(dress.z*41.))*86.,cover*137.);
           gain+=.127*strand+.085*lock;
           roughnessFactor=clamp(roughnessFactor*.996+.068*strand+.055*lock,.34,.87);
        }
        diffuseColor.rgb*=gain;
      `).replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          // Warm through-light at the skin silhouette and a grazing fibre sheen.
          float rim=1.-saturate(dot(normal,geometryViewDir));
          float fresnel=rim*rim;
          vec3 fill=reflectedLight.indirectDiffuse;
          // A broad secondary sky reflection on the cornea, tone-scaled
          // with the local incident light even inside the reading rooms.
          if(family==10.){
             vec3 ray=reflect(-geometryViewDir,normal);
             float streak=pow(saturate(dot(ray,normalize(vec3(-.265,.236,.937)))),88.);
             float lum=dot(fill,vec3(.28,.56,.16));
             reflectedLight.indirectSpecular+=min(.278,.027+.97*lum)*streak*vec3(.77,.9,1.);
          }
          reflectedLight.indirectDiffuse+=fill*(.063+.088*fresnel)*vWear.r*vec3(1.12,.939,.766);
          reflectedLight.indirectSpecular+=fill*(.37*vWear.b+.09*vWear.g)*fresnel;
      `);
    };
    mat.needsUpdate=true
  }
  people.group.userData.tailoring={fitted,contacts:addSeatContact(T,D,people),watches:fitCampusWatches(T,D,people),prototypes:new Set(people.actors.map(a=>a.avatar)).size,finishes:masks.size,materials:materials.size};
  return people.group.userData.tailoring
}
// A 36 mm analogue watch for short sleeves. Intersect the clothed character's
// bare forearm in bind pose at both edges of the strap. Only one opaque mesh
// is added per watch, attached to the highest-detail level of its owner.
function fitCampusWatches(T,D,people){
  const faces=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z),tau=2*Math.PI;
  const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.4,side:T.DoubleSide});
  enamel.name='Campus • woven band, steel bezel and dial';
  function make(model){
    const {rest,g,tint}=model,dir=rest[15].clone().sub(rest[16]).normalize();
    const centre=rest[16].clone().addScaledVector(dir,.040);
    const X=dir.clone().cross(V(1,.55,.06)).normalize(),Z=X.clone().cross(dir).normalize();
    const basis=new T.Matrix4().makeBasis(X,dir,Z).setPosition(centre);
    const local=basis.clone().invert(),points=[],a=g.attributes.position;
    for(let i=0;i<a.count;i++)if(tint[i]===0){
      const v=V().fromBufferAttribute(a,i).applyMatrix4(local);
      if(v.lengthSq()<.083*.083)points[i]=v
    }
    const I=g.index.array,sections=[[],[],[]];
    for(let i=0;i<I.length;i+=3){
      const p=points[I[i]],q=points[I[i+1]],r=points[I[i+2]];
      if(!p||!q||!r)continue;
      function edge(u,v){
        for(let s=0;s<3;s++){
          const y=.010*(s-1);
          if((u.y<=y)!==(v.y<=y))sections[s].push(u.clone().lerp(v,(y-u.y)/(v.y-u.y)))
        }
      }
      edge(p,q);edge(q,r);edge(r,p)
    }
    if(sections.some(set=>set.length<8))return null;
    // Use radial samples of the actual mesh rather than a generic wrist diameter.
    const rings=sections.map(set=>{
      const mid=new T.Box3().setFromPoints(set).getCenter(V());
      return set.map(v=>({angle:Math.atan2(v.z-mid.z,v.x-mid.x),v})).sort((a,b)=>a.angle-b.angle)
    });
    const coords=[],colors=[],tri=[];
    function vertex(v,color){
      v.applyMatrix4(basis);coords.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b)
    }
    function add(part,x,y,z,col,rot=0){
      part.rotateZ(rot);part.translate(x,y,z);
      const start=coords.length/3,p=part.attributes.position,c=new T.Color(col);
      for(let i=0;i<p.count;i++)vertex(V().fromBufferAttribute(p,i),c);
      for(const n of part.index.array)tri.push(start+n)
    }
    const step=40;
    for(let layer=0;layer<3;layer++){
      const ring=rings[layer],mid=new T.Box3().setFromPoints(sections[layer]).getCenter(V());
      for(let k=0;k<step;k++){
        const ang=k/step*tau-Math.PI;
        let i=ring.findIndex(t=>t.angle>ang);if(i<0)i=0;
        const low=ring[(i+ring.length-1)%ring.length],high=ring[i];
        const t=(ang-low.angle+tau)%tau/Math.max(1e-7,(high.angle-low.angle+tau)%tau);
        const v=low.v.clone().lerp(high.v,t);
        const outward=v.clone().sub(mid).normalize();
        vertex(v.addScaledVector(outward,.0024),new T.Color(layer===1?0x263441:0x17252b));
        if(layer>0){
          const prev=(layer-1)*step+k,next=(layer-1)*step+(k+1)%step;
          tri.push(prev,prev+step,next,next,prev+step,next+step)
        }
      }
    }
    const z=Math.max(...sections[1].map(p=>p.z)),x=new T.Box3().setFromPoints(sections[1]).getCenter(V()).x;
    const disc=(rad,h,off,col)=>add(new T.CylinderGeometry(rad,rad,h,32).rotateX(Math.PI/2),x,0,z+off,col);
    disc(.018,.008,.003,0x788891);disc(.0167,.0008,.0074,0xb7bfc3);disc(.0158,.0008,.008,0x132c40);
    const hand=(r,d,w,l,height,c)=>add(new T.BoxGeometry(w,l,.00042),x-Math.sin(r)*d,Math.cos(r)*d,z+height,c,r);
    for(let i=0;i<12;i++)hand(i*tau/12,.01344,.001,i%3?.0018:.0032,.00865,0xeee9d1);
    hand(.99,.0039,.00164,.0096,.0092,0xe4e1d6);hand(-1.18,.00545,.00117,.0134,.00968,0xf9f4eb);
    hand(-2.56,.0049,.00055,.015,.0102,0xe57d45);
    add(new T.CylinderGeometry(.0021,.0021,.0026,10).rotateZ(Math.PI/2),x+.0185,0,z+.0037,0xadbac0);
    const out=new T.BufferGeometry();out.setIndex(tri);
    out.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    out.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    out.computeVertexNormals();out.computeBoundingSphere();
    return out
  }
  let count=0;
  for(const P of people.actors){
    if(![4,5,11].includes(P.avatar)||(!D.castPreview&&P.id%4===1)||!P.transforms?.[15])continue;
    const parent=P.mesh.children.find(o=>o.isLOD)?.levels[0].object||P.mesh;
    if(!parent.isSkinnedMesh)continue;
    if(!faces.has(P.avatar))faces.set(P.avatar,make(P.model));
    const geo=faces.get(P.avatar);if(!geo)continue;
    const watch=new T.Mesh(geo,enamel);
    watch.name='Campus • fitted wristwatch';
    // The animation solver mutates each bind-to-pose matrix in place.
    watch.matrixAutoUpdate=false;watch.matrix=P.transforms[15];
    watch.receiveShadow=true;parent.add(watch);count++
  }
  return count
}
// Store the distance from actual forehead and temple vertices to the nearest
// hair roots. The unused hip channel on skin carries this field in bind pose.
function campusHairEdge(model){
  const {tint,g,row}=model,xyz=g.attributes.position.array;
  const edge=new Uint8Array(tint.length),eye=row.joints[17];
  const radius=.024,bins=Array.from({length:13},()=>[]);
  for(let i=0;i<tint.length;i++)if(tint[i]===13||tint[i]===3){
    const j=i*3,y=xyz[j+1]-eye[1];
    if(y<-.008||y>.096||xyz[j+2]<eye[2]-.066)continue;
    const k=6+Math.floor(xyz[j]/radius);
    if(k>0&&k<12)for(let b=k-1;b<=k+1;b++)bins[b].push(j)
  }
  for(let i=0;i<tint.length;i++)if(!tint[i]){
    const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
    if(Math.abs(x)>.099||y<eye[1]-.01||y>eye[1]+.098||z<eye[2]-.062)continue;
    let d=radius*radius;
    for(const k of bins[6+Math.floor(x/radius)]){
      const dy=y-xyz[k+1];if(dy*dy>=d)continue;
      const dx=x-xyz[k],dz=z-xyz[k+2];
      d=Math.min(d,dx*dx+dy*dy+dz*dz)
    }
    edge[i]=Math.round(255*(1-Math.sqrt(d)/radius))
  }
  return edge
}

// Seated readers already have animated heel contact on the lower turf.
// Add a separate, bounded contact patch on the cap, in the seat's own frame.
function addSeatContact(T,D,people){
 const pos=[],tint=[],indices=[];
 for(const actor of people.actors){
   const p=actor.path;
   if(!actor.sit||p.indoors||!Number.isFinite(p.h))continue;
   const [u,v]=D.toLawn(p.x,p.z);
   const seat=D.siteSurvey.steps.find(([z,h,,lo,hi])=>u>lo&&u<hi&&Math.abs(h+.036-p.h)<.003&&Math.abs(z+.152-v)<.035);
   if(!seat)continue;
   const n=20,k=16,offset=pos.length/3;
   for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
     const dx=(i/n-.5)*1.11,dz=seat[0]-.145+.772*j/k-v;
     const [x,z]=D.fromLawn(u+dx,v+dz);
     const r=dx*dx/.113+dz*dz/.083;
     const wide=Math.exp(-1.7*r),contact=Math.exp(-5.17*r);
     const a=(.35*wide+.42*contact)*Math.min(1,i/3,(n-i)/3,j/1.18,(k-j)/2.4);
     pos.push(x,p.h+.0012,z);tint.push(.012,.008,.009,a);
     if(i&&j){
       let h=offset+j*(n+1)+i;
       indices.push(h-n-2,h-1,h,h-n-2,h,h-n-1)
     }
   }
 }
 if(!indices.length)return 0;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(tint,4));g.setIndex(indices);
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const seats=new T.Mesh(g,mat);seats.name='Staller Steps • seated contact';people.group.add(seats);
 return indices.length/(20*16*6)
}

// Adapt the resting pose on the Staller cap to the curved denim surface.
// The pose solver recomputes its palm basis and digital joints every frame.
// Copy only these small bind parameters, keeping the same skeleton and LODs.
function fitRestingHands(T,people){
 const actor=people.actors.find(p=>p.batch.name==='Staller Steps'&&p.sit&&
   p.avatar===2&&p.restMask===3&&!p.talk&&!p.read&&!p.phone);
 if(!actor)return 0;
 const m=actor.model;
 const bases=m.bases.slice(),hands=m.hands.map(list=>list.slice());
 const bend=(q,a)=>q.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a)).multiply(q);
 for(const [side,tilt,fingers,lift]of [
   [0,.084,[.184,.037,.012,.157],.0014],
   [1,.047,[.187,.029,0,.172],.00016]
 ]){
   const q=actor.rot[side?16:10];
   bases[side]=bases[side].clone().multiply(bend(q,tilt));
   actor.lapOffsets[side]+=lift;
   for(let i=0;i<4;i++){
     const f=m.hands[side][2+i];if(!f||!fingers[i])continue;
     // Compose the extra flexion with the original finger spread.
     const spread=new T.Quaternion().setFromAxisAngle(f.adduct,f.relaxed);
     spread.multiply(bend(actor.rot[f.joint],fingers[i])).normalize();
     hands[side][i+2]={...f,adduct:new T.Vector3(spread.x,spread.y,spread.z).normalize(),
       relaxed:2*Math.acos(Math.min(1,spread.w))}
   }
 }
 actor.model={...m,bases,hands};
 people.update(0);
 // Paint only this actor's own denim colour attribute, shared across its
 // three LODs. A hand fixed to the thigh stays in the same cloth space.
 let color;
 actor.mesh.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position===m.g.attributes.position)color=o.geometry.attributes.color});
 if(!color)return 2;
 const skinned=i=>{
   const p=new T.Vector3().fromBufferAttribute(m.g.attributes.position,i),v=new T.Vector3(),q=new T.Vector3();
   for(let k=i*4;k<i*4+4&&m.weights[k];k++){
     v.addScaledVector(q.copy(p).applyMatrix4(actor.transforms[m.joints[k]]),m.weights[k]/255)
   }
   return v
 };
 const surface=Array.from(new Set(m.limbs.tri),i=>[i,skinned(i)]);
 for(const hand of m.limbs.hands){
   const samples=Array.from(hand,skinned);
   const region=new T.Box3().setFromPoints(samples).expandByScalar(.088);
   for(const [i,v] of surface){
     if(!region.containsPoint(v))continue;
     let d=.088**2;
     for(let j=0;j<samples.length;j+=3)d=Math.min(d,v.distanceToSquared(samples[j]));
     const gain=1-.37*Math.exp(-d/.00047)-.23*Math.exp(-d/.0021);
     color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain)
   }
 }
 color.needsUpdate=true;
 return 2
}
