// Staller Center Main Stage. Bundled from the six modules in frontage/.
// Measurement sources and the limits of the reconstruction are in frontage/README.md.
function addTheatre(T,parent,D){
 if(!D.rooms||D.rooms.registry.has('theatre'))return;
 const root=new T.Group();root.name='Staller • Main Stage and public lobby';
 root.position.set(93,0,-46);root.rotation.y=-.157;parent.add(root);
 const R=new Fabric(T,root),walls=[],views=[],lights=[];
 const {sin,cos,atan2,PI,hypot,exp,floor:down,max,min,abs}=Math;
 const block=(...args)=>R.block(...args),rod=(...args)=>R.rod(...args),quad=(...args)=>R.quad(...args);
 const collision=(...args)=>walls.push(args);
 const material=(n,o={})=>R.surface('Staller • '+n,o);
 const color=(n,gain=1)=>new T.Color(n).multiplyScalar(gain);
 const within=(t,a,b)=>t>=a&&t<=b;
 const sat=(t,a=0,b=1)=>min(b,max(a,t));
 const V=(...a)=>new T.Vector3(...a);
 let state=268391;
 function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const choose=values=>values[down(rand()*values.length)];
 const clay=material('inside brickwork',{map:facade[0].map,roughness:.86});
 const limestone=material('terrazzo',{roughness:.72});
 const paint=material('acoustic paint',{roughness:.86});
 const iron=material('blackened steel',{metalness:.15,roughness:.47});
 const brass=material('bronze details',{metalness:.49,roughness:.3});
 const felt=material('upholstery',{roughness:.92});
 const velvet=material('carpet',{roughness:.97});
 const wood=material('veneer',{roughness:.58});
 const deckwood=material('maple stage boards',{roughness:.385});
 const quarry=material('glazed tile',{roughness:.156});
 const honed=material('honed stair stone',{roughness:.461});
 const stanchion=material('oiled rail',{metalness:.648,roughness:.244});
 const grip=material('abrasive nosing',{roughness:.793});
 const piano=material('piano lacquer',{roughness:.17,metalness:.29});
 const bulb=material('tungsten fixtures',{emissive:0xffc37b,emissiveIntensity:2.24,roughness:.3});
 const amber=material('aisle lights',{emissive:0xffa74b,emissiveIntensity:.68});
 const pane=material('ticket glass',{transparent:true,opacity:.18,side:T.DoubleSide,roughness:.19,metalness:.13,depthWrite:false});
 const Um=30.58,plaster=-98.12,lip=plaster+3.7084,houseBack=-61.46;
 const floor0=-4.17,stageFloor=-4.17,pit=-5.31,apron=7.9;
 const rowStep=.3048,rowPitch=1.12,front=-92.547,back=pit+rowStep*26;
 const seatWidth=.487,half=13.645,edge=12.441;
 const arc=dx=>.00685*dx*dx,rowCenter=(i,dx)=>front+rowPitch*i-arc(dx),level=i=>pit+rowStep*i;
 const rowData=[['DD',23],['EE',28],['FF',31],['GG',31],['A',31],['B',39],['C',36],['D',36],['E',42],
   ['F',38],['G',38],['H',44],['J',41],['K',41],['L',34],['M',36],['N',34],['O',48],['P',44],
   ['Q',45],['R',48],['S',46],['T',46],['U',50],['V',46],['W',46],['X',44]];
 function ticketSlot(row,i){
   // No BB/CC seats on the lift in the concert-shell configuration.
   if(row==='W'&&within(i,16,29)||row==='X'&&within(i,16,27))return 'booth';
   if(row==='M'&&[0,2,33,35].includes(i))return 'wc';
   return 'chair'
 }
 function stairs(t,nb,lo,hi){return lo+(hi-lo)*sat(1+down(nb*t),0,nb)/nb}
 function floor(u,v,y){
  const du=u-Um,d=abs(du);
  // Exterior staircase leading to the upper lobby portal.
  if(within(u,13.17,20.82)&&within(v,-52.02,-49.36))return stairs((u-13.24)/7.58,20,floor0,-1);
  if(within(u,20.82,26.12)&&within(v,-52.76,-49.35)||hypot(u-23.791,v+49.45)<2.159)return -1;
  if(within(u,39.37,55.38)&&within(v,-41.15,-27.72)&&y>-.38)return .52;
  if(within(u,43.84,55.35)&&within(v,-27.72,22.57))return .52;
  if(v>-52.75){
    if(within(u,21.43,40.13)&&v< -52.35)return floor0;
    return null
  }
  if(d>half+.53||v< -108.58)return null;
  if(v>houseBack){
   if(v> -54.46&&!(u>21.4&&u<40.14))return null;
   if(v<=-59.24){
    if(d<=2.28)return -1;
    if(d<=9.95)return stairs((d-2.28)/7.67,22,-1,back);
    return back
   }
   if(d<2.28&&v<=-54.72)return stairs((-54.72-v)/4.52,18,floor0,-1);
   if(y!=null&&y> -2.02&&within(u,21.74,25.9))return -1;
   return floor0;
  }
  if(v<lip)return stageFloor;
  if(v<lip+1.43&&within(d,6.66,7.96)){
    return stageFloor-(stageFloor-pit)*sat((1+down((v-lip)/.238))/6)
  }
  const r=(v+arc(du)-front)/rowPitch+.5;
  return level(sat(d<edge?down(r):down(r*2)*.5,0,26))
 }
 function actor(u,v,h,seat,angle,activity,avatar){
  D.interiorPeople?.push({x:93+u*cos(.157)-v*sin(.157),z:-46+v*cos(.157)+u*sin(.157),floor:h,seat,yaw:angle-.157,activity,avatar})
 }
 const labels=new Map();
 function textPanel(title,u,y,v,w,h,angle=0,bg='#261f1c',fg='#fff4dc',intensity=.08){
  const key=[title,bg,fg,intensity].join(' ');
  if(!labels.has(key)){
   const texture=canvas(1024,192,(ctx,W,H)=>{
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    ctx.fillStyle=fg;ctx.font='bold 126px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(title,W/2,H*.545,W*.938)
   },false);
   const m=new T.MeshStandardMaterial({map:texture,emissive:0xffd69a,emissiveMap:texture,emissiveIntensity:intensity,roughness:.58});
   m.name='Staller • '+title;labels.set(key,m);
  }
  const obj=new T.Mesh(new T.PlaneGeometry(w,h),labels.get(key));obj.name=title;
  obj.position.set(u,y,v);obj.rotation.y=-angle;root.add(obj)
 }
 function doorLabel(u,y,v,a){
  textPanel('E X I T',u,y,v,.499,.198,a,'#5d0b07','#ffb09d',.64);
  block(iron,0x16161a,u+.026*sin(a),y,v-.026*cos(a),.539,.242,.048,a,.013)
 }
 /* @lobby */
 /* @lounge */
 /* @tier */
 /* @seats */
 /* @concert */
 /* @lighting */
 const meshes=R.flush();
 for(const m of meshes){
  if(m.material===clay){
   // The common campus PBR material is populated asynchronously.
   m.onBeforeRender=()=>{
    if(clay.map!==facade[0].map){
     clay.map=facade[0].map;clay.normalMap=facade[0].normalMap;clay.roughnessMap=facade[0].roughnessMap;
     clay.normalScale.setScalar(.33);clay.needsUpdate=true
    }
   }
  }
 }
 // The lacquer and brass reflect the actual acoustic shell. Capture the
 // already-built local meshes in a temporary scene without copying geometry,
 // trigger once after the room finishes have been assigned, then release it.
 const reflectExteriors=D.galleryReflections;
 D.galleryReflections=async()=>{
  await reflectExteriors?.();
  if(location.search.includes('model'))return;
  const chamber=new T.Scene(),environment=new T.WebGLCubeRenderTarget(256,{
   type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  });
  chamber.background=color(0x221b15);
  for(const o of meshes){
   if(o.material===piano||o.material===brass||o.material===pane)continue;
   const proxy=new T.Mesh(o.geometry,o.material);chamber.add(proxy)
  }
  const fill=new T.HemisphereLight(0xffead4,0xb7956d,2.64);
  chamber.add(fill);
  for(let f of [-1,1]){
   const lamp=new T.PointLight(0xffdfbe,147,16);
   lamp.position.set(Um+f*3.3,3.02,plaster-.23);chamber.add(lamp)
  }
  const capture=new T.CubeCamera(.27,57,environment);
  capture.position.set(Um,stageFloor+1.21,plaster-.866);
  if(typeof prelight==='function')await prelight(chamber,capture,environment,'piano');
  capture.update(renderer,chamber);
  for(let m of [piano,brass,iron]){
   m.envMap=environment.texture;m.envMapIntensity=m===piano?.52:m===brass?.47:.19;m.needsUpdate=true
  }
 };
 views.unshift(
  {name:'斯托勒剧场门厅',en:'Staller lobby',eye:[30.49,-2.52,-53.88],aim:[30.46,-.69,-59.9],fov:66},
  {name:'主厅观众席',en:'Main Stage',eye:[Um,level(15)+1.573,front+rowPitch*15-.544],aim:[Um,-1.01,-97.65],fov:52},
  {name:'音乐会舞台',en:'Concert shell',eye:[25.29,pit+1.568,-93.467],aim:[30.87,stageFloor+2.5,-99.22],fov:62},
  {name:'三角钢琴',en:'Concert grand',eye:[27.34,stageFloor+1.608,-96.69],aim:[30.58,stageFloor+.78,-98.91],fov:52},
  {name:'舞台望向观众席',en:'From the apron',eye:[31.59,stageFloor+1.607,-95.45],aim:[30.56,1.01,-64],fov:62}
 );
 /* @reflection */
 const room={id:'theatre',root,origin:[93,-46,.157],floor,walls,views,lights,drawDistance:142};
 return D.rooms.add(room)
}
