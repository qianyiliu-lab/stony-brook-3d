// Walter J. Hawrys Campus Recreation Center. Wall intersections and
// changing plane offsets are measured in north_recreation.py. Three roof
// heights plus a fourth mechanical screen sit above the sloping site.
{
 const F=start('Walter J. Hawrys Campus Recreation Center',551685386,.161722425);
 const {B,rod,rim,lid}=F;
 const q=[[-26.866,48.761],[27.831,46.009],[27.284,37.121],[21.397,36.976],
  [21.149,-21.359],[35.903,-21.56],[35.469,-43.896],[-6.589,-43.58],[-6.92,-46.47],
  [-23.812,-46.751],[-23.681,-13.792],[-30.843,29.79]];
 const roof=5.451,track=9.974,mac=3.641,parapet=6.058,streetLevel=-3.614,band=-.653,cap=0x6d7376;
 const clay=0xa93030,letter=0xf9f6ef;
 const line=(a,b)=>{
  const d=b[0]-a[0],e=b[1]-a[1],f=F.local(a[0],a[1],atan2(e,d));
  f.w=hypot(d,e);return f
 };
 const faces=q.map((a,i)=>line(a,q[(i+1)%q.length]));
 const south=faces[0],west=faces[11],spine=faces[10];
 const sw0=[-29.704,29.788],SW=[-27.287,45.551],se0=[-3.061,47.487];
 const gate=line(sw0,SW),road=line(SW,se0);
 const uGate=6.218;
 const thinScreen=std('graphite returns',{metalness:.342,roughness:.435});
 const interior=std('lobby soft uplight',{emissive:0xffdbbc,emissiveIntensity:.107,roughness:.772});
 const lightPanel=std('recessed warm diffusers',{emissive:0xffdea7,emissiveIntensity:1.443,roughness:.357});
 const shadow=std('soffit cassettes',{side:T.DoubleSide,roughness:.76});
 const chalk=rgb(3.27,3.576,3.878);
 const capTone=rgb(3.018,3.202,3.371);
 const roofline=[q[0],q[1],q[2],q[3],q[4],[-6.701,-21.36],q[7],q[8],q[9],q[10],q[11]];
 lid(roofline,roof,capTone);
 lid([q[4],q[5],q[6],q[7],[-6.697,-21.36]],mac,rgb(3.38,3.461,3.574));
 // The cantilevered plate reaches across the glazed southwest corner.
 const slab=[q[0],q[1],q[2],[21.388,36.91],[-12.479,36.91],[-12.479,12.884],
  [-27.892,12.884],q[11]];
 lid(slab,band-.029,0xb3ad9d,shadow);
 lid(slab,band+.284,0xc1ae92,paint);
 const seams=[[0x9e4445,0xb94b4d,0x923d42,0xa74a48,0x8c4144],[0x893e47,0xb45650,0xb34847,0x923e40,0x964242]];
 const gauge=canvas(768,512,(ctx,w,h)=>{
  ctx.fillStyle='#e9e8e8';ctx.fillRect(0,0,w,h);
  for(let j=0;j<86;j++){
   const x=w*rand(),y=h*rand();
   const grad=ctx.createLinearGradient(0,y,0,y+187);
   grad.addColorStop(0,'#6c536300');grad.addColorStop(.624,'#6c53630c');grad.addColorStop(1,'#6c536300');
   ctx.fillStyle=grad;ctx.fillRect(x,y,rand()*4.727+.561,181)
  }
  for(let k=0;k<9768;k++){
   ctx.fillStyle=k%3?'#62535916':'#ffffff20';ctx.fillRect(w*rand(),h*rand(),rand()*3.23,.687)
  }
 });
 const lacquer=std('baked red insulated panels',{map:gauge,normalMap:reliefMap(gauge,.51),normalScale:new T.Vector2(.311,.168),roughness:.379,metalness:.223});
 const units=canvas(512,512,(ctx,w,h)=>{
  const pitch=32;
  ctx.fillStyle='#605f5b';ctx.fillRect(0,0,w,h);
  for(let i=0;i<16;i++)for(let j=-1;j<8;j++){
   const x=j*64+(i%2)*32,y=i*32,k=142+floor(18*rand());
   ctx.fillStyle='rgb('+k+','+(k+2)+','+(k+1)+')';
   ctx.fillRect(x+.486,y+.467,63,31);
   ctx.fillStyle='#eee8e241';ctx.fillRect(x+.661,y+1.376,62.816,.73)
  }
  for(let i=0;i<24927;i++){ctx.fillStyle=i%2?'#26272522':'#edead921';ctx.fillRect(rand()*w,rand()*h,.447+rand()*1.146,.548+rand())}
 });
 const cmu=std('charcoal glazed masonry',{map:units,normalMap:reliefMap(units,1.007),normalScale:new T.Vector2(.528,.401),roughness:.554});
 const oxide=0xaeaeab;
 const inside=0x3e4141;
 // Base courses and the continuous glass facade extend at different
 // offsets from the general street line. Store the true ground edges.
 const barriers=[];
 const addWall=(f,l,r,z,depth=.264)=>{
  const u=(l+r)*.5,x=f.x+cos(f.a)*u-sin(f.a)*z,v=f.z+sin(f.a)*u+cos(f.a)*z;
  const dx=x-F.x,dz=v-F.z;
  barriers.push([dx*cos(F.a)+dz*sin(F.a),dz*cos(F.a)-dx*sin(F.a),r-l,depth,f.a-F.a])
 };
 function darkWall(f,l,r,b,t,z=0,d=.243){
  if(t<=b||r<=l)return;
  f.B(cmu,oxide,(l+r)*.5,(b+t)*.5,z-d*.5,r-l,t-b,d,0,.726,3.201)
 }
 // Clear glazed strips do not have opaque panels in front of the indoor
 // fittings. The secondary windows use a separate shallow room backing.
 function glazed(f,l,r,b,t,N,z=0,opts={}){
  const {closed=false,transom=null,frost=false,thick=false,bars=0x393c3b,vision=wallglass}=opts;
  const c=pick([0x9bb0bb,0xa6b4bf,0x849ca9,0x81969e,0x8198a9]),w=r-l;
  if(closed)f.panel(interior,closed===true?0x3a3936:closed,l,r,b,t,z-1.102,1,[0,0],[.458,.474,.77,.726]);
  if(frost)f.panel(paint,0xbccac5,l,r,b,t,z-.214,1,[0,0],[.48,.54,.831,.963]);
  for(const [a,d] of [[l,l+.057],[r-.057,r]])f.B(steel,bars,(a+d)*.5,(b+t)*.5,z-.042,d-a,t-b,.193);
  for(const h of [b+.024,t-.024])f.B(silver,bars,(l+r)*.5,h,z-.042,w,.057,.217);
  if(transom)f.B(steel,bars,(l+r)*.5,transom,z-.035,w,.062,.16);
  for(let i=1;i<N;i++){
   const x=l+w*i/N;
   if(thick)f.B(steel,bars,x,(b+t)*.5,z-.042,.047,t-b,.173);
   else f.panel(steel,bars,x-.024,x+.024,b,t,z+.009)
  }
  f.panel(vision,c,l+.014,r-.014,b+.011,t-.011,z-.039,1,[0,0],[.814,.831,1,.981])
 }
 /* @skin */
 /* @rooms */
 /* @courts */
 /* @site */
 /* @glow */
 finish()
}
