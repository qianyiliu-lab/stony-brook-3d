
  // Worn, mowed edges around sports surfaces, with the campus service lanes
  // retained at their existing widths. Coarse color variation and the short
  // fibers use independent periods to avoid obvious repetition at a distance.
  const lawnMap=picture('Late-season practice grass',512,512,(c,w,h)=>{
     c.fillStyle='#c5c1a1';c.fillRect(0,0,w,h);
     for(let i=0;i<90;i++){
        const x=random()*w,y=random()*h,d=6+51*random(),g=c.createRadialGradient(x,y,0,x,y,d);
        const f=i%3===0?'91,100,55':i%3===1?'229,214,181':'141,139,83';
        g.addColorStop(0,'rgba('+f+',.14)');g.addColorStop(1,'rgba('+f+',0)');
        c.fillStyle=g;c.fillRect(x-d,y-d,2*d,2*d)
     }
     for(let i=0;i<55360;i++){
        const x=random()*w,y=random()*h;
        c.fillStyle=['#676b46','#e5d798','#7c893f','#b3ac61','#eadbbb','#a4ab7b'][floor(random()*6)];
        c.globalAlpha=.29+random()*.38;c.fillRect(x,y,.29+random()*.932,.52+2.473*random())
     }
     c.globalAlpha=1;
     for(let j=0;j<9;j++){
        c.fillStyle='rgba(72,84,60,.052)';c.fillRect(j*w/9,0,w/18,h)
     }
  },true);
  const lawn=material('Practice lawns',{map:lawnMap,roughness:.991},8.819);
  function meadowPatch(path,col=0x84934d,lift=.031,d=6){
    const edgeColor=pigment(0xaac379),core=pigment(col);
    drape(path,col,lift,d,lawn,(u,v)=>[(u*.946+v*.322)/21.897,(v*.946-u*.322)/21.897],
       (u,v)=>{
          const tone=.991+.082*sin(.234*v+.163*u)+.129*cos(.127*u+.027*v)+.067*sin(u*.567-.321*v);
          if(d!==6)return tone;
          let near=80;
          for(let i=0;i<path.length;i++){
             const [x,z]=path[i],[U,V]=path[(i+1)%path.length],dx=U-x,dz=V-z;
             const k=clamp(((u-x)*dx+(v-z)*dz)/max(.001,dx*dx+dz*dz));
             near=min(near,(u-x-k*dx)**2+(v-z-k*dz)**2)
          }
          return edgeColor.clone().lerp(core,clamp(sqrt(near)/12)).multiplyScalar(tone)
       })
  }
  // East and west throw areas flank the current mapped service drive.
  meadowPatch([[-110.54,-195.3],[-95.847,-192.8],[-71.461,-182.059],[-67.943,-162.018],[-70.63,-118.292],[-72.103,-101.91],[-83.836,-95.147],[-106.888,-82.053],[-106.428,-103.139],[-111.781,-136.405],[-111.718,-159.042]],0x9f9e62,.026);
  meadowPatch([[-135.491,-206.359],[-124.413,-204.884],[-112.838,-201.256],[-116.621,-184.737],[-118.692,-159.132],[-118.839,-135.692],[-114.213,-101.947],[-115.11,-80.415],[-119.388,-32.114],[-137.819,-28.03],[-151.167,-34.964],[-152.28,-74.115],[-131.013,-75.831],[-131.283,-168.17],[-134.131,-186.421]],0xb2b96b,.028);
  meadowPatch([[-106.347,-77.529],[-82.33,-90.112],[-74.73,-94.348],[-76.03,-72.391],[-81.773,-22.694],[-82.36,16.616],[-90.532,49.81],[-104.809,52.096],[-107.547,38.337],[-113.731,-1.52]],0xaeac75,.03);
  meadowPatch([[-101.412,-112.21],[-84.559,-128.179],[-78.226,-114.635],[-79.217,-107.691],[-93.116,-101.083]],0xa09d62,.037);
  // Northern tailgate lawn and picnic tables beside the video support.
  meadowPatch([[6.228,-103.029],[17.482,-102.597],[35.124,-98.433],[41.395,-95.233],[45.488,-87.32],[45.153,-81.194],[40.384,-75.898],[34.238,-72.776],[22.721,-73.711],[13.146,-77.927],[6.087,-85.73]],0x4a7850,.049,2);
  drape([[-45.893,-86.881],[-41.873,-90.128],[-32.324,-90.273],[-32.404,-84.138],[-36.412,-84.087],[-42.263,-85.833],[-44.252,-84.168]],0xcdc7b7,.077,2,walk);
  drape([[-13.011,-88.93],[3.96,-88.76],[5.408,-87.73],[18.128,-75.26],[18.226,-72.059],[15.173,-72.047],[15.012,-73.913],[3.14,-85.731],[-13.055,-85.714]],0xd1cebf,.081,2,walk);
  drape([[35.51,-72.042],[40.613,-76.71],[45.764,-85.513],[49.386,-87.82],[65.84,-76.616],[68.196,-68.722],[62.318,-50.159],[53.713,-53.268],[52.667,-59.891],[46.814,-60.118]],asphalt,.056);
  // Smaller green islands tie the cantilever, vehicle turnaround and parking
  // access to the paving. Short arcs replace angular gaps at the apron ends.
  const island=[[51.474,40.716],[52.841,39.229],[58.723,39.298],[60.65,41.967],[61.231,48.233],[61.117,56.318],[60.681,58.047],[59.25,59.14],[57.41,59.467],[54.46,59.411],[52.471,58.878],[51.483,57.691],[51.036,55.148],[50.997,44.131]];
  drape(island,0x6c5543,.094,2,stone);
  function curb(points,col=0xc0b9ad,h=.172,d=.147){
     for(let j=0;j<points.length;j++){
        const [x,z]=points[j],[u,v]=points[(j+1)%points.length],n=max(1,ceil(hypot(u-x,v-z)/1.962));
        for(let i=0;i<n;i++){
           const a=gridPoint(mix(x,u,i/n),mix(z,v,i/n),h),b=gridPoint(mix(x,u,(i+1)/n),mix(z,v,(i+1)/n),h);
           tube(a,b,d,col,steel,4)
        }
     }
  }
  curb(island);
  // The wedge of grass below the SW bridge is sloped and has an open path
  // at the bridge. Use planted margins to soften the two retaining walls.
  for(let [u,v,m] of [[-40.58,74.43,1.08],[-42.25,75.978,1.17],[-43.713,77.511,1.23],[-37.913,78.342,1.18],[-36.32,80.596,1.061],[-35.914,83.608,1.291],[-53.211,61.382,1.307],[-54.611,60.054,1.031]]){
     shrub(u,v,terrain(u,v)-.142,m,m*(.816+.47*random()),0x729245,6)
  }
  // Tie the road approaches into the public walks, retaining the wall gate.
  drape([[-53.91,69.253],[-48.514,68.787],[-45.106,71.337],[-48.535,72.815],[-57.146,73.274],[-57.067,69.081]],asphalt,.064);
  drape([[-55.512,69.574],[-55.927,65.274],[-52.413,60.047],[-51.697,55.903],[-48.838,55.936],[-49.42,61.824],[-52.535,66.704],[-52.612,70.863]],asphalt,.049);
  drape([[-44.137,86.817],[-38.81,83.746],[-35.513,85.943],[-36.631,92.447],[-41.423,95.374],[-55.929,110.224],[-60.153,109.345],[-45.201,92.566]],asphalt,.043);
  drape([[-60.564,109.625],[30.573,107.495],[49.534,107.693],[49.738,112.129],[-59.819,114.315]],0x9b9b98,.047);
  drape([[27.148,94.691],[32.663,91.958],[49.652,91.671],[57.679,95.239],[66.932,90.944],[66.682,97.962],[55.611,100.472],[44.375,114.889],[40.29,114.807],[51.708,98.731],[42.415,95.941]],asphalt,.047);
  drape([[31.29,92.879],[54.118,91.845],[63.793,93.043],[64.361,96.24],[36.051,94.867]],asphalt,.072);
  drape([[15.253,93.01],[39.297,91.78],[38.913,94.243],[22.816,94.649],[19.891,96.513],[21.481,98.374]],asphalt,.077);
  for(let path of [
     [[-55.119,107.819],[-43.992,95.79],[-39.489,93.775],[-22.807,94.392],[-21.399,95.239],[-21.214,96.131],[-31.91,107.465],[-35.344,108.206]],
     [[-24.568,106.91],[-13.081,95.117],[-10.39,94.643],[-5.313,94.551],[-2.312,96.852],[-2.281,105.661],[-4.3,107.861],[-21.102,108.107]],
     [[3.285,96.597],[5.835,94.788],[11.477,94.691],[14.066,95.375],[25.968,107.465],[5.875,107.449],[3.917,104.87]],
     [[21.373,96.639],[23.917,95.457],[39.746,95.57],[47.389,98.752],[42.994,106.611],[33.246,107.169]]
  ])meadowPatch(path,0x9eb25b,.033,2);
  drape([[65.08,94.024],[67.513,94.284],[67.39,118.283],[62.734,118.092],[62.687,95.907]],0xa8a7a2,.039);
  // Fine circular joints and shallow perimeter lip around the entry rose.
  for(let j=0;j<44;j++){
     const at=(k,r)=>gridPoint(hub[0]+r*cos(tau*k/44),hub[1]+r*sin(tau*k/44),.091);
     tube(at(j,7.602),at(j+1,7.602),.092,0xa39382,steel,4);
     if(j%2===0)tube(at(j,6.48),at(j,7.538),.024,0xad8781,steel,3)
  }
  // Central parking stairs and diagonal public routes use the local survey
  // instead of a generic sloped pavement suspended over the steps.
  const eastSteps=[];
  {
    const a=80.931,b=86.584,z=-1.234,n=14,d=(b-a)/n;
    drape([[75.993,z-2.37],[81.173,z-2.151],[81.173,z+2.18],[75.863,z+2.375]],0xe2dfd5,.087,2,walk);
    drape([[86.195,z-2.247],[92.276,z-1.982],[98.595,z-1.823],[98.595,z+1.973],[86.365,z+2.162]],0xd1ccbc,.067,2,walk);
    for(let i=0;i<n;i++){
       const l=a+d*i,m=l+d*.5,y=max(terrain(l,z),terrain(l,z-2.101),terrain(l,z+2.101))+.094;
       const height=.68;
       B(m,y-height*.5,z,d+.003,height,4.397,0xe0dacf,stone,TOP|FRONT|BACK|SIDES);
       B(l+d-.044,y+.009,z,.073,.02,4.384,0x8f8e84,steel,TOP);
       eastSteps.push([l,l+d,y,z])
    }
    for(let s of signs){
       const v=z+1.906*s;
       for(let i of [-1,0,4,8,12,14,15]){
          const x=a+i*d,dst=clamp(i,0,n-1),Y=eastSteps[dst][2];
          R(x,terrain(x,v)-.167,v,x,Y+.98,v,.068,aluminum,steel,6)
       }
       for(let dy of [.656,.971]){
          for(let [i,j] of [[-1,0],[0,4],[4,8],[8,12],[12,14],[14,15]]){
             const y=eastSteps[clamp(i,0,n-1)][2],Y=eastSteps[clamp(j,0,n-1)][2];
             R(a+i*d,y+dy,v,a+j*d,Y+dy,v,.065,aluminum,steel,6)
          }
       }
    }
    for(let s of signs){
       const u=s>0?14.561:17.826;
       drape([[75.62,s*(u-1.49)],[79.16,s*(u-1.31)],[92.39,s*35.974],[98.616,s*36.031],[98.592,s*38.851],[91.223,s*38.916],[77.532,s*(u+1.273)],[75.534,s*(u+1.695)]],0xd4d1c4,.064,2,walk)
    }
    drape([[72.416,21.205],[76.199,20.96],[76.537,69.551],[73.353,77.23],[69.007,78.412],[72.636,67.054]],0xb9b7ae,.063,2,walk);
    drape([[72.359,-19.714],[75.314,-19.153],[75.071,-70.284],[73.26,-89.12],[70.096,-89.12],[72.109,-69.609]],0xb9b9af,.063,2,walk);
    drape([[72.086,76.263],[98.364,76.119],[98.364,79.721],[71.2,79.812]],0xcfcec2,.064,2,walk)
  }
  // Retain individual leaf silhouettes on the hedge, including the ridge
  // visible directly under the large south roof lettering.
  const shoots=picture('Layered branch tips',512,512,(c,w,h)=>{
     for(let index=0;index<4;index++){
        c.save();c.translate(256*(index%2),256*floor(index/2));c.beginPath();c.rect(3,3,250,250);c.clip();
        const olive=['#786a44','#858157','#a89c69','#b8b774','#d0c08a','#d6ceac','#d5dcaf','#edf1cb'];
        const holly=['#444a3b','#676d59','#768455','#888a6b','#9fa57b','#aaba92','#bfc69a','#dfe5bf'];
        const palette=index===2?olive:holly;
        for(let j=0;j<55;j++){
           const x0=128+(random()-.5)*142,z0=201+54*random(),x=17+221*random();
           const z=16+138*random()+.008*(x-128)**2;
           const ctrl=x0*.61+x*.39+(random()-.5)*31;
           c.lineWidth=1.3+1.531*random();c.strokeStyle='#666449';c.beginPath();c.moveTo(x0,z0);c.quadraticCurveTo(ctrl,(z+z0)/2,x,z);c.stroke();
           for(let k=0;k<28;k++){
              const t=(k+.5)/28,dx=2*(1-t)*(ctrl-x0)+2*t*(x-ctrl),dz=z-z0;
              const u=(1-t)*(1-t)*x0+2*(1-t)*t*ctrl+t*t*x,v=mix(z0,z,t);
              const a=atan2(dz,dx)+(k%2?.91:-.977)+.718*(random()-.5);
              const n=4.74+6.424*random(),m=n*(index===1?.217:index===3?.343:.492);
              const value=clamp(floor((1-v/256)*4+4*random()),0,7);
              c.fillStyle=palette[value];c.beginPath();c.ellipse(u+n*cos(a)*.618,v+n*sin(a)*.618,n,m,a,0,tau);c.fill();
              if(k%3===0){
                 c.strokeStyle=palette[min(7,value+1)];c.lineWidth=.825;c.beginPath();c.moveTo(u,v);c.lineTo(u+n*cos(a),v+n*sin(a));c.stroke()
              }
           }
        }
        c.restore()
     }
  });
  const foliage=material('Leaf sprays',{map:shoots,alphaTest:.318,side:T.DoubleSide,roughness:.86,emissive:0x141f10,emissiveIntensity:.63});
  foliage.m.alphaToCoverage=true;
  function spray(x,z,y,r,h,col,n=9){
     for(let i=0;i<n;i++){
        const a=i*2.39996+random(),p=frame(x,z,a);
        const j=floor(random()*4),s=.5*(j%2),t=.5*floor(j/2);
        const sheet=[s+.004,t+.004,s+.496,t+.496];
        const w=r*(.502+.356*random()),v=r*(.46+.374*random());
        const high=y+h*(.749+.453*random()),low=y+h*(.415*random()-.076);
        const shade=.838+.578*random();
        const A=p.P(-w*.72,low,v),B=p.P(w*.72,low,v);
        const C=p.P(w,high,v-.177*r),D=p.P(-w,high-.17*h*random(),v-.134*r);
        quad(foliage,col,A,B,C,D,sheet,[.334,.344,shade,shade*.919])
     }
     // A pair of canted sprays closes the top from the approach flight.
     for(let i=0;i<2;i++){
        const {P}=frame(x,z,i*pi+.388);
        quad(foliage,col,P(-r*.88,y+h*.614,r*.751),P(r*.88,y+h*.621,r*.751),P(r*.865,y+h*1.189,-r*.182),P(-r*.89,y+h*1.132,-r*.182),[.503,.503,.997,.997],[.82,.73,1.181,1.189])
     }
  }
  for(const [x,z,y,r,h,col] of foliageCores){
     const tint=col===0x889958?0xa2ad53:col===0x58763a?0x5a7c38:0x83a044;
     spray(x,z,y,r,h,tint,r>1.012?14:8)
  }
  for(let [x,z] of [[54.378,44.051],[54.718,51.128],[57.444,56.348],[54.193,55.093],[55.528,57.172],[58.606,53.384]]){
     spray(x,z,terrain(x,z),1.311,1.245+random()*.393,0x799044,12)
  }
  for(let x of [77.76,79.57,81.49,83.7,85.55]){
      for(let s of signs){
         const z=s*(33.31+3.87*random()),h=terrain(x,z);
         spray(x,z,h-.124,1.35+.675*random(),1.251+1.233*random(),s<0?0x6d8742:0x6d7832,12)
      }
  }
  for(let s of signs){
     drape([[80.667,s*4.772],[81.331,s*3.573],[86.567,s*3.862],[87.842,s*6.331],[86.915,s*13.241],[85.377,s*17.184],[82.061,s*15.772],[80.111,s*7.11]],0x796643,.057);
     for(let i=0;i<15;i++){
        const x=81.521+5.187*random(),z=s*(5.079+9.837*random());
        spray(x,z,terrain(x,z)-.167,1.113+random()*.35,.444+random()*.717,0x687442,8)
     }
  }
  for(let j=0;j<43;j++){
      const s=j%2?1:-1,x=81.801+4.541*random(),z=s*(5.64+9.787*random());
      const r=.528+random()*.46,h=.721+random()*.714;
      spray(x,z,terrain(x,z)-.126,r,h,j%4===1?0x8c6743:0x54723c,7)
  }
  for(let j=0;j<25;j++){
      const x=-64.457+1.646*sin(j*.874),z=-45.515+j*3.069,r=1.111+random()*.896;
      spray(x,z,terrain(x,z)-.15,r,r*.783,j%3?0x748549:0x997a3c,7)
  }
  for(let s of signs)for(let j=0;j<11;j++){
     const x=s*(10.7+j*.486+random()*.342),z=-76.285-.951*random();
     if(x>12||x<-10)continue;
     spray(x,z,terrain(x,z)-.134,.878,.982+random()*.527,0x6e8537,6)
  }
