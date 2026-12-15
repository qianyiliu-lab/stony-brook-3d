// The 1971 additions enclose an older, lower volume. The west well,
// maintenance deck, penthouse and gallery are on different levels.
// Positions in the Staller grid, metric. See relief/match.py and drone.json.
function melvilleRoof(F,p,court,base){
 const {T,L,plane,hatch,ribbon,raw,clay,concrete,common,clinker,pc,metal,silver,interior,
        grille,clerestory,trim,vent,rubber,alloy,light}=F;
 const {B}=base,deck=20.80;
 let seed=10918457;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const mix=(a,b)=>a+(b-a)*rand(),choose=a=>a[Math.floor(rand()*a.length)];
 const rect=(x1,z1,x2,z2)=>[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
 const frames=group('Melville • sloping roofs and plant rooms',L);
 frames.position.set(93,0,-46);frames.rotation.y=-.157;
 const fab=new Fabric(T,frames);
 const hardware=fab.surface('Melville • crimped flashings',{metalness:.5,roughness:.312});
 const barrier=fab.surface('Melville • slate walking strips',{roughness:.854});
 const panel=fab.surface('Melville • wired glass monitors',{roughness:.21,metalness:.27});
 hardware.userData.rolledRoof='Steel';
 panel.userData.rolledRoof='Pane';
 const enamel=fab.surface('Melville • chalking enamel returns',{roughness:.568,metalness:.087});
 enamel.userData.rolledRoof='Enamel';
 const opal=fab.surface('Melville • opal roof diffuser',{side:T.DoubleSide,transparent:true,opacity:.61,
  roughness:.316,metalness:.082,depthWrite:false,emissive:0xb6deef,emissiveIntensity:.073});
 // Reconstruct all tiers on a common site-locked weathering atlas.
 const sheet=mat('Melville • bituminous membranes',0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.79});
 sheet.userData.rolledRoof='Melville';
 const truss=plane(L,0,0,-pi/2);
 function roofing(poly,y,colour,holes=[]){
   const q=new Surface();
   cap(poly,holes,y,colour,q);
   for(let i=0;i<q.v.length;i+=3){
     let x=q.v[i],z=q.v[i+2];
     q.uv[i/3*2]=(x+124.)/120.;q.uv[i/3*2+1]=1.-(z+52.)/120.;
   }
   return mesh(frames,'Melville • membrane '+y.toFixed(2)+' m',q.geom(),sheet)
 }
 roofing(p,deck,0xffffff,[court]);
 for(let j=0;j<4;j++){
   // A lower inner court of narrow vertical lights in umber brick, with
   // cast sill stones running continuously around the mezzanine. Look inwards.
   const P=court[j],Q=court[(j+1)%4],w=hypot(Q[0]-P[0],Q[1]-P[1]);
   const y0=j===3?4.78:11.94;
   const f=plane(L,...P,atan2(Q[1]-P[1],Q[0]-P[0]));
   const edge=.286;
   const n=Math.round(w/1.524),unit=w/n;
   const rows=j===3?[[5.46,7.71],[9.24,11.66],[13.19,15.83],[17.038,19.262]]:
              j===1?[[16.79,19.274]]:[[13.19,15.83],[17.038,19.262]];
   let low=y0;
   for(const [bottom,top] of rows){
     f.B(w*.5,(low+bottom)*.5,-edge/2,w+.038,bottom-low,edge,clinker,clay);
     const W=.619,depth=.197;
     for(let a=0;a<=n;a++){
       let x=a*unit,span=unit-W;
       f.B(x+(a===0?span*.25:a===n?-span*.25:0),(bottom+top)/2,-edge/2,
          !a||a===n?span*.5:span,top-bottom,edge,raw(clinker,mix(.93,1.03)),clay);
       if(a===n)break;
       const m=x+unit*.5;
       f.B(m,(bottom+top)/2,-depth-.026,W+.015,top-bottom,.058,choose([0x1b2127,0x202a32,0x39464d,0x303637,0x272d33]),metal);
       if(rand()<.281){
         let h=mix(.2,.92)*(top-bottom);
         f.B(m,top-h/2,-depth+.006,W-.055,h,.022,choose([0x675d4c,0x786c58,0x5f655e,0x80776d]),interior)
       }
       f.B(m,(bottom+top)*.5-.513,-depth+.068,W,.064,.061,trim,metal);
       f.B(m,bottom+.016,-.069,W+.084,.069,.263,0x605850,interior)
     }
     low=top
   }
   f.B(w*.5,(low+deck)/2,-edge/2,w+.044,deck-low,edge,clinker,clay);
   f.B(w*.5,20.86,-.073,w+.076,.134,.387,0x3b3b3f,interior);
   if(j!==1)f.B(w*.5,16.36,-.052,w+.069,.16,.565,0xb2a99c,interior);
   f.B(w*.5,20.03,.002,w,.065,.046,0x463631,interior);
   for(let i=0;i<7;i++)f.B(w*(i+.5)/7,18.876,.009,.014,3.762,.022,0x453731,interior);
 }
 roofing(rect(-99.98,-27.2,-89.5,37.09),4.805,0xf5e8d3);
 B(-89.57,8.775,4.93,.272,8.069,64.29,common,clay);
 for(let i=0;i<13;i++){
   const v=-24.3+4.89*i;
   B(-89.758,8.749,v,.152,8.13,.452,common,clay);
   for(let y of [6.147,10.15]){
     B(-89.809,y,v+.015,.042,2.167,3.376,0x2d393e,interior);
     for(let j of [-1,0,1])B(-89.861,y,v+j*.835,.09,2.211,.089,0x58534d,metal)
   }
 }
 // The central lower roof is not a second skylight. The bright blue
 // inspection walkways are short, discontinuous strips over the felt.
 const core=rect(-77.575,-16.326,-58.504,25.508);
 const well=rect(-89.69,-27.17,-39.115,37.073);
 roofing(well,12.82,0xeae8f0,[rect(-47.932,-25.34,-39.172,35.19),core]);
 B(-68.92,12.561,4.961,41.548,.501,64.191,0x62605b,interior);
 for(let t of [-26.306,36.133])B(-43.63,12.556,t,9.129,.502,1.847,0x655d55,interior);
 for(let x of [-89.56,-48.12])B(x,12.902,4.964,.198,.245,64.29,0x433e38,metal);
 const pal=[0x379db9,0x47c0d7,0x46afcd,0x359eca,0x44bed9,0x5fc1c0,0x3996b2,0x3d8796];
 function dashed(x0,x1,z0,z1,rows,along,pitch){
   const span=along?x1-x0:z1-z0;
   for(let i=0;i<rows;i++){
     let pos=(i+.5)/rows;
     let phase=rand()*.81;
     for(let d=-phase;d<span;d+=pitch){
       if(rand()<.047)continue;
       let left=Math.max(.09,d+.11),right=Math.min(span-.15,d+pitch-mix(.131,.34)),len=right-left;
       if(len<.38)continue;
       let x=x0+(along?(right+left)*.5:pos*(x1-x0)),z=z0+(along?pos*(z1-z0):(right+left)*.5);
       // A raised protective lip catches only grazingly lit glints.
       fab.block(barrier,choose(pal),x,12.846,z,along?len:.184,.048,along?.184:len)
     }
   }
 }
 dashed(-89.26,-77.83,-16.26,25.38,9,false,3.036);
 dashed(-58.29,-48.42,-16.26,25.32,7,false,3.032);
 dashed(-89.31,-48.57,-27.03,-16.47,9,true,3.035);
 dashed(-89.31,-48.58,25.6,36.963,9,true,3.032);
 for(let x of [-49.15,-49.39,-49.62]){
   fab.rod(hardware,x===-49.39?0x8e6b45:0xbb994e,[x,13.062,-25.96],[x,13.062,34.87],.043,.043,8)
 }
 for(let i=0;i<16;i++){
   let z=-24.631+i*3.85;
   B(-49.374,12.952,z,1.183,.252,.257,0x94816e,metal);
   B(-49.392,13.139,z,.802,.073,.146,0xdeab57,silver)
 }
 // A robust linear fit to the 2024 LAS (562 interior returns). The west
 // flashing is 12.9 m, the high edge is at 16.1 m. Glass, ceiling mullions,
 // caps and the end closures share this surface.
 const x0=-47.952,x1=-39.153,z0=-25.34,z1=35.19;
 const slope=x=>14.374+.3696068*(x+44),h0=slope(x0),h1=slope(x1);
 fab.quad(opal,[x0,h0,z0],[x0,h0,z1],[x1,h1,z1],[x1,h1,z0],0xb0c9d3,4);
 for(let i=0;i<=40;i++){
   const z=z0+(z1-z0)*i/40;
   truss.wedge(-z,i%4?.073:.121,x0-.014,x1-x0+.028,h0-.037,h1-.037,h0+.072,h1+.072,
       i%4?0xa9b1b0:0xc1c5c4,hardware);
 }
 for(let i=0;i<=7;i++){
   let x=x0+(x1-x0)*i/7;
   B(x,slope(x)+.057,4.925,.078,.102,60.646,i===7?0x464643:0xa0acae,silver)
 }
 for(let z of [z0,z1]){
   truss.wedge(-z,.289,x0-.82,x1-x0+.85,12.224,12.224,12.728,h1-.002,clinker,clay);
   truss.wedge(-z,.356,x0-.82,x1-x0+.85,12.726,h1,12.819,h1+.107,0x4c4f4f,hardware);
 }
 B(-48.298,12.808,4.925,.749,.143,60.519,0x6f726f,metal);
 for(let z of [-22.602,-15.74,-8.878,-2.016,4.846,11.708,18.57,25.432,32.294]){
   B(-47.91,12.58,z,.092,.063,3.258,0xdfebed,light)
 }
 // The plant room roof and recessed banks of ventilation louvres.
 roofing(core,16.141,0xfff9ff);
 for(let j=0;j<4;j++){
   let a=core[j],b=core[(j+1)%4],w=hypot(a[0]-b[0],a[1]-b[1]);
   let r=ribbon(L,a,b,12.6,16.152,raw(common,1.626),clay,.285);
   r.B(w/2,16.187,-.08,w+.125,.14,.33,0x353638,interior);
   r.B(w/2,15.858,.003,w,.132,.045,0x402c28,interior);
   if(j===0||j===2)for(let i=0;i<3;i++){
     const m=w/2+(i-1)*7.64;
     r.B(m,14.366,.019,3.92,2.896,.058,0x454147,interior);
     for(let k=-7;k<=7;k++)r.B(m,14.37+k*.18,.076,3.686,.084,.112,0x888d8a,interior);
     for(let k of [-1,0,1])r.B(m+k*1.89,14.38,.111,.071,2.706,.088,0x8d959a,interior)
   }
 }
 for(let [x,z,w,d] of [[-65.65,-13.49,.88,.96],[-63.53,-5.28,2.215,1.264],[-73.82,-5.28,2.219,1.228],
        [-63.53,14.337,2.213,1.24],[-73.82,14.337,2.21,1.266],[-68.23,14.881,.972,1.074]]){
   B(x,16.238,z,w+.27,.159,d+.27,0x34383d,metal);
   B(x,16.376,z,w,.236,d,0xbd906c,metal);
   B(x,16.507,z,w-.29,.064,d-.29,0x2e3137,interior);
   for(let i=1;i<=8;i++)B(x,16.559,z+(i-4.5)*(d-.342)/8,w-.37,.045,.044,0x4c4645,metal)
 }
 // Raised daylight monitors, sheet returns, crimping, wired glazing.
 // On each cheek, UV height follows the varying fall of the upper cap so
 // drip heads meet the underside of the metal across the slope.
 function cheeks(x,z,stain){
   const t=21.184,hl=21.532,hh=24.177,w=2.58,d=2.54;
   const plus=z+d,minus=z-d,ivory=raw(0xf8f5ed,.927+stain*.127);
   const lip=(a)=>21.513+2.646*a;
   for(let j of [1,-1]){
     const X=x+j*w,P=j>0?plus:minus,Q=j>0?minus:plus;
     const offset=[stain*1.879+(j>0?.482:.0),.002];
     fab.quad(enamel,[X,t,P],[X,t,Q],[X,j>0?hl:hh,Q],[X,j>0?hh:hl,P],
        raw(ivory,.957),5.095,offset,[.763,.776,.961,.976]);
     // Normalise vertical UVs on both wedge sides.
     let tex=fab.part(enamel).t,L=tex.length;tex[L-3]=tex[L-1]=.997;
     const Z=j>0?plus:minus,H=j>0?hh:hl;
     fab.quad(enamel,[x-j*w,t,Z],[x+j*w,t,Z],[x+j*w,H,Z],[x-j*w,H,Z],
        ivory,5.168,[.248+stain*1.068,.0],[.734,.774,1.,.992]);
     tex=fab.part(enamel).t;L=tex.length;tex[L-3]=tex[L-1]=j>0?.999:.126;
     for(let n=0;n<=4;n++){
       const u=n/4,b=lip(u),h=b-t+.009;
       // Small returns on both folds, a much finer seal between sheets.
       const edge=!n||n===4,l=edge?.044:.014;
       const col=edge?0x8e887f:0xc9c0af;
       fab.block(hardware,col,X+.006*j,(b+t)*.5,z+(2*u-1)*d,.027,h,l);
       fab.block(hardware,col,x+(2*u-1)*w,(H+t)*.5,Z+.003*j,l,H-t,.025);
       if(n>0){
         for(let y of [t+.159,H-.131]){
          fab.block(hardware,0xbdbbb4,x+(2*u-1)*w-.069,y,Z+.018*j,.029,.032,.013)
         }
       }
     }
     for(let i of [0,1]){
       const k=i?.019:.095,c=i?0x817468:0x685f55;
       fab.block(hardware,c,X+j*.006,t-.016+i*.061,z,k,.041,5.117);
       fab.block(hardware,c,x,t-.016+i*.061,Z+j*.011,5.247,.041,k);
     }
   }
 }
 for(let [x,locations] of [[-30.85,[-11.15,-2,11.72,20.86,29.98,48.22]],[-108.77,[-34.12,-20.47,-11.28,-2.12,6.96,16.13,25.33]]]){
   for(let z of locations){
     B(x,20.857,z,5.53,.117,5.524,0x333639,metal);
     B(x,21.046,z,5.225,.332,5.166,0x4b4443,metal);
     cheeks(x,z,rand());
     base.wedge(x,5.207,z-2.558,5.116,21.513,24.157,21.752,24.395,0x493a37,hardware);
     for(let j=0;j<4;j++)for(let k=0;k<3;k++){
       let X=x+(j-1.5)*1.262,Z=z-2.504+k*1.669,H=21.788+k*.8625;
       let tone=raw(choose([0xa2b5c7,0x95a5b3,0xacbcc3,0x95aabb,0xc1c5c3]),x>-45?1.376:.95);
       // One physically spaced gasket rectangle per panel. The recessed
       // opening behind the pane is the metal coverage wedge.
       const A=[X-.615,H+.063,Z],B0=[X-.615,H+.926,Z+1.657];
       const C=[X+.615,H+.926,Z+1.657],E=[X+.615,H+.063,Z];
       const q=fab.part(panel),idx=q.p.length/3;
       const n=.863/1.657,ny=1/Math.sqrt(1+n*n);
       for(let [P,u,v] of [[A,0,1],[B0,0,0],[C,1,0],[E,1,1]])
          fab.pt(q,...P,0,ny,-ny*n,tone,u,v,v===0?.916:1);
       q.i.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
     }
     for(let j=-2;j<=2;j++)base.wedge(x+j*1.264,.068,z-2.542,5.08,21.78,24.401,21.899,24.514,0xcdd2ce,hardware);
     for(let j=0;j<=3;j++)B(x,21.856+j*.871,z-2.524+j*1.682,5.158,.079,.076,0xc1c7c6,silver);
     for(let k of [-1,1]){
       B(x+k*2.587,21.202,z,.045,.068,5.165,0x574e4e,metal);
       B(x+k*2.561,22.835,z+2.515,.08,3.285,.074,0x615c56,metal)
     }
     B(x,24.454,z+2.55,5.216,.108,.156,0x534e49,metal)
   }
 }
 for(let z of [-34.5,44.01])for(let j=0;j<6;j++){
   let x=(z<0?-81.4:-96.7)+(z>0&&j===5?6:j)*7.62;
   B(x,20.842,z,3.152,.103,3.225,0x373a41,metal);
   B(x,20.997,z,2.813,.374,2.823,0x544f4f,metal);
   B(x,21.263,z,2.669,.181,2.694,0x456472,interior);
   for(let f of [-1,1]){
     B(x+1.337*f,21.339,z,.113,.166,2.722,0x999e9e,interior);
     B(x,21.339,z+1.34*f,2.713,.166,.113,0x999e9e,interior)
   }
   for(let i=-1;i<=1;i++)B(x+i*.63,21.365,z,.028,.036,2.553,0x586675,interior)
 }
 for(let [x,z,w,d]of [[-58.96,-39.17,1.21,1.12],[-65.89,-38.23,.72,.71],[-34.93,-23.48,.71,.72],
       [-35.41,-20.42,.71,.72],[-61.27,40.51,1.1,.88],[-60.23,42.96,.81,.81],[-37.53,59,.94,.96],
       [-98.34,-43.57,1.12,1.11],[-36.14,42.54,.895,.819],[-35.84,45.58,.91,.826],
       [-109.28,34.581,1.28,1.215]]){
   B(x,20.943,z,w+.315,.26,d+.318,0x514d4d,metal);
   B(x,21.192,z,w,.388,d,0xaaa9a6,metal);
   B(x,21.432,z,w+.133,.119,d+.137,0xbdc2bf,silver);
   B(x,21.517,z,w*.516,.132,d*.516,grille,metal,pole);
   for(let i=-3;i<=3;i++)B(x+i*w*.058,21.596,z,.021,.037,d*.373,0xb3b8b5,silver)
 }
 // Roof risers, boots, and the small lift head over the north-west jog.
 for(let [x,z,h] of [[-49.296,-50.14,1.686],[-103.496,57.755,3.204],[-39.376,51.469,2.122]]){
   let r=h>3?.253:.133;
   fab.rod(hardware,0x824328,[x,20.802,z],[x,21.116,z],r*1.885,r*1.13,20);
   fab.rod(hardware,0x424547,[x,20.958,z],[x,20.802+h,z],r,r,20);
   for(let i=0;i<3;i++)fab.rod(hardware,0x6c6a68,[x,20.697+h-i*.21,z],[x,20.759+h-i*.21,z],r*1.172,r*1.17,24);
   for(let i=0;i<4;i++){
     let a=i*pi/2+.068;
     fab.rod(hardware,0x85523e,[x,21.054,z],[x+Math.cos(a)*1.642,20.846,z+Math.sin(a)*1.642],.059,.031,6)
   }
 }
 B(-94.52,21.759,-43.43,2.713,1.957,4.776,raw(common,.94),clay);
 B(-94.52,22.81,-43.43,2.871,.185,4.917,0x54545a,metal);
 B(-94.827,22.964,-44.6,1.441,.133,1.34,0x83898c,metal);
 fab.flush().forEach(o=>{if(o.material===opal){o.renderOrder=2;o.name='Melville • raised Galleria skylight'}});
}
