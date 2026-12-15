
  // South elevation. A full-width strip of blue standing-seam roofing
  // interrupted by the three locker-room entrances. Ordinary typesetting
  // substitutes for athletic marks on the two outer bays.
  const eave=89.16,ridge=82.29,roofHalf=27.86,roofSpan=eave-ridge;
  const roofY=v=>10.907-(v-ridge)*.64;
  const sheet=picture('Painted metal roof',2048,352,(c,w,h)=>{
     c.fillStyle='#154b79';c.fillRect(0,0,w,h);
     const n=116,b=w/n;
     for(let i=0;i<n;i++){
        const x=i*b,lum=random()*7;
        const grad=c.createLinearGradient(x,0,x+b,0);
        grad.addColorStop(0,'#103450');
        grad.addColorStop(.115,'#164e70');
        grad.addColorStop(.288,'rgb(19,'+(92+lum)+',145)');
        grad.addColorStop(.757,'rgb(19,'+(95+lum)+',147)');
        grad.addColorStop(.89,'#306e99');
        grad.addColorStop(.98,'#4d86ab');
        grad.addColorStop(1,'#17486b');
        c.fillStyle=grad;c.fillRect(x,0,b+.025,h)
     }
     const q=c.createLinearGradient(0,0,0,h);
     q.addColorStop(0,'rgba(6,19,32,.343)');q.addColorStop(.22,'rgba(237,242,243,.028)');
     q.addColorStop(.721,'rgba(253,251,247,.046)');q.addColorStop(1,'rgba(1,16,32,.225)');
     c.fillStyle=q;c.fillRect(0,0,w,h);
     for(const [str,u,ww,hh] of [['SBU',-22.38,6.742,116],['STONY',-7.601,11.294,154],['BROOK',7.601,11.746,154],['SBU',22.38,6.742,116]]){
        const W=ww*w/(2*roofHalf),x=(.5+u/(2*roofHalf))*w;
        text(c,str,x+2,h*.387+3,W,hh,'#21364e','#142036',9,undefined,15);
        text(c,str,x,h*.387,W,hh,'#b81731','#f7f7f2',9,undefined,11)
     }
     c.globalAlpha=.26;c.fillStyle='#112b3b';
     for(let i=0;i<n;i++)c.fillRect(i*b,0,1.7,h);
     c.globalAlpha=.117;
     for(let i=0;i<30050;i++){
        c.fillStyle=random()<.56?'#142e40':'#eeeff0';c.fillRect(random()*w,random()*h,.51+random(),.5+2.27*random())
     }
  });
  const standing=material('Blue standing-seam roof',{map:sheet,roughness:.395,metalness:.24});
  const portalSet=[[-15.48,1.719,85.19],[0,1.214,86.218],[15.48,1.719,85.19]];
  const solids=[[-roofHalf,-17.199],[-13.761,-1.214],[1.214,13.761],[17.199,roofHalf]];
  const roofBlue=0x195789;
  function blueRoof(l,r,end){
     const a=roofY(ridge),b=roofY(end),hh=.148;
     quad(standing,0xffffff,P(l,b,end),P(r,b,end),P(r,a,ridge),P(l,a,ridge),[.5+l/(2*roofHalf),(eave-end)/roofSpan,.5+r/(2*roofHalf),1]);
     quad(steel,0x4a6579,P(l,b-hh,end),P(l,a-hh,ridge),P(r,a-hh,ridge),P(r,b-hh,end),null,.51);
     // Individual seams supply glints and cast thin shadows in grazing light.
     const pitch=2*roofHalf/116;
     for(let i=ceil((l+roofHalf)/pitch);i<=116&&i*pitch-roofHalf<=r;i++){
        const x=i*pitch-roofHalf;
        R(x,a+.007,ridge,x,b+.007,end,.04,0x1e608e,steel,4)
     }
     B((l+r)/2,b-.075,end+.009,r-l,.187,.152,roofBlue,steel);
     for(const x of [l,r]){
        R(x,a-.043,ridge,x,b-.043,end+.061,.137,roofBlue,steel,5)
     }
  }
  {
    const RZ=82.253;
    B(0,7.332,80.97,55.5,7.203,2.129,0xd1c6ac,stone);
    B(0,11.775,80.974,55.66,1.95,2.069,0xddcdb5,stone);
    B(0,12.116,RZ-.119,55.83,2.428,.275,0xe2d7c1,stone);
    B(0,13.33,RZ-.067,55.94,.086,.391,0xe7e4d9,steel);
    quad(steel,0xd9d7cd,P(-27.802,13.308,RZ),P(27.802,13.308,RZ),P(27.802,12.36,79.888),P(-27.802,12.36,79.888));
    for(let s of signs){
       const x=s*27.748;
       const q=[P(x,12.398,79.934),P(x,12.398,RZ-.165),P(x,13.255,RZ-.165)];
       triangle(stone,0xd2c6b4,...(s>0?q.reverse():q));
       B(s*27.523,5.224,75.889,.68,3.02,8.041,0xc6baa6);
       for(const [x,d] of [[27.864,s],[27.186,-s]]){
         const p=[P(s*x,6.653,71.922),P(s*x,6.653,79.916),P(s*x,10.97,79.916),P(s*x,6.804,71.922)];
         quad(stone,0xd2c6b4,...(d>0?p.reverse():p));
       }
       quad(steel,0xd9d8cb,P(s*27.524-.372,11.005,79.987),P(s*27.524+.372,11.005,79.987),P(s*27.524+.372,6.863,71.871),P(s*27.524-.372,6.863,71.871));
       R(s*27.827,10.973,79.987,s*27.827,6.841,71.871,.155,white,steel,6)
    }
    for(let [u,n] of [[-16.374,2],[-7.703,4],[0,4],[7.703,4],[16.374,2]]){
       const w=n*1.243;
       B(u,12.291,RZ+.084,w+.197,1.489,.172,white,steel);
       B(u,12.285,RZ+.179,w,1.248,.042,0x142129,darkGlass,FRONT|BACK|SIDES);
       for(let k=1;k<n;k++)B(u-w*.5+k*1.243,12.295,RZ+.216,.089,1.274,.082,0xe4e5de,steel);
       B(u,11.606,RZ+.152,w+.312,.13,.329,white,steel)
    }
    for(let s of signs)for(let u of [12.782,19.178,26.397]){
       R(s*u,12.235,RZ+.009,s*u,12.235,RZ+.174,1.293,0xd2cabc,steel,16,1.337,true);
       R(s*u,12.235,RZ+.181,s*u,12.235,RZ+.233,1.172,white,steel,16,1.142,true)
    }
    for(const [l,r] of solids){
       const x=(l+r)*.5,w=r-l;
       blueRoof(l,r,eave);
       B(x,5.12,85.502,w,2.93,6.593,0x9d998c);
       const n=round(w/1.374);
       B(x,5.906,88.835,w-.18,1.162,.119,night,darkGlass);
       for(let k=0;k<=n;k++)B(l+.08+(w-.16)*k/n,5.905,88.938,.069,1.187,.152,iron,steel);
       for(let dy of [0,1.121])B(x,5.341+dy,88.918,w-.04,.082,.215,0x486279,steel);
       for(let [u,s] of [[l,-1],[r,1]]){
          const atRidge=roofY(ridge)-.041;
          const side=[P(u,6.536,ridge-.28),P(u,6.536,eave),P(u,atRidge,ridge),P(u,10.86,ridge-.28)];
          quad(stone,0xa39783,...(s>0?side.reverse():side));
          R(u,10.927,ridge,u,6.592,eave,.137,roofBlue,steel,5)
       }
       for(const [a,b,v] of [[l,r,eave-1.743],[l,r,eave-.72]]){
          R(a,roofY(v)+.048,v,b,roofY(v)+.048,v,.068,0x164c75,steel,4)
       }
    }
    for(const [x,k,end] of portalSet){
       const hi=roofY(end),h=hi-4.105;
       blueRoof(x-k,x+k,end);
       B(x,4.149,87.99,k*2,.122,9.629,0xb5b1aa,stone,TOP|SIDES);
       B(x,5.992,83.622,k*2,4.401,2.756,0x414142);
       B(x,5.32,85.013,k*1.908,2.23,.071,0x111a22,darkGlass);
       B(x,6.704,85.09,k*1.918,.545,.109,0x151e28,steel);
       B(x,4.285,85.164,k*1.848,.117,.162,aluminum,steel);
       B(x,5.338,85.127,.07,2.197,.105,ash,steel);
       for(let s of signs){
          const u=x+s*(k-.099);
          B(x+s*k*.452,5.336,85.12,k*.89,2.062,.07,0x25323a,darkGlass);
          B(x+s*k*.452,5.143,85.221,k*.799,.053,.113,silver,steel);
          B(u,5.344,85.223,.128,2.243,.138,ink,steel);
          B(u,5.553,87.095,.134,2.85,3.999,0x9d9585,stone);
          const side=[P(u,6.36,end),P(u,6.36,eave-.294),P(u,roofY(eave-.294),eave-.294),P(u,hi,end)];
          quad(stone,0xafa38e,...(s<0?side.reverse():side));
          R(u,hi+.153,end,u,6.537,eave,.132,0xdfddd1,steel,5);
          B(u,5.362,88.99,.253,2.395,.366,0xd7cdb9,stone)
       }
       const fill=x===0?0xaa1935:0xb8ac9a;
       B(x,hi-.759,end-.032,2*k,1.412,.201,fill,stone);
       B(x,hi+.082,end,2*k+.201,.133,.273,white,steel);
       B(x,hi-1.413,end+.011,2*k,.132,.225,white,steel);
       if(x===0)F.panel(legend('SBU',104,48,'#a41831'),x,hi-.779,end+.101,k*1.625,.79,1);
       B(x,6.749,85.742,k*.75,.082,.273,white,lenses)
    }
  }
  // Trimmed shrubs over raised planting beds. Staggered crowns and individual
  // vertices keep a changing silhouette at both street level and drone height.
  const leafTex=picture('Evergreen foliage',384,384,(c,w,h)=>{
     c.fillStyle='#879479';c.fillRect(0,0,w,h);
     for(let i=0;i<17580;i++){
       const a=random()*tau,x=random()*w,y=random()*h,d=.31+random()*4.57;
       c.fillStyle=['#a5ab73','#bac785','#697747','#7b8557','#c4c778','#8d9f66','#485d3c','#51623e'][floor(random()*8)];
       c.beginPath();c.ellipse(x,y,d*1.527,d*.559,a,0,tau);c.fill()
     }
  },true);
  const leaves=material('Yew and boxwood',{map:leafTex,roughness:.94},.927);
  const foliageCores=[];
  function shrub(u,v,y,r,h,col=0x819455,n=7){
    foliageCores.push([u,v,y,r,h,col]);
    h*=.852;r*=.849;
    const a0=random()*tau;
    const ring=(t,w)=>Array.from({length:n},(_,j)=>{
       const a=a0+tau*(j+.137*(random()-.5))/n,d=r*w*(.84+.26*random());
       return P(u+d*cos(a),y+(t+.123*(random()-.5))*h,v+d*sin(a))
    });
    const bottom=ring(-.12,.729),mid=ring(.51,1),cap=ring(.847,.689);
    const center=P(u+.044*r,y+h,v+.014*r);
    for(let j=0;j<n;j++){
       const k=(j+1)%n;
       const t=.83+.41*random();
       quad(leaves,col,bottom[k],bottom[j],mid[j],mid[k],null,[.31,.32,.81*t,.82*t]);
       quad(leaves,col,mid[k],mid[j],cap[j],cap[k],null,[.81*t,.81*t,t,t]);
       triangle(leaves,col,cap[k],cap[j],center,t)
    }
  }
  // Curved retaining walls and white railings terminate at each portal.
  for(let s of signs){
    const y=5.196;
    const ends=[[s*1.433,89.11],[s*1.647,90.23],[s*1.97,91.132],[s*2.521,91.634],[s*3.704,91.928],[s*11.674,91.928],[s*12.616,91.729],[s*13.115,91.123],[s*13.384,90.134],[s*13.558,89.095]];
    const turnOut=[[s*17.329,89.066],[s*17.735,90.51],[s*18.206,91.313],[s*19.095,91.876],[s*27.744,91.928]];
    for(let j=1;j<=10;j++)turnOut.push([s*(27.744+9.741*sin(j*quarter/10)),82.187+9.741*cos(j*quarter/10)]);
    turnOut.push([s*37.485,79.681],[s*29.654,71.893],[s*27.82,71.975]);
    for(const loop of [ends,turnOut]){
       for(let i=1;i<loop.length;i++){
          const [u,v]=loop[i-1],[x,z]=loop[i],f=frame((u+x)*.5,(v+z)*.5,atan2(z-v,x-u)),d=hypot(x-u,z-v);
          f.B(0,4.39,0,d+.072,1.635,.213,0xb3a089,stone,FRONT|BACK|SIDES);
          f.B(0,y-.024,0,d+.068,.091,.297,0xe7e0d2,steel);
          f.guard(-d*.5,d*.5,y,0,.843,white,true)
       }
       drape(loop===turnOut?[...loop,[s*27.82,89.18]]:loop,0x6c5437,.621,2,stone)
    }
    for(const [x,n] of [[2.394,13],[18.177,12]])for(let k=0;k<n;k++){
       const u=s*(x+.854*k);
       shrub(u,90.05,4.57,.86+.16*random(),1+random()*.39,0x7c9447);
       if(!(k%2))shrub(u,91.022,4.53,.706,.729+random()*.331,0x7b8b51)
    }
    for(let i=0;i<4;i++)shrub(s*(28.473+.035*i),79.26+i*3.149,4.593,1.508,1.879+random()*.685,0x58763a);
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
       const x=29.447+i*1.262,z=75.42+j*2.62+.51*(i%2);
       if(hypot(x-27.744,max(0,z-82.187))>8.884||z<x+43)continue;
       shrub(s*x,z,4.511,.58+random()*.29,.611+random()*.45,0x889958,5)
    }
    for(let i=0;i<8;i++)shrub(s*(28.5+i),73.18+i,4.468,1.127,1.173+random()*.449,0x68803e)
  }
