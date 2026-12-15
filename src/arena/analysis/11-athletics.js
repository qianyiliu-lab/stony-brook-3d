
  // University Track, the long-jump strip, active and older tennis banks, and
  // the southwest outdoor courts share one offline, metrically mapped atlas.
  // Cross-sections are in arena/courts.py. Fine markings follow the draped
  // vertices and the campus day/night cycle; no orthophoto pixels are used.
  const track=[-204.06,-96.406,-.0033514],straight=38.185,inner=38.984,lane=1.0668,outer=inner+8*lane;
  const runFrame=frame(...track),sportsTiles=[];
  const courts=[
     {x:121.972,z:-201.046,a:-.0036,d:15.684,l:36.345,old:false},
     {x:139.783,z:-296.214,a:.235117,d:14.64,l:36.765,old:true}
  ];
  const hoops=frame(-164.876,91.792,-.01229);
  const arenaTex=picture('Track and outdoor courts',1600,1856,(c,w,h)=>{
     function tile(px,py,dx,dz,pitch,fn){
        c.save();c.translate(px,py);c.scale(pitch,pitch);
        c.beginPath();c.rect(-dx*.5,-dz*.5,dx,dz);c.clip();
        fn();c.restore();
        return (f,lift=.074,tone=1)=>{
          const p=f.P(0,0,0),C=cos(f.a),S=sin(f.a);
          const uv=(x,z)=>{
             const u=(x-p.x)*C+(z-p.z)*S,v=(z-p.z)*C-(x-p.x)*S;
             return [(px+u*pitch)/w,1-(py+v*pitch)/h]
          };
          const q=rect2(-dx*.5,-dz*.5,dx*.5,dz*.5).map(([x,z])=>f.P(x,0,z)).map(q=>[q.x,q.z]);
          sportsTiles.push([q,lift,uv,tone])
        }
     }
     function path(pts,col,d,closed=false){
        c.strokeStyle=col;c.lineWidth=d;c.beginPath();
        for(let [i,[u,v]] of pts.entries())i?c.lineTo(u,v):c.moveTo(u,v);
        if(closed)c.closePath();
        c.stroke()
     }
     function outline(x,z,r,col,d,a=0,b=tau){
        c.strokeStyle=col;c.lineWidth=d;c.beginPath();c.arc(x,z,r,a,b);c.stroke()
     }
     function box(x,z,width,len,col,d=0){
        if(d){c.strokeStyle=col;c.lineWidth=d;c.strokeRect(x-width/2,z-len/2,width,len)}
        else {c.fillStyle=col;c.fillRect(x-width/2,z-len/2,width,len)}
     }
     const strip=(x,z,u,v,c,d)=>path([[x,z],[u,v]],c,d);
     const rubber='#ad493d',alabaster='#e1e0d9',lime='#bdb671';
     const route=(r,col,d=0)=>{
        c.beginPath();c.arc(0,-straight,r,pi,tau);c.arc(0,straight,r,0,pi);c.closePath();
        if(d){c.strokeStyle=col;c.lineWidth=d;c.stroke()}
        else{c.fillStyle=col;c.fill()}
     };
     tile(518,924,102.96,183.88,10,()=>{
        // The old track has a red polyurethane oval and two long, opposed
        // sprint chutes. Its wide radii and short straights are site-specific.
        route(outer+.97,'#b4ae9e');
        for(let s of signs){
           box(s*(outer-4.113),s*27.41,9.89,104.64,'#b4ae9e');
           box(s*(outer-13.18),s*71.83,10.6,14.04,'#c9b998');
           box(s*(outer-lane*4),s*9.924,lane*8,137.16,rubber)
        }
        for(let j=0;j<8;j++)route(outer-j*lane,['#9e443b','#a5473d','#a74b40','#ae5043','#b65346','#b65245','#b45243','#b45140'][j]);
        route(inner,'#3b6944');
        c.save();c.clip();
        const shade=c.createLinearGradient(-39,0,39,0);
        shade.addColorStop(0,'rgba(4,36,28,.18)');shade.addColorStop(.5,'rgba(93,137,62,.081)');shade.addColorStop(1,'rgba(9,35,22,.14)');
        c.fillStyle=shade;c.fillRect(-39,-80,78,160);
        for(let k=0;k<13;k++)box(-32+k*5.1,0,2.53,150,'rgba(18,43,37,.036)');
        box(0,69.491,74.246,20.003,'#2787ab');
        box(0,-75.482,61.41,6.418,'#4685a0');
        box(0,-70.221,41.98,3.452,'#9e4138');
        box(0,-70.236,4.035,2.998,'#41657a');
        box(0,-70.237,4.137,3.003,'#d8ceae',.093);
        // Multipurpose warm-up field. Faint lacrosse boxes and football
        // markings intentionally sit below the more legible soccer lines.
        const wear='rgba(234,228,211,.65)',cool='rgba(126,168,173,.62)',faint='rgba(227,225,211,.427)';
        box(0,0,48.768,109.728,wear,.103);
        for(let k=-11;k<=11;k++)strip(-24.334,4.572*k,24.334,4.572*k,faint,.088);
        for(let j=-1;j<=1;j++)outline(0,39.66*j,9.147,wear,.093);
        strip(-34.29,0,34.29,0,wear,.108);
        for(let s of signs){
           box(0,s*46.712,40.29,16.31,wear,.091);
           box(0,s*52.096,18.32,5.511,wear,.095);
           box(0,45.292*s,46.27,18.746,cool,.076);
           outline(0,s*37.7,2.683,'#cabb7a',.081);
           outline(0,s*44,9.18,wear,.071,s<0?.879:pi+.879,s<0?pi-.879:tau-.879);
           for(let k of signs)outline(19.509*k,42.405*s,5.054,cool,.081);
        }
        c.restore();
        // A faded undercoat remains readable after the individual paint
        // ribbons, below, become subpixel from an aerial camera.
        for(let j=0;j<=8;j++){
           const r=inner+lane*j;
           const faded='rgba(223,221,211,.221)';
           route(r,faded,j===0||j===8?.096:.065);
           strip(r,straight,r,78.6,faded,.065);
           strip(-r,-straight,-r,-78.6,faded,.065)
        }
        // The kerb is interrupted at each straight sprint extension.
        c.save();c.beginPath();c.rect(-53,-93,106,186);
        for(let s of signs)c.rect(s>0?inner-.01:-outer-.01,s>0?straight:-78.61,8*lane+.02,78.61-straight);
        c.clip('evenodd');
        route(outer+.419,'#c4beb6',.117);
        c.restore();
        route(inner-.081,'#bda793',.151)
     })(runFrame);
     tile(1180,556,26.392,110.15,10,()=>{
        c.save();c.translate(144.94,130.743);
        c.beginPath();
        for(const [i,p] of [[-157.17,-184.63],[-147.3,-184.736],[-147.28,-177.622],[-140.32,-177.621],[-140.34,-168.822],[-133.191,-168.82],[-132.381,-77.97],[-156.219,-78.017]].entries())i?c.lineTo(...p):c.moveTo(...p);
        c.closePath();c.fillStyle='#a8a9a7';c.fill();
        c.strokeStyle='#c3c4bc';c.lineWidth=.47;c.stroke();c.clip();
        const g=c.createLinearGradient(-156.7,0,-131.8,0);
        g.addColorStop(0,'#188aaf');g.addColorStop(.49,'#3c92b1');g.addColorStop(1,'#5c90a6');
        c.fillStyle=g;c.fillRect(-157.09,-184.511,26,107.415);
        strip(-150.197,-182.62,-150.173,-83.185,'#a34b42',1.168);
        for(let [u,a,b] of [[-143.908,-168.82,-96.724],[-138.011,-159.204,-86.592]]){
           strip(u,a,u,b,'#a24d44',1.071);
           for(let s of signs)strip(u+.574*s,a,u+.574*s,b,'#e0dbcf',.064);
           for(let [t,s] of [[a,1],[b,-1]]){
               for(let d of [7.35,11.862,14.93])strip(u-.592,t+d*s,u+.592,t+d*s,alabaster,.194);
               box(u,t,3.807,9.918,'#323835');box(u,t,3.489,9.577,'#d2ba91');
               for(let j=0;j<340;j++)box(u+(random()-.5)*3.217,t+(random()-.5)*9.15,.124,.152,random()>.52?'#c2a984':'#dfc498')
           }
        }
        c.restore()
     })(frame(-144.94,-130.743),.097);
     for(let i=0;i<2;i++){
        const {x,z,a,d,l,old}=courts[i],root=frame(x,z,a),courtColor=old?'#888781':'#356184';
        const paper=old?'#b7b5a7':'#f0efdf',perimeter=old?'#7b7d75':'#617654';
        const pitch=15;
        const stamp=tile(1451,288+573*i,d+.031,l+.031,pitch,()=>{
           box(0,0,d+.118,l+.13,perimeter);
           box(0,0,10.973,23.773,courtColor);
           for(let s of signs){
              box(0,s*(l*.5-.49),d+.026,.98,old?'#62635f':'#7a2a33');
              strip(s*4.115,-11.887,s*4.115,11.887,paper,.1);
              strip(-4.122,s*6.402,4.122,s*6.402,paper,.089);
              strip(0,s*11.892,0,s*11.627,paper,.104)
           }
           box(0,0,10.973,23.773,paper,.127);
           strip(0,-6.411,0,6.411,paper,.086);
           if(old){
             for(let k=0;k<36;k++){
                let u=(random()-.5)*15,v=(random()-.5)*36;
                for(let i=0;i<5;i++){
                   const x=u+random()*.803-.22,z=v+1.4*random()-.6;
                   strip(u,v,x,z,'rgba(54,56,52,.37)',.042);
                   u=x;v=z
                }
             }
           }
        });
        for(let i=-1;i<=1;i++)for(let s of signs)stamp(root.child(i*d,.5*s*l,0),.068,.966+.032*random())
     }
     tile(1313,1385,42.387,30.531,12.6,()=>{
        box(0,0,42.4,30.54,'#93918e');
        for(let x of [-10.164,10.164]){
           const paint='#d8d5ca';
           box(x,0,15.349,28.281,paint,.117);
           outline(x,0,1.836,paint,.11);
           strip(x-7.664,0,x+7.664,0,paint,.113);
           for(let s of signs){
              box(x,s*11.226,3.696,5.776,paint,.09);
              outline(x,s*8.362,1.793,paint,.092);
              outline(x,s*12.562,6.714,paint,.098,s<0?.016:pi+.016,s<0?pi-.016:tau-.016);
              for(let k of signs)strip(x+k*6.71,s*12.613,x+k*6.71,s*14.089,paint,.091)
           }
        }
        for(let z of [-11.98,-5.602,0,5.261,11.704])strip(-21,z,21,z,'rgba(65,65,66,.21)',.052)
     })(hoops,.068);
     // Very short-scale grain and broad wear use different spatial periods.
     const arr=c.getImageData(0,0,w,h),data=arr.data;
     const weave=new Float32Array(w);
     let state=0;
     for(let z=0;z<h;z++){
        state=.917*state+1.28*(random()-.5);
        for(let x=0;x<w;x++){
           const k=(z*w+x)*4;
           if(!data[k+3])continue;
           weave[x]=weave[x]*.668+4.75*(random()-.5);
           const n=state+weave[x]+13*(random()-.5)+1.832*sin(x*.085+cos(z*.051))+2.4*sin(z*.037+cos(x*.029));
           data[k]+=n*.932;data[k+1]+=n;data[k+2]+=n*.962
        }
     }
     c.putImageData(arr,0,0)
  });
  // Repeating centimetre-scale relief keeps the rubber grain distinct
  // from the much slower colour variation in the court-and-track atlas.
  const rubberNormal=picture('Granulated track',256,256,(c,w,h)=>{
    let seed=2718829;
    const spots=new Float32Array(w*h),img=c.createImageData(w,h);
    for(let j=0;j<w*h;j++)spots[j]=(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    const H=(u,v)=>spots[(v&255)*256+(u&255)];
    for(let z=0;z<h;z++)for(let x=0;x<w;x++){
       const p=(H(x+1,z)-H(x-1,z))*.727,q=(H(x,z-1)-H(x,z+1))*.727;
       const f=127/sqrt(1+p*p+q*q);
       img.data.set([128+p*f,128+q*f,128+f,255],(z*w+x)*4)
    }
    c.putImageData(img,0,0)
  },true,false);
  rubberNormal.repeat.set(75,87);
  const sportsSurface=material('Polyurethane and DecoTurf',{map:arenaTex,roughness:.905,alphaTest:.42,
    normalMap:rubberNormal,normalScale:new T.Vector2(.61,.61)});
  for(const [outline,lift,uv,t] of sportsTiles)drape(outline,0xffffff,lift,6,sportsSurface,uv,()=>t);
  // Paint independent of the surface atlas. Split the centreline at all
  // three families of ground edges, including the cell diagonal. Narrow
  // ribbons stay attached to the terrain and antialias with the main pass.
  function linework(){
    const n=93,stroke=0xfffef9;
    function ribbon(stations,d,col,lift){
      const color=pigment(col);
      let last=0;
      const emit=(x,z,N,M)=>{
        const b=stone.count;
        for(let side of signs){
           const h=side*d*.5,p=runFrame.P(x+h*N,0,z+h*M);
           p.y=terrain(p.x,p.z)+lift;
           const tone=.998+.051*sin(p.x*.551-p.z*.192);
           point(stone,p,up,color,tone,p.x*1.63,-p.z*1.63)
        }
        if(last)stone.idx.push(last,last+2,last+1,last+1,last+2,last+3);
        last=b
      };
      const local=(x,z)=>{const p=runFrame.P(x,0,z),q=world(p.x,p.z);return [q[0],q[1],q[0]+q[1]]};
      emit(...stations[0]);
      let before=local(...stations[0]);
      for(let j=1;j<stations.length;j++){
         const a=stations[j-1],b=stations[j],after=local(...b),cuts=[];
         for(let k=0;k<3;k++){
            const lo=min(before[k],after[k]),hi=max(before[k],after[k]);
            for(let h=(floor(lo/6)+1)*6;h<hi;h+=6){
              const t=(h-before[k])/(after[k]-before[k]);
              if(t>.0002&&t<.9998)cuts.push(t)
            }
         }
         cuts.sort((a,b)=>a-b);
         let previous=0;
         for(let t of cuts)if(t-previous>2e-4){
           emit(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t));previous=t
         }
         emit(...b);before=after
      }
    }
    const bar=(x,z,u,v,d,col=stroke,lift=.07693)=>{
       const r=hypot(u-x,v-z),N=(v-z)/r,M=(x-u)/r;
       ribbon([[x,z,N,M],[u,v,N,M]],d,col,lift)
    };
    for(let j=0;j<=8;j++){
        const r=inner+lane*j,path=[[r,-straight,1,0]];
        for(let s of [1,-1]){
           path.push([s*r,s*straight,s,0]);
           for(let k=1;k<=n;k++){
              const C=s*cos(pi*k/n),S=s*sin(pi*k/n);
              path.push([r*C,s*straight+r*S,C,S])
           }
           bar(s*r,s*straight,s*r,s*78.6,.064,stroke,.07636)
        }
        ribbon(path,j===0||j===8?.086:.064,stroke,.07586);
        if(j===8)break;
        const slot=label(70,122,null,(c,w,h)=>text(c,''+(j+1),w*.5,h*.5,63,113,'#ecebe6'));
        for(let s of signs){
           const x=s*(r+.5*lane),z=s*72.41,a=.043+(j+.38)*lane*tau/r;
           const f=runFrame.child(x,z,s>0?0:pi),C=cos(f.a),S=sin(f.a),p=f.P(0,0,0);
           const outline=rect2(-.372,-.74,.372,.74).map(([a,b])=>f.P(a,0,b)).map(q=>[q.x,q.z]);
           drape(outline,0xffffff,.07627,6,decals,(X,Z)=>{
              const u=(X-p.x)*C+(Z-p.z)*S,v=(Z-p.z)*C-(X-p.x)*S;
              return [mix(slot[0],slot[2],.5+u/.744),mix(slot[1],slot[3],.5-v/1.48)]
           });
           bar(s*r*cos(a),s*(straight+r*sin(a)),s*(r+lane)*cos(a),s*(straight+(r+lane)*sin(a)),.09);
           for(let v of [-32.31,-21.14,12.71])bar(x-.27,v*s,x+.22,v*s,.101,0xf3d87e)
        }
    }
    for(let s of signs)for(let z of [69.91,32.964,-26.417]){
       bar(s*inner,s*z,s*outer,s*z,z===69.91?.113:.077)
    }
  }
  linework();
