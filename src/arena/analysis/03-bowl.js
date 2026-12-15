
  const apron=4.342,sideX=37.24,endZ=61.04,halfSide=54.72,halfEnd=30.92,turn=(sideX-halfEnd)*diag;
  const fieldRadius=(x,z)=>max(abs(x)-sideX,abs(z)-endZ,(abs(x)+abs(z)-sideX-halfSide)*diag);
  const sideRuns=[-45.72,-30.48,-15.24,0,15.24,30.48,45.72];
  const lowerTags=['STONY BROOK','LAVALLE STADIUM','NEW YORK','STONY BROOK UNIVERSITY','SEAWOLVES','LONG ISLAND'];
  const bands=lowerTags.map((line,i)=>label(512,48,i%3===1?'#172642':i%3===0?'#901831':'#661728',(c,w,h)=>{
     c.fillStyle=i%3===1?'#a91a39':'#17233a';
     c.beginPath();c.moveTo(0,0);c.lineTo(56,0);c.lineTo(8,h);c.lineTo(0,h);c.fill();
     c.fillStyle='#ebe4d2';c.fillRect(11,6,1.9,h-12);c.fillRect(w-14,6,1.8,h-12);
     text(c,line,w/2,h*.5,min(407,line.length*24),24,'#f3f0e4',null,7)
  }));
  const sections=new Map();
  function section(k){
    if(!sections.has(k))sections.set(k,label(88,64,k<200?'#184477':'#7d1731',(c,w,h)=>{
       text(c,'SECTION',w/2,14,67,10,'#f9f9f3',null,5);
       text(c,''+k,w/2,39,60,24,'#f9f9f3',null,7)
    }));
    return sections.get(k)
  }
  const teams=[legend('STONY BROOK',256,48,'#86132b'),legend('SEAWOLVES',256,48,'#86132b')];
  const chairs=[],seatLabels=[];
  // Generic aisle-to-aisle numbering is for visual scale, not ticketing.
  // A satin metal oval, narrow rolled lip and two recessed fixings share
  // the existing legend atlas and reuse the same artwork in every row.
  function seatToken(i){
    if(!seatLabels[i])seatLabels[i]=label(96,54,null,(c,w,h)=>{
      function oval(x,y,r,s,fill){
         c.fillStyle=fill;c.beginPath();c.ellipse(x,y,r,s,0,0,tau);c.fill()
      }
      oval(48,28,47,25,'#311b23');
      oval(48,26,46,24,'#74787b');
      const g=c.createLinearGradient(2,5,9,50);
      for(const [t,l] of [[0,'#fdfcf9'],[.12,'#d7d5cc'],[.38,'#f8f7f0'],[.95,'#b8b5aa'],[1,'#787870']])g.addColorStop(t,l);
      oval(48,26,44,22,g);
      for(const x of [13,83]){
         oval(x,26,3.7,3.7,'#696966');oval(x,26,2.7,2.7,'#96928c');oval(x,25,1.9,1.3,'#fffcfa');
      }
      text(c,String(i),48,26,i>9?40:20,24,'#263339',null,2)
    });
    return seatLabels[i]
  }
  // Two rails of a smooth ruled surface. Vertex normals follow the two
  // tangents, while the flange silhouette keeps its deliberate hard edges.
  function ruled(b,color,stations,uv=1){
    const col=pigment(color),N=stations.length;
    for(let j=0;j<N;j++){
       const [a,d,shadeA,shadeD]=stations[j],k=b.count;
       const l=stations[max(0,j-1)],r=stations[min(N-1,j+1)];
       const tangent=e1.subVectors(d,a);
       norm.crossVectors(tangent,e2.subVectors(r[0],l[0])).normalize();
       point(b,a,norm,col,shadeA,j*uv/(N-1),0);
       norm.crossVectors(tangent,e2.subVectors(r[1],l[1])).normalize();
       point(b,d,norm,col,shadeD,j*uv/(N-1),uv);
       if(j)b.idx.push(k-2,k-1,k,k,k-1,k+1)
    }
  }
  function arm(f,x,y,z){
     const {P}=f,coat=0x5f1726;
     const N=(d,h,a=.028)=>[P(x+a,y+h,z+d),P(x-a,y+h,z+d)];
     const [a,b]=N(-.081,.397,.024),[c,d]=N(-.094,.429,.024),
           [e,g]=N(-.064,.454),[p,q]=N(.195,.442),[r,s]=N(.192,.392);
     ruled(satin,coat,[[a,b,.581,.596],[c,d,.984,.995],[e,g,1.301,1.286],[p,q,.933,.937]],.38);
     quad(satin,coat,a,c,e,r,null,[.611,.756,.864,.562]);
     triangle(satin,coat,e,p,r,.65);
     quad(satin,coat,b,s,g,d,null,[.636,.552,.844,.741]);
     triangle(satin,coat,g,s,q,.637);
     quad(satin,coat,b,a,r,s,null,.369);
     const p0=P(x+.021,y+.041,z+.139),p1=P(x-.021,y+.041,z+.139);
     const p2=P(x-.021,y+.419,z-.005),p3=P(x+.021,y+.419,z-.005);
     quad(steel,0x373c40,p0,p1,p2,p3,null,[.432,.438,.866,.873]);
     quad(steel,0x494342,p0,p3,P(x+.021,y+.418,z+.039),P(x+.021,y+.041,z+.188),null,.75)
     quad(steel,0x494342,p1,P(x-.021,y+.041,z+.188),P(x-.021,y+.418,z+.039),p2,null,.75)
  }
  function bucket(f,u,y,v,W,color,sheen,number){
     const {P}=f,k=W*.431;
     // Hinged pan with a shallow centre drop and rounded leading edge.
     const pan=[],edge=[];
     for(const t of [-1,0,1]){
       const d=.018*abs(t),a=P(u+k*t,y+.259+d,v-.127+d),b=P(u+k*t*.95,y+.238+.7*d,v+.218-.85*d);
       pan.push([a,b,sheen*(1.12+2*d),.322+d]);
       edge.push([P(u+k*t,y+.207+.46*d,v-.108+d),a,.544,sheen])
     }
     ruled(satin,color,pan,.7);ruled(satin,color,edge,.53);
     const front=[],rear=[],rim=[];
     for(const t of [-1,-.884,-.557,0,.557,.884,1]){
       const t2=t*t,h=.681-.062*t**12-.027*t2,x=u+t*k;
       const a=P(u+t*k*.953,y+.231,v+.219-.047*t2);
       const b=P(x,y+h,v+.324-.049*t2-.217*(.681-h));
       const c=P(x,y+h-.006,v+.36-.049*t2-.217*(.681-h));
       const d=P(u+t*k*.953,y+.239,v+.261-.047*t2);
       front.push([a,b,.317-.111*t2,sheen*(1.08-.105*t2)]);
       rear.push([c,d,sheen*(.957-.137*t2),.372-.116*t2]);
       rim.push([b,c,sheen*1.445,sheen*1.105]);
       if(t===1)quad(satin,color,a,b,c,d,null,[.439,.86,.835,.472]);
       if(t===-1)quad(satin,color,a,d,c,b,null,[.438,.453,.807,.823])
     }
     ruled(satin,color,front,.755);ruled(satin,color,rear,.755);ruled(satin,color,rim,.49);
     const badge=(x,h)=>P(u+x,y+.611+h,v+.3017+h*.229);
     quad(decals,0xffffff,badge(.034,-.019),badge(-.034,-.019),
       badge(-.034,.019),badge(.034,.019),seatToken(number));
  }
  function bench(f,l,r,y,v,seatType=0){
    const {P,B}=f,mid=(l+r)*.5,L=r-l;
    if(L<.35)return;
    const chair=seatType>0;
    const tone=.88+.115*random();
    if(!chair){
       B(mid,y+.259,v+.105,L,.066,.303,aluminum,steel,ALL,tone);
       B(mid,y+.237,v-.044,L,.022,.024,washed,steel,FRONT);
       // Brackets are independent folded plates, not a solid plinth.
       const n=max(1,round(L/1.85));
       for(let j=0;j<=n;j++){
         const u=mix(l+.19,r-.19,j/n);
         quad(steel,ash,P(u-.035,y+.02,v+.234),P(u+.035,y+.02,v+.234),P(u+.035,y+.241,v+.015),P(u-.035,y+.241,v+.015));
         quad(steel,smoke,P(u+.04,y+.02,v+.211),P(u-.04,y+.02,v+.211),P(u-.04,y+.22,v+.181),P(u+.04,y+.22,v+.181))
       }
       return
    }
    const n=round(L/.572),W=L/n;
    B(mid,y+.113,v+.149,L-.05,.219,.211,smoke,steel,FRONT|BACK|SIDES|TOP,.45);
    quad(stone,0x756e62,P(l,y+.006,v+.36),P(r,y+.006,v+.36),P(r,y+.006,v-.088),P(l,y+.006,v-.088),null,[.53,.53,.77,.77]);
    for(let i=0;i<n;i++){
       const u=l+(i+.5)*W;
       const sheen=.88+.115*random();
       const color=seatType===1?[0xab1731,0xb01932,0xba2438,0xac182e][i%4]:[0x8e2133,0xb73747,0x9c2b38,0xa7303d][i%4];
       bucket(f,u,y,v,W,color,sheen,n-i);
       arm(f,u+W*.5,y,v);
       if(!i)arm(f,l,y,v)
    }
    chairs.push([mid,y,v,L,n])
  }
  function stair(f,u,y,v,d,r,width,count=2){
    const {B}=f;
    for(let i=0;i<count;i++){
       const Y=y+i*r/count,V=v+i*d/count;
       if(i)B(u,(y+Y)*.5,V+d*.5/count,width,Y-y,d/count,white,stone,TOP|FRONT|SIDES);
       B(u,Y+.009,V+d*.043,width,.021,d*.086,chalk,steel,TOP|FRONT)
    }
  }
  // A bent handrail is a closed sweep, including the return under the bar.
  // Clipped meeting tubes otherwise reveal their open ends at eye level.
  function bentRail(f,u,Y,z,H,Z){
     const {P}=f,n=5;
     const corners=[P(u,Y,z),P(u,H,Z),P(u,H-.246,Z),P(u,Y-.246,z)];
     const guide=[],right=P(1,0,0).sub(P(0,0,0)),color=pigment(white);
     for(let i=0;i<4;i++){
        const b=corners[i],a=corners[(i+3)%4],c=corners[(i+1)%4];
        const start=b.clone().lerp(a,.088/b.distanceTo(a));
        const end=b.clone().lerp(c,.088/b.distanceTo(c));
        const mid=b.clone().multiplyScalar(.5).addScaledVector(start,.25).addScaledVector(end,.25);
        guide.push([start,b.clone().sub(start)],[mid,end.clone().sub(start)],[end,end.clone().sub(b)])
     }
     const first=steel.count;
     for(let [i,[center,T]] of guide.entries()){
        const N=T.normalize().cross(right),link=i===guide.length-1?first:steel.count+n;
        for(let j=0;j<n;j++){
           const a=j*tau/n,axis=right.clone().multiplyScalar(cos(a)).addScaledVector(N,sin(a));
           const position=center.clone().addScaledVector(axis,.027);
           const k=steel.count,m=(j+1)%n,h=k-j+m;
           point(steel,position,axis,color,.937+.056*axis.y,0,0);
           steel.idx.push(k,h,link+j,h,link+m,link+j)
        }
     }
  }
  function loopRail(f,u,y,v,n,d,r,split=3,divisions=2){
    const {R}=f;
    for(let i=0;i<n;i+=split){
       const m=min(split,n-i);
       if(m<2)continue;
       const z=v+(i+.18)*d,Z=v+(i+m-.25)*d,Y=y+r*i+.907,H=y+r*(i+m-.42)+.89;
       bentRail(f,u,Y,z,H,Z);
       for(let t of [.19,.82]){
          const a=mix(z,Z,t),b=mix(Y,H,t),support=y+r*floor(divisions*(a-v)/d)/divisions;
          R(u,support-.027,a,u,b-.238,a,.054);
          R(u,support-.009,a,u,support+.051,a,.128,washed,steel,5,.055)
       }
    }
  }
  function lower(f,half,kind,start){
    const {P,B,R,guard,panel}=f,corner=kind==='corner',east=kind==='east',south=kind==='south',north=kind==='north';
    const rows=9,rise=.354,step=.768,first=.875;
    const aisle=corner?[0]:(north||south?[-30.48,-15.24,0,15.24,30.48]:sideRuns);
    const holes=south?[-15.45,15.45]:[];
    const W=d=>half+flare*d;
    for(let j=0;j<rows;j++){
       const h=first+j*rise,v=j*step,V=v+step,w=W(v),e=W(V);
       const cuts=holes.length&&j<7?[-w,-17.42,-13.48,13.48,17.42,w]:[-w,w];
       for(let k=0;k<cuts.length;k+=2){
          const l=cuts[k],r=cuts[k+1],L=l===-w?-e:l,R=r===w?e:r;
          const dark=.50+.075*random();
          quad(stone,0xc3bfb6,P(l,h,v),P(L,h,V),P(R,h,V),P(r,h,v),null,[1,dark,dark,1]);
          quad(stone,0xa4a299,P(r,j?h-rise:-.22,v),P(l,j?h-rise:-.22,v),P(l,h,v),P(r,h,v),null,[.5,.5,.87,.87]);
          if(k>0)quad(stone,warm,P(l,-.12,v),P(l,-.12,V),P(l,h,V),P(l,h,v));
          if(k+2<cuts.length)quad(stone,warm,P(r,-.12,V),P(r,-.12,v),P(r,h,v),P(r,h,V))
       }
       const w1=W(v+.39)-.113;
       const p=[-w1,...aisle.filter(u=>abs(u)<w1-.05),w1];
       for(let i=0;i<p.length-1;i++){
          const pad=u=>south&&abs(abs(u)-15.24)<.5&&j<7?2.38:.84;
          const l=p[i]+(i===0?.08:pad(p[i])),r=p[i+1]-(i===p.length-2?.08:pad(p[i+1]));
          const mid=(l+r)*.5;
          if(east&&j===8&&abs(mid)<46)continue;
          if(j>6&&!corner&&abs(mid)>46)continue;
          bench(f,l,r,h,v+.273,east&&abs(mid)<30.45&&j>=2?1:0)
       }
       for(const u of aisle){
          if(south&&abs(abs(u)-15.24)<.5&&j<7)continue;
          const last=j===rows-1;
          stair(f,u,h,v,step,last?apron-h:rise,min(1.608,2*(w-abs(u))+.002),last?3:2)
       }
    }
    const back=rows*step,W1=W(back),W2=W(7.84);
    const h=first+rows*rise;
    quad(stone,warm,P(W1,h-rise,back),P(-W1,h-rise,back),P(-W1,apron,back),P(W1,apron,back));
    quad(stone,warm,P(-W1,apron,back),P(-W2,apron,7.84),P(W2,apron,7.84),P(W1,apron,back));
    for(let u of aisle){
       if(!(south&&abs(abs(u)-15.24)<.5))loopRail(f,u,first,0,rows,step,rise,3);
       B(u,apron+.008,back+.034,1.58,.019,.068,chalk,steel,TOP|FRONT)
    }
    const rowBreaks=[-W2,...aisle,W2];
    for(let j=0;j<rowBreaks.length-1;j++){
       const L=rowBreaks[j]+(j?.913:.081),R=rowBreaks[j+1]-(j===rowBreaks.length-2?.081:.913);
       if(R<=L)continue;
       guard(L,R,apron,back+.068,.993);
       if(R-L>1.27){
         B(L+.343,apron+.537,back+.037,.64,.423,.045,navy,steel,FRONT|BACK|TOP);
         panel(section(start+j),L+.343,apron+.537,back+.008,.61,.389)
       }
    }
    const pads=south?[[-half,-17.42],[-13.48,13.48],[17.42,half]]:[[-half,half]];
    for(let [l,r] of pads){
       const n=max(1,round((r-l)/1.936));
       for(let k=0;k<n;k++){
         const a=mix(l,r,k/n),b=mix(l,r,(k+1)/n);
         B((a+b)*.5,.642,-.065,b-a-.015,1.197,.15,north||south?(k%3?red:0x93172c):0x87847e,north||south?satin:stone,TOP|FRONT|BACK|SIDES)
       }
       // Removable field-level wraps are distinct from the concrete wall.
       const count=max(1,round((r-l)/(corner?8.65:14.9)));
       for(let k=0;k<count;k++){
          const a=mix(l,r,k/count),b=mix(l,r,(k+1)/count),mid=(a+b)*.5;
          if(!corner&&!(south&&k%2===1)){
             panel(bands[(k+start)%bands.length],mid,.655,-.158,b-a-.05,1.095)
          }
          B(mid,1.209,-.026,b-a-.016,.067,.249,north||south?wine:warm,steel,TOP|FRONT|BACK)
       }
    }
    for(let i=0;i<holes.length;i++){
       const u=holes[i];B(u,1.52,5.12,3.97,3.15,.21,night);
       B(u,2.99,1.06,4.06,.287,6.01,ash,stone);
       B(u,3.16,-.06,4.03,.17,3.853,red,satin);
       B(u,2.983,-1.965,4.12,.335,.16,wine,steel);
       panel(teams[i],u,3.003,-2.056,3.9,.288);
       for(let sign of signs){
         B(u+sign*1.928,1.52,-.94,.107,3.051,2.084,ash);
         B(u+sign*1.855,1.51,-1.918,.133,3.09,.122,white,steel);
         R(u+sign*1.97,3.14,.12,u+sign*1.97,3.81,5.36,.072,white)
       }
       guard(u-1.91,u+1.91,3.253,.773,.945);
       panel(section(111-i*2),u,3.77,.70,1.18,.397)
    }
  }
  lower(frame(sideX,0,-quarter),halfSide,'east',101);
  lower(frame(-sideX,0,quarter),halfSide,'west',115);
  lower(frame(0,-endZ,pi),halfEnd,'north',123);
  lower(frame(0,endZ,0),halfEnd,'south',108);
  for(let i of signs)for(let j of signs){
     if(i<0&&j>0)continue;
     lower(frame(i*(sideX+halfEnd)/2,j*(endZ+halfSide)/2,atan2(-i,j)),turn,'corner',i<0?122:j>0?107:129)
  }
  const tunnel=frame(-(sideX+halfEnd)/2,(endZ+halfSide)/2,pi/4);
  {
     const {P,B,R,panel,guard}=tunnel;
     B(0,apron-.21,6.055,9.18,.42,12.14,warm);
     B(0,.006,8.01,8.91,.071,16.12,ash,stone,TOP|SIDES);
     B(0,apron-.46,-.165,9.08,.716,.24,red,steel);
     panel(legend('KENNETH P. LAVALLE STADIUM',512,48,'#90172d'),0,apron-.456,-.297,8.985,.689);
     guard(-4.55,4.55,apron,.04);
     for(let s of signs){
       B(s*4.45,2.074,6.11,.217,4.464,12.51,warm);
       B(s*4.36,1.083,.016,.216,2.23,.255,wine,satin);
       const deck=[P(s*4.41,apron,0),P(s*4.41,apron,12.125),P(s*(turn+flare*12.125),apron,12.125),P(s*turn,apron,0)];
       quad(stone,0xb1aaa1,...(s<0?deck.reverse():deck));
       const p=(w,v,y)=>P(s*w,y,v),w=turn+flare*12.125;
       const end=[p(4.49,12.125,-.21),p(w,12.125,-.21),p(w,12.125,apron),p(4.49,12.125,apron)];
       quad(stone,warm,...(s<0?end.reverse():end));
       const side=[p(w,12.125,-.21),p(turn,0,-.21),p(turn,0,apron),p(w,12.125,apron)];
       quad(stone,warm,...(s<0?side.reverse():side));
       const lip=[p(4.45,.004,.02),p(4.45,.004,apron),p(turn+flare*6.914,6.914,apron),p(turn+flare*6.914,6.914,.02)];
       quad(stone,ash,...(s>0?lip.reverse():lip));
       for(let j=0;j<6;j++){
           const v=10.6+1.61*j;B(s*4.55,1.96-j*.28,v,.25,4.29-j*.46,1.68,ash)
       }
     }
     guard(-9.459,9.459,apron,12.125,1.095);
     for(let z of [2.1,5.53,8.99]){
        B(0,3.857,z,1.41,.051,.173,white,lenses)
     }
  }
