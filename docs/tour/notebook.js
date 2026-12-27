'use strict';
// The little volume uses the same curved leaves, hard covers and hand grips
// as the student readers. The pictures are small renders of this very scene.
function campusNotebook({T,scene,camera,people,choose,reduced,images}){
 const stories=[
   ['sit-pond','Roth Pond','罗斯池塘','A line of ripples','水面上的细线',
    'First came the ripples. Then a green head caught the sun, splitting the reflection of a red maple in two.',
    '先看到一道水纹，接着，野鸭绿色的头顶在阳光下一闪。身后的波纹把一棵红枫的倒影分成了两半。',
    'Watch the water from the west bank.','在西岸长椅上，试试观鸟。'],
   ['sit-lawn','Melville Library','图书馆草坪','Between classes','两节课之间',
    'From the path the lawn looks flat. From down here the white ledges line up like the pages of an open book.',
    '从路上经过，草坪看着很平。坐下来才发现，一道道白色的草阶，像一本摊开来的书。',
    'Try a lower step at sunset.','换到下一层草阶，看看夕阳。'],
   ['sit-steps','Staller Steps','斯托勒草阶','A change of light','日落之后',
    'For a minute the windows hold the color of the sky. A few minutes later you can see light coming from inside.',
    '有那么一小会儿，玻璃窗和天空是同一种颜色。再过一会儿，楼里的灯光透了出来。',
    'Switch from sunset to dusk.','把夕照切到蓝调时刻。'],
   ['sit-picnic','Study break','课间小憩','One more page','再读一页',
    'Someone has left a notebook on the blanket. There’s still half a page to fill before the sun gets past the trees.',
    '野餐毯上放着一本笔记。趁阳光还没有绕到树后面，正好可以把剩下的半页写完。',
    'Turn back toward the library.','转过身，看看身后的图书馆。']
 ];
 const pool=new Map(),sheets=new Map(),focus=new T.Vector3();
 const tmp=new T.Vector3(),view=new T.Euler(0,0,0,'YXZ');
 let large=false,owner=null,active=false,spread=0,leaf=null,locale='',moving=null,origin=null,drag=null;
 const wrap=i=>(i+stories.length)%stories.length,clamp=t=>Math.min(1,Math.max(0,t));
 const easing=t=>t*t*(3-2*t);
 const text=n=>{const note=stories[moving?.next??spread];return choose(note[n],note[n+1])};
 function paper(i,left){
   const key=i*2+Number(left);
   if(sheets.has(key))return sheets.get(key);
   const [file,en,zh,t,b,s,u,c,d]=stories[i];
   const w=704,h=1088,cv=document.createElement('canvas');
   const scale=matchMedia('(pointer:coarse)').matches?1:1.5;
   cv.width=w*scale;cv.height=h*scale;
   const g=cv.getContext('2d'),ink='#102124',brick='#973a2a',light='#c8b99c';
   g.scale(scale,scale);
   const gradient=g.createLinearGradient(left?w:0,0,left?0:w,0);
   for(const [n,v] of [[0,'#aa9276'],[.054,'#e4d6b7'],[.187,'#fff4d9'],[.712,'#fff7df'],[1,'#f1e2c6']])gradient.addColorStop(n,v);
   g.fillStyle=gradient;g.fillRect(0,0,w,h);
   const font=choose('Georgia,serif','"Songti SC","SimSun","Noto Serif CJK SC",serif');
   const label=(msg,x,y,size,col=ink,style='600',family=font,width=560)=>{
     g.fillStyle=col;g.font=style+' '+size+'px '+family;g.fillText(msg,x,y,width)
   };
   const rule=(x,y,l,color=light,thick=2)=>{g.fillStyle=color;g.fillRect(x,y,l,thick)};
   const pad=left?54:70;
   label(left?'STONY BROOK   /   NY':'COURTS OF LIGHT',pad,84,26,brick,'bold','Arial,sans-serif');
   rule(pad,111,574,brick,3);
   if(left){
     label(choose(en,zh),pad,222,65,ink);
     const photo=Array.from(images).find(o=>o.src.includes(file+'.webp'));
     g.save();g.translate(340,506);g.rotate(-.046);
     g.fillStyle='#baaa89';g.fillRect(-283,-201,570,443);
     g.fillStyle='#fffcf3';g.fillRect(-287,-206,570,442);
     const print=()=>{
       if(photo?.naturalWidth)g.drawImage(photo,photo.naturalWidth*.115,0,photo.naturalWidth*.77,photo.naturalHeight,-269,-187,534,350)
     };
     if(photo&&!photo.complete)photo.addEventListener('load',()=>{
       if(sheets.get(key)!==map)return;
       g.save();g.translate(340,506);g.rotate(-.046);print();g.restore();map.needsUpdate=true;displayView?.invalidate()
     },{once:true});
     print();label('West Campus     /     0'+(i+1),-259,212,31,'#526363','italic','Georgia,serif',498);g.restore();
     // A narrow strip of paper tape across the print.
     g.save();g.translate(322,293);g.rotate(.067);
     g.globalAlpha=.7;rule(-84,-19,172,'#ddcb93',41);g.restore();
     label('0'+(i+1),pad,922,144,brick,'italic 500','Georgia,serif');
     rule(pad+189,882,338);rule(pad+189,906,338);
   }else{
     label(choose(t,b),pad,219,61,ink);
     const body=choose(s,u),enText=body===s;
     let line='',y=326;
     const size=49;
     const face=enText?'Georgia,serif':'"Microsoft YaHei",sans-serif';
     g.font='500 '+size+'px '+face;
     for(const word of (enText?body.split(' '):Array.from(body))){
       const next=line+(line&&enText?' ':'')+word;
       if(g.measureText(next).width>501&&!/^[，。！？]/.test(word)){
         label(line,pad,y,size,ink,'500',face,501);line=word;y+=66
       }else line=next
     }
     if(line)label(line,pad,y,size,ink,'500',face,501);
     rule(pad,824,80,brick,5);
     label(choose(c,d),pad,906,37,brick,'italic 600',font,564)
   }
   rule(pad,961,574);
   label(String(i*2+(left?1:2)).padStart(2,'0'),left?pad:573,1019,33,'#715c4c');
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   map.name='Campus field notes • '+key;
   sheets.set(key,map);
   return map
 }
 function paperMaterial(){
   return new T.MeshStandardMaterial({color:0xfffdf9,roughness:.91,side:T.DoubleSide,emissive:0xfff5dd,emissiveIntensity:.41})
 }
 function bind(mat,map){mat.map=mat.emissiveMap=map;mat.needsUpdate=true}
 // Reconstruct the thumb pads in the paper's own frame. Only the fixed
 // leaves receive this soft contact. Keep it within the blank outer margin,
 // irrespective of locale, viewport, zoom or animated page turns.
 function grip(page,actor,mesh,side){
   const {joints,weights,g}=actor.model,b=side<0?29:24;
   const inverse=page.matrixWorld.clone().invert();
   const frame=inverse.clone().multiply(mesh.skeleton.bones[b].matrixWorld);
   const v=new T.Vector3(),pad=new T.Vector2();
   let total=0;
   for(let i=0;i<joints.length;i+=4){
     if(joints[i]!==b||weights[i]!==255)continue;
     v.fromBufferAttribute(g.attributes.position,i/4).applyMatrix4(frame);
     const gap=v.z-.007*Math.cos(Math.PI*v.x/.113);
     if(Math.abs(gap)>.011||v.x*side<.03||v.x*side>.059)continue;
     const w=1/(1+gap*gap/.000016);
     pad.x+=w*v.x;pad.y+=w*v.y;total+=w
   }
   if(!total)return;
   pad.multiplyScalar(1000/total);
   // Soften the join where the cover presses into the palm, once per pose.
   const {position,color,tailoring}=mesh.geometry.attributes;
   for(let i=0;i<position.count;i++){
     if(tailoring.getX(i)!==0||side*position.getX(i)>-.25)continue;
     mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i)).applyMatrix4(inverse);
     const x=Math.max(Math.abs(v.x)-.060,0),y=Math.max(Math.abs(v.y)-.092,0);
     const z=Math.max(-.015-v.z,v.z-.001,0);
     const d=x*x+y*y+z*z;
     if(d>.0021)continue;
     const gain=1-.196*Math.exp(-d/.00065)-.266*Math.exp(-d/.000065);
     color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain)
   }
   const m=page.material;
   m.customProgramCacheKey=()=>'journal-grip-1';
   m.onBeforeCompile=s=>{
     s.uniforms.thumbPad={value:pad};
     s.fragmentShader='uniform vec2 thumbPad;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       vec2 q=(vMapUv-.5)*vec2(113.,177.);
       vec2 p=q-thumbPad;
       float side=sign(thumbPad.x);
       p.x=p.x*side+.51*p.y+1.31;
       float halo=dot(p/vec2(12.,25.),p/vec2(12.,25.));
       float pad=dot(p/vec2(7.7,18.),p/vec2(7.7,18.));
       float shade=smoothstep(35.2,42.,q.x*side)*(.31*exp(-halo)+.46*exp(-pad));
       outgoingLight*=1.-shade*vec3(.94,1.,1.);
       #include <opaque_fragment>
     `)
   }
 }
 // Ease the faceted outlines at the heel of each palm in the frozen
 // reading pose. Weld UV duplicates for this pass, keeping all finger
 // joints, nails, textured seams and the shared animated mesh untouched.
 function roundPalms(mesh){
   const g=mesh.geometry,{position:p,skinIndex,tailoring}=g.attributes;
   const vertices=new Map(),links=[],index=g.index.array;
   for(let i=0;i<p.count;i++){
     const bone=skinIndex.getX(i);
     const taper=(bone===24||bone===29)?1-easing(clamp((tailoring.getY(i)-26)/81)):Number(bone===10||bone===16);
     if(tailoring.getX(i)!==0||!taper)continue;
     const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
     if(!vertices.has(key))vertices.set(key,{v:[],near:new Set(),move:new T.Vector3(),taper});
     links[i]=vertices.get(key);links[i].v.push(i)
   }
   for(let j=0;j<index.length;j+=3)for(let k=0;k<3;k++){
     const link=links[index[j+k]];
     if(link)link.near.add(index[j+(k+1)%3]).add(index[j+(k+2)%3])
   }
   const q=new T.Vector3(),centre=new T.Vector3(),d=new T.Vector3(),inv=new T.Matrix3();
   for(let pass=0;pass<3;pass++){
     for(const {v,near,move,taper} of vertices.values()){
       if(near.size<3)continue;
       const j=v[0],bone=skinIndex.getX(j);
       mesh.applyBoneTransform(j,centre.fromBufferAttribute(p,j));
       d.set(0,0,0);
       for(const i of near)d.add(mesh.applyBoneTransform(i,q.fromBufferAttribute(p,i)));
       inv.setFromMatrix4(mesh.skeleton.bones[bone].matrixWorld).invert();
       move.copy(d.divideScalar(near.size).sub(centre).applyMatrix3(inv)).clampLength(0,.0049).multiplyScalar(.463*taper)
     }
     for(const {v,move} of vertices.values())for(const i of v){
       q.fromBufferAttribute(p,i).add(move);p.setXYZ(i,q.x,q.y,q.z)
     }
   }
 }
 function body(cross){
   if(pool.has(cross))return pool.get(cross);
   const actor=people.actors.find(p=>p.read&&p.book&&p.path.grass===(cross?'cross':undefined)&&!p.path.indoors&&p.avatar===(cross?10:9));
   if(!actor)return null;
   const source=actor.mesh.children.find(o=>o.isLOD).levels[0].object;
   const g=new T.BufferGeometry(),ix=source.geometry.index.array,faces=[];
   const a=source.geometry.attributes;
   for(const k in a)g.setAttribute(k,a[k]);
   const bit=a.tailoring.array,p=a.position;
   for(let i=0;i<ix.length;i+=3){
     // The reader is seen through their eyes. Include lap, footwear, sleeves
     // and both fully rigged hands. Omit everything behind the near plane.
     const v=ix[i],m=bit[v*4],x=Math.abs(p.getX(v)),y=p.getY(v);
     if(m===2||m===4||m===21||m===22||((m===1||m===0||m===14||m===18)&&
       (x>.175||y<actor.model.rest[2].y+.084)))faces.push(v,ix[i+1],ix[i+2])
   }
   if(source.geometry.name==='Near • articulated fabric')g.setIndex(faces);
   else{
     const input={};
     for(const [k,v]of Object.entries(a))input[k]={array:v.array,size:v.itemSize,normalized:v.normalized};
     const close=sewCloseMesh({input,index:faces,rest:actor.model.row.joints,avatar:actor.avatar,id:actor.id});
     for(const [k,v]of Object.entries(close.data))g.setAttribute(k,new T.BufferAttribute(v.array,v.size,v.normalized));
     g.setIndex(new T.BufferAttribute(close.triangles,1))
   }
   const mesh=new T.SkinnedMesh(g,source.material);
   // Freeze one fitted pose. Other actors keep breathing, talking and walking
   // while the tiny print remains stable, including in reduced-motion mode.
   const skin=new T.Skeleton(source.skeleton.bones.map(b=>{
     const copy=new T.Bone();copy.matrixWorld.copy(b.matrixWorld);return copy
   }),source.skeleton.boneInverses.map(mat=>mat.clone()));
   mesh.bindMode='detached';mesh.bind(skin,new T.Matrix4());mesh.frustumCulled=false;
   mesh.receiveShadow=mesh.castShadow=true;
   const book=actor.book.clone(true),pages=book.children.filter(o=>o.isGroup);
   const [right,left]=pages.map(g=>g.children.find(m=>m.geometry.attributes.position.count===42));
   for(const page of [left,right])page.material=paperMaterial();
   const root=new T.Group();
   root.name='Visitor • field notebook';root.visible=false;
   root.add(mesh,book);root.updateMatrixWorld(true);
   if(typeof campusNails==='function'){
     const nails=new T.SkinnedMesh(campusNails(T,actor.model,actor.avatar,true),
       new T.MeshStandardMaterial({vertexColors:true,roughness:.345,side:T.DoubleSide}));
     // A broad sky strip reflected off a slightly satin nail. Scale the
     // glint with incident light, like the adjacent page in the same view.
     nails.material.customProgramCacheKey=()=>'reader-nails-1';
     nails.material.onBeforeCompile=s=>{
       s.vertexShader='varying vec2 bed;\n'+s.vertexShader.replace('#include <begin_vertex>',
         '#include <begin_vertex>\n bed=uv;');
       s.fragmentShader='varying vec2 bed;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         vec2 spot=(bed-vec2(-.27+.067*sin(6.*bed.y),.62))*vec2(6.3,4.1);
         float shine=exp(-dot(spot,spot));
         outgoingLight+=vec3(.83,.91,1.)*(.413*shine+.094*exp(-.21*dot(spot,spot)))*dot(outgoingLight,vec3(.23,.66,.11));
         #include <opaque_fragment>
       `)
     };
     nails.name='Reader • fingertips';
     nails.bindMode='detached';nails.bind(skin,new T.Matrix4());
     nails.frustumCulled=false;nails.receiveShadow=true;root.add(nails)
   }
   if(g.attributes.color===a.color)g.setAttribute('color',a.color.clone());
   if(g.attributes.position===a.position)g.setAttribute('position',a.position.clone());
   roundPalms(mesh);
   grip(left,actor,mesh,-1);grip(right,actor,mesh,1);
   root.scale.setScalar(actor.scale);scene.add(root);
   const result={root,book,actor,left,right};
   pool.set(cross,result);
   return result
 }
 function makeLeaf(){
   const pages=[];
   for(const face of [0,1]){
     const grid=new T.PlaneGeometry(1,1,28,6),m=paperMaterial();
     m.side=face?T.BackSide:T.FrontSide;
     const uv=grid.attributes.uv;
     if(face)for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
     const mesh=new T.Mesh(grid,m);
     mesh.frustumCulled=false;mesh.receiveShadow=mesh.castShadow=true;
     pages.push(mesh)
   }
   return pages
 }
 function sweep(t){
   for(const mesh of leaf){
     const g=mesh.geometry,p=g.attributes.position;
     const lifted=Math.sin(t*Math.PI);
     for(let i=0;i<p.count;i++){
       const u=(i%29)/28,v=1-Math.floor(i/29)/6;
       const angle=.22+(Math.PI-.44)*(t-.11*lifted*u+.048*lifted*(v-.5));
       const c=Math.cos(angle),s=Math.sin(angle),r=.0015+.113*u;
       const bow=.0022+.007*Math.sin(Math.PI*u)+lifted*.012*u*(1-u);
       p.setXYZ(i,-c*r+s*bow*(1-2*t),s*r+c*bow*(1-2*t),.177*(v-.5))
     }
     p.needsUpdate=true;g.computeVertexNormals()
   }
 }
 function show(i){
   displayView?.invalidate();
   spread=wrap(i);moving=null;
   if(leaf)for(const p of leaf)p.visible=false;
   if(!owner)return;
   bind(owner.left.material,paper(spread,true));bind(owner.right.material,paper(spread,false))
 }
 function turn(direction){
   if(!active||moving)return;
   const next=wrap(spread+direction);
   if(reduced){show(next);return}
   const forward=direction>0;
   if(!leaf)leaf=makeLeaf();
   for(const p of leaf){p.visible=true;owner.book.add(p)}
   const l=forward?spread:next,r=forward?next:spread;
   bind(leaf[0].material,paper(l,false));bind(leaf[1].material,paper(r,true));
   bind(owner.left.material,paper(l,true));bind(owner.right.material,paper(r,false));
   moving={at:performance.now(),next,forward};
   sweep(forward?0:1)
 }
 function place(){
   // Fit the page block inside the part of the image free of toolbars.
   const h=innerHeight,w=innerWidth,short=h<501;
   const top=short?56:w<760?74:88,low=short?78:w<760?143:158;
   const bookHeight=Math.min((h-top-low)*(large?1.31:.94),w*(large?1.287:.676));
   const c=focus.set(large?-.058:0,large?.017:.008,large?-.006:0);
   owner.book.localToWorld(c);
   const aim=tmp.copy(c).sub(camera.position),d=aim.length();
   const fov=2*Math.atan(.094*owner.actor.scale*h/Math.max(.036,d*bookHeight));
   const shift=Math.atan(Math.tan(fov*.5)*(low-top)/h);
   return [Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-shift,Math.atan2(-aim.x,-aim.z),Math.min(88,fov*180/Math.PI)]
 }
 function start(seat){
   if(active)return;
   const who=body(!!seat.lawn);
   if(!who)return;
   owner=who;
   const {root,actor}=owner;
   view.setFromQuaternion(camera.quaternion,'YXZ');
   origin=[view.x,view.y,camera.fov];active=true;
   const heading=seat.home[1]+Math.PI;
   root.rotation.y=heading;
   root.position.set(seat.eye[0]-.138*Math.sin(heading),seat.eye[1]-(seat.lawn?.771:seat.tier?.775:.788)-(actor.path.h-actor.path.floor),seat.eye[2]-.138*Math.cos(heading));
   root.visible=true;root.updateMatrixWorld(true);
   const open=stories.findIndex(p=>p[0]===seat.id);
   show(open<0?0:open);
   return place()
 }
 function tick(now){
   if(!active)return;
   if(moving){
     const t=easing(clamp((now-moving.at)/706));
     displayView?.invalidate();sweep(moving.forward?t:1-t);
     if(t===1)show(moving.next)
   }
   const [pitch,yaw,fov]=place();
   camera.quaternion.setFromEuler(view.set(pitch,yaw,0,'YXZ'));
   if(Math.abs(camera.fov-fov)>.0001){camera.fov=fov;camera.updateProjectionMatrix()}
 }
 function close(){
   if(!active)return;
   if(leaf)for(const p of leaf){p.removeFromParent();p.visible=false}
   owner.root.visible=false;active=false;owner=null;moving=null;drag=null;
   return origin
 }
 // Retain paper canvases for automatic texture upload on restore.
 document.getElementById('view').addEventListener('webglcontextlost',()=>{
   for(const map of sheets.values())map.dispose()
 });
 function translate(){
   if(locale===document.documentElement.lang)return;
   locale=document.documentElement.lang;
   for(const map of sheets.values())map.dispose();
   sheets.clear();if(active)show(spread)
 }
 function pointer(e){
   if(e.type==='pointerdown')drag={x:e.clientX,y:e.clientY,id:e.pointerId};
   if(e.type==='pointerup'&&drag?.id===e.pointerId){
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);
     else if(Math.hypot(dx,dy)<12)turn(e.clientX>innerWidth*.5?1:-1);
     drag=null
   }
 }
 return {start,close,tick,translate,turn,pointer,zoom(){large=!large},get large(){return large},get active(){return active},get spread(){return moving?.next??spread},
   get note(){return text(3)+'. '+text(5)+' '+text(7)}}
}
