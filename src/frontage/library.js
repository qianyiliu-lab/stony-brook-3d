// Frank Melville Jr. Memorial Library. The east 15 ft grid and south 25 ft
// grid are separate structures. 2024 LAS returns put the east columns at
// v=-18.25,-13.65,-4.43,-.11,13.96,18.28,27.55,41.2,45.7,50.53,54.93.
function libraryFrontage(F,b){
 const {T,L,plane,hatch,ribbon,toGrid,roll,one,raw,pc,cstone,concrete,metal,silver,interior,
        grille,clear,glare,clerestory,trim,vent,rubber,alloy,light,fabric}=F;
 const deck=20.80,p=b.p.map(toGrid),eastStep=4.572,southStep=7.62;
 // Keep the surveyed jogs at the cores and loading dock, align only the
 // endpoints of the two entrance elevations to the column lines.
 p[4][0]=p[5][0]=-74.1-4.5*southStep;
 p[6][0]=p[7][0]=-74.1+3.5*southStep;
 p[5][1]=p[6][1]=64.52;
 p[7][1]=p[8][1]=60.90;
 p[12][0]=p[13][0]=-23.93;
 p[11][1]=p[12][1]=4.6+11*eastStep;
 p[13][1]=p[14][1]=4.6-6*eastStep;
 const court=[[-99.96,-27.18],[-39.13,-27.18],[-39.13,37.05],[-99.96,37.05]];
 const base=plane(L),{B}=base;
 hatch(L,p,deck,0x585861,[court]);
 const shade=raw(cstone,.68),shadow=raw(cstone,.59),plinth=raw(cstone,.79);
 const sand=0x9b947f,coping=0x736f68;
 // The service side continues below the main reading-room datum. Perimeter
 // openings replace wall geometry. The entrances have no solid backing wall.
 for(let i=0;i<p.length;i++){
  if([5,7,12].includes(i))continue;
  const a=p[i],b=p[(i+1)%p.length],w=hypot(b[0]-a[0],b[1]-a[1]);
  const front=plane(L,...a,atan2(b[1]-a[1],b[0]-a[0]));
  const {B,glazed}=front;
  const wide=w>14,n=Math.max(1,Math.round(w/(i===17?7.62:eastStep))),s=w/n;
  B(w/2,deck+.027,-.14,w+.04,.093,.395,0x504f4d,metal);
  B(w/2,-2.43,-.22,w+.022,5.82,.44,plinth);
  if(!wide){
   B(w/2,10.63,-.20,w+.022,20.34,.40,cstone);
   for(let h of [3.55,5.02,8.56,11.61,15.32,19.62])B(w/2,h,.004,w,.021,.012,sand,interior);
   continue
  }
  B(w/2,18.06,-.23,w,5.48,.46,cstone);
  for(let j=0;j<n;j++){
   const x=s*(j+.5);
   B(j*s,7.9,-.54,.459,14.88,1.53,cstone);
   for(let k=0,n=i===17?5:3;k<n;k++){
    let q=x+s*((k+.5)/n-.5);
    glazed(q,.08,.66,16.63,18.86,1,{outer:.056,room:false,shade:.1});
    B(q,17.75,.018,.655,2.17,.015,one([0x45545d,0x455866,0x677681]),interior)
   }
   let h0=.44;
   for(let [low,high] of [[.62,3.52],[5.04,7.25],[8.93,10.85],[12.65,14.42]]){
    B(x,(low+h0)/2,-.39,s+.032,low-h0,.81,cstone);
    glazed(x,-.22,s-.33,low-.04,high+.04,i===17?5:3,{room:true,bar:.089,shade:.55});
    B(x,low,-.16,s-.27,.061,.49,coping,metal);
    h0=high
   }
   B(x,(15.37+h0)*.5,-.47,s+.02,15.37-h0,.97,cstone)
  }
  B(w,7.92,-.5,.456,14.9,1.48,cstone)
 }
 function entryFace(isEast){
  const P=isEast?plane(L,-23.93,4.60,-pi/2):plane(L,-74.10,64.52,0);
  const {B,pane,frame,glazed,inscription,runoff}=P;
  const step=isEast?eastStep:southStep;
  const xmin=(isEast?-11:-4.5)*step, xmax=(isEast?6:3.5)*step;
  const center=(xmin+xmax)*.5,W=xmax-xmin,door=isEast?-1.82:-1.67;
  const stations=Array.from({length:isEast?18:9},(_,j)=>xmin+j*step).filter(t=>Math.abs(t)>.01);
  const top=15.29,slotLow=16.39,slotHigh=18.57,slotPitch=1.524;
  // The precast attic has three tall punched openings per eastern module.
  // Construct physical jambs, top and sill instead of rendering a flat decal.
  B(center,(slotLow+top)/2,-.252,W,slotLow-top,.504,cstone);
  B(center,(deck+slotHigh)/2,-.252,W,deck-slotHigh,.504,cstone);
  B(center,20.829,-.171,W+.07,.095,.44,0x595857,metal);
  B(center,19.91,.002,W,.016,.010,sand,interior);
  runoff(center,(deck+slotHigh)/2,.003,W,deck-slotHigh);
  B(center,15.34,.005,W,.022,.016,sand,interior);
  let slots=Math.round(W/slotPitch);
  for(let j=0;j<=slots;j++){
   const w=slotPitch-.659,x=xmin+j*slotPitch,edge=j===0?1:j===slots?-1:0;
   B(x+edge*w*.25,(slotLow+slotHigh)/2,-.252,edge?w/2:w,slotHigh-slotLow,.504,cstone);
   if(j%3===0&&!edge)B(x,18.4,.004,.012,4.97,.009,0xaaa18f,interior);
   if(j===slots)break;
   let q=x+slotPitch*.5;
   glazed(q,-.147,.681,slotLow-.008,slotHigh+.008,1,{outer:.049,room:true,shade:.36,depth:.079});
   B(q,slotLow+.016,-.059,.68,.058,.201,sand,metal)
  }
  const pillar=.447;
  for(let i=0;i<stations.length;i++){
   let x=stations[i],isDoorPost=Math.abs(x)<(isEast?4.59:3.82);
   const depth=isDoorPost?2.125:1.806;
   B(x,7.59,.064-depth*.5,pillar,15.43,depth,cstone);
   B(x,.56,.064-depth*.5,pillar+.009,.30,depth+.016,plinth);
   runoff(x,1.879,.073,pillar,2.901);
   for(let t of [3.56,7.52,11.51])B(x,t,.067,pillar+.006,.017,.015,sand,interior);
   if(i===stations.length-1)continue;
   let width=stations[i+1]-x,opening=width-pillar,mid=x+width*.5;
   let entry=isEast&&Math.abs(mid)<.01,n=Math.round(width/1.524),corner=i===0||i===stations.length-2;
   let gateway=entry||Math.abs(mid)<10;
   // Actual soffit setback under the overhanging north reading room.
   const glassZ=entry?door:corner?-.65:-1.25;
   B(mid,4.328,-.376,opening+.018,1.553,.733,cstone);
   runoff(mid,4.327,-.006,opening,1.549);
   B(mid,4.481,-.007,opening,.016,.014,sand,interior);
   B(mid,3.708,-1.39,opening+.019,.306,2.632,shade);
   B(mid,3.56,-.114,opening,.048,.22,plinth);
   if(!entry){
    glazed(mid,glassZ,opening+.046,.47,3.56,n,{room:false,bar:.078,outer:.071,view:clear,depth:.141,split:gateway?2.82:0});
    if(!gateway&&roll()<.63){
     // Interior vertical blinds are individual rotated fins behind the pane.
     let length=(opening-.14)*one([.42,.74,.82,1,1]),m=Math.ceil(length/.159);
     B(mid,3.455,glassZ-.325,opening,.064,.064,alloy,silver);
     for(let j=0;j<m;j++){
      const q=mid-opening*.5+.13+j*.151;
      B(q,1.978,glassZ-.325,.166,2.87,.015,one([0xc2bfb3,0xbcb9ad,0xd2ccbd,0xc6c4b8]),interior,cube,.39+.28*roll())
     }
    }
    if(i%2===0){
     B(mid,3.53,-.53,.49,.084,.37,vent,metal);
     B(mid,3.484,-.53,.395,.029,.30,0xac9a6e,light)
    }
   }else{
    const jamb=1.16,w=opening*.5-jamb;
    // Doors are parked in the open position. The clear passage and header
    // remain unobstructed in both the realtime model and the exported mesh.
    for(let f of [-1,1]){
     let q=(jamb+w*.5)*f;
     glazed(q,door,w,.48,2.89,2,{view:clear,outer:.081,bar:.064,depth:.13});
     B(q,1.47,door+.016,w-.08,.084,.128,trim,metal);
     B(q,.586,door+.034,w-.06,.178,.146,grille,metal);
     let leaf=(jamb+.593)*f;
     frame(leaf,1.656,door+.145,1.176,2.344,.066,.091,trim);
     pane(leaf,1.671,door+.115,1.132,2.286,0x87a6af,clear);
     B(leaf,1.50,door+.171,1.144,.079,.071,trim,metal);
     B(leaf,.590,door+.179,1.13,.132,.085,trim,metal);
     B(f*1.324,1.492,door+.266,.035,.59,.046,alloy,silver);
     for(let b of [1.25,1.734])B(f*1.324,b,door+.225,.042,.042,.123,alloy,silver);
     B((opening*.5-.454)*f,1.614,door+.116,.212,.325,.037,0x28587d,metal);
     B((opening*.5-.454)*f,1.712,door+.142,.093,.024,.029,0xe2f0f5,interior)
    }
    glazed(0,door,opening+.036,2.87,3.571,6,{view:clear,outer:.064,bar:.058});
    B(0,2.904,door+.093,4.846,.218,.241,rubber,metal);
    B(0,2.942,door+.259,.295,.102,.14,grille,metal);
    B(0,.464,door+.055,4.84,.045,.477,alloy,silver);
    B(0,.359,door+.785,opening,.279,1.435,shadow);
    B(0,.492,door+.785,3.968,.022,1.195,0x514f49,interior);
    for(let k=0;k<5;k++){
     let pitch=opening/5,x=(k-2)*pitch;
     P.wedge(x,pitch-.011,door+1.499,isEast?2.28:2.215,.178,.174,.498,isEast?.434:.546,raw(concrete,.91+.089*roll()),pc);
     B(x,.476,door+1.52,pitch-.01,.05,.045,sand,metal)
    }
    for(let j=0;j<27;j++)B(0,.506,door+.273+j*.041,3.824,.008,.017,0x7c766b,interior);
    for(let f of [-1,1]){
     B(f*2.83,3.52,-.834,.38,.089,.33,vent,metal);
     B(f*2.83,3.465,-.834,.272,.025,.25,0xc6a673,light)
    }
    inscription(0,0,4.714,.016,entry&&isEast?3.98:4.27,.236,.039,0x2b2929);
    inscription(1,0,4.086,.018,2.394,.406,.055,0x272326)
   }
   // Level one. The entrance bay is divided 2/1/1/2 with wider picture
   // windows over the vestibule. Concrete splines separate the fixed lights.
   let weights=entry?(isEast?[2,1,1,2]:[1.5,1,1,1.5]):Array(n).fill(1);
   let pos=x+pillar*.5,den=weights.reduce((m,k)=>m+k);
   for(let j=0;j<weights.length;j++){
    let w=opening*weights[j]/den,q=pos+w/2;
    glazed(q,-.169,w-.063,5.057,7.284,1,{outer:.061,room:true,shade:.52,depth:.126});
    if(j)B(pos,6.18,-.203,.086,2.312,.391,j===2&&entry?shadow:cstone);
    B(q,5.045,-.073,w,.041,.232,coping,metal);
    pos+=w
   }
   B(mid,8.024,-.318,opening+.018,1.529,.625,cstone);
   runoff(mid,8.024,-.003,opening,1.529);
   B(mid,8.025,-.004,opening,.024,.017,sand,interior);
   B(mid,8.595,-1.254,opening+.02,.392,2.39,plinth);
   let openBalcony=isEast&&!entry;
   if(openBalcony){
    B(mid,9.108,-.122,opening-.127,1.047,.244,cstone);
    runoff(mid,9.108,.003,opening-.127,1.047);
    B(mid,9.659,-.117,opening-.082,.071,.295,sand,metal);
    for(let a of [-1,1])B(mid+a*(opening*.5-.25),9.134,-.24,.069,.83,.119,vent,metal)
   }
   glazed(mid,openBalcony?-1.628:-.604,opening+.017,8.773,10.806,n,{room:true,bar:.115,shade:.39});
   B(mid,11.142,-1.19,opening+.026,.747,2.046,shade);
   B(mid,12.042,-.534,opening+.014,1.102,.733,cstone);
   runoff(mid,12.042,-.164,opening,1.102);
   B(mid,12.552,-.43,opening,.087,.81,sand,metal);
   glazed(mid,-.612,opening+.023,12.568,14.318,n,{room:true,bar:.109,shade:.29});
   B(mid,14.798,-1.023,opening+.012,.977,1.775,concrete);
   B(mid,15.235,-.592,opening,.128,1.17,plinth);
  }
 }
 entryFace(true);
 entryFace(false);
 // The 2016 first-floor plan identifies the portal directly beneath the
 // north-south Galleria. The long projecting shopfront remains glazed.
 {
  const origin=-43.23,front=plane(L,origin,60.90);
  const {B,pane,glazed,frame,runoff,inscription}=front;
  const left=p[7][0]-origin,right=p[8][0]-origin,post=3.892;
  const gate=1.411,door=-.326;
  const W=right-left,center=(right+left)/2;
  B(center,-2.357,-.146,W,5.481,.334,shade);
  B(center,20.846,-.195,W+.052,.122,.449,coping,metal);
  B(center,19.704,-.221,W,2.228,.447,cstone);
  B(center,15.486,-.244,W,1.808,.49,cstone);
  B(center,14.628,-.662,W,.289,1.336,plinth);
  for(let j=0;j<8;j++){
   const w=W/8,q=left+(j+.5)*w;
   glazed(q,-.124,.684,16.39,18.616,1,{room:true,shade:.18,outer:.052});
   for(let f of [-1,1])B(q+f*(.685+w)*.25,17.495,-.214,(w-.672)*.5,2.245,.434,cstone)
  }
  for(let x of [-post,post,right-.215]){
   B(x,7.481,-.771,.439,14.291,1.649,cstone);
   B(x,.626,-.771,.457,.391,1.672,plinth);
   runoff(x,2.237,.059,.444,3.381)
  }
  for(let [x,w,n] of [[0,2*post-.424,5],[(post+right-.215)/2,right-.215-post-.431,3]]){
   for(let [b,t] of [[3.518,5.065],[7.283,8.791],[10.831,12.601]]){
    B(x,(b+t)/2,-.367,w+.025,t-b,.732,cstone);
    B(x,b+.128,-.904,w+.038,.272,1.848,plinth);
    runoff(x,(b+t)/2,.004,w,t-b)
   }
   for(let [b,t,v] of [[5.049,7.29,-.167],[8.77,10.847,-.461],[12.586,14.528,-.592]]){
    glazed(x,v,w,b,t,n,{room:true,outer:.076,bar:.084,shade:.381});
    B(x,b-.043,v+.027,w,.092,.223,coping,metal)
   }
   if(x>0)glazed(x,-.518,w,.468,3.55,n,{view:clear,outer:.079,bar:.075,split:2.848})
  }
  for(let f of [-1,1]){
   let w=post-.218-gate,x=f*(gate+w*.5);
   glazed(x,door,w,.453,2.882,2,{view:clear,outer:.073,depth:.136});
   B(x,1.482,door+.052,w-.081,.093,.126,trim,metal);
   B(x,.541,door+.043,w,.167,.109,grille,metal);
   let q=f*(gate+.637);
   frame(q,1.643,door+.145,1.247,2.367,.071,.098,trim);
   pane(q,1.687,door+.122,1.124,2.184,0x739aaa,clear);
   B(q,1.492,door+.189,1.203,.077,.073,trim,metal);
   B(q,.583,door+.179,1.183,.139,.068,grille,metal);
   B(1.584*f,1.473,door+.257,.046,.586,.047,alloy,silver);
   for(let h of [1.231,1.71])B(1.584*f,h,door+.223,.046,.046,.113,alloy,silver);
   B(3.171*f,1.61,door+.128,.214,.306,.037,0x28587d,metal);
   B(3.171*f,1.696,door+.151,.119,.039,.023,0xeaebed,interior);
   B(2.75*f,3.47,-.736,.402,.074,.392,vent,metal);
   B(2.75*f,3.429,-.736,.315,.029,.301,0xe8c28a,light)
  }
  glazed(0,door,post*2-.438,2.851,3.511,6,{view:clear,outer:.059,bar:.056});
  B(0,2.869,door+.129,5.421,.187,.204,rubber,metal);
  B(0,2.867,door+.252,.321,.102,.116,grille,metal);
  B(0,.425,door+.009,5.419,.031,.418,alloy,silver);
  B(0,.317,.61,6.961,.244,1.56,shadow);
  for(let j=0;j<24;j++)B(0,.447,.035+j*.042,3.927,.014,.018,0x544d47,interior);
  inscription(0,0,4.695,.029,4.131,.229,.037,0x292726);
  inscription(1,0,4.081,.027,2.367,.416,.052,0x272323)
 }
 // An actual roof well. LiDAR separates four levels (4.96, 12.9, 15.9 and
 // 20.8 m). The earlier continuous high roof hid the glazed galleria.
 const rect=(x1,z1,x2,z2)=>[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
 for(let j=0;j<4;j++){
  let P=court[j],Q=court[(j+1)%4],w=hypot(Q[0]-P[0],Q[1]-P[1]);
  const floor=j===3?4.85:11.95;
  let f=ribbon(L,P,Q,floor,deck,plinth,pc,.215);
  f.B(w*.5,20.86,-.073,w+.076,.134,.315,0x4c4d4e,metal);
  for(let h of [14.1,17.9]){
   let n=Math.round(w/4.56);
   for(let i=0;i<n;i++){
    let x=w*(i+.5)/n;
    f.B(x,h,.031,w/n-.217,1.744,.05,one([0x374652,0x40505c,0x596b7a]),interior);
    for(let s of [-1,1])f.B(x+s*w/n/6,h,.091,.072,1.746,.085,trim,metal);
    f.B(x,h-.88,.083,w/n-.174,.074,.166,0x655f58,metal);
   }
  }
 }
 hatch(L,rect(-99.98,-27.2,-89.5,37.09),4.92,0x726961);
 B(-89.57,8.831,4.93,.272,7.97,64.29,shade);
 const opal=mat('Melville • opal roof diffuser',0xb1cdd1,{side:T.DoubleSide,transparent:true,opacity:.56,
  roughness:.37,metalness:.082,depthWrite:false,emissive:0xb6deef,emissiveIntensity:.138});
 function cover(x1,z1,x2,z2,y,c,glass=true,skylight=false){
  const w=x2-x1,d=z2-z1,x=(x1+x2)/2,z=(z1+z2)/2;
  if(skylight){
   const glassPane=mesh(L,'Melville • raised Galleria skylight',new T.PlaneGeometry(w,d),opal,false);
   glassPane.position.set(...base.p(x,y-.012,z));glassPane.rotation.order='YXZ';
   glassPane.rotation.y=-.157;glassPane.rotation.x=-pi/2;
   glassPane.renderOrder=2;
   for(let f of [-1,1]){
    B(x,13.441,z+f*(d/2-.071),w,.111,.157,alloy,silver);
    B(x,13.962,z+f*(d/2-.071),w,.112,.183,alloy,silver);
    const edge=plane(L,x,z+f*(d/2-.04),f>0?0:pi);
    edge.glazed(0,0,w,12.846,14.016,8,{outer:.056,bar:.055,depth:.063,view:glare});
    for(let j=0;j<9;j++)B(x+f*(w/2-.179),13.87,z1+2.61+j*6.861,.074,.041,3.386,0xd7e8e9,light)
   }
  }else B(x,y-.19,z,w,.364,d,c,interior);
  if(!glass)return;
  for(let i=0;i<2;i++){
   let n=Math.round((i?d:w)/(i?1.56:1.21));
   for(let j=0;j<=n;j++){
    B(i?x:x1+j*w/n,y+.051,i?z1+j*d/n:z,i?w+.109:.088,.137,i?.065:d+.062,i?0xa5adae:0x899ba2,silver)
   }
  }
 }
 cover(-89.67,-27.17,-48.83,37.075,12.84,0x415967);
 cover(-48.83,-27.17,-39.02,-25.34,12.84,0x415967);
 cover(-48.83,35.19,-39.02,37.075,12.84,0x415967);
 cover(-48.83,-25.34,-39.06,35.19,14.02,0x65808a,true,true);
 for(let x of [-48.9,-39.18])B(x,13.48,4.934,.253,1.2,60.294,plinth);
 const core=rect(-74.22,-16.71,-55.07,24.95);
 hatch(L,core,15.963,0x585860);
 for(let j=0;j<4;j++){
  let a=core[j],b=core[(j+1)%4],w=hypot(a[0]-b[0],a[1]-b[1]);
  let r=ribbon(L,a,b,12.82,15.969,concrete,pc,.285);
  r.B(w/2,16.016,-.08,w+.125,.14,.33,0x797a75,metal);
 }
 for(let x of [-69.8,-59.48])for(let z of [-7.36,12.36]){
  B(x,16.158,z,2.39,.327,1.159,0x797876,metal);
  B(x,16.35,z,2.017,.119,.879,0x2f3237,metal)
 }
 // Six eastern and seven western sloped monitors are individually located
 // from building returns. The ridges reach about 24.2 m above the mall datum.
 for(let [x,locations] of [[-30.85,[-11.15,-2,11.72,20.86,29.98,48.22]],[-108.77,[-34.12,-20.47,-11.28,-2.12,6.96,16.13,25.33]]]){
  for(let z of locations){
   B(x,21.095,z,5.124,.616,5.019,0xc1bdb1,metal);
   base.wedge(x,5.05,z-2.445,4.89,21.38,21.38,21.525,24.183,concrete,pc);
   base.wedge(x,4.986,z-2.443,4.903,21.525,24.183,21.571,24.23,0x4b646e,clerestory);
   for(let j=-2;j<=2;j++){
    base.wedge(x+j*1.219,.064,z-2.46,4.933,21.54,24.19,21.612,24.29,0xb1b4ad,clerestory);
   }
   for(let j=0;j<=3;j++)B(x,21.583+j*.886,z-2.456+j*1.634,5.15,.088,.076,0x9ea29e,silver)
  }
 }
 for(let z of [-34.5,44.01])for(let j=0;j<6;j++){
  let x=(z<0?-81.4:-96.7)+j*7.62;
  B(x,20.992,z,2.77,.395,2.775,0xb0afa9,metal);
  B(x,21.27,z,2.561,.191,2.551,0x52636b,metal);
  for(let f of [-1,1]){
   B(x+1.337*f,21.31,z,.128,.217,2.728,0xa8aba8,silver);
   B(x,21.31,z+1.34*f,2.713,.217,.129,0xa8aba8,silver)
  }
 }
 for(let [x,z]of [[-58.5,-38],[-60.9,-40],[-61,41.5],[-58,43.5],[-37,54],[-96,-43.6]]){
  B(x,21.097,z,1.36,.61,1.11,0x979696,metal);
  B(x,21.465,z,1.543,.116,1.315,0xb7b6ae,silver);
  B(x,21.594,z,.75,.195,.75,grille,metal,pole);
  for(let i=-3;i<=3;i++)B(x+i*.078,21.706,z,.026,.037,.539,0xabaca6,silver)
 }
}
