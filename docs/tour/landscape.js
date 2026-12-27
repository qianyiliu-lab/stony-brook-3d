// HD-only edge dressing in campus metres. The survey remains authoritative.
// Reuse the same close paving mask and piecewise-linear height field as the
// renderer. No height edits, borrowed photos or extra requests are involved.
function enrichLandscape(T,D,scene){
  if(!D.groundAt||!D.siteSurvey||scene.getObjectByName('October • understory'))return;
  const {sin,cos,abs,hypot,PI,exp,min,max}=Math,TAU=PI*2;
  const layer=new T.Group();layer.name='October • understory';scene.add(layer);
  const stream=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const random=stream(820152),clock={value:0},ground=D.groundAt;
  // Probe only the already-decoded uniform; avoid another 4096² image.
  // The green plan extends south of the denser StallerTurf survey coverage.
  const L=70,R=155,N=-19,S=31,scale=8,w=(R-L)*scale,h=(S-N)*scale;
  let data;
  try{
    const p={uniforms:{},vertexShader:'',fragmentShader:''};
    D.earth.onBeforeCompile(p);
    const img=p.uniforms.paving?.value?.image;
    if(img){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(img,(L+132)*img.width/512,(N+242)*img.height/512,
                    (R-L)*img.width/512,(S-N)*img.height/512,0,0,w,h);
      data=ctx.getImageData(0,0,w,h).data
    }
  }catch(_){/* A custom ground shader need not supply the campus atlas. */}
  // Rasterize the actual surveyed paths once rather than estimating their
  // width from a centreline. A six-centimetre buffer protects curb edges.
  const shore=(()=>{
    const seats=D.shoreSeats||[];
    const walk=scene.getObjectByName('Roth • asphalt footpath')?.geometry;
    if(!seats.length||!walk)return ()=>false;
    const x0=-126,z0=319,res=11,W=88*res,H=92*res;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;
    const c=cv.getContext('2d',{willReadFrequently:true});
    c.scale(res,res);c.translate(-x0,-z0);c.lineWidth=.16;
    c.fillStyle=c.strokeStyle='#fff';
    for(const s of seats){
      const [fx,fz]=s.facing;
      c.beginPath();c.arc(s.x+fx*2.37,s.z+fz*2.37,8.75,0,TAU);c.fill()
    }
    c.fillStyle=c.strokeStyle='#000';c.lineJoin='round';
    function clearPolygon(path){
      c.beginPath();for(const [x,z] of path)c.lineTo(x,z);
      c.closePath();c.fill();c.stroke()
    }
    clearPolygon(D.water[2]);
    // Include building envelopes behind the red reading bench.
    for(const b of D.b){
      if(Math.abs(b.x+84)<120&&Math.abs(b.z-364)<120)clearPolygon(b.p)
    }
    const a=walk.attributes.position,k=walk.index?.array;
    for(let i=0;i<(k?.length||a.count);i+=3){
      const x=k?k[i]:i;
      if(a.getZ(x)<z0-1)continue;
      c.beginPath();
      for(let j=i;j<i+3;j++){
        const m=k?k[j]:j;
        c.lineTo(a.getX(m),a.getZ(m))
      }
      c.closePath();c.fill();c.stroke()
    }
    for(const [x,z,h,w] of D.measuredGrove||[]){
      if(x<x0-2||x>x0+90||z<z0-2||z>z0+94)continue;
      c.beginPath();c.arc(x,z,Math.max(.31,Math.min(1.35,.098*w)),0,TAU);c.fill()
    }
    const rgba=c.getImageData(0,0,W,H).data,bits=new Uint8Array(W*H);
    // The low-contrast secondary paths are painted into the base map.
    // Match the grass/paver hue test in the material so no blades poke through.
    c.setTransform(1,0,0,1,0,0);
    const plan=D.earth.map.image,q=plan.width/(2*D.R);
    c.drawImage(plan,(x0+D.R)*q,(z0+D.R)*q,W*q/res,H*q/res,0,0,W,H);
    const map=c.getImageData(0,0,W,H).data;
    for(let i=0;i<bits.length;i++){
      const k=i*4;bits[i]=rgba[k]>214&&map[k+1]-map[k]>3&&map[k+2]<.846*map[k+1]
    }
    return (x,z)=>{
      const i=Math.floor((x-x0)*res),j=Math.floor((z-z0)*res);
      return i>=0&&i<W&&j>=0&&j<H&&!!bits[i+W*j]
    }
  })();
  const waterside=(x,z)=>x>=-126&&x< -38&&z>=319&&z<411;
  const grassAt=(x,z)=>{
    if(waterside(x,z))return shore(x,z);
    if(!data||x<L||z<N||x>=R||z>=S)return false;
    const i=4*(((x-L)*scale|0)+w*((z-N)*scale|0)),g=data[i+1];
    return g>data[i]+5&&g>data[i+2]+21&&g>53
  };
  const bare=(x,z)=>{
    if(waterside(x,z))return true;
    const [u,v]=D.toLawn(x,z);
    if(v<30.26||D.forecourtY(u,v)!=null)return false; // last surveyed pour ends at 30.063 m
    const [a,b,,r]=D.siteSurvey.a;
    if(hypot(x-a,z-b)<r+.16)return false;
    const [q,d]=D.toBrook(x,z);
    if(q>17.48&&abs(d)<5.75)return false;
    return true
  };

  // Five curved blades and two dry filaments share one instanced draw. The
  // roots stay fixed while the free ends move; the far transition is smooth.
  const tufts=(()=>{
    if(!data)return;
    const rng=stream(607938),pos=[],norm=[],tint=[],uv=[],ix=[];
    for(let i=0;i<7;i++){
      const a=i*2.39996+rng()*.55,x=cos(a),z=sin(a),r=.013+rng()*.046;
      const len=.032+rng()*.047,lean=.012+.022*rng(),width=.0016+rng()*.0014;
      const col=new T.Color([0x6d7b3d,0x819344,0x8c904d,0x536837,0x96994f,0x748140,0x83924e][i]);
      const base=pos.length/3;
      for(const t of i<5?[0,.59,1]:[0,1]){
        const b=r+lean*t*t,n=a+.45*t;
        for(const side of t===1?[0]:[-1,1]){
          const d=side*width*(1-.5*t);
          pos.push(x*b-d*sin(n),len*t,z*b+d*cos(n));
          norm.push(.53*cos(n),.848,.53*sin(n));
          const f=.38+1.04*t;
          tint.push(col.r*f,col.g*f,col.b*f);
          uv.push(side,t)
        }
      }
      const tri=i<5?[0,1,2,2,1,3,2,3,4]:[0,1,2];
      for(const k of tri)ix.push(base+k)
    }
    const geo=new T.BufferGeometry();
    for(const [name,a,n] of [['position',pos,3],['normal',norm,3],['color',tint,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(a,n));
    geo.setIndex(ix);
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93});
    mat.name='Meadow • late-season verge';mat.customProgramCacheKey=()=> 'SBU verge 1';
    mat.onBeforeCompile=s=>{
      s.uniforms.sbuVergeClock=clock;
      // Thin culms transmit sunlight; keep the root-to-tip gradient on
      // both faces instead of shading half the blades almost black.
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nif(!gl_FrontFacing)normal=-normal;');
      s.vertexShader='uniform float sbuVergeClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 sbuPlant=instanceMatrix[3].xyz;
        float sbuTip=uv.y*uv.y;
        float sbuBreeze=sin(dot(sbuPlant.xz,vec2(.71,.47))+sbuVergeClock*1.42);
        transformed.x+=.009*sbuTip*sbuBreeze;
        transformed*=1.-smoothstep(5.0,8.5,distance(sbuPlant,cameraPosition));
      `)
    };
    const stride=3,perCell=421;
    const mesh=new T.InstancedMesh(geo,mat,49*perCell);
    mesh.name=mat.name;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);layer.add(mesh);
    let prevX,prevZ;
    const bounds=new T.Box3(),sphere=new T.Sphere(),tiles=new Map();
    const frustum=new T.Frustum(),m=new T.Matrix4();
    mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    function patch(i,j){
      const rng=stream((Math.imul(452627,i)^Math.imul(113983,j))>>>0);
      const a=new Float32Array(perCell*16),c=new Float32Array(perCell*3);
      const extent=new T.Box3(),v=new T.Vector3();let n=0;
      const shoreTile=waterside(i*stride+1,j*stride+1);
      for(let k=0;k<(shoreTile?perCell:236);k++){
        const x=stride*(i+rng()),z=stride*(j+rng());
        if(!grassAt(x,z)||!bare(x,z))continue;
        const y=ground(x,z);
        if(abs(ground(x+.083,z)-y)+abs(ground(x,z+.083)-y)>.042)continue;
        const edge=!grassAt(x+.268,z)||!grassAt(x-.268,z)||!grassAt(x,z+.268)||!grassAt(x,z-.268);
        const mown=.95+.1*sin(1.81*x+.15*z),vigor=.82+.19*sin(.533*x+z)*cos(z*2.36-x*.38)+rng()*.37;
        if(shoreTile&&y<D.siteSurvey.pond+.052)continue;
        const worn=shoreTile&&D.shoreSeatNear(x,z,.04);
        const ht=vigor*mown*(.76+rng()*.62)*(edge?1.21:1)*(worn?.47:shoreTile?1.04:1);
        const yaw=TAU*rng(),co=1.18*cos(yaw),si=1.18*sin(yaw);
        const l=n*16,q=n*3;
        // Column-major affine matrix, with only yaw and vertical growth.
        a[l]=co;a[l+2]=-si;a[l+5]=ht;a[l+8]=si;a[l+10]=co;
        a[l+12]=x;a[l+13]=y-.004;a[l+14]=z;a[l+15]=1;
        extent.expandByPoint(v.set(x,y,z));
        c[q]=vigor*(rng()<(edge?.17:.044)?1.87:.87);c[q+1]=vigor*.91;c[q+2]=vigor*.81;
        if(shoreTile){
          const gain=worn?.69:1.01+.153*sin(x*2.76+z*.72)*cos(z*2.67-x);
          c[q]*=gain;c[q+1]*=gain;c[q+2]*=gain
        }
        n++
      }
      return {n,extent,matrices:a.subarray(0,n*16),colors:c.subarray(0,n*3)}
    }
    let stamp=0;
    return camera=>{
      const p=camera.position;
      mesh.visible=false;
      const byPond=p.x<-29&&p.x> -136&&p.z>310&&p.z<421;
      if(abs(p.y)>10||!byPond&&(p.x<L-10||p.x>R+10||p.z<N-10||p.z>S+10))return;
      const a=Math.floor(p.x/stride),b=Math.floor(p.z/stride);
      if(a!==prevX||b!==prevZ){
        prevX=a;prevZ=b;stamp++;
        let count=0;bounds.makeEmpty();
        for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
          if(!byPond&&((i+1)*stride<L||(j+1)*stride<N||i*stride>R||j*stride>S))continue;
          if((i-a)**2+(j-b)**2>14)continue;
          const key=i*1000+j;
          if(!tiles.has(key))tiles.set(key,patch(i,j));
          const row=tiles.get(key);row.last=stamp;
          if(!row.n)continue;
          mesh.instanceMatrix.array.set(row.matrices,16*count);mesh.instanceColor.array.set(row.colors,3*count);
          count+=row.n;bounds.union(row.extent)
        }
        for(const [id,row] of tiles)if(row.last<stamp-2)tiles.delete(id);
        mesh.count=count;
        if(count){
          mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
          bounds.getBoundingSphere(sphere);sphere.radius+=.3
        }
      }
      if(mesh.count){
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        mesh.visible=frustum.intersectsSphere(sphere)
      }
    }
  })();

  // Surface-following, folded red maple and oak leaves. Each half has its
  // own midrib vertices and rolled edge. A feathered, depth-tested footprint
  // accounts for short-range occlusion below the resolution of the sun map.
  const bank=[],points=[],indices=[],colors=[],shade=[],shadeIx=[],shadeColors=[];
  const palette=[0x8b3f1c,0xb95d26,0xc4832e,0x9c311e,0x844022,0x96401d,0xd49d3d,0x735039,0xb85421];
  const maple=[[-.45,.06],[-.54,.36],[-.36,.32],[-.244,.57],[-.104,.37],[.051,.69],[.139,.52],[.391,.567],[.28,.231],[.615,.27],[.57,.154],[1,0]];
  const oak=[[-.61,.068],[-.455,.297],[-.24,.18],[-.115,.402],[.04,.274],[.185,.438],[.33,.292],[.526,.337],[.59,.17],[.809,.19],[.925,.115],[1,0]];
  const axis=.157;
  function leaf(x,y,z,size,a,gx=0,gz=0){
    const s=sin(a),c=cos(a),blade=random()<.59?maple:oak;
    const tint=new T.Color(palette[Math.floor(random()*palette.length)]).multiplyScalar(.75+.32*random());
    const curl=.12+.34*random(),k=.82+.36*random();
    const foot=(u,v,bend)=>{
      const X=size*(u*c-v*s),Z=size*(u*s+v*c);
      return [x+X,y+X*gx+Z*gz+bend,z+Z]
    };
    for(const side of [-1,1]){
      const base=points.length/3,brightness=.83+.32*random();
      for(let j=0;j<blade.length;j++){
        const [u,b]=blade[j],v=b*k*side*(.91+.173*random());
        const folded=size*curl*(.504*v*v+.273*u*u+.097*abs(v)*cos(u*10.6));
        const mid=.0026+size*.076*u*u;
        points.push(...foot(u,0,mid),...foot(u,v,mid+folded));
        const g=brightness*(.762+.39*random());
        colors.push(tint.r*1.25,tint.g*1.19,tint.b*.98,tint.r*g,tint.g*g,tint.b*g);
        if(j){
          const i=base+j*2;
          if(side>0){indices.push(i-2,i-1,i);if(j<blade.length-1)indices.push(i,i-1,i+1)}
          else{indices.push(i-2,i,i-1);if(j<blade.length-1)indices.push(i,i+1,i-1)}
        }
      }
    }
    const i=points.length/3;
    for(const [u,v] of [[-.43,.022],[-.43,-.022],[-.89,-.01],[-.89,.014]]){
       points.push(...foot(u,v,.005));colors.push(.18,.077,.024)
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
    const id=shade.length/3;
    shade.push(...foot(.13,0,.0013));shadeColors.push(.014,.007,.002,.66);
    for(let i=0;i<8;i++){
      const theta=TAU*i/8;
      shade.push(...foot(.13+1.12*cos(theta),.798*k*sin(theta),.0013));
      shadeColors.push(.015,.008,.004,0);
      shadeIx.push(id,id+1+(i+1)%8,id+1+i)
    }
  }
  const leafMat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.854});
  leafMat.name='Verge • fallen oak and maple';
  const shadeMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  shadeMat.name='Verge • soft leaf contact';
  function flush(title){
    if(!points.length&&!shade.length)return;
    const group=new T.Group();group.name=title;layer.add(group);
    for(const [pos,color,ix,mat,n] of [[points,colors,indices,leafMat,3],[shade,shadeColors,shadeIx,shadeMat,4]]){
      if(!pos.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(color,n));g.setIndex(ix);
      if(n===3)g.computeVertexNormals();
      g.computeBoundingSphere();
      const m=new T.Mesh(g,mat);m.name=mat.name;m.receiveShadow=n===3;
      group.add(m);pos.length=ix.length=color.length=0
    }
    bank.push([group,group.children[0].geometry.boundingSphere])
  }
  // Downwind from measured deciduous crowns. Stay clear of hardscape
  // overprints, the original fescue patches, stairs and the pond.
  for(const [x,z,h,wide,,,type] of D.measuredGrove||[]){
    if(type!=='deciduous'||x<L||x>R||z<N||z>S)continue;
    for(let j=0;j<6;j++){
      const a=TAU*random(),d=(.13+.37*random())*min(wide,h*.58);
      const X=x+cos(a)*d+1.18,Z=z+sin(a)*d+.56;
      for(let i=0,n=4+random()*7;i<n;i++){
        const u=X+(random()+random()-1)*1.6,v=Z+(random()+random()-1)*.62;
        if(!grassAt(u,v)||!bare(u,v))continue;
        const y=ground(u,v),gx=(ground(u+.08,v)-ground(u-.08,v))/.16,gz=(ground(u,v+.08)-ground(u,v-.08))/.16;
        if(abs(gx)+abs(gz)<.267)leaf(u,y+.0014,v,.039+random()*.081,.45+random()*4.56,gx,gz)
      }
    }
  }
  flush('Melville • south-facing grove');
  // Accumulations on the back lip of the surveyed flamed caps. The
  // original step top is top + 36 mm; keep clearance to both bevels.
  for(const [v,top,,lo,hi] of D.siteSurvey.steps){
    for(let j=0;j<7;j++){
      const U=lo+.91+(hi-lo-1.82)*random();
      for(let k=0,n=2+random()*5;k<n;k++){
        const u=U+.83*(2*random()-1),d=.178+random()*.343;
        const [x,z]=D.fromLawn(u,v+d);
        leaf(x,top+.036,z,.04+random()*.064,axis+(random()-.47)*4.61)
      }
    }
  }
  flush('Staller • cap edges');
  // Fall drift at the outer band of the round plaza and around the
  // promenade. Avoid the stream itself and every vertical stair break.
  const [cx,cz,base,radius]=D.siteSurvey.a;
  for(let j=0;j<37;j++){
    const a=TAU*random(),dist=radius-.87-7.25*random();
    for(let k=0,n=3+random()*6;k<n;k++){
      const t=a+.113*(random()-.5),d=dist+(random()-.5)*.756;
      const x=cx+cos(t)*d,z=cz+sin(t)*d;
      if(D.toBrook(x,z)[0]>17.58)continue;
      leaf(x,base,z,.041+random()*.066,t+random()*3.22)
    }
  }
  for(const side of [-1,1])for(let j=0;j<15;j++){
    const u=18.72+random()*26;
    for(let k=0,n=3+random()*7;k<n;k++){
      const b=u+(random()-.5)*1.46,d=side*(4.77-random()**2*1.68);
      if(D.siteSurvey.brook.some(([s])=>abs(s-b)<.153)||abs(b-19.21)<.27||abs(b-31.04)<.27||abs(b-36.4)<.27||abs(b-42.9)<.27)continue;
      const [x,z]=D.fromBrook(b,d);
      if(hypot(x-cx,z-cz)<radius+.12)continue;
      const grade=(D.brookGrade(b+.08)-D.brookGrade(b-.08))/.16;
      leaf(x,D.brookGrade(b)+.001,z,.037+random()*.067,D.brookAngle+random()*3.18,
           grade*cos(D.brookAngle),grade*sin(D.brookAngle))
    }
  }
  flush('Academic Mall • promenade');
  // Slightly wider penumbra under a real seat than under a small fallen leaf.
  // Lower the turf under the frame rather than flattening an entire patch.
  for(const s of D.shoreSeats||[]){
    const {x,z,facing:[fx,fz]}=s;
    const n=16,m=12;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n*2-1,v=j/m*2-1,r=1.33*u,t=.763*v-.031;
      const X=x+r*fz+t*fx,Z=z-r*fx+t*fz,b=shade.length/3;
      shade.push(X,ground(X,Z)+(s.id===4?.053:.0036),Z);
      const ao=.36*(1-u**4)**2*(1-v*v)**3;
      shadeColors.push(.019,.013,.009,ao);
      if(i&&j)shadeIx.push(b-n-2,b-1,b,b-n-2,b,b-n-1)
    }
    // Drifts collect in the lee of the bench and at the two ends, never
    // on the paved route. The near waterline is already dressed separately.
    for(let i=0;i<76;i++){
      const side=random()<.32?1:-1;
      const r=i<34?side*(.68+.36*(random()+random())):(random()-.5)*10;
      const t=i<34?-.64+1.17*(random()+random()-1):-.56+random()*6;
      const X=x+r*fz+t*fx,Z=z-r*fx+t*fz;
      if(!shore(X,Z))continue;
      const y=ground(X,Z);
      const dx=(ground(X+.056,Z)-ground(X-.056,Z))/.112,dz=(ground(X,Z+.056)-ground(X,Z-.056))/.112;
      if(y>D.siteSurvey.pond+.08&&abs(dx)+abs(dz)<.37)
         leaf(X,y+.007+random()*.007,Z,.032+.056*random(),.41+random()*4.52,dx,dz)
    }
    flush('Roth • October drift '+s.id)
  }
  // A few windrows follow the contours of the library lawn, where the five
  // existing blade patches already avoid the blanket and stair nosings.
  const fields=StallerTurf(D);
  for(const [u,v] of [[8.31,5.6],[21.1,1.45],[17.5,13.86],[12.5,7.4],[28.64,20.01],[18.39,-12.6],[27.75,-5.55],[13.87,-17.65]]){
     for(let i=0;i<22;i++){
       const a=u+2.68*(random()+random()-1),b=v+1.17*(random()+random()-1);
       if(!fields.mask(a,b))continue;
       const [x,z]=D.fromLawn(a,b),y=ground(x,z);
       if(Math.abs(y-D.outdoorY(x,z))>.04||y>-.48)continue;
       const gx=(ground(x+.08,z)-ground(x-.08,z))/.16,gz=(ground(x,z+.08)-ground(x,z-.08))/.16;
       if(abs(gx)+abs(gz)<.19)leaf(x,y+.011+.011*random(),z,.048+.064*random(),1.53+random()*3.78,gx,gz)
     }
  }
  flush('Staller • leaf litter');
  return function(camera,t){
    const p=camera.position;
    layer.visible=p.y<48&&((p.x>20&&p.x<224&&p.z> -140&&p.z<100)||(p.x> -162&&p.x< -14&&p.z>282&&p.z<444));
    if(!layer.visible)return;
    clock.value=t;
    if(tufts)tufts(camera);
    for(const [group,sphere] of bank)group.visible=sphere.distanceToPoint(p)<38
  }
}
