
  // Intersect marked surfaces with the same diagonals as the surveyed ground.
  // Convex pieces are clipped per row and column, not subdivided during draw.
  function clip(poly,a,b,k){
    if(!poly.length)return poly;
    const out=[];
    let p=poly[poly.length-1],d=a*p[0]+b*p[1]-k;
    for(const q of poly){
      const e=a*q[0]+b*q[1]-k;
      if(d*e<0){
        const f=d/(d-e);
        out.push([mix(p[0],q[0],f),mix(p[1],q[1],f)])
      }
      if(e<=0)out.push(q);
      p=q;d=e
    }
    return out
  }
  const rect2=(a,b,c,d)=>[[a,b],[a,d],[c,d],[c,b]];
  const disc2=(x,z,r,n=24)=>Array.from({length:n},(_,i)=>[x+r*cos(i*tau/n),z+r*sin(i*tau/n)]);
  function drape(path,col,lift=.045,step=2,b=stone,uv=null,tone=null){
    const c=pigment(col),tile=b.scale||1,nodes=new Map();
    function emit(poly){
      if(poly.length<3)return;
      const accepted=[],A=poly[0],ids=[];
      for(let i=1;i<poly.length-1;i++){
        const B=poly[i],C=poly[i+1],w=(B[1]-A[1])*(C[0]-A[0])-(C[1]-A[1])*(B[0]-A[0]);
        if(abs(w)>1e-6)accepted.push(0,i+(w<0?1:0),i+(w<0?0:1))
      }
      if(!accepted.length)return;
      for(const [x,z] of poly){
         const key=round(x*1e7)+'/'+round(z*1e7),old=nodes.get(key);
         if(old!==undefined){ids.push(old);continue}
         ids.push(b.count);nodes.set(key,b.count);
         const [u,v]=local(x,z),y=D.g(x,z)-base+lift;
         const [r,t]=uv?uv(u,v):[u/tile,-v/tile];
         const value=tone?tone(u,v,y):1;
         point(b,P(u,y,v),up,value.isColor?value:c,value.isColor?1:value,r,t)
      }
      for(const index of accepted)b.idx.push(ids[index])
    }
    const pieces=T.ShapeUtils.triangulateShape(path.map(([x,z])=>new T.Vector2(x,z)),[]);
    const p=path.map(([u,v])=>world(u,v));
    for(let ids of pieces){
      const tri=ids.map(i=>p[i]),zz=tri.map(q=>q[1]),mz=max(...zz);
      for(let j=floor(min(...zz)/step)*step;j<mz;j+=step){
        const row=clip(clip(tri,0,-1,-j),0,1,j+step);
        if(row.length<3)continue;
        const xx=row.map(q=>q[0]),mx=max(...xx);
        for(let i=floor(min(...xx)/step)*step;i<mx;i+=step){
          const cell=clip(clip(row,-1,0,-i),1,0,i+step),d=i+j+step;
          if(cell.length<3)continue;
          emit(clip(cell,1,1,d));emit(clip(cell,-1,-1,-d))
        }
      }
    }
  }
  const gardenY=(u,v,r=0)=>terrain(u,v)+r;
  function gridPoint(u,v,r=0){return V(u,gardenY(u,v,r),v)}
  function nightFence(vertices,h=2.18,col=iron,spacing=2.4,mesh=true,d=.074){
    for(let j=0;j+1<vertices.length;j++){
       const [x,z]=vertices[j],[u,v]=vertices[j+1],n=max(1,ceil(hypot(u-x,v-z)/4.8));
       for(let i=0;i<n;i++){
         const X=t=>gridPoint(mix(x,u,t/n),mix(z,v,t/n),.07);
         F.fence(X(i),X(i+1),h,col,mesh,spacing,d)
       }
    }
  }
  const paving=picture('Broomed pavement',512,512,(c,w,h)=>{
     c.drawImage(aggregate.image,0,0);
     c.globalAlpha=.56;
     c.fillStyle='#928e86';
     for(let y=0;y<h;y+=1.4+random()*2.1)c.fillRect(random()*w*.37,y,w,.237);
     c.globalAlpha=.7;
     for(const size of [0,256]){
        c.fillStyle='#6b6867';c.fillRect(size,0,1.23,h);c.fillRect(0,size,w,1.44);
        c.fillStyle='#e8e4e1';c.fillRect(size+1.36,0,1,h);c.fillRect(0,size+1.48,w,1)
     }
     c.globalAlpha=1
  },true);
  const walk=material('Weathered walks',{map:paving,roughness:.92},4.889);
  const asphalt=0x858688,granite=0xbebcb9,warmGrey=0xa6a8a9;
  // A level eight-sided concourse ties the last row of the cast terraces
  // to the actual grade. Short pours keep a longitudinal saw-cut pattern.
  function promenade(f,half,color){
     const {P}=f,inner=7.84,outer=10.97,p=half+flare*inner,q=half+flare*outer;
     const n=round(2*p/2.63);
     for(let i=0;i<n;i++){
        const L=mix(-p,p,i/n),A=mix(-q,q,i/n),R=L+2*p/n,B=A+2*q/n;
        const y=apron-.001,t=.916+random()*.061;
        quad(walk,color,P(L,y,inner),P(A,y,outer),P(B,y,outer),P(R,y,inner),[0,0,.51,.55],[t*.65,t,t,t*.65]);
        quad(stone,washed,P(A,2.91,outer),P(B,2.91,outer),P(B,y,outer),P(A,y,outer))
     }
  }
  for(const s of signs){
     promenade(frame(s*sideX,0,-s*quarter),halfSide,s>0?granite:warmGrey);
     promenade(frame(0,s*endZ,s>0?0:pi),halfEnd,s>0?granite:warmGrey);
     for(const j of signs)if(!(s<0&&j>0))
       promenade(frame(s*(sideX+halfEnd)/2,j*(endZ+halfSide)/2,atan2(-s,j)),turn,granite)
  }
  const shadeWalk=(u,v)=>1-.43*clamp((u-46.8)/4.9)*clamp((67.3-u)/7.4)*clamp((43-abs(v))/5.6);
  drape([[46.8,-59],[48.71,-60.3],[58,-61],[63.4,-58],[66,-42],[66.21,-19],[66.24,20],[65.54,40],[69.91,54],[61,68.76],[47.25,59.9]],warmGrey,.047,2,walk,null,shadeWalk);
  drape([[64.8,-23],[72.6,-26.8],[78.46,-21.11],[79.1,-18],[79.1,19],[76.21,23.41],[68,25.02],[65.11,21.83]],granite,.061,2,walk);
  drape([[61.64,-70],[58.65,-70.33],[52.69,-70.17],[47,-67.96],[40.64,-66.1],[33.76,-71],[36.9,-76.71],[51.4,-79.13],[62.4,-82.68],[64.91,-86.3],[69.78,-85.76],[68,-77.4],[68.43,-62.34],[66,-46.4],[62.77,-40.21],[60.64,-51.12]],asphalt,.043);
  drape([[-48.15,-58],[-48.15,56],[-50.79,58.9],[-51.6,62],[-51.95,56],[-51.7,-56],[-50.62,-61]],asphalt,.043);
  drape([[-51,-58],[-47.09,-65],[-42.31,-70.22],[-38.8,-73.74],[-29.59,-74.3],[-30.3,-71.2],[-36.14,-71.22],[-47.84,-57.3]],asphalt,.04);
  drape([[-46.69,-66.9],[-48.51,-68.9],[-48.43,-80.69],[-43.26,-85.05],[-37.13,-88.59],[-34.75,-88.51],[-36.89,-85.9],[-42.75,-82.6],[-45.96,-79.4]],0xded8cb,.078,2,walk);
  drape([[-38.7,-89.8],[-10.17,-89.19],[-10.95,-70.99],[-32.94,-71.8],[-32.41,-80.91],[-35.44,-84.5]],0xddd8c8,.069,2,walk);
  drape([[33.68,-70.99],[-14.31,-70.99],[-14.51,-73.42],[31.88,-74.8],[40.14,-70.15],[44.2,-65],[41.46,-64.84]],0xc4bdb0,.052,2,walk);
  const hub=[58.7,81.2];
  drape([[27,68],[35.14,70.44],[46.42,58.81],[52.41,56.36],[57.61,56.15],[57.03,61.59],[60.2,63.84],[63.08,62.05],[68.01,54.92],[69.4,53.38],[73.19,60.95],[74.7,70.3],[75.38,81.17],[79.08,87.85],[78.07,95.32],[68.66,94.17],[59.1,93.95],[47.05,93.21],[30.15,94.19],[27.88,89.3]],asphalt,.045);
  drape([[-38,83],[-30.79,83],[30,83],[38,84],[36,91.87],[30,94.14],[-37.05,94.75],[-40.87,91.5],[-40.54,87.4]],asphalt,.052);
  drape(disc2(...hub,7.62,32),0xd69d98,.074,2,walk,null,(u,v)=>.86+.14*clamp(7.63-hypot(u-hub[0],v-hub[1])));
  // The two-tone circular pavement and short bollards are visible from all
  // three gates. Raise the granite caps individually on the sloping entry.
  for(let i=0;i<10;i++){
      const a=.115+tau*i/10,x=hub[0]+7.28*cos(a),z=hub[1]+7.28*sin(a),y=terrain(x,z);
      if(i===7||i===8)continue;
      R(x,y+.033,z,x,y+.694,z,.498,0xb9ab9b,stone,8,.45,true);
      R(x,y+.683,z,x,y+.742,z,.463,0xe0cdbc,steel,8,.455,true)
  }
  const entryFence=[[37.22,79.4],[46.11,79.54],[47.31,72.31],[51.24,70.99],[53.61,70.51],[57.8,70.03],[62.29,69.23],[67.49,68.1]];
  nightFence(entryFence.slice(0,4),2.21,iron,2.4,true,.11);
  nightFence(entryFence.slice(5),2.21,iron,2.4,true,.11);
  for(const [x,z] of entryFence){
     const y=terrain(x,z);
     B(x,y+1.214,z,.368,2.454,.404,0xbcab92);
     B(x,y+2.516,z,.45,.156,.505,0xd8cdb7,stone);
  }
  // Three pedestrian links radiate to the field house. This compact
  // footprint leaves the campus paths and seeded trees untouched.
  for(const path of [
     [[-4.06,93.8],[1.72,93.7],[2.42,96.7],[2.66,109.2],[-1.18,109.1],[-1.24,96.72]],
     [[-19.26,93.83],[-13.69,93.63],[-27.68,109.3],[-31.9,109.64]],
     [[13.8,93.8],[18.5,93.53],[33.33,108.9],[28.8,109.1]],
     [[58.55,93.4],[63.73,93.2],[56.5,103.97],[52.24,104.36]]
  ])drape(path,asphalt,.054);
  const ramp=([u,v])=>{const p=tunnel.P(u,0,v);return [p.x,p.z]};
  drape([[-3.92,15.55],[-4.08,22.31],[-4.19,28.12],[1.54,35.13],[5.14,32.85],[3.7,27.6],[3.89,15.55]].map(ramp),0x929598,.051);
  // Enclose the outside wall along the visitor walk and north lawn.
  nightFence([[-51.66,54.25],[-51.77,-55.36],[-46.23,-64.61]],1.33,iron,2.89);
  nightFence([[35.22,-71.05],[41.33,-75.64],[45.72,-80.71],[46.35,-87.25],[42,-95.7],[35.68,-99.39],[16.35,-105.8],[-10.27,-105.24]],2.542,ink,2.99);
  const plazaBins=[];
  function bin(x,z,color){
     const y=terrain(x,z);
     R(x,y+.049,z,x,y+.871,z,.54,color,satin,9,.623,true);
     R(x,y+.864,z,x,y+.95,z,.668,smoke,steel,9,.65,true);
     R(x,y+.942,z,x,y+1.09,z,.65,color,satin,9,.385,true);
     R(x,y+1.086,z,x,y+1.096,z,.32,night,steel,9,.324,true);
     plazaBins.push([x,z])
  }
  for(const [x,z] of [[42.4,78.21],[70.54,68.51],[4,93.9],[17.88,94.23],[72.6,92.64],[-36.42,91.39],[-47.9,0.33],[-14.13,-85.59],[62.03,-25.81],[62.91,25.19]]){
     bin(x,z,red);bin(x+.786,z,blue)
  }
