// Probe actual first-person eye clearance along four approaches from every
// indoor viewpoint, or eight directions outdoors with OUTDOOR=1. Measure distances to the model, not to the rectangles
// already used by the controller. No camera or geometry changes are saved.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const p=await b.newPage({viewport:{width:1440,height:830}});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'hd.html?walk=1&lang=en#sac-lobby');
 await p.waitForFunction(()=>window.ready,null,{timeout:170000});
 const report=await p.evaluate(outdoors=>{
   const {step,go,items,shot,walk}=D.journey;
   const targets=items.filter(v=>outdoors?!v.indoor:v.indoor);
   const field={root:scene,local:(x,z)=>[x,z]},starts=[];
   const paths=outdoors?8:4;
   const zones=new Map(),results=[];
   const round=n=>Math.round(1000*n)/1000;
   let count=0;
   for(const dest of targets){
     go(dest.i);if(outdoors&&!shot().walk)walk();
     const start=shot().anchor;
     if(!start||!outdoors&&start.id!==dest.zone)throw Error('Could not walk from '+dest.id);
     const height=camera.position.y-start.floor;
     const dir=camera.getWorldDirection(V());dir.y=0;dir.normalize();
     const room=outdoors?field:D.rooms.registry.get(start.id);
     if(outdoors)starts.push(camera.position.clone());
     if(!zones.has(room))zones.set(room,[]);
     for(let i=0;i<paths;i++){
       const a=dir.clone().applyAxisAngle(V(0,1,0),Math.PI*2*i/paths);
       let q=start;
       for(let j=0;j<=(outdoors?32:16);j++){
         if(outdoors?q.id:q.id!==dest.zone)break;
         const position=V(q.x,q.floor+height,q.z);
         const [u,v]=room.local(q.x,q.z);
         zones.get(room).push({slug:dest.id,i,j,u:round(u),v:round(v),floor:round(q.floor),eye:round(position.y),position,d:.36,obj:''});
         count++;
         const next=step.move(q,a.x*.24,a.z*.24);
         if(Math.hypot(next.x-q.x,next.z-q.z)<.001)break;
         q=next
       }
     }
   }
   scene.updateMatrixWorld(true);
   const half=.36;
   for(const [room,points] of zones){
     const area=new T.Box3(),grid=new Map(),key=(x,z)=>x*8192+z;
     const xz=n=>Math.floor(n);
     let low=Infinity,high=-Infinity;
     for(const q of points){
       area.expandByPoint(q.position);const {x,y,z}=q.position;low=Math.min(low,y);high=Math.max(high,y);
       for(let i=xz(x-half);i<=xz(x+half);i++)for(let j=xz(z-half);j<=xz(z+half);j++){
         const h=key(i,j);if(!grid.has(h))grid.set(h,[]);
         grid.get(h).push(q)
       }
     }
     area.expandByScalar(half);
     const tri=new T.Triangle(),closest=V(),bounds=new T.Box3(),imat=new T.Matrix4();
     const slice=(obj,g,m)=>{
       if(!g.boundingBox)g.computeBoundingBox();
       bounds.copy(g.boundingBox).applyMatrix4(m);
       if(!bounds.intersectsBox(area))return;
       const p=g.attributes.position,idx=g.index?.array;
       const n=idx?idx.length:p.count;
       for(let j=0;j<n;j+=3){
         const {a,b,c}=tri;
         a.fromBufferAttribute(p,idx?idx[j]:j).applyMatrix4(m);
         b.fromBufferAttribute(p,idx?idx[j+1]:j+1).applyMatrix4(m);
         c.fromBufferAttribute(p,idx?idx[j+2]:j+2).applyMatrix4(m);
         const y0=Math.min(a.y,b.y,c.y),y1=Math.max(a.y,b.y,c.y);
         if(y1<low-half||y0>high+half)continue;
         const x0=xz(Math.min(a.x,b.x,c.x)),x1=xz(Math.max(a.x,b.x,c.x));
         const z0=xz(Math.min(a.z,b.z,c.z)),z1=xz(Math.max(a.z,b.z,c.z));
         for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
           const qs=grid.get(key(x,z));if(!qs)continue;
           for(const q of qs){
             if(q.position.y+q.d<y0||q.position.y-q.d>y1)continue;
             const d=tri.closestPointToPoint(q.position,closest).distanceTo(q.position);
             if(d<q.d){
               q.d=d;q.obj=obj.name||obj.material.name||obj.parent.name;
               const [u,v]=room.local(closest.x,closest.z);q.hit=[round(u),round(v),round(closest.y)]
             }
           }
         }
       }
     };
     // A distant tree has a different mesh, with broad leaf cards. Walk
     // the near pool from the actual entry points before probing those.
     const sampled=new Set();
     const inspect=(o,close=false)=>{
       const tree=o.name.startsWith('Campus trees • ');
       if(tree!==close||tree&&!o.name.includes('/ near /'))return;
       // Floor darkening is a projected alpha texture, not a solid. The
       // renderer also hides it within 21 cm of the camera's elevation.
       if(o===sky||o.name.endsWith(' ambient contact')&&o.material?.transparent)return;
       if(!o.isMesh||!o.visible||o.isSkinnedMesh||!o.geometry.attributes.position||o.material?.opacity<.55)return;
       if(o.isInstancedMesh){
         if(o.count>(outdoors?40000:1000))return;
         for(let n=0;n<o.count;n++){
           o.getMatrixAt(n,imat);imat.premultiply(o.matrixWorld);
           if(tree){
             const e=imat.elements,k=o.id+'/'+e[12]+'/'+e[14];
             if(sampled.has(k))continue;
             sampled.add(k)
           }
           slice(o,o.geometry,imat)
         }
       }else slice(o,o.geometry,o.matrixWorld)
     };
     room.root.traverse(o=>inspect(o));
     if(outdoors)for(const eye of starts){
       camera.position.copy(eye);camera.fov=72;camera.updateProjectionMatrix();
       for(const side of [0,Math.PI]){
         camera.rotation.set(0,side,0);branches.update(6.3);
         branches.woods.traverse(o=>inspect(o,true))
       }
     }
     for(const q of points){
       delete q.position;q.d=round(q.d);results.push(q)
     }
   }
   // Tree poses are deformed by the vertex shader, including the leaf
   // centres and their wind response. For every close tree sample render
   // six depth views around the eye with the actual scene and materials.
   // Retain the unposed measurements as well as the visible depth.
   const check=results.filter(q=>outdoors&&q.obj.startsWith('Campus trees • ')&&q.d<.265);
   if(check.length){
     const n=96,near=.0015,far=.36;
     const make=()=>new T.WebGLRenderTarget(n,n);
     const stage=make(),packed=make();stage.depthTexture=new T.DepthTexture(n,n,T.UnsignedIntType);
     const fx=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
     const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
       depthTest:false,depthWrite:false,uniforms:{z:{value:stage.depthTexture},nf:{value:new T.Vector2(near,far)}},
       vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
       fragmentShader:`uniform sampler2D z;uniform vec2 nf;varying vec2 u;
         void main(){
           float d=texture2D(z,u).x;
           float distanceToEye=nf.x*nf.y/(nf.y-d*(nf.y-nf.x))*length(vec3(2.*u-1.,1.));
           gl_FragColor=vec4(clamp(distanceToEye/nf.y,0.,1.),0.,0.,1.);
         }`
     }));
     fx.add(pass);const pixels=new Uint8Array(4*n*n);
     Object.assign(camera,{zoom:1,aspect:1,near,far,fov:90});camera.updateProjectionMatrix();
     for(const q of check){
       q.rest=q.d;
       let best=255;
       camera.position.set(q.u,q.eye,q.v);
       for(const t of [0,6.3,11.2])for(const [yaw,pitch] of [[0,0],[1,0],[2,0],[3,0],[0,1],[0,-1]]){
         camera.rotation.set(pitch*Math.PI/2,yaw*Math.PI/2,0,'YXZ');
         camera.updateMatrixWorld();branches.update(t);
         renderer.setRenderTarget(stage);renderer.render(scene,camera);
         renderer.setRenderTarget(packed);renderer.render(fx,flat);
         renderer.readRenderTargetPixels(packed,0,0,n,n,pixels);
         for(let i=0;i<pixels.length;i+=4)best=Math.min(best,pixels[i])
       }
       q.d=round(far*best/255)
     }
     renderer.setRenderTarget(null);stage.dispose();packed.dispose();pass.material.dispose();pass.geometry.dispose();
     if(renderer.getContext().isContextLost())throw Error('No depth readback')
   }
   const worst=results.sort((a,b)=>a.d-b.d).filter((v,i,a)=>a.findIndex(r=>r.i===v.i&&r.slug===v.slug)===i);
   return {count,probes:check.length,rooms:zones.size,views:targets.length,worst,results}
 },!!process.env.OUTDOOR);
 fs.writeFileSync(path.join(out,'clearance.json'),JSON.stringify(report,null,1));
 if(report.probes)console.log(report.probes,'positions verified with six directional depth views at three wind phases');
 const bad=report.worst.filter(v=>v.d<.15);
 console.log(report.rooms,process.env.OUTDOOR?'campus':'rooms',report.views,'viewpoints',report.count,'samples',bad.length,'close approaches');
 for(let {slug,i,d,u,v,obj} of bad)console.log(slug,i,d,u,v,obj);
 assert.deepEqual(errors,[]);
 if(process.env.VERIFY)assert.equal(bad.length,0);
 await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
