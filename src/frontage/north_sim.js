// Simons Center. The measured screens stand proud of the curtain wall.
// See north_simons.py for both radii and the bridge chord.
{
 const F=start('Simons Center for Geometry and Physics',289263333,.156);
 const {B,lid,rim,rod}=F;
 const fore=F.local(0,0,-.35),south=fore.local(6.122,0),clay=rgb(1.637,2.276,2.614);
 const front=16.617,garden=1.711,entry=-2.327,base=-5.793;
 const plate=0xd0d3cf,sill=0x838d94,slate=0x444c51,bright=0xd9dbd7;
 const blue=0x518890,bluegray=0x69939e,teal=0x32696d;
 const x0=-5.16725,z0=-55.11162;
 const cur=(a,r)=>[x0+r*sin(a),z0+r*cos(a)];
 function chord(P,Q){
  const [x,z]=P,[X,Z]=Q;
  return [F.local(x,z,atan2(Z-z,X-x)),hypot(X-x,Z-z)]
 }
 function profile(a,b,c,r,N){
  let run=[];
  for(let j=0;j<=N;j++)run.push(cur(a+(b-a)*j/N,r+j*c/N));
  return run
 }
 function flat(P,t,b,m,c){
  lid(P,t,c,m);
  for(let j=0;j<P.length;j++){
   let [f,w]=chord(P[j],P[(j+1)%P.length]);
   if(w>.004)f.slab(m,c,-.017,w+.018,b,t,.009,.172)
  }
 }
 function closePolygon(outline,b,t,m,c){
  for(let j=0;j<outline.length;j++){
   const [f,w]=chord(outline[j],outline[(j+1)%outline.length]);
   if(w>.007)f.slab(m,c,-.051,w+.051,b,t,0,.347)
  }
 }
 // Three layers of plate glass, projecting fins and fastened mullions.
 function vision(f,w,b,t,cols,rows,opts={}){
  let {offset=0,back=-1.464,blinds=.131,lum=1,clear=false,detail=false,depth=.062,metal=0x343e46,coat=solar,edge=.044,raw=false}=opts;
  const p=w/cols,h=(t-b)/rows;
  const screen=pick([0x598589,0x46727a,0x547f81,0x508492,0x4b7882]);
  if(!clear){
   const col=rand()<.174?0x45443a:pick([0x132a2d,0x152323,0x213336,0x203139]);
   f.panel(paint,tint(col,lum),-.017,w+.015,b-.016,t+.021,offset+back,1,[0,0],[.493,.487,1.181,1.116]);
   f.quad(paint,0x839496,[0,b,offset],[w,b,offset],[w,b,offset+back],[0,b,offset+back]);
   f.quad(paint,0x717c7a,[0,t,offset+back],[w,t,offset+back],[w,t,offset],[0,t,offset]);
   for(let j=0;j<cols;j++){
    let u=j*p;
    if(rand()<blinds){
     let H=(.447+.525*rand())*(t-b);
     f.panel(pleats,pick([0x8da899,0x739796,0x9eb1ad,0x9fa69f]),u+.031,u+p-.034,t-H,t-.071,offset+back*.402,2.381)
    }else if(rand()<.372&&t-b>2.281){
     const c=offset+back+.027;
     f.panel(bulbs,0xe9dbb9,u+.17*p,u+.763*p,t-.377,t-.327,c)
    }
   }
  }
  for(let i=0;i<cols;i++){
   const l=p*i;
   f.panel(coat,tint(screen,.841+.298*rand()),l-.004,l+p+.008,b-.021,t+.023,offset,1,[0,0],[.734,.722,1.086,1.124]);
   if(raw)continue;
   f.B(steel,metal,l,(t+b)/2,offset-depth/2+.019,edge,t-b+.038,depth);
   if(detail){
    f.B(silver,0xaabbc1,l+.007,(b+t)/2,offset+.027,.013,t-b+.022,.021);
    for(let j=0;j<rows;j++)for(let k of [.27,.728]){
     const y=b+(j+k)*h;
     f.B(silver,bright,l,y,offset+.049,.081,.121,.054)
    }
   }
  }
  f.B(steel,metal,w-.013,(b+t)*.5,offset-depth*.5+.019,edge,t-b,depth);
  for(let j=0;j<=rows;j++){
   const y=b+j*h;
   f.B(steel,metal,w*.5,y,offset+.013,w+.043,j===rows?.071:edge,.076);
   if(detail)f.B(silver,0x788894,w*.5,y+.012,offset+.036,w+.043,.022,.043)
  }
 }
 /* @facade */
 /* @patio */
 /* @garden */
 finish()
}
