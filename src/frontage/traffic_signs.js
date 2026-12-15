// Lot numbers follow the published west campus diagram only where the lot
// has a clear match. No person, restriction, price or live status is given.
const lotSigns={
 54479982:['LOT 13',0x92212b],54509112:['LOT 28',0x344d62],
 836164472:['LOT 13A',0x92212b],
 836164479:['LOT 11',0x92212b],836164480:['LOT 10',0x92212b]
};
const panels=new Skin();
const signArt=canvasFor(1280,768,(ctx,w,h)=>{
 const W=w/5,H=h/2;
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(let j=0;j<data.roads.posts.length;j++){
  const [i]=data.roads.posts[j],pair=lotSigns[i]||['PARKING',0x35506a],c='#'+pair[1].toString(16);
  ctx.save();ctx.translate(W*(j%5),H*floor(j/5));
  ctx.fillStyle='#e7e8e3';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#533c36';ctx.lineWidth=3;ctx.strokeRect(8,8,W-16,H-16);
  ctx.fillStyle='#952737';ctx.fillRect(15,15,W-30,52);
  ctx.fillStyle='#f6f4ea';ctx.font='bold 26px Arial';ctx.fillText('Stony Brook',W/2,42);
  ctx.fillStyle=c;ctx.fillRect(15,75,W-30,166);
  ctx.fillStyle='#f8f7ea';ctx.font='bold 147px Arial';ctx.fillText('P',W/2,168);
  ctx.fillStyle='#232834';ctx.font='bold 44px Arial';ctx.fillText(pair[0],W/2,291);
  ctx.fillStyle='#4c4c4c';ctx.font='bold 21px Arial';ctx.fillText('WEST CAMPUS',W/2,341);
  for(let v of [89,229]){
   ctx.fillStyle='#5b5454';ctx.beginPath();ctx.arc(W/2,v,3.791,0,2*PI);ctx.fill()
  }
  ctx.restore()
 }
},false);
for(let j=0;j<data.roads.posts.length;j++){
 const [id,x,z,a]=data.roads.posts[j];
 if(id===833685289||id===833685290)continue;
 const y=ground(x,z),base=coord(x,z,a),p=(u,v,d=0)=>{
  const [X,Z]=base(d,-u);return [X,y+v,Z]
 };
 const at=(u,v,d,w,h,t,c)=>posts.box(...p(u,v,d),t,h,w,c,a);
 const color=id===54509112?0x65696a:0x616665;
 posts.tube(p(0,-.014),p(0,.062),.136,0xb0a899,10,.127,true);
 at(0,1.151,0,.059,2.207,.045,color);
 at(0,1.141,-.027,.026,2.185,.017,0x404749);
 for(const h of [1.703,2.148])at(0,h,.028,.26,.044,.028,0x737976);
 at(0,1.911,.051,.51,.764,.018,0xa1a39d);
 const l=(j%5+.008)/5,r=(j%5+.992)/5,t=1-(floor(j/5)+.008)/2,b=t-.491;
 const uv=[[l,b],[r,b],[r,t],[l,t]],normal=[cos(a),0,sin(a)];
 const v=(u,h)=>p(.252*u,1.911+h*.379,.0616);
 panels.q(v(-1,-1),v(1,-1),v(1,1),v(-1,1),0xffffff,normal,null,uv)
}
put(panels.geometry(),mat('parking sign panels',{map:signArt,roughness:.36}),'Road • identification panels');
