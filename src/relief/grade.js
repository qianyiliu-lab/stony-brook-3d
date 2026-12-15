// Surveyed core and Roth Pond. All metres, X east, Z south, Y up.
function installRelief(T,D){
  const layers=[[-D.R,-D.R,D.R,D.R,D.step,-1,D.ground]];
  for(const [west,north,east,south,pitch,parent,txt] of D.relief||[]){
    const bytes=Uint8Array.from(atob(txt),c=>c.charCodeAt(0));
    const vals=Float32Array.from(new Int16Array(bytes.buffer),x=>x*.001);
    layers.push([west,north,east,south,pitch,parent,vals]);
  }
  for(const view of layers){
    const [w,n,e,s,d,k,h]=view;
    view.cols=Math.round((e-w)/d)+1;view.rows=Math.round((s-n)/d)+1;
    if(h.length!==view.cols*view.rows)throw new Error('Relief grid dimensions');
  }
  D.groundAt=function(x,z) {
    for(let l=layers.length-1;l>=0;--l){
      const a=layers[l], [x0,z0,x1,z1,d,k,h]=a;
      if(l>0&&(x<x0||x>x1||z<z0||z>z1))continue;
      const px=Math.min(a.cols-1.000001,Math.max(0,(x-x0)/d));
      const pz=Math.min(a.rows-1.000001,Math.max(0,(z-z0)/d));
      const m=Math.floor(pz)*a.cols+Math.floor(px),u=px%1,v=pz%1;
      // Exact planar barycentric interpolation with the same diagonal as the mesh.
      if(u+v<=1)return h[m]+u*(h[m+1]-h[m])+v*(h[m+a.cols]-h[m]);
      return h[m+a.cols+1]+(1-u)*(h[m+a.cols]-h[m+a.cols+1])+(1-v)*(h[m+1]-h[m+a.cols+1]);
    }
  };
  D.terrainGeometry=function(){
    const max=layers.reduce((a,b)=>a+b[6].length,0);
    const positions=new Float32Array(max*3),uv=new Float32Array(max*2),faces=new Uint32Array(max*6);
    let count=0, nf=0;
    // Exclude parents completely in each aperture. Reuse identical boundary
    // nodes for common samples. Intermediate edge nodes follow linear collars.
    const seams=new Map();
    for(let l=0;l<layers.length;l++){
      const layer=layers[l], [x0,z0,, ,d, ,hh]=layer, kids=layers.filter(a=>a[5]===l);
      const ni=layer.cols,nj=layer.rows,ix=new Uint32Array(ni*nj);
      for(let j=0;j<nj;j++){
        const z=z0+j*d;
        for(let i=0;i<ni;i++){
          const x=x0+i*d,k=i+j*ni;
          let omit=false,edge=l>0&&(i===0||i===ni-1||j===0||j===nj-1);
          for(const [a,b,c,f] of kids){
            if(x<a||x>c||z<b||z>f)continue;
            if(x>a&&x<c&&z>b&&z<f)omit=true;
            else edge=true;
          }
          if(omit)continue;
          if(edge){
            let key=Math.round(x*100)*2000000+Math.round(z*100);
            if(seams.has(key)){ix[k]=seams.get(key);continue}
            seams.set(key,count)
          }
          ix[k]=count;
          positions[3*count]=x;positions[3*count+1]=hh[k];positions[3*count+2]=z;
          uv[2*count]=.5+x/(2*D.R);uv[2*count+1]=.5-z/(2*D.R);count++;
        }
      }
      for(let j=0;j<nj-1;j++)for(let i=0;i<ni-1;i++){
        let x=x0+i*d,z=z0+j*d;
        if(kids.some(([a,b,c,f])=>x>=a&&x<c&&z>=b&&z<f))continue;
        const k=i+j*ni,A=ix[k],B=ix[k+ni],C=ix[k+1],E=ix[k+ni+1];
        faces[nf++]=A;faces[nf++]=B;faces[nf++]=C;
        faces[nf++]=C;faces[nf++]=B;faces[nf++]=E;
      }
    }
    const out=new T.BufferGeometry();
    out.setAttribute('position',new T.BufferAttribute(positions.slice(0,3*count),3));
    out.setAttribute('uv',new T.BufferAttribute(uv.slice(0,count*2),2));
    out.setIndex(new T.BufferAttribute(faces.slice(0,nf),1));
    out.computeVertexNormals();out.computeBoundingSphere();
    return out;
  };
  const s=D.siteSurvey,ct=Math.cos(.157),st=Math.sin(.157);
  const angle=Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]),ctb=Math.cos(angle),stb=Math.sin(angle);
  D.toLawn=(x,z)=>[(x-93)*ct+(z+46)*st,(z+46)*ct-(x-93)*st];
  D.fromLawn=(u,v)=>[93+u*ct-v*st,-46+u*st+v*ct];
  D.brookAngle=angle;
  D.fromBrook=(u,v)=>[s.a[0]+u*ctb-v*stb,s.a[1]+u*stb+v*ctb];
  D.toBrook=(x,z)=>[(x-s.a[0])*ctb+(z-s.a[1])*stb,(z-s.a[1])*ctb-(x-s.a[0])*stb];
  D.brookGrade=function(u){
    const b=s.brook;
    if(u<=b[0][0])return b[0][1];
    for(let i=1;i<b.length;i++){
      if(u<=b[i][0])return b[i-1][1]+(b[i][1]-b[i-1][1])*(u-b[i-1][0])/(b[i][0]-b[i-1][0]);
    }
    return b[b.length-1][1]
  };
  D.brookWalk=u=>{
    for(const [i,n] of s.brookStairs){
      const [a,top]=s.brook[i],[b,down]=s.brook[i+1];
      if(u>=a&&u<b)return top+(down-top)*(1+Math.floor((u-a)*n/(b-a)))/n;
    }
    return D.brookGrade(u);
  };
  D.stallerSeat=function(i,u){
    const [v,top,down,lo,hi]=s.steps[i];
    const [x,z]=D.fromLawn(Math.max(lo+.35,Math.min(hi-.35,u)),v+.075);
    return {x,z,h:top+.036,floor:down+.006,yaw:Math.PI-.157}
  };
  // Compress the 17 cm construction cut into the hidden part beneath the
  // flights. All 3D panels, seated props and pedestrian soles share this grade.
  // Paired flush runnels on the sloping bank, approximated from two views.
  // The same spline controls the edging, grass cutouts and litter placement.
  const knots=[[.15,1.61,0],[-4.97,1.73,.055],[-11.24,2.45,.197],[-17.29,4.49,.441],
    [-22.6,7.14,.59],[-25.36,9.282,.632],[-26.763,10.63,.063]];
  const sample=(i,t)=>{
    const [v,x,d]=knots[i],[w,y,e]=knots[i+1],r=v-w,h=t*t;
    return x+(y-x)*h*(3-2*t)+r*t*((t-1)**2*d+(t-1)*t*e)
  };
  const step=.025;
  const sx=[],scale=[];
  for(let i=0,n=0;i<=1077;i++){
     let v=.15-i*step;while(n<knots.length-2&&v<knots[n+1][0])n++;
     const t=(knots[n][0]-v)/(knots[n][0]-knots[n+1][0]);
     let u=sample(n,t);sx.push(u);
     if(i)scale.push(Math.hypot(1,(u-sx[i-1])/step));
  }
  D.libraryRill=v=>{
      let c=Math.min(sx.length-1.001,Math.max(0,(.15-v)/step)),i=c|0;
      return [sx[i]+(c-i)*(sx[i+1]-sx[i]),scale[i]]
  };
  D.courtHeight=(u,v,known=false)=>{
    if(!known&&!s.pours?.some(([l,r,t,b])=>l<=u&&u<=r&&t<=v&&v<=b))return;
    const base=D.groundAt(...D.fromLawn(u,v))+.0235;
    for(let i=1;i<s.flights.length;i++){
      let [,a,lo,hi,d,,top,end]=s.flights[i];
      if(u<lo-.008||u>hi+.008)continue;
      const nearTop=v>=a-.0001, delta=nearTop?v-a:a+d-v;
      if(delta<-.0001||delta>.697)continue;
      let t=Math.max(0,delta/.697);t=t*t*(3-2*t);
      return Math.max(base-.008,(nearTop?top:end)*(1.-t)+base*t)
    }
    return base
  };
  D.forecourtY=(u,v)=>{
    if((u>=-23.991&&u<-12.26&&v>-.846&&v<9.89)||(u>=-24.018&&u<=-20.332&&v>=-20.84&&v<32.446))return .431;
  };
  D.outdoorY=function(x,z){
    if(x>53&&x<158&&z<-4&&z>-109){
      const [u,v]=D.toLawn(x,z);
      for(const [axis,start,lo,hi,len,n,top,end] of s.flights){
        const a=axis==='u'?u:v,b=axis==='u'?v:u,t=(a-start)/len;
        if(b>=lo&&b<=hi&&t>=-.015&&t<1.002){
          return top+(end-top)*Math.min(n,Math.max(0,Math.floor(t*n)+1))/n+.006;
        }
      }
      for(const [e,top,low,lo,hi] of s.steps)if(u>=lo&&u<hi&&v>=e-.17&&v<=e+.67)return top+.036;
      const walk=D.forecourtY(u,v)??D.courtHeight(u,v);if(walk!==undefined)return walk;
    }
    if(x>96&&x<237&&z>-50&&z<65){
      for(const [a,b,y,d] of [s.a,s.b])if(Math.hypot(x-a,z-b)<d)return y;
      const [u,v]=D.toBrook(x,z);
      if(u>17.8&&u<121.6&&Math.abs(v)<5.32)return D.brookWalk(u)+.004;
    }
    return D.gardenFloor?.(x,z)??D.quadY?.(x,z)??D.groundAt(x,z);
  };
  D.floorY=(x,z,y)=>D.rooms?.at(x,z,y)?.floor??D.outdoorY(x,z);
}
installRelief(THREE,D);
