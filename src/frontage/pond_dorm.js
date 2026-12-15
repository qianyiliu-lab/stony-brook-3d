// Roth's two related residential forms. The index arrays label surveyed
// edges of each individual footprint. Rotation, bay widths and entrances
// remain different on each building, including the mirrored Gershwin plan.
const halls=[
 {id:60922577,a:.163499,top:10.08,lower:7.44,name:'MOUNT COLLEGE',short:true,
  rows:[30,42,60,72,84,102],stairs:[8,51,93],entry:34,split:[3,30],
  other:{7:'end',17:'a',19:'p',21:'m',23:'p',25:'b',26:'s',28:'g',29:'walk',41:'link',71:'link',83:'link'},
  cores:[[-17.67,-13.78,7.49,7.42],[2.84,-5.69,5.982,6.106],[22.61,.99,7.157,7.092],[-7.88,20.89,7.367,7.608,7.44]]},
 {id:60922585,a:.156345,top:10.08,lower:7.44,name:'HENDRIX COLLEGE',short:true,
  rows:[14,26,44,56,68,86],stairs:[35,77],entry:18,split:[95,14],
  other:{0:'end',3:'s',5:'a',7:'p',9:'b',10:'s',12:'g',13:'walk',25:'link',55:'link',67:'link',99:'end'},
  cores:[[-17.29,-13.44,7.803,7.914],[2.87,-5.5,6.733,6.874],[23.16,1.35,7.656,7.676],[-7.57,21.059,7.793,7.808,7.44]]},
 {id:60922576,a:.162428,top:14.24,lower:9.6,name:'WHITMAN COLLEGE',
  rows:[0,29,56],stairs:[20,38,65],entry:46,entryX:11.616,split:[10,15,46,51],
  other:{10:'s',12:'m',14:'g',15:'a',17:'p',19:'b',48:'g',51:'g',53:'q',55:'r'},
  cores:[[-18.256,-5.01,11.329,15.18],[18.846,5.88,15.487,11.193]]},
 {id:60922579,a:.151703,top:16.4,lower:11.76,name:'CARDOZO COLLEGE',
  rows:[9,34,65],stairs:[0,25,43],entry:55,split:[19,20,52,60],
  other:{19:'hall',20:'a',22:'p',24:'b',53:'a',57:'g',60:'g',62:'q',64:'r'},
  cores:[[-18.08,-4.72,11.188,15.279],[18.909,6.434,15.458,11.188]]},
 {id:60922584,a:.143834,top:14.32,lower:9.68,name:'GERSHWIN COLLEGE',
  rows:[22,53,71],stairs:[13,31,62],entry:9,split:[7,12,47,52],
  other:{0:'s',2:'k',4:'v',6:'q',8:'a',10:'g',40:'a',42:'a',44:'p',46:'b',49:'hall'},
  cores:[[-5.319,-17.78,15.369,11.168],[5.106,19.297,11.191,15.424]]}
];
function residential(opt){
 const b=theBlocks.get(opt.id),grid=origin(b,opt.a),q=grid.q,N=q.length;
 const roles={},n0=opt.short?3:4,pitch=2.664,base=opt.top-n0*pitch-.388;
 const set=(beg,kind)=>{for(let i=0;i<kind.length;i++)roles[(beg+2*i)%N]=kind[i]};
 for(let i of opt.rows)set(i,'apmpb');
 for(let i of opt.stairs)set(i,opt.short?'sjvhr':'skvqr');
 Object.assign(roles,opt.other);
 const [a,b1,c,d]=opt.split;
 const branch=i=>i>=a&&i<b1||b1<a&&(i>=a||i<b1)||i>=c&&i<d;
 const sweep=(i,j)=>{let row=[];for(let k=i;k!==j;k=(k+1)%N)row.push(q[k]);return row};
 const row=(i,j)=>sweep(i,j).concat([q[j]]);
 const white=opt.short?rgb(2.417,2.456,2.519):rgb(2.287,2.241,2.363);
 function closure(A,B,low,high){
  const r=grid.local(...A,atan2(B[1]-A[1],B[0]-A[0])),w=hypot(B[0]-A[0],B[1]-A[1]);
  if(w<.05)return;
  r.slab(brick,cocoa,0,w,low,high,0,.266);
  for(let h=high;h>low;h-=pitch)r.slab(precast,tan,0,w,h-.556,h,.086,.235)
 }
 if(opt.short){
  const p=[q[a][0],q[b1][1]];
  let ring=row(b1,a).concat([p]),second=row((a+1)%N,b1).concat([p]);
  grid.lid(ring,opt.top,white);grid.lid(second,opt.lower,0xb4b1a9);
  grid.rim(ring,opt.top+.056,.147,.123,cap);grid.rim(second,opt.lower+.056,.148,.119,cap);
  closure(q[a],p,base-1.81,opt.top);closure(p,q[b1],opt.lower-.031,opt.top);
  closure(p,q[a+1],base-1.81,opt.lower)
 }else{
  const corner=opt.id===60922576?[5.572,-4.863]:q[c];
  const p1=row(d,a),p2=row(b1,c),bridge=[...row(a,b1),corner,...row(c+1,d)];
  if(opt.id===60922576){p2.push(corner);closure(q[c],corner,opt.lower-.305,opt.top)}
  for(let ring of [p1,p2,bridge]){
   let h=ring===bridge?opt.lower:opt.top;
   grid.lid(ring,h,ring===bridge?0x8b8985:white);grid.rim(ring,h+.059,.152,.118,cap)
  }
  closure(q[a],q[d],opt.lower-.091,opt.top);closure(corner,q[b1],opt.lower-.091,opt.top)
 }
 // The service enclosures are 1.3–1.4 m above their local roof plates.
 for(const [x,z,w,d,h=opt.top]of opt.cores){
  let shell=grid.local(x,z,0);
  const rr=[[-w/2,-d/2],[-w/2,d/2],[w/2,d/2],[w/2,-d/2]];
  shell.B(precast,shade,0,h+.61,0,w,1.258,d,0,.541,5);
  shell.rim(rr,h+1.271,.089,.125,cap);
  shell.lid(rr,h+1.317,rgb(1.49,1.53,1.61));
  for(let i=0;i<3;i++){
   let u=(rand()-.5)*w*.742,v=(rand()-.5)*d*.723;
   shell.rod(steel,0x6c6762,[u,h+1.294,v],[u,h+1.647,v],.085,.086,8);
   shell.rod(silver,0x9a9285,[u,h+1.604,v],[u,h+1.697,v],.168,.142,8)
  }
  if(w>10){
   shell.B(steel,0x504842,-w*.216,h+1.378,d*.256,1.472,.143,1.19);
   shell.B(silver,0x887e6b,-w*.216,h+1.474,d*.256,1.409,.059,1.139)
  }
 }
 function primary(f,w,i,role,level,count,roof){
  const {slab,B,panel,decal}=f,hue=rand()>.44?cocoa:umber;
  const low=level-3.111;
  const profile=['p','h','j','k','q'].includes(role),tower=role==='v';
  const projected=profile||tower;
  const capY=roof+(projected?.426:.119);
  // Returns beneath the lowest windows are deeply recessed. The upper
  // exposed spandrels wrap right round freestanding corners.
  let mark=i===opt.entry;
  if(mark||tower){
   slab(precast,shade,-.061,w+.061,low,tower?level-.682:level,-.083,.416,.527);
  }else{
   slab(precast,shade,-.061,w+.061,low,level+.458,-.083,.417,.527);
   slab(precast,tan,-.057,w+.057,level-.025,level+.436,.076,.369);
   if(w>.86)decal(damp,0xffffff,0,w,level-.02,level+.421,.082)
  }
  if(mark&&!opt.short){
   const x=opt.entryX||w*.5,W=6.388;
   slab(brick,cocoa,-.012,x-W/2,level,roof,-.025,.339);
   slab(brick,cocoa,x+W/2,w+.013,level,roof,-.025,.339);
   slab(brick,cocoa,x-W/2,x+W/2,level+2.476,roof,-.025,.339);
   access(f,x,.034,W,level,opt.name);
   slab(precast,stone,-.025,w+.025,roof-.436,roof,.114,.323);
   if(opt.entryX){
    opening(f,.26,4.348,level+.51,level+2.334,.044,3,{ac:[0]});
    slab(precast,shade,.241,4.361,level+.436,level+.533,.035,.187)
   }
   return
  }
  if(!opt.short&&roof===opt.lower)slab(precast,shade,-.042,w+.042,level+pitch*2+.328,roof+.039,.054,.311);
  if(role==='walk'||role==='link'||role==='hall'){
   for(let k=0;k<count;k++){
    let h=level+k*pitch;
    let b=h+.342,t=h+2.386;
    slab(brick,cocoa,-.038,w+.038,h-.081,h+.385,.044,.363);
    slab(precast,tan,-.047,w+.048,h+2.36,h+pitch+.437,.095,.32);
    opening(f,.035,w-.031,b,t,0,max(1,round(w/1.374)),{sheers:role!=='walk',vision:wallglass,divider:t-.501})
   }
   return
  }
  if(role==='end'){
   // Less intricately surveyed two-storey end walls of the fourth pod.
   for(let f1 of [0,1]){
    const dir=f1?-1:1;
    let offs=f1?w:0;
    const zone=(u,k,s)=>primary(f.local(offs+(dir>0?u:-u-k),0,0),k,-4,s,level,count,roof);
    zone(.00,w*.15,f1?'b':'a');zone(w*.15,w*.184,'p')
   }
   primary(f.local(w*.334,0),w*.332,-8,'m',level,count,roof);return
  }
  if(role==='v'){
   // Deep concrete cheeks at the glazed stair. The glazing sits between
   // landings, so its transoms are vertically staggered from the suites.
   for(let x of [.108,w-.108])B(precast,tan,x,(low+capY)*.5,.23,.217,capY-low,.751,0,.836,5);
   const sill=level-.682;
   door(f,w*.5,sill,.216,min(1.611,w-.411),2.191);
   B(precast,stone,w*.5,sill+2.301,.166,w-.051,.264,.72,0,.792,5);
   B(steel,cap,w*.5,sill+2.469,.166,w+.008,.081,.783);
   for(let k=0;k<count-1;k++){
    const bottom=sill+2.482+pitch*k,t=bottom+2.176;
    opening(f,.202,w-.203,bottom,t,.191,1,{sheers:false,divider:0,light:true,vision:wallglass});
    slab(precast,shade,.208,w-.208,t-.015,t+.505,.24,.223)
   }
   slab(precast,shade,.18,w-.18,sill+2.482+pitch*(count-1),capY,.263,.31);
   slab(precast,tan,.159,w-.159,low,sill,.266,.251);
   B(steel,0x554f4d,w-.119,(sill+capY)*.5,.677,.076,capY-sill,.104);
   if(w>1.099&&f.at(w*.5,1.338)<sill-.171){
    steps(f,w*.5,.318,w-.129,sill,.519);
    paving(f,w*.5,1.22,4.063,w+.243)
   }
   return
  }
  if(role==='p'||role==null){
   const side=role==null&&w>.924&&w<1.788&&(roles[(i-1+N)%N]==='p'||roles[(i+1)%N]==='p');
   const plain=role==='p'||w<1.818;
   slab(plain?precast:brick,plain?tan:hue,-.042,w+.041,level+.297,capY,0,.319);
   if(role==='p'){
    panel(boards,0xf3f0ed,-.004,w+.004,level+.432,capY-.533,.022,2.672,[rand(),0]);
    slab(precast,stone,-.065,w+.064,capY-.535,capY,.109,.369);
    B(steel,cap,w*.5,capY+.031,.033,w+.156,.083,.247)
   }
   if(side&&w>1.002&&rand()<.697){
    for(let k=0;k<count;k++){
     let h=level+k*pitch;
     opening(f,.087,w-.081,h+.542,h+2.45,.161,1,{ac:[0],recess:.119});
    }
   }
   return
  }
  const large=role==='m',facing=role==='a'||role==='s',wide=['s','r'].includes(role);
  const left=role==='q'||role==='h',wing=role==='k'||role==='q';
  let l,r,num=1,ac=[0];
  if(large){l=.086;r=w-.081;num=max(4,round(w/1.028));ac=[floor(num/2)-1,floor(num/2)]}
  else if(profile){
   let width=wing?min(2.445,.354*w):.876;
   l=left?.146:w-width-.141;r=l+width;
   num=wing?2:1;ac=wing?[left?1:0]:[];
   let x0=left?r+.028:0,x1=left?w:l-.022;
   if(x1-x0>.045){
    slab(precast,tan,x0,x1,level+.391,capY-.047,0,.28);
    panel(boards,0xf7f5e9,x0,x1,level+.428,capY-.493,.012,2.672,[rand(),0])
   }
  }else{
   let size=min(w-.211,1.04);
   let center=wide?(facing?1.235:w-1.235):(facing?w-.745:.745);
   center=max(size*.5+.059,min(w-size*.5-.059,center));
   l=center-size*.5;r=center+size*.5
  }
  for(let k=0;k<count;k++){
   const h=level+pitch*k,baseY=h+.443,t=h+2.409;
   if(mark&&k===0){
    access(f,w*.5,.091,w,level,opt.name,true);
    slab(precast,tan,0,w,h+2.418,h+pitch+.446,.096,.348);
    continue
   }
   let lo=profile?l-.018:0,hi=profile?r+.018:w;
   slab(precast,tan,lo-.043,hi+.043,t-.023,h+pitch+.458,.094,.343);
   if(!profile){
    slab(brick,hue,-.042,l+.007,baseY-.032,t+.009,.006,.231);
    slab(brick,hue,r-.001,w+.042,baseY-.032,t+.009,.006,.231)
   }
   opening(f,l,r,baseY-.001,t-.008,0,num,{ac:k===0&&rand()<.23?[]:ac});
   if(w>3.115&&rand()<.843)decal(damp,0xffffff,lo,hi,t-.011,h+pitch+.448,.104);
   if(k===0&&wide&&w>4.326&&rand()<.452){
    let cx=facing?w-.962:.968;
    B(paint,0xcbc7b6,cx,h+1.219,.051,1.037,.537,.237);
    decal(fins,0x888e92,cx-.459,cx+.459,h+1.015,h+1.423,.176)
   }
  }
  if(profile){
   slab(precast,stone,-.041,w+.044,capY-.531,capY,.096,.381);
   B(steel,cap,w*.5,capY+.027,.023,w+.129,.075,.223)
  }
 }
 for(let i=0;i<N;i++){
  if(opt.short&&i===a)continue;
  const [f,w]=grid.edge(i),isLow=branch(i),top=isLow?opt.lower:opt.top,count=isLow?2:n0;
  const role=roles[i];
  primary(f,w,i,role,base,count,top);
  if(w>3.071&&['p','k','q','r','s'].includes(role)&&i!==opt.entry&&rand()<.754){
   if(!opt.short&&isLow||opt.short&&[32,36,16,20].includes(i))continue;
   shrubs(f,.103,w-.097,.905,.853,.357+rand()*.341)
  }
 }
 if(opt.short){
  const [e,w]=grid.edge(opt.entry);
  lockups(e,w*.5-4.277,6.506,3.121);
  shrubs(e,w+.604,w+5.172,3.058,.769,.435);
  if(opt.id===60922577)lockups(grid.local(6.678,21.191,PI/2),1.143,0,3.174)
 }else{
  const [e,w]=grid.edge(opt.entry),x=opt.entryX||w*.5;
  bench(e,x+(opt.id===60922576?-5.679:5.293),7.142);
  shrubs(e,x-7.731,x-4.329,1.601,.647,.553);
  shrubs(e,x+4.893,x+6.839,1.553,.651,.417)
 }
}
start('five residential halls');
for(const hall of halls)residential(hall);
finish();
