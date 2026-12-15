// Seven nosings turn the corner without a gap. All walk heights refer
// to the top of the concrete. The recessed door threshold is 3.19 m
// behind the first row of piers.
{
 const ht=-.742,base=-1.915,X=15.055,V=-2.574,run=2.673;
 const pitch=(ht-base)/7,length=run/7;
 const left=1.864,right=6.233;
 const shade=tint(form,.74);
 clearLights(F,-1.989,26.572,-11.852,13.153);
 clearLights(F,37.116,43.592,-13.161,-5.313);
 const ledge=(u,v,U,Z,h,c)=>{
  B(precast,c,(u+U)*.5,(h-2.693)*.5,(v+Z)*.5,U-u,h+2.693,Z-v,0,.717,5);
  flagstone(F,u,U,v,Z,{step:1.316,m:flags,level:()=>h+.008,scale:4.59,c:0xe4e0db});
  walkHeight(F,u,U,v,Z,()=>h+.012)
 };
 ledge(main-3.234,-1.719,left,back+.005,ht,form);
 ledge(left,V,X,back+.005,ht-.002,form);
 ledge(X,right,23.674,back+.005,ht-.004,form);
 ledge(23.675,right,26.857,9.993,ht-.007,form);
 const band=0xf8c043;
 for(let j=0;j<7;j++){
  const U=X+(j+1)*length,Z=V-(j+1)*length;
  const W=U-left,D=right-Z,x=U-W*.5,z=Z+D*.5,t=ht-j*pitch;
  const c=tint(form,.868+.124*rand());
  B(precast,c,x,t-.143,z,W,.283,D,0,.819,5);
  B(precast,c,x,t-.023,Z+.035,W+.047,.054,.107,.009,.776,5);
  B(precast,c,U-.035,t-.023,z+.019,.113,.054,D-.004,.009,.778,5);
  B(paint,band,x,t-.024,Z-.021,W+.051,.057,.019);
  B(paint,band,U+.026,t-.024,z+.014,.015,.057,D+.021);
  B(paint,band,x,t+.008,Z+.014,W+.036,.011,.061);
  B(paint,band,U-.013,t+.01,z+.026,.065,.012,D-.011);
  for(let u=left+3.412;u<U-.065;u+=3.412)B(paint,0x827565,u,t+.004,Z+length*.5,.017,.009,length);
  for(let v=right-3.286;v>Z+.081;v-=3.286)B(paint,0x827565,U-length*.5,t+.004,v,length,.009,.018)
 }
 walkHeight(F,left,X+run,V-run,right,(u,v)=>ht+.009-pitch*min(6,max(0,floor(max(u-X,V-v)/length))));
 // Rail-free planters and the weathered shuttered walls seen at the ESS
 // stairs. The principal planting bed continues behind the wing wall.
 function tub(u,v,U,Z,h,plant=false){
  const w=U-u,d=Z-v,x=U-w*.5,z=Z-d*.5;
  B(precast,stained,x,(h-2.686)*.5,z,w,h+2.686,d,0,.653,5);
  const q=[[u,v],[u,Z],[U,Z],[U,v]];
  for(let j=0;j<4;j++){
   const [a,b]=q[j],[t,y]=q[(j+1)%4],W=hypot(t-a,y-b);
   const f=F.local(a,b,atan2(y-b,t-a)),n=max(1,round(W/2.132)),dx=W/n;
   for(let i=0;i<n;i++){
    const hue=tint(pale,.796+.367*rand());
    f.panel(precast,hue,i*dx+.012,(i+1)*dx-.012,-2.481,h-.061,.009,4.893,[.731*rand(),.624*rand()],[.456,.469,.961,.912]);
    f.panel(damp,0x7e786e,i*dx+.017,(i+1)*dx-.017,h-.186,h-.067,.019,2.331,[i*.23,.552],[.617,.73,.41,.453]);
    for(let s of [.181,.816])for(let t of [h-.26,h-.783]){
     const x=(i+s)*dx;
     f.panel(paint,0x5d5d59,x-.013,x+.013,t-.013,t+.014,.014)
    }
   }
   f.B(precast,form,W*.5,h-.027,-.068,W+.066,.104,.217,.012,.831,5)
  }
  if(plant)B(mulch,0xc5b6a9,x,h+.013,z,w-.226,.021,d-.231,0,.768,2.63);
  else B(precast,form,x,h-.016,z,w-.148,.059,d-.147,0,.791,5)
 }
 tub(1.177,-1.896,4.381,1.109,.223);
 tub(main,-1.986,1.195,-1.635,.006);
 tub(11.638,right,22.322,10.438,-.094,true);
 tub(22.291,right,28.426,7.09,-.133,true);
 tub(17.574,10.337,17.972,back,.013);
 // Right-hand return to the low wing.
 flight(F.local(26.856,0,-PI/2),-9.992,-7.079,0,2.678,ht,-1.749,6,true,shade);
 // Tree canopy built around the small clump of returns in the raised
 // planter. The small Japanese maple retains its red-leaf accent.
 function maple(u,v,h,height,red=false){
  const f=F.local(u,v,rand()*6),bark=pick([0x685045,0x5f4943,0x74645a]);
  const fan=R.part(foliage),leafColors=red?[0xb3422c,0x992f23,0xc44b2b,0xb04424,0xa23a26]:[0x6a7738,0x7a8b3e,0x627b33,0x889649,0x91a55a];
  const branch=(x,y,z,a,r,level)=>{
   const n=level===0?5:level===1?4:3;
   for(let i=0;i<n;i++){
    const A=a+(rand()-.5)*.501+(level?(i-(n-1)*.5)*.799:i*2*PI/n);
    const d=height*(.106+.216*rand())*(1-.175*level);
    const X=x+cos(A)*d,Z=z+sin(A)*d;
    const Y=y+height*(.236+.183*rand()-.085*level);
    if(!level){
     const M=[(x+X)*.5+.183*cos(A+2.176),(y+Y)*.5-.083,(z+Z)*.5+.196*sin(A+2.176)];
     f.rod(paint,bark,[x,y,z],M,r,r*.816,6);
     f.rod(paint,bark,M,[X,Y,Z],r*.812,r*.593,5)
    }else f.rod(paint,bark,[x,y,z],[X,Y,Z],r,r*.582,5);
    if(level<2){branch(X,Y,Z,A,r*.583,level+1);continue}
    for(let j=0;j<10;j++){
     const m=A+j*.842,s=height*(.201+.229*rand());
     const r=height*(.046+.081*rand()),offset=s*(rand()-.469)*1.118;
     const nx=sin(m+f.a),nz=-cos(m+f.a),ny=.317+.917*rand(),length=hypot(1,ny);
     const c=tint(pick(leafColors),.737+(Y-h)*.137+.496*rand());
     const off=fan.p.length/3,tilt=-.533+1.047*rand();
     for(let [i,k]of [[-1,0],[1,0],[1,1],[-1,1]]){
      const U=X+r*cos(m)+s*i*.5*cos(m)-tilt*k*s*sin(m);
      const V=Z+r*sin(m)+s*i*.5*sin(m)+tilt*k*s*cos(m);
      R.pt(fan,...f.p(U,Y+offset+s*(k-.361),V),nx/length,ny/length,nz/length,c,(1+i)*.5,k,k?1.181:.663)
     }
     fan.i.push(off,off+1,off+2,off,off+2,off+3)
    }
   }
  };
  f.rod(paint,bark,[0,h-.116,0],[.072,h+height*.324,.031],.111,.068,8);
  branch(.072,h+height*.31,.031,rand(),.047,0)
 }
 maple(13.94,8.457,-.091,2.893,true);
 maple(17.925,8.281,-.091,3.662);
 maple(20.772,8.562,-.091,3.147);
 for(let i=0;i<38;i++)switchgrass(F,12.14+9.805*rand(),6.464+rand()*3.669,-.097,.371+.379*rand(),i%4!==1);
 const boxes=[
  [main-1.596,-6.322,3.561,9.816],[main-1.423,back-9.92,.821,1.589],
  [2.778,-.397,3.247,3.009],[-.621,-1.809,3.348,.329],[16.981,8.33,10.686,4.147],[25.361,6.643,6.134,.858],[17.758,11.283,.423,1.711],[26.761,11.124,6.224,2.398]
 ];
 // The walkable portal extends under the overhang, stopping at the glazing.
 boxes.push([main-3.245,5.023,.342,13.899],[main-1.33,back-.066,3.009,.254]);
 for(let i=1;i<=3;i++)boxes.push([main-.433,back-i*(back-finishLine)/5,1.281,.576]);
 passThrough(F,main-3.493,29.987,-10.718,back-.041,boxes);
 const bins=entry.local(9.92,-1.423);
 for(let sign of [-1,1]){
  const x=sign*.416;
  bins.rod(steel,sign===1?0x474951:0x1c4474,[x,ht,0],[x,ht+.864,0],.308,.345,12);
  bins.rod(steel,0x23272d,[x,ht+.857,0],[x,ht+.986,0],.359,.312,12);
  bins.rod(steel,0x161b1e,[x,ht+.977,0],[x,ht+.997,0],.24,.24,12);
  bins.B(steel,0xbcbcbc,x,ht+.57,.321,.201,.149,.017)
 }
 mushroomLamp(F,14.523,-10.172,4.268,-1.939);
 // Small north service porch.
 B(precast,form,-1.147,-3.603,-52.551,2.272,1.899,5.856,0,.755,5);
}
