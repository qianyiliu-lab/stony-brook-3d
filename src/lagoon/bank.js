/* Roth Quad. The mown banks in regatta photographs have an irregular,
 * slightly undercut sod edge rather than a line of exposed polygon boulders.
 * Recessed moist soil, young roots, rank grass, litter. Dimensions in metres.
 */
function pondMargins(T,parent,D){
 const shore=new T.Group();shore.name='Roth • autumn littoral';parent.add(shore);
 const helper=new Fabric(T,shore);
 const soil=helper.surface('Roth • damp loam',{roughness:.86,side:T.DoubleSide});
 const clover=helper.surface('Roth • clover bank',{roughness:.852,side:T.DoubleSide});
 const moss=helper.surface('Roth • moss and turf',{side:T.DoubleSide,roughness:.877});
 const leaves=helper.surface('Roth • fallen willow and oak',{roughness:.615,side:T.DoubleSide});
 const level=D.siteSurvey.pond,line=D.water[2],length=line.length-1;
 const {hypot,sin,cos,PI,min,max,sqrt}=Math;
 let seed=510237,walk=0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+rand()*(b-a);
 const pick=colors=>colors[Math.floor(rand()*colors.length)];
 const edge=[];
 const twig=helper.surface('Roth • fine willow roots',{roughness:.712});
 for(let i=0;i<length;i++){
   let [x,z]=line[i],[X,Z]=line[i+1],l=hypot(X-x,Z-z),count=Math.ceil(l/.091);
   for(let j=0;j<count;j++){
      let t=j/count;
      edge.push([x+(X-x)*t,z+(Z-z)*t,walk+t*l])
   }
   walk+=l;
 }
 const colors=[0x695835,0x504028,0x473325,0x785c3c,0x51422c];
 const accents=[0xa7943a,0xe1a72b,0x834822,0x7a541c,0x894119,0x963718,0xb67d27];
 const greens=[0x668033,0x736c35,0x545f24,0x5d772d,0x526123,0x978738,0x587337,0x918638];
 const P=helper.part(soil),B=helper.part(moss),C=helper.part(leaves),R=helper.part(clover);
 const n=edge.length;
 function v(b,x,y,z,nx,ny,nz,col,u,w,a){
   let l=hypot(nx,ny,nz)||1;
   return helper.pt(b,x,y,z,nx/l,ny/l,nz/l,col,u,w,a)
 }
 function litter(x,y,z,angle,r,wet=false){
   let i=C.p.length/3,dx=cos(angle),dz=sin(angle),tint=pick(accents);
   const rise=r*(wet?.075:range(.079,.37)),slip=wet?-.013:range(-.19,.19);
   for(const [u,w,up,a] of [[0,0,1,.84],[.92,0,1.15,1.23],[.196,-.42,.7,.97],[-.523,-.38,.35,.87],[-1,0,0,.48],[-.553,.32,.81,.66],[.238,.46,1.29,.99]]){
      v(C,x+dx*r*u-dz*r*w,y+rise*up+u*r*slip,z+dz*r*u+dx*r*w,
         -slip*dx+dz*w*.52,1,-slip*dz-dx*w*.52,tint,.5+.5*u,.5+w,a*(wet?.612:1.))
   }
   for(let m=0;m<6;m++)C.i.push(i,i+1+m,i+1+(m+1)%6)
 }
 for(let i=0;i<n;i++){
   const [x,z,s]=edge[i],a=edge[(i+n-2)%n],b=edge[(i+2)%n];
   const l=hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;
   const nx=-tz,nz=tx;
   let eroded=sin(s*2.1+.43*cos(s*13.21))*.067+sin(s*11.)*.027+range(-.029,.018);
   const top=level+.164+.032*cos(s*2.456)+.016*sin(s*5.614)+range(-.022,.023);
   const thickness=.046+.018*sin(s*12.437)+rand()*.019,lip=eroded-.031;
   const patch=.66+.26*sin(2.6*s)+.23*cos(s*7.678);
   const turf=pick(greens),earth=pick(colors);
   for(const [u,h,ny,col,gain] of [
       [-.241+eroded,level-.112,.642,0x241e12,.49],
       [-.125+eroded,level-.02,.454,0x302016,.68],
       [-.045+eroded,level+.038,.761,earth,.73],
       [.032+eroded,top-thickness-.044,.554,earth,.636],
       [.05+eroded,top-thickness,-.178,0x34281a,.55],
       [lip,top-.042,.05,0x493720,.653],
       [lip-.019,top-.006,.598,turf,.762],
       [lip+.067,top+.009,3.56,turf,.955],
       [lip+.21,top+.006,5.27,turf,.978],
       [lip+.46,top+.061,4.83,turf,.909],
       [lip+.754,top+.018,1.82,earth,.698]]){
      const dx=range(-.178,.178);
      const pos=P.p.length/3%11;
      let strength=gain*range(.771,1.32);
      const xx=x+nx*u,zz=z+nz*u,xn=-nx+tx*dx,yn=ny+.39*rand(),zn=-nz+tz*dx;
      let j=v(P,xx,h,zz,xn,yn,zn,col,s*.938,u+h*.85,strength)
      if(pos>4)v(R,xx,h,zz,xn,yn,zn,col,s*.938,u+h*.671,strength);

      if((j+1)%11===0){
        for(let k=0;k<5;k++){
           let q=i*11+k,o=(i+1)%n*11+k;
           P.i.push(q,q+1,o,q+1,o+1,o)
           q=i*6+k;o=(i+1)%n*6+k;
           R.i.push(q,q+1,o,q+1,o+1,o)
        }
      }
   }
   // Roots crossing the waterline appear in patches, under small overhangs.
   if(rand()<.34*patch){
     const y=top-.02,root=pick(colors),d=range(.017,.061);
     helper.rod(twig,root,[x+nx*(lip+d),y,z+nz*(lip+d)],
        [x+nx*(lip-d)+range(-.028,.021),level+range(-.03,.068),z+nz*(lip-d)],.0072,.0014,4,false)
   }
   const number=Math.max(1,Math.round(7+11*patch));
   for(let j=0;j<number;j++){
     const k=rand(),along=range(-.05,.05),w=.0036+rand()*.0087;
     const a=range(0,2*PI),normal=pick(greens),tuft=lip+.276*k;
     const xx=x+tx*along+nx*tuft,zz=z+tz*along+nz*tuft;
     const over=k<.383,H=range(.033,.136)*(.66+.401*patch),r=range(.024,.096);
     const p=r*cos(a)-(over?.067*nx:0),q=r*sin(a)-(over?.067*nz:0);
     const ex=w*sin(a)*.5,ez=-w*cos(a)*.5,y=top-.014+.018*k;
     const o=B.p.length/3;
     for(let [t,side] of [[0,-1],[0,1],[.53,-1],[.53,1],[1,0]]){
        const f=.8*t*t+.2*t;
        let Y=y+H*(.96*t+.25*sin(PI*t)-(over?1.635*t*t:0));
        v(B,xx+p*f+ex*side,Y,zz+q*f+ez*side,
          .62*cos(a)+.48*side*sin(a),.99+f,-.53*sin(a)-.28*side*cos(a),
          normal,side*.5+.5,t,.314+t*range(.649,1.18))
     }
     B.i.push(o,o+3,o+1,o,o+2,o+3,o+2,o+4,o+3);
   }
   if(rand()<.548){
      const pos=lip+rand()*.57;
      let xx=x+nx*pos,zz=z+nz*pos;
      litter(xx,max(top+.041,D.groundAt(xx,zz)+.026),zz,range(0,6.28),range(.037,.089))
   }
   if(rand()<.157){
      const pos=-.16-rand()**1.85*1.359;
      litter(x+nx*pos,level+.005,z+nz*pos,range(0,6.28),range(.021,.055),true)
   }
 }
 // Remove the upper strip's unused duplicate vertices before export.
 const q=new Map(),compact={p:[],n:[],t:[],i:[],c:[]};
 for(const old of P.i){
    if(!q.has(old)){
       const i=compact.p.length/3;
       q.set(old,i);
       for(let k of ['p','n','t','c']){
         let dim=k==='t'?2:3;
         for(let j=0;j<dim;j++)compact[k].push(P[k][dim*old+j]);
       }
    }
    compact.i.push(q.get(old))
 }
 helper.parts.set(soil,compact);
 helper.flush();
 return shore;
}
