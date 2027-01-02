/* Follow cameras are available immediately. Meshes, wakes, reflection and
 * morph buffers belong to the pond and are released when leaving Roth. */
phoneHD.pond=async function(){
 'use strict';
 const hd=phoneHD,recipe=mobileCatalogue.birds;
 await hd.load(recipe.route);
 const paths=swimmerPaths(),standIn={entries:[4,5,6,9,10].map(i=>paths.entries[i])};
 let discard,ready=false,loading=null,stop=0,lastSeen=0;
 const shape=new T.Shape(D.water[2].map(([x,z])=>new T.Vector2(x,-z)));
 const base=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0x446a6b,roughness:.42,side:T.DoubleSide}));
 base.rotation.x=-Math.PI/2;base.position.y=D.siteSurvey.pond;land.add(base);
 base.name='Roth • far shore';
 D.pond=new T.Group();
 function reset(){D.flock=paths;D.geese=standIn;D.roth={};D.mirror=null;geese=null;base.visible=true;ready=false}
 reset();
 function release(){
    if(!ready)return;
    D.mirror.release();
    const materials=new Set(),geos=new Set(),images=new Set();
    for(const root of [D.roth.surface,D.flock.school]){
       root.removeFromParent();
       root.traverse(o=>{
          if(o.geometry)geos.add(o.geometry);
          for(const mat of [o.material,o.customDepthMaterial])if(mat)materials.add(mat)
       })
    }
    for(const g of geos)g.dispose();
    for(const m of materials){
       for(const t of Object.values(m))if(t?.isTexture)images.add(t);
       m.dispose()
    }
    for(const t of images)t.dispose();
    D.roth.field.texture.dispose();reset();window.billAnchor=null;discard?.();discard=null;hd.stats.pond=false
 }
 async function fill(){
    if(ready||performance.now()<stop)return;
    if(loading)return loading;
    loading=(async()=>{
       const [{data,view,release:free}]=await Promise.all([hd.unpack(recipe.info),window.phoneBirds||hd.load(recipe.script)]);
       discard=free;
       for(const obj of data.models){
          obj.geo=obj.geo.map(([offset,n],i)=>view(i===3?Uint32Array:Float32Array,offset,n));
          obj.bump=hd.asset(obj.bump)
       }
       for(const w of data.wing)for(const [k,[start,n]]of Object.entries(w))w[k]=view(k==='i'?Uint16Array:Float32Array,start,n);
       const api=phoneBirds({WILDFOWL:data.models,FOLDED_WINGS:data.wing,PLUMAGE:data.coat.map(hd.asset),BARBS:hd.asset(data.barbs)});
       window.billAnchor=api.billAnchor;
       const flock=await api.createFlock(T,civic,D);
       D.flock=flock;D.geese=null;
       D.mirror=api.makeWaterMirror(T,scene,renderer);
       D.roth=api.buildRoth(T,land,D,flock,D.mirror);
       geese=campusGeese(T,D,scene);
       filterPond(D);ready=true;hd.stats.pond=true;base.visible=false
    })().catch(e=>{
       console.warn('Roth detail delayed',e.message,e.stack);hd.stats.errors++;
       if(D.flock!==paths)D.flock.school?.removeFromParent();
       reset();stop=performance.now()+15000
    }).finally(()=>{loading=null});
    return loading
 }
 const close=p=>Math.hypot(p.x+73,Math.max(0,Math.abs(p.z-364)-52),p.y-D.siteSurvey.pond);
 hd.onArrival=async()=>{if(close(camera.position)<119)await fill()};
 hd.water=(cam,t,n)=>{
    const d=close(cam.position);
    if(d<114){lastSeen=t;if(!ready&&!loading)fill()}
    if(!ready)return;
    if(d>166&&t-lastSeen>4){release();return}
    D.flock.school.visible=d<108;
    D.roth.surface.visible=d<152;
    base.visible=d>=152;
    if(d>=152)return;
    D.flock.update(t);
    geese?.(cam,t,n);
    D.roth.update(t)
 }
};
