// One view convention for the walk, the instant tour and the offline cubemap camera.
// Surveyed ground and bench heights are read from the live scene, never the thumbnail.
const campusSeats=(()=>{
 const list=[
  {id:'sit-pond',at:'roth-pond',name:'罗斯池塘 · 西岸',en:'Roth Pond · West bank',bench:5,turn:-.055,tilt:-.071,watch:[0,1,2,4],fov:54},
  {id:'sit-lawn',at:'melville',name:'图书馆旁的草坪',en:'Library lawn',lawn:[18.35,5.48,-4,-9.44],tilt:.128,portrait:.494,fov:56},
  {id:'sit-picnic',at:'reading-break',name:'野餐毯旁',en:'By the picnic blanket',lawn:[12.96,7.996,13.718,11.1],tilt:-.014,fov:54},
  {id:'sit-steps',at:'steps',name:'斯托勒草阶',en:'Staller Steps',tier:[0,20.3],turn:-.116,tilt:.047,fov:55},
  {id:'sit-east',at:'roth-pond',name:'罗斯池塘 · 东岸',en:'Roth Pond · East bank',bench:3,turn:-.61,tilt:-.083,watch:[6,4,5,0,1,2],fov:53},
  {id:'sit-south',at:'roth-pond',name:'南湾红长椅',en:'South cove',bench:1,turn:-.04,tilt:-.082,watch:[9,10],fov:54},
  {id:'sit-walk',at:'roth-pond',name:'宿舍旁的红长椅',en:'Residence walk',bench:7,turn:-1.16,tilt:.021,fov:57}
 ];
 // Keep the four quick links outside the numbered route.
 const featured=list.slice(0,4);
 function locationOf(D,v){
   let x,y,z,heading;
   if(v.bench!=null){
     const s=D.shoreSeats[v.bench];
     x=s.x+.043*s.facing[0];z=s.z+.043*s.facing[1];
     y=s.seatY+.788;heading=s.yaw+v.turn
   }else if(v.tier){
     const s=D.stallerSeat(...v.tier);
     x=s.x;z=s.z;y=s.h+.775;heading=s.yaw+v.turn
   }else{
     const [u,w,a,b]=v.lawn;
     [x,z]=D.fromLawn(u,w);
     const [tx,tz]=D.fromLawn(a,b);
     y=D.outdoorY(x,z)+.771;heading=Math.atan2(tx-x,tz-z)
   }
   const dx=Math.sin(heading),dz=Math.cos(heading);
   return {...v,eye:[x,y,z],aim:[x+dx*8,y+Math.tan(v.tilt)*8,z+dz*8],
     yaw:Math.atan2(dx,-dz),pitch:v.tilt,zone:'seat',indoor:false}
 }
 // The quick viewer rotates both camera and skybox by yaw. Their common
 // orientation cancels out. Keep the pitch to level the horizon during drags.
 function previews(){
   return featured.map(v=>({...v,yaw:0,pitch:v.tilt,zone:'seat'}))
 }
 function cards(tr){
   return '<div class="seat-grid">'+featured.map((v,i)=>
     '<button type="button" data-seat="'+v.id+'"><img alt="" width="320" height="160" src="tour/seats/'+v.id+'.webp?v=grove3"><span><b>0'+(i+1)+'</b>'+tr(v.en,v.name)+'</span></button>'
   ).join('')+'</div>'
 }
 const icon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5.5h18v6H3zM2 15h20v2H2zM6 11.5V15m12-3.5V15M5 17v3m14-3v3M3 8.5h18"/></svg>';
 return {list,featured,locationOf,previews,cards,icon}
})();
if(typeof module==='object'&&module.exports)module.exports=campusSeats;
