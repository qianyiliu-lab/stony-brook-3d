
  // Exposed precast rakers and stepped decks. Stair entries break through the
  // underside. The east undercroft is open at either end.
  const upperPassages=[];
  function upper(f,east){
     const {P,B,R,panel,guard,fence}=f;
     const half=east?39.65:27.18,first=east?7.515:6.394,rise=east?.486:.461;
     const step=east?.746:.736,start=east?.878:.633,rows=east?15:10;
     const depth=start+rows*step,last=first+(rows-1)*rise,access=east?5:3;
     const runs=east?[-30.48,-15.24,0,15.24,30.48]:[-15.45,0,15.45],ends=[-half,...runs,half];
     const portals=east?runs:[-15.45,15.45];
     const has=u=>portals.includes(u),lip=2.532;
     const steps=east?18:12,end=start+.267*steps;
     const shoulder=(access+1)*3-1,corner=start+access*step;
     // Portal section. Enter below the tier, rise towards the field, then
     // branch around the opening and rejoin the central stair at the landing.
     const riseY=(a,b,n,t)=>mix(a,b,clamp((floor(t*n)+1)/n));
     function stairRun(u,w,v0,v1,y0,y1,n){
        const d=(v1-v0)/n;
        for(let j=0;j<n;j++){
           const h=mix(y0,y1,(j+1)/n),a=v0+j*d;
           const s=y1>y0?1:-1,l=u-s*w*.5,r=u+s*w*.5;
           const near=s>0?a-.001:a+d+.001,far=near+s*(d+.002);
           B(u,h-.118,a+.5*d,w,.236,d+.002,0xcfcac2,stone,SIDES|BOTTOM|(s>0?BACK:FRONT));
           quad(stone,0xcecbc3,P(l,h,far),P(r,h,far),P(r,h,near),P(l,h,near),null,[.65,.63,1.05,1.035]);
           quad(stone,0xc6c1b7,P(r,h-.236,near),P(l,h-.236,near),P(l,h,near),P(r,h,near),null,[.419,.425,.938,.925]);
           B(u,h+.006,near+s*.016,w-.018,.013,.034,chalk,steel,TOP|(s>0?FRONT:BACK))
        }
     }
     if(east)upperPassages.push((x,z,y)=>{
        const v=x-47.928,u=-z;
        if(abs(u)>half-.321||v<.318||v>depth-.351)return null;
        const m=min(...runs.map(a=>abs(a-u)));
        if(v<start-.241)return first;
        if(m<.962&&v<end+.35&&y<first+.542)
           return riseY(first,apron,steps,(v-start)/(end-start));
        if(m>1.761&&m<lip-.236&&v<corner+step-.251)
           return riseY(first,first+(access+1)*rise,shoulder,(v-start)/(corner-start));
        if(m<lip-.236&&v>corner+.184&&v<corner+step-.214)
           return first+(access+1)*rise;
        if(m>.246&&m<.596&&v>=corner+step-.214){
           const n=rows-access-1;
           return riseY(first+(access+1)*rise,last+rise,n*3,(v-corner-step)/(step*n))
        }
        return null
     });
     for(let i=0;i<ends.length-1;i++){
       let l=ends[i],r=ends[i+1];
       const mid=(l+r)/2;
       B(mid,first-.274,start*.5,r-l,.54,start+.006,warm,stone,ALL);
       B(mid,first-.26,.006,r-l-.017,.573,.19,east?0xb1aea9:0xb2b0a8,stone);
       guard(l,r,first,.019,1.028);
       for(let j=0;j<rows;j++){
          const v=start+j*step,h=first+(j+1)*rise;
          const trim=u=>abs(u)===half?0:has(u)&&j<=access?lip:.826;
          const L=l+trim(l),H=r-trim(r);
          const shade=0.835+random()*.1;
          quad(stone,0xbcbab3,P(L,h,v),P(L,h,v+step),P(H,h,v+step),P(H,h,v),null,[shade,.50,.50,shade]);
          quad(stone,0xafaba3,P(H,h-rise,v),P(L,h-rise,v),P(L,h,v),P(H,h,v),null,[.49,.49,shade,shade]);
          quad(stone,warm,P(L,h-rise-.201,v),P(H,h-rise-.201,v),P(H,h-rise-.201,v+step),P(L,h-rise-.201,v+step),null,.61);
          quad(stone,warm,P(L,h-rise-.201,v+step),P(H,h-rise-.201,v+step),P(H,h-.20,v+step),P(L,h-.20,v+step),null,.52);
          const chair=east&&abs(mid)<15.24&&j<8;
          bench(f,L+(i?.078:.138),H-(i<ends.length-2?.078:.138),h,v+.30,chair?2:0);
          for(let u of [L,H]){
             if(abs(u)!==half&&j>access)continue;
             let dir=u===L?1:-1;
             B(u+dir*.056,h-.5*rise-.039,v+step*.5,.114,rise+.34,step+.005,warm,stone,ALL)
          }
       }
     }
     for(let u of runs){
       const door=has(u),n=door?access+1:0;
       const floorY=first+rise*n,Z=corner;
       if(door){
          stairRun(u,2.85,start,end,first,apron,steps);
          for(let s of signs){
             stairRun(u+s*(1.51+lip)*.5,lip-1.51,start,Z,first,floorY,shoulder);
             B(u+s*1.435,(first+apron)*.5,(start+end)*.5,.163,first-apron+.134,end-start+.019,0x978f81,stone);
             const X=u+s*1.435;
             const cap=[P(X,first,start),P(X,first,Z),P(X,floorY-.132,Z)];
             triangle(stone,0xa3a095,...(s>0?cap:cap.reverse()));
             fence(P(u+s*1.482,first+.128,start),P(u+s*1.482,floorY,Z),.996,white,true);
             R(u+s*1.232,first+.863,start,u+s*1.232,apron+.848,end,.062);
             for(const [h,a] of [[first,start],[apron,end-.073]])
                 R(u+s*1.232,h-.18,a,u+s*1.232,h+.865,a,.055)
          }
          B(u,floorY-.155,Z+step*.5,2*lip,.31,step+.012,0xc5c1b7,stone);
          B(u,floorY-.327,Z-.122,3.06,.663,.339,warm,stone);
          B(u,floorY-.197,Z-.245,2.55,.519,.198,iron,steel);
          panel(section((east?201:208)+runs.indexOf(u)),u,floorY-.192,Z-.356,1.04,.455);
          guard(u-1.437,u+1.437,floorY,Z-.115,.979)
       }
       stairRun(u,1.652,start+n*step,depth,first+n*rise,last+rise,(rows-n)*3);
       loopRail(f,u,first+(n+1/3)*rise,start+n*step,rows-n,step,rise,4,3)
     }
     const peak=last+rise;
     guard(-half,half,peak,depth-.044,.992);
     B(0,peak-.36,depth,half*2,.87,.239,warm,stone);
     for(let s of signs){
        fence(P(s*(half-.037),first,0),P(s*(half-.037),peak,depth),1.05,white,true);
        if(!east)B(s*half,(first+apron)*.5,depth*.5,.19,first-apron,depth,warm);
     }
     if(!east){
        B(0,(first+apron-.37)*.5,depth*.5,2*half,first-apron-.38,depth,0x7e1526,stone,TOP|FRONT|SIDES);
        for(let i=0;i<ends.length-1;i++){
           const l=ends[i],r=ends[i+1],m=(l+r)*.5,w=r-l-3.16;
           B(m,5.13,-.131,w,1.58,.18,red,satin,FRONT|SIDES);
           for(let s of signs){
             const a=m+s*(w*.5-1.51);
             R(a,6.65,-.111,a+s*2.333,5.29,-1.013,.06);
             R(a,6.52,-.111,a+s*2.333,5.16,-1.013,.042)
           }
        }
        for(let u of portals){
           B(u,5.49,-.224,2.47,2.38,.26,night);
           B(u,6.65,-.438,2.92,.19,.744,wine,steel);
           panel(legend('STONY BROOK',192,40,'#121e37'),u,6.41,-.389,2.29,.408)
        }
        return
     }
     // Primary piers line up with seating bays, away from the stair voids.
     function raker(u,w){
       const A=1.44,Z=depth-.17,y0=first-.31,Y=peak-.832;
       for(let s of signs){
          const a=u+s*w*.5;
          if(s<0)quad(stone,0xbab8b0,P(a,y0-1.23,A),P(a,Y-1.32,Z),P(a,Y,Z),P(a,y0,A),null,.89);
          else quad(stone,0xbab8b0,P(a,y0,A),P(a,Y,Z),P(a,Y-1.32,Z),P(a,y0-1.23,A),null,.89)
       }
       quad(stone,warm,P(u-w*.5,y0-1.23,A),P(u+w*.5,y0-1.23,A),P(u+w*.5,Y-1.32,Z),P(u-w*.5,Y-1.32,Z),null,.63);
       const a=3.63,h=y0+(Y-y0)*(a-A)/(Z-A)-.146;
       B(u,(apron+h)*.5,a,w+.167,h-apron,1.74,warm,stone);
       B(u,(Y+apron)*.5,Z-.37,w+.125,Y-apron,.826,warm,stone);
       B(u,apron+.19,a,w+.285,.39,1.89,washed,stone)
     }
     for(let i=0;i<ends.length-1;i++){
        const l=ends[i],r=ends[i+1];
        if(i===0||i===ends.length-2)raker((l+r)/2,.61);
        else for(let f of [.21,.79])raker(mix(l,r,f),.575)
     }
     for(let u of [-19.65,19.65]){
        B(u,5.694,9.33,.63,2.81,3.58,0xc2bdb4,stone);
        B(u,first-.658,9.66,.86,1.08,4.8,0xafa99c,stone)
     }
  }
  upper(frame(47.928,0,-quarter),true);
  upper(frame(0,71.97,0),false);
