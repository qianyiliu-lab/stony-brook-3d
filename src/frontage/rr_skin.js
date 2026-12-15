// Each elevation has its own measured run of window bands. The course
// numbers run downward from the parapet, approximately 0.305 m per course.
// The seventh bay turns onto the 18-bay frontage along the road.
{
 const westWindows=[[0,3,11.48,15.026],[2,5,7.523,9.621],[4,7,10.64,15.687]];
 const southWindows=[[0,2,11.793,16.02],[1,5,8.615,10.537],[3,6,13.565,17.017],
  [7,12,9.883,14.727],[13,16,7.009,8.834],[15,18,12.43,16.454]];
 const westInlays=[
  [1.91,10.419,17.391],[1.948,7.873,18.179,20.994],[1.83,4.529,18.879],
  [3.923,6.348,13.491,18.101,20.973],[4.264,9.661,17.471],[7.028,16.389],[.883,5.262,8.258,17.151]];
 const southInlays=[
  [1.921,4.998,7.421,9.219,17.412,20.119],[5.868,20.94],[3.758,11.661,16.719],
  [.804,6.939,20.477],[4.667,17.949],[6.648,8.757,16.972],[4.391,7.281,13.981,19.21],
  [1.056,6.899,18.464],[3.568,17.299],[.927,4.353,17.49],[3.153,18.272],[.981,5.232,17.388],
  [5.671,10.188,14.716],[1.021,12.907,18.943],[3.053,15.081],[4.884,19.43],[2.366,18.671],[4.894,10.883,20.9]];
 const scarlet=[0xb04b4e,0xa94145,0xb74d4c,0x984047,0xb5494b,0x9c4045,0xba5751,0x993e42];
 const tones=[0x605d65,0x575960,0x50515b,0x704c52,0x53555c];
 let serial=0;
 function cassette(f,l,r,b,t,c,detail){
  if(t-b<.025||r-l<.053)return;
  const d=.006+.011*rand();
  f.panel(lacquer,c,l+.009,r-.009,b+.009,t-.009,d,4.112,[l*.244,t*.244],[.923,.923,1,.993]);
  // A folded lower edge catches light independent of the broad face.
  f.quad(lacquer,c,[l+.009,b+.009,d],[r-.009,b+.009,d],[r-.009,b-.003,-.024],[l+.009,b-.003,-.024],4.112);
  if(detail){
   f.quad(lacquer,tint(c,.71),[l+.009,b+.009,d],[l+.009,b+.009,-.019],[l+.009,t-.009,-.019],[l+.009,t-.009,d],4.112)
  }
 }
 function cladding(f,N,b=band,t=parapet,windows=[],grey=[],opts={}){
  const {detail=false,active=false,h=22,offset=0,main=true}=opts;
  const dx=(f.w-offset)/N,H=(t-b)/h,level=u=>t-u*H;
  for(let i=0;i<N;i++){
   const x=offset+i*dx;
   const clear=windows.filter(([a,d])=>a<=i&&i<d).map(([a,d,c,k])=>[c,k,2]);
   const dark=grey[i]||[1.894+2.384*rand(),6.823+2.951*rand(),14.827+3.472*rand(),21.011];
   const order=dark.map(y=>[y,min(h,y+.968),1]).filter(([u,v])=>u<h-.091&&!clear.some(([l,r])=>v>l&&u<r));
   order.push(...clear,[h,h,2]);order.sort((a,b)=>a[0]-b[0]);
   const cover=(u,v)=>{
    if(v-u<.041)return;
    const l=x,r=x+dx,m=max(1,round((v-u)/1.879));
    for(let j=0;j<m;j++){
     const a=u+(v-u)*j/m,d=u+(v-u)*(j+1)/m;
     const w=(++serial+i*3)%11;
     let colour=detail?(w<3?scarlet[w]:pick(scarlet)):pick(seams[i%2]);
     cassette(f,l,r,level(d),level(a),colour,detail)
    }
   };
   let last=0,opaque=0;
   for(const [g,G,type]of order){
    cover(last,g);
    if(type===2){
     const bottom=level(g),end=level(opaque);
     if(end-bottom>.012)f.panel(thinScreen,0x3a2929,x-.006,x+dx+.006,bottom,end,-.026);
     opaque=G
    }else cassette(f,x,x+dx,level(G),level(g),pick(tones),detail);
    last=G
   }
  }
  for(const [a,d,g,k]of windows){
   const x=offset+a*dx,r=offset+d*dx,y=level(k),Y=level(g);
   const height=Y-y;
   for(let u of [x,r])f.B(thinScreen,0x403a3c,u,(Y+y)*.5,-.134,.044,height+.018,.291);
   for(let h of [y,Y])f.B(thinScreen,0x303338,(x+r)*.5,h,-.143,r-x+.033,.049,.298);
   glazed(f,x+.028,r-.028,y+.016,Y-.016,d-a,-.124,{closed:!active,thick:detail,bars:0x393c40,vision:active?wallglass:glass});
   if(!active)for(let i=0;i<d-a;i++){
    if(rand()<.24)f.panel(pleats,0x989692,x+dx*i+.086,x+dx*(i+1)-.086,Y-height*.837,Y-.073,-.466,1.78);
    if(rand()<.415)f.B(bulbs,0xe1cfaf,x+dx*(i+.5),Y-.226,-.737,dx*.513,.019,.087)
   }
  }
  if(main)f.B(zincMetal,0x6c6970,f.w*.5,t+.027,-.061,f.w+.124,.079,.269);
  f.B(thinScreen,0x403d3c,(offset+f.w)*.5,b-.016,-.073,f.w-offset+.081,.068,.261);
  if(main){
   const l=offset,r=f.w;
   f.B(steel,0x604e54,l+.003,(t+b)*.5,-.063,.027,t-b,.136);
   f.B(steel,0x58484b,r-.006,(t+b)*.5,-.063,.027,t-b,.136)
  }
 }
 const zincMetal=steel;
 cladding(west,7,band,parapet,westWindows,westInlays,{detail:true,active:true});
 cladding(south,18,band,parapet,southWindows,southInlays,{detail:true,active:true});
 // Street level, eastern half, with two rows of offset openings.
 cladding(south,10,-4.354,band,[[1,5,5.31,9.126],[3,6,1.833,3.216],[6,9,5.873,8.624]],[],{h:12.1,offset:24.338,main:false,active:true});
 cast(west,'WALTER J. HAWRYS',17.923,band+.236,.047,2.814,.191,letter,.039);
 cast(south,'CAMPUS RECREATION CENTER',2.945,band+.236,.048,5.696,.193,letter,.039);
 cladding(faces[1],3,-4.227,parapet,[[0,2,12.431,16.454],[1,3,21.92,25.119]],[],{h:33});
 cladding(faces[2],2,-4.233,parapet,[[0,2,11.41,14.977]],[],{h:33});
 // Long west wall, increasing exposed base as grade falls northward.
 cladding(spine,15,band,parapet,[[0,3,8.539,11.377],[5,10,5.071,8.316],[8,12,11.238,14.98],[13,15,10.638,15.714]]);
 const lowSpine={...spine,w:spine.w-8.262};
 cladding(lowSpine,11,-3.468,band,[[0,5,2.496,4.934],[4,8,5.91,8.451],[8,11,3.019,5.988]],[],{h:9.441,main:false,offset:0});
 // The lower red strip ends at the angled curtain wall. Its last bays
 // are replaced by the translucent west vestibule in rr_rooms.js.
 cladding(faces[9],11,-4.917,parapet,[[0,3,5.234,8.136],[4,8,12.51,15.617],[2,7,23.9,26.929],[8,11,23.674,26.121]],[],{h:36});
 cladding(faces[8],6,-4.581,parapet,[[0,2,11.632,15.63],[3,6,9.021,11.578],[1,4,22.119,24.427]],[],{h:35});
 cladding(faces[7],1,-4.689,parapet,[],[],{h:35});
 cladding(faces[6],14,-4.889,4.731,[[1,6,5.34,8.87],[8,12,10.027,13.366],[5,9,22.716,25.894]],[],{h:31});
 cladding(faces[5],7,-4.187,4.731,[[1,5,6.336,9.524],[4,7,14.762,17.829]],[],{h:29});
 cladding(faces[4],5,-4.542,4.723,[[0,2,4.664,7.277]],[],{h:30});
 for(let i of [1,2,4,5,6,7,8,9]){
  const f=faces[i];
  const top=[-3.69,-4.181,-4.201,-4.072,-4.519,-4.166,-4.859,-4.66,-4.552,-4.887][i];
  if(i===4){
   darkWall(f,0,6.774,-7.156,top);
   darkWall(f,9.819,f.w,-7.156,top);
   lobby(f,8.287,-5.69,.7,2.95,2.28)
  }else darkWall(f,0,f.w,-7.183,top);
  addWall(f,0,f.w,-.114)
 }
 darkWall(spine,0,lowSpine.w,-7.34,-3.443);
 darkWall(south,24.276,south.w,-6.849,-4.333);
 addWall(south,24.27,south.w,-.144);
 addWall(spine,0,lowSpine.w,-.136);
 B(cmu,oxide,24.316,-1.36,40.697,4.763,8.767,5.766,0,.724,3.202)
}
