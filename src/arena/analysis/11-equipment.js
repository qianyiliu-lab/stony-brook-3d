
  // Portable equipment, practice goals, court hardware and mesh. These use
  // the existing steel, acrylic and knitted-guard batches.
  function siteCoords(f,u,v){const p=f.P(u,0,v);return [p.x,p.z]}
  const siteFloor=(f,u,v)=>terrain(...siteCoords(f,u,v));
  function fPath(f,points){return points.map(([u,v])=>siteCoords(f,u,v))}
  function portableStand(x,z,a,width,count=4){
     const f=frame(x,z,a),{B,R}=f,y=gardenY(x,z,.106);
     for(let j=0;j<count;j++){
        B(0,y+.366+j*.203,(j-(count-1)*.5)*.495,width,.057,.238,0xc8cac4,steel,TOP|FRONT|BACK|SIDES);
        if(j>0)B(0,y+.016+j*.203,(j-(count-1)*.5-.442)*.495,width,.038,.303,aluminum,steel,TOP|FRONT|BACK)
     }
     for(let j of [-1,0,1]){
        const u=j*(width*.5-.293),v=.2459*(count-1);
        R(u,y-.196,-v-.027,u,y-.196,v+.176,.069,washed,steel,4);
        R(u,y+.287,-v-.059,u,y+.147+count*.203,v+.051,.091,washed,steel,4);
        R(u,y-.164,-v,u,y+.361,-v,.078,ash,steel,4);
        R(u,y-.164,v,u,y+.148+count*.203,v,.081,ash,steel,4)
     }
  }
  for(let j=0;j<6;j++)portableStand(-258.04+j*.081,-121.197+6.019*j,quarter,4.826,4);
  const fieldBarriers=[];
  function screenWall(f,points,h=3.237,screen=true){
     const path=fPath(f,points);
     for(let j=1;j<path.length;j++){
        const [u,v]=path[j-1],[x,z]=path[j],L=hypot(x-u,z-v),n=ceil(L/3.104);
        let last=gridPoint(u,v,.018);
        tube(last,last.clone().addScaledVector(up,h),.105,0x222a2b,steel,5);
        for(let i=1;i<=n;i++){
           const t=i/n,next=gridPoint(mix(u,x,t),mix(v,z,t),.018);
           const a=y=>last.clone().addScaledVector(up,y),b=y=>next.clone().addScaledVector(up,y);
           tube(b(0),b(h),.105,0x252f33,steel,5);
           tube(a(h),b(h),.075,0x2a3537,steel,5);
           tube(a(.114),b(.114),.065,0x394245,steel,4);
           quad(meshWire,0x222b29,a(.124),b(.124),b(h),a(h),[0,0,L/n/.372,(h-.124)/.372]);
           if(screen){
               const y1=.159,y2=h-.506;
               const c=i%3?0x68162b:0x751a2c;
               for(const [f1,f2,col] of [[y1,y2-.211,c],[y2-.21,y2,navy]]){
                  // Both faces are required for the fabric panel. Inset the
                  // fastened edges to keep daylight gaps between adjacent bays.
                  const p=a(f1),q=b(f1),r=b(f2),s=a(f2);
                  p.lerp(q,.024);q.lerp(p,.024);r.lerp(s,.024);s.lerp(r,.024);
                  quad(satin,col,p,q,r,s,null,[.62,.64,.91,.93]);
                  quad(satin,col,q,p,s,r,null,[.63,.6,.88,.85])
               }
           }
           last=next
        }
        fieldBarriers.push([u,v,x,z])
     }
  }
  for(let prop of courts){
     const {x,z,a,d,l,old}=prop,f=frame(x,z,a),w=1.5*d+.42,r=l+.28;
     for(let s of signs){
        screenWall(f,[[-w,s*r],[w,s*r]],3.389,!old);
        screenWall(f,[[w,0],[w,s*r]],3.097,false);
        screenWall(f,[[-w,s*1.395],[-w,s*r]],3.097,false)
     }
     if(!old){
        screenWall(f,[[-w,0],[w,0]],3.196,true);
        for(let u of [-d,0,d])for(let s of signs){
           const v=s*l*.5,G=f.child(u,v,0),{B,R,P}=G,h=siteFloor(f,u,v)+.068;
           const net=p=>{
              const y=siteFloor(f,u+p,v)+.069;
              return [P(p,y+.018,0),P(p,y+.924+.149*(p/6.39)**2,0)]
           };
           for(let t of signs){
              const [p,q]=net(t*6.395);
              tube(p,q,.106,0x25323a,steel,6,.101,true);
              R(t*6.395,h+.964,0,t*6.521,h+.964,0,.064,ash);
           }
           for(let j=0;j<6;j++){
              const m=6.39*(j/3-1),[a,b]=net(m),[c,d]=net(m+2.13);
              quad(meshWire,0x091417,a,c,d,b,[0,0,4.17,2.16]);
              tube(b,d,.061,white,steel,4)
           }
           R(0,h+.047,.007,0,h+.94,.007,.038,white,steel,4);
           fieldBarriers.push([...siteCoords(G,-6.47,0),...siteCoords(G,6.47,0)])
        }
     }
     const edge=fPath(f,rect2(-w-.31,-r-.26,w+.31,r+.26));
     drape(edge,old?0x888780:0x6d3f41,.025,6,stone)
  }
  for(let j=0;j<4;j++)portableStand(94.914,-211.702+j*5.829,quarter,4.744,5);
  {
     const f=frame(-165.281,91.95,-.01229);
     drape(fPath(f,rect2(-21.979,-15.707,22.588,15.722)),0x9f9d97,.028,6,stone);
     screenWall(f,[[-21.725,3.01],[-21.725,15.36],[20.915,15.36],[20.915,-15.69],[-21.725,-15.69],[-21.725,-.15]],3.709,false);
     for(let x of [-10.164,10.164])for(let s of signs){
        const g=hoops.child(x,s*12.561,s>0?0:pi),{P,B,R}=g;
        const h=siteFloor(g,0,0)+.067;
        R(0,h-.404,2.357,0,h+3.648,2.357,.175,0x7c272c,steel,7,.171,true);
        R(0,h+3.479,2.357,0,h+3.648,.378,.132,smoke);
        R(0,h+2.789,2.357,0,h+3.511,.495,.094,ash);
        B(0,h+3.479,.386,1.816,1.132,.136,white,steel);
        B(0,h+3.162,.305,1.731,.039,.047,0xb92c27,steel);
        for(let k of signs){
           B(k*.31,h+3.317,.301,.04,.457,.044,red,steel);
           B(0,h+3.326+k*.219,.308,.637,.036,.046,red,steel)
        }
        B(0,h+3.044,.292,.156,.044,.237,signal,steel);
        const rim=t=>P(.233*cos(t),h+3.05,.233*sin(t));
        for(let j=0;j<10;j++){
           const a=j*tau/10,b=(j+1)*tau/10;
           tube(rim(a),rim(b),.028,signal,steel,4);
           const q=P(.134*cos(a+.198),h+2.648,.134*sin(a+.198));
           tube(rim(a),q,.013,white,steel,3)
        }
        fieldBarriers.push([...siteCoords(g,-.224,2.354),...siteCoords(g,.224,2.354)])
     }
     for(let [x,z,y] of [[-180.2,76.1,13.7],[-153.7,76.2,14],[-141,90.5,11.71]]){
        const f=frame(x,z,z>80?-quarter:pi),{B,R}=f;
        R(0,terrain(x,z)-.231,0,0,y,0,.245,aluminum,steel,7,.129,true);
        R(-.647,y-.314,0,.647,y-.314,0,.084,washed);
        for(let s of signs){
           B(s*.529,y-.331,-.217,.438,.404,.58,ash,steel);
           B(s*.529,y-.348,-.513,.401,.365,.095,0xe6ece6,lenses,FRONT);
        }
     }
     // Practice wall and paired handball courts.
     drape(rect2(-140.118,76.749,-128.011,104.203),0xc7bfac,.068,6,walk);
     screenWall(F,[[-140.13,94.613],[-140.13,104.201],[-128.036,104.201],[-128.036,76.724],[-140.13,76.724],[-140.13,88.013]],3.005,false);
     B(-134.117,5.621,90.556,11.531,5.619,.389,0xdedbd3,stone);
     B(-134.117,8.451,90.556,11.65,.127,.464,0xe5e4dc,steel);
     for(let x=-139.874;x<-128.012;x+=2.916){
        B(x,5.72,90.546,.041,5.512,.405,0x959183,steel)
     }
     fieldBarriers.push([-139.88,90.56,-128.35,90.56]);
     for(let s of signs)for(let t of [-1,0,1]){
        const x=-134.013+5.714*t,A=gridPoint(x,90.55+s*.231,.084),B=gridPoint(x,90.55+s*12.3,.085);
        tube(A,B,.064,white,steel,4)
     }
  }
  // Practice goals at the actual north and south goal lines.
  for(let s of signs){
     const f=runFrame.child(0,s*55.714,s>0?0:pi),{R,P,B}=f;
     const h=siteFloor(f,0,0)+.088,k=3.662,hi=h+2.44;
     for(let q of signs){
        const x=q*k;
        R(x,h,0,x,hi,0,.111,white,steel,7,.111,true);
        R(x,h,.029,x,h,2.228,.069,aluminum);
        R(x,h+.031,2.232,x,hi-.043,1.089,.068,white);
        R(x,hi-.014,.045,x,hi-.029,1.104,.066,white);
        quad(meshWire,white,P(x,h,0),P(x,h,2.261),P(x,hi,1.095),P(x,hi,0),[0,0,2.5,3.8])
     }
     R(-k,hi,0,k,hi,0,.111,white,steel,7);
     R(-k,hi,1.079,k,hi,1.079,.065,white);
     R(-k,h,2.239,k,h,2.239,.087,white);
     quad(meshWire,white,P(-k,h,2.239),P(k,h,2.239),P(k,hi,1.079),P(-k,hi,1.079),[0,0,11.011,4.077]);
     quad(meshWire,white,P(-k,hi,0),P(k,hi,0),P(k,hi,1.079),P(-k,hi,1.079),[0,0,11.011,1.412]);
     fieldBarriers.push([...siteCoords(f,-k,2.231),...siteCoords(f,k,2.231)])
  }
  {
     const h=siteFloor(runFrame,0,61.565);
     runFrame.B(0,h+.489,61.565,5.921,.813,3.056,0xa01932,satin);
     for(let x of [-1.979,0,1.979])runFrame.B(x,h+.912,61.559,1.943,.083,3.061,0xc22b38,satin,TOP|FRONT|BACK|SIDES);
     for(let s of signs){
        runFrame.R(s*2.939,h+.076,60.204,s*2.939,h+2.266,60.204,.091,ash);
        runFrame.B(s*2.939,h+.224,60.204,.277,.276,.983,silver,steel)
     }
     runFrame.R(-2.945,h+1.881,60.204,2.945,h+1.881,60.204,.039,yellow,steel,4);
     // A dark spectator fence follows the southern curve beyond the run-off.
     const pts=[];
     for(let j=0;j<24;j++){
        const a=pi*(.064+j*.862/23);
        const x=54.746*cos(a),z=straight+54.746*sin(a);
        if(j<7)pts.push(j===6?[47.331,85.873]:[51.66,48.556+j*7.412]);
        else pts.push([x,z])
     }
     nightFence(fPath(runFrame,pts.slice(0,12)),1.567,0x283631,3.06);
     nightFence(fPath(runFrame,pts.slice(12)),1.567,0x283631,3.06);
     for(let x of [-33.75,-26.61,-19.05,-11.49,-3.93,3.63,11.19,18.75,26.31,33.75]){
        const y=siteFloor(runFrame,x,59.412);
        runFrame.R(x,y+.044,59.412,x,y+4.383,59.412,.062,aluminum,steel,5)
     }
     const f=frame(-107.68,-183.24,-.214);
     const sector=[[-2.15,-2.156],[-2.144,2.089],[-8.773,26.084]];
     for(let i=0;i<13;i++)sector.push([9.8*sin(-1.35+i*2.7/12),26.041+2.095*cos(-1.35+i*2.7/12)]);
     sector.push([2.094,2.12],[2.12,-2.07]);
     drape(clip(fPath(f,sector),-1,0,111.25),0x8b8c89,.055,6,stone);
     const ring=siteFloor(f,0,0)+.071;
     f.B(0,ring+.063,0,3.861,.121,3.828,0xd1d1c6,stone);
     f.R(0,ring+.105,0,0,ring+.134,0,2.522,0xb6b5ae,steel,18,2.507,true);
     const toss=frame(-83.4,-174.76,-.376);
     drape(fPath(toss,[[-5.336,-1.315],[-3.491,-5.62],[3.42,-5.621],[5.761,-1.312],[5.893,4.656],[-5.901,4.675]]),0xd7d0be,.071,6,walk);
     const t=siteFloor(toss,0,0)+.094;
     toss.R(0,t-.05,0,0,t+.108,0,3.191,silver,steel,16,3.149,true);
     for(let j=0;j<=6;j++){
        const a=-2.195+4.39*j/6,x=3.901*sin(a),z=-3.901*cos(a);
        toss.R(x,t-.295,z,x,t+6.76,z,.091,aluminum);
        if(j<6){
           const b=a+4.39/6,X=3.901*sin(b),Z=-3.901*cos(b);
           quad(meshWire,0x434842,toss.P(x,t,z),toss.P(X,t,Z),toss.P(X,t+6.61,Z),toss.P(x,t+6.61,z),[0,0,4.53,8.27])
        }
     }
     const strip=[[-125.91,-201.04],[-121.245,-177.734],[-118.112,-178.331],[-122.663,-201.719]];
     drape(strip,0xa64a3b,.061,6,stone)
  }
