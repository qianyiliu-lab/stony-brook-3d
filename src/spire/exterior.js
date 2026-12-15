/* Charles B. Wang Center, locally authored envelope.
 * Coordinate system and indoor openings follow woodland/wang.js.
 * Roof survey, photographic evidence and limits are in spire/README.md. */
function makeWangExterior(T,parent,fields){
 'use strict';
 const {D,F,L,door,book,roof,brickwork,hardware,extGlass,skyGlass,washi,exterior,label}=fields;
 const {cos,sin,abs,atan2,hypot,min,max,sqrt,PI}=Math,TAU=PI*2;
 const root=new T.Group();
 root.name='Wang Center • outer envelope';parent.add(root);
 const f=new Fabric(T,root),B=f.block.bind(f),Q=f.quad.bind(f);
 function R(mt,col,P,Q,r,r2=r,N=10,cap=true){
   const part=f.part(mt),start=part.p.length/3;
   f.rod(mt,col,P,Q,r,r2,N,false);
   if(!cap||part.p.length===start*3)return;
   // Explicit end caps with axial normals keep tapered ferrules flat.
   const axis=new T.Vector3(...Q).sub(new T.Vector3(...P)).normalize();
   for(let end=0;end<2;end++){
     const j=part.p.length/3,ns=end?1:-1;
     for(let i=0;i<N;i++){
       const u=(start+end*(N+1)+i)*3;
       f.pt(part,part.p[u],part.p[u+1],part.p[u+2],axis.x*ns,axis.y*ns,axis.z*ns,
            col,.5+.5*cos(i*TAU/N),.5+.5*sin(i*TAU/N))
     }
     for(let i=1;i<N-1;i++)part.i.push(j,j+i+1-end,j+i+end);
   }
 }
 const mt=(label,more={})=>f.surface('Wang • '+label,more);
 const paint=mt('folded flashings',{roughness:.417,metalness:.356});
 const poles=mt('tubular inox',{roughness:.253,metalness:.358,envMapIntensity:.59});
 const foil=canvas(272,104,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h),data=im.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/(w-1),y=j/(h-1),rim=min(i,w-i,j,h-j);
      const l=251-13*y-(rim<2?17:rim<4?6:0)-4*cos(9.378*x+.917*y)-4.1*cos(i*34+j*53.07);
      let k=(j*w+i)*4;
      data[k]=l-3*x;data[k+1]=l-.7;data[k+2]=l-4*y+2;data[k+3]=255
    }
    ctx.putImageData(im,0,0)
 },false);
 foil.name='Wang • diffuse edge of foil';
 const diffract=new T.MeshPhysicalMaterial({
   map:foil,roughness:.285,metalness:.442,vertexColors:true,
   iridescence:.476,iridescenceIOR:1.358,iridescenceThicknessRange:[310,361],
   clearcoat:.109,clearcoatRoughness:.218
 });
 diffract.name='Wang • silver interference foil';
 const smoke=mt('lantern glazing',{roughness:.165,metalness:.305,transparent:true,
    opacity:.286,depthWrite:false,side:T.DoubleSide,envMapIntensity:.8});
 let state=313780;
 function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 const tint=(hex,factor)=>new T.Color(hex).multiplyScalar(factor);
 const graphite=0x282e34,rubber=0x24262a,zinc=0xa6acb0,iron=0x555c64;
 const pitch=.233,glassEnd=15.201;
 // Either a square-cut bar or a folded profile with four chamfered edges.
 function lengthwise(mat,col,p,q,w,h,bevel=0,up=[0,1,0],gain=1){
   const a=new T.Vector3(...p),b=new T.Vector3(...q),i=b.clone().sub(a);
   const len=i.length();if(len<1e-5)return;
   i.divideScalar(len);
   let k=i.clone().cross(new T.Vector3(...up));
   if(k.lengthSq()<1e-7)k=i.clone().cross(new T.Vector3(0,0,1));
   k.normalize();
   const j=k.clone().cross(i),u=w*.5,v=h*.5,r=min(bevel,u*.94,v*.94);
   const rim=r?[[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r],[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r]]:
               [[u,v],[-u,v],[-u,-v],[u,-v]];
   const ring=(o)=>rim.map(([x,y])=>[o.x+k.x*x+j.x*y,o.y+k.y*x+j.y*y,o.z+k.z*x+j.z*y]);
   let l=ring(a),m=ring(b);
   const points=f.part(mat),c=typeof col==='number'?new T.Color(col):col;
   const t=c.clone().multiplyScalar(gain);
   for(let g=0;g<rim.length;g++){
    let q=(g+1)%rim.length;
    Q(mat,l[g],m[g],m[q],l[q],t)
   }
   // As viewed from +i, k to j is clockwise.
   for(let h=0;h<2;h++){
    let offset=points.p.length/3,ns=h?1:-1;
    for(let g=0;g<rim.length;g++)
      f.pt(points,...(h?m:l)[g],ns*i.x,ns*i.y,ns*i.z,t,rim[g][0],rim[g][1]);
    for(let g=1;g<rim.length-1;g++)
      points.i.push(offset,offset+g+h,offset+g+1-h)
   }
 }
 const post=(mt,c,x,z,b,t,r,n=12)=>R(mt,c,[x,b,z],[x,t,z],r,r,n);
 function crownRing(x,z,r,R0,y,Y,tone,mat=paint,count=64){
   let q=(a,b,t)=>[x+cos(a)*b,t,z+sin(a)*b];
   for(let i=0;i<count;i++){
     let a=TAU*i/count,b=TAU*(i+1)/count;
     Q(mat,q(a,r,y),q(b,r,y),q(b,R0,Y),q(a,R0,Y),tone)
   }
 }
 // Seven closely spaced but independent rows. The NYS density peaks on
 // outer frame members are 1.866 m apart and the high cross tube is at 23.34.
 function lantern(){
   const run=1.578,ap=3.499,panelHeight=.883,panelWidth=2.473;
   const support=0x838c96,bright=0xc5cbd2;
   for(let i of [-1,1])for(let j of [-1,1]){
     const x=run*i,z=run*j;
     const face=f.part(poles),off=face.p.length/3;
     post(poles,0xb5c1ca,x,z,5.723,30.379,.196,36);
     for(let k=0;k<37;k++)for(let q of [off+k,off+37+k]){
        const tone=.963+.158*cos(TAU*k/36*4+.361)+.055*sin(TAU*k/36*7-.293);
        for(let j=0;j<3;j++)face.c[3*q+j]*=tone
     }
     post(paint,iron,x,z,30.357,30.376,.1978,32);
     R(poles,0xe9e8e6,[x,30.376,z],[x,30.397,z],.198,.164,32);
     post(paint,0x373e46,x,z,5.706,5.876,.274,28);
     post(poles,0x979da4,x,z,5.871,5.913,.257,32);
     post(paint,0x6d747a,x,z,5.912,6.003,.222,28);
     B(paint,support,x,5.845,z,.612,.057,.609,0,.014);
     for(let u of [-1,1])for(let v of [-1,1])
       post(paint,bright,x+u*.239,z+v*.237,5.867,5.905,.028,6);
     for(let y of [6.044,23.321])post(poles,zinc,x,z,y,y+.082,.201,20);
     // Two discreet conduits hug the back of the inner uprights.
     if(j<0){
       post(paint,0x4c555b,x-i*.181,z+.143,5.912,23.29,.022,7);
       for(let y=6.16;y<23.27;y+=1.859)
        B(paint,support,x-i*.148,y,z+.139,.109,.037,.072,-i*.627)
     }
     if(i*j===-1)post(paint,0xacb1b5,x+.098,z+.028,30.396,30.542,.0115,5)
   }
   for(let s of [-1,1]){
     for(let y of [23.332,5.952]){
       const occ=y>6;
       const rad=occ?.122:.08;
       R(poles,occ?0xd4d8db:0x647e86,[-run,y,s*run],[run,y,s*run],rad,rad,16,false);
       R(poles,occ?0xd4d8db:0x647e86,[s*run,y,-run],[s*run,y,run],rad,rad,16,false);
     }
   }
   for(let j=0;j<7;j++){
    const top=11.5687+j*1.8677,mid=top-panelHeight*.5,base=top-panelHeight;
    const anchor=base+.127,hi=mid+.213;
    // Lateral brackets around each pole transfer loads to the square inner frame.
    for(let i of [-1,1])for(let s of [-1,1]){
     const x=run*i,z=run*s;
     B(paint,0x626a73,x,base+.077,z,.734,.089,.734);
     B(paint,0x5b6269,x,mid-.071,z,.658,.449,.637);
     B(paint,0x626f7c,x,hi,z,.714,.067,.714);
     for(let l of [-1,1])for(let m of [-1,1])
        post(paint,bright,x+l*.282,z+m*.271,hi+.031,hi+.084,.035,6)
    }
    for(let k=0;k<8;k++){
      const t=k*PI*.25,c=cos(t),s=sin(t),half=panelWidth*.5;
      const at=(x,y,z)=>[x*c-z*s,y,x*s+z*c];
      const box=(mat,col,x,y,z,w,h,d,r=0)=>B(mat,col,...at(x,y,z),w,h,d,t,r);
      const bar=(P,Q,w,h,col=support)=>lengthwise(paint,col,at(...P),at(...Q),w,h);
      const colors=[0xd6dadd,0x9eabc1,0xcacecf,0xcdd3da,0xbabcc6,0xabbaca,0xd9dada,0xb6baca];
      const tone=new T.Color(colors[k]).multiplyScalar(.948+.076*rand());
      // Wrapped, bevelled metal cassette with a narrow rear hem and separate backing.
      const buf=f.part(diffract),offset=buf.p.length/3;
      box(diffract,tone,0,mid,ap,panelWidth,panelHeight,.081,.012);
      for(let j=offset;j<buf.p.length/3;j++){
       const u=(buf.p[j*3]*c+buf.p[j*3+2]*s)/panelWidth+.5;
       const v=(buf.p[j*3+1]-mid)/panelHeight+.5;
       buf.t[j*2]=u;buf.t[j*2+1]=v;
      }
      box(paint,0x505863,0,mid,ap-.045,panelWidth-.061,panelHeight-.063,.012);
      const west=ap-.101;
      for(let side of [-1,1]){
       box(paint,side>0?0xa6aeb7:iron,0,mid+side*(panelHeight*.5-.041),west,panelWidth-.02,.085,.102);
       box(paint,bright,side*(half-.06),mid,west,.071,panelHeight-.149,.084);
       bar([side*(half-.116),top-.089,west],[0,base+.097,west],.074,.056,0x7b8792);
       const end=side*(half-.088),nose=side*1.37;
       bar([end,anchor,west],[nose,anchor,k%2?1.472:run],.079,.108);
       bar([end,hi,west],[nose,hi,k%2?1.472:run],.067,.067);
       if(k%2===0){
         bar([nose,anchor,run],[end,hi,west],.061,.052,0x5b646d);
         bar([end,anchor,west],[0,anchor,run],.048,.048,0x777e83)
       }
      }
      box(paint,zinc,0,mid,west,.076,panelHeight-.1,.095);
      // True diagonal returns use the shared corner of adjoining cassettes.
      if(k%2){
        for(let side of [-1,1]){
          bar([side*(half-.083),anchor,west],[0,anchor,2.155],.073,.081);
          bar([side*(half-.083),hi,west],[0,hi,2.155],.061,.059)
        }
      }else{
        box(paint,0x737b83,0,anchor,run,3.166,.126,.161);
        box(paint,zinc,0,hi,run,3.181,.074,.082);
        box(paint,0x8e999d,0,mid,run,.088,.581,.102);
        for(let dir of [-1,1])bar([dir*1.31,hi,run],[0,anchor,run],.064,.052);
      }
    }
   }
   // The aerial view shows two concentric steps around the square well.
   // Its original ceiling and indoor column locations stay intact.
   crownRing(0,0,3.803,3.803,5.749,5.688,0x151b22);
   crownRing(0,0,3.468,3.803,5.766,5.749,0x3c424a);
   crownRing(0,0,3.456,3.468,5.866,5.766,0x2b3237);
   crownRing(0,0,3.244,3.456,5.871,5.866,0x636971);
   crownRing(0,0,3.237,3.244,5.916,5.871,graphite);
   crownRing(0,0,3.148,3.237,5.913,5.916,0x797f84);
   for(let k=0;k<4;k++){
    let t=k*PI*.5,c=cos(t),s=sin(t);
    const at=(x,y,z)=>[x*c-z*s,y,x*s+z*c];
    for(let i=0;i<16;i++){
     let a=(i/16-.5)*PI*.5,b=((i+1)/16-.5)*PI*.5;
     const p=(q)=>at(2.205*Math.tan(q),5.896,2.205);
     const q=(a)=>at(3.148*sin(a),5.913,3.148*cos(a));
     Q(paint,p(a),q(a),q(b),p(b),i%4?0x444b52:0x444953)
    }
    B(paint,0x344857,...at(0,5.919,2.239),4.526,.145,.105,t,.009);
    B(paint,0x8a979c,...at(0,6.008,2.238),4.531,.035,.149,t);
    for(let j=-3;j<=3;j++){
      B(poles,0x92a6ab,...at(j*.606,5.966,2.237),.053,.118,.126,t)
    }
   }
   Q(smoke,[-2.216,5.966,2.216],[2.216,5.966,2.216],[2.216,5.966,-2.216],[-2.216,5.966,-2.216],0x6d9fab);
   for(let k=-3;k<=3;k++){
      B(paint,0x50717d,k*.612,5.961,0,.052,.082,4.426);
      B(paint,0x426574,0,5.969,k*.612,4.426,.094,.053)
   }
 }
 // Canvas bitmaps use metre-scale UVs. The perturbations and joints are
 // generated together so a shadowed edge never strays from its joint.
 function materialPair(label,N,bond){
   const height=new Float32Array(N*N);
   const parts=bond?24:8,pitch=N/parts,step=bond?N/64:N/4;
   const variation=Array.from({length:parts*(bond?64:4)},()=>rand()-.5);
   const diffuse=canvas(N,N,(c,w,h)=>{
     const im=c.createImageData(w,h),raw=im.data;
     const patches=new Float32Array(N*N);
     for(let k of [4,8,16,32,64]){
       const cells=Array.from({length:k*k},()=>rand()-.5),s=N/k;
       const factor=bond?5.3:10.9;
       for(let j=0;j<N;j++){
         const a=j/s|0,b=(a+1)%k,e=j/s-a,t=e*e*(3-2*e);
         for(let i=0;i<N;i++){
           const u=i/s|0,v=(u+1)%k,f=i/s-u,q=f*f*(3-2*f);
           patches[j*N+i]+=factor*((1-t)*((1-q)*cells[a*k+u]+q*cells[a*k+v])+
                                        t*((1-q)*cells[b*k+u]+q*cells[b*k+v]))
         }
       }
     }
     for(let j=0,idx=0;j<N;j++)for(let i=0;i<N;i++,idx++){
       const row=(j/step)|0,u=i+(bond?(row%2)*pitch/2:(row%2)*pitch*.473);
       const col=(u/pitch|0)%parts,left=u%pitch,top=j%step;
       const tone=variation[row*parts+col],dust=patches[idx];
       const grain=rand()+rand()-1;
       let value;
       if(bond){
         const seam=min(left,pitch-left,top,step-top)+.4*(rand()-.5)-.23;
         const bed=max(0,min(1,(seam-.13)/1.06)),shadow=top<1.39?16:0;
         value=(197-shadow)*(1-bed)+(220+14*tone+grain*16+dust)*bed;
         const pore=rand()>.987?rand():0;
         height[idx]=bed*.63+.092*grain+.017*tone-.219*pore;
         value+=grain*8-23*pore;
       }else{
         const dist=min(left,pitch-left);
         const seam=dist<1.2?1:dist<3?.44:0;
         const crimp=abs(top-1.26)<1;
         const salt=rand()<.007?13*rand():0;
        value=119+13*tone+dust+grain*19-15*seam+(crimp?-8:0)
                  +((left>1.2&&left<2.6)?7:0)-salt;
         height[idx]=.091*grain+dust*.005+seam*.24+(crimp?.088:0);
       }
       raw[idx*4]=value-(bond?0:6);
       raw[idx*4+1]=value-(bond?1:3);
       raw[idx*4+2]=value+(bond?-2:2);
       raw[idx*4+3]=255
     }
     c.putImageData(im,0,0)
   });
   const normal=canvas(N,N,(c,w,h)=>{
     const im=c.createImageData(w,h),raw=im.data;
     for(let j=0,idx=0;j<N;j++)for(let i=0;i<N;i++,idx++){
       const x=(height[j*N+(i+N-1)%N]-height[j*N+(i+1)%N]);
       const y=(height[((j+1)%N)*N+i]-height[((j-1+N)%N)*N+i]);
       const len=127.2/sqrt(1+x*x+y*y);
       raw[idx*4]=128+x*len;raw[idx*4+1]=128+y*len;
       raw[idx*4+2]=128+len;raw[idx*4+3]=255
     }
     c.putImageData(im,0,0)
   });
   normal.colorSpace=T.NoColorSpace;normal.name='Wang • '+label+' relief';
   diffuse.name='Wang • '+label+' albedo';
   return {map:diffuse,normalMap:normal}
 }
 const deckMaps=materialPair('weathered sheet',512,false);
 const slabMaps=materialPair('smoke brick',768,true);
 const block=mt('iron spot masonry',{...slabMaps,normalScale:new T.Vector2(.705,.705),roughness:.775});
 const membrane=mt('single ply membrane',{...deckMaps,roughness:.854,normalScale:new T.Vector2(.6,.6)});
 const milky=canvas(256,256,(ctx,w,h)=>{
   const im=ctx.createImageData(w,h),d=im.data;
   for(let i=0;i<w;i++){
     const strand=(rand()-.5)*2.5;
     for(let j=0;j<h;j++){
       const X=min(i,w-i),Y=min(j,h-j),u=i/w,v=j/h;
       const fill=197+24*(1-v)+strand+(rand()+rand()-1)*7
         -30*Math.exp(-.061*X)-35*Math.exp(-.091*Y)+6*Math.cos(u*5+v);
       const k=(j*w+i)*4;
       d[k]=fill-21;d[k+1]=fill;d[k+2]=fill+6;d[k+3]=255
     }
   }
   ctx.putImageData(im,0,0);
 },false);
 milky.name='Wang • opaline screen, edge tone';
 const lightBox=mt('Washi facade glazing',{map:milky,emissiveMap:milky,emissive:0xffdfa5,
                                emissiveIntensity:.055,roughness:.338,metalness:.121});
 glows.push(lightBox);
 const lining=mt('sill and lintel reveals',{roughness:.679});
 function face(m,color,p,q,b,t,bottom=1,top=1){
   Q(m,[p[0],b,p[1]],[q[0],b,q[1]],[q[0],t,q[1]],[p[0],t,p[1]],color,1,[0,0],[bottom,bottom,top,top]);
   if(m===lightBox)f.part(m).t.splice(-8,8,0,0,1,0,1,1,0,1);
 }
 function veneer(x,z,w,d,b,t,color,a=0){
   if(t<=b||w<=0||d<=0)throw Error('Invalid envelope dimensions');
   const buf=f.part(block),cs=cos(a),sn=sin(a),wid=w*.5,dep=d*.5;
   const point=(p,h,q)=>[x+cs*p-sn*q,h,z+sn*p+cs*q];
   const unit=4.8768;
   Q(block,point(-wid,t,dep),point(wid,t,dep),point(wid,t,-dep),point(-wid,t,-dep),color,unit);
   Q(block,point(-wid,b,-dep),point(wid,b,-dep),point(wid,b,dep),point(-wid,b,dep),color,unit);
   // Wall courses must register across plinths and the two returns of a
   // corner. The highest course sits in shadow below the folded drip.
   function side(u,v,U,V,across){
      const span=hypot(U-u,V-v),cols=span>1.87?Math.ceil(span/2.37):1;
      const dx=(U-u)/span,dz=(V-v)/span,nx=-cs*dz-sn*dx,nz=cs*dx-sn*dz;
      const coord=across?x*cs+z*sn:z*cs-x*sn;
      const H=t-b;
      const rows=H<.53||span<.44?[[b,.757],[t,.902]]:
                 [[b,.592],[b+min(.633,.259*H),.828],[t-min(.978,.369*H),1.015],
                  [t-min(.177,.111*H),.948],[t,.605]];
      const stride=cols+1;
      for(let j=0;j<rows.length;j++)for(let i=0;i<=cols;i++){
         const p=u+(U-u)*i/cols,q=v+(V-v)*i/cols;
         const [height,scale]=rows[j],k=coord+(across?p:q);
         const wet=.972+.038*cos(k*1.968+height*.069)+.019*sin(k*3.710-.614);
         // The south wall is built from contiguous spandrels around openings.
         // It has only one coping, not a shadow beneath every course.
         const front=abs(z-door)<.003&&abs(a)<.001;
         const light=front?(height>3.711?.641:height< -3.51?.754:.969):scale;
         const at=f.pt(buf,...point(p,height,q),nx,0,nz,color,k/unit,height/unit,light*wet);
         if(i&&j)buf.i.push(at-stride-1,at-stride,at,at-stride-1,at,at-1)
      }
   }
   side(-wid,dep,wid,dep,true);side(wid,-dep,-wid,-dep,true);
   side(wid,dep,wid,-dep,false);side(-wid,-dep,-wid,dep,false)
 }
 // A pair of folded drip edges and the shadow beneath a continuous coping.
 function rim(x,z,X,Z,y,w=.293,limestone=false){
   const d=hypot(X-x,Z-z),a=atan2(Z-z,X-x),cx=(x+X)*.5,cz=(z+Z)*.5;
   if(d<.04)return;
   B(paint,limestone?0x736f6a:rubber,cx,y-.078,cz,d,.057,w*.901,a);
   B(paint,limestone?0xb6afa3:0x393f47,cx,y-.023,cz,d+.025,.072,w,a);
   for(let k of [-1,1]){
     const h=k*w*.478;
     B(paint,limestone?0xd0c7b6:0x555a61,cx-h*sin(a),y+.009,cz+h*cos(a),d+.034,.025,.027,a)
   }
   const n=Math.ceil(d/2.47);
   for(let i=1;i<n;i++)B(paint,limestone?0x9d9689:0x1d2127,x+(X-x)*i/n,y-.008,z+(Z-z)*i/n,.025,.064,w+.009,a)
 }
 function membranePatch(x,X,z,Z,y,tinting=0xc8c6c6){
   const width=X-x,depth=Z-z,period=9.782;
   if(width<1.71||depth<1.71){
      Q(membrane,[x,y,Z],[X,y,Z],[X,y,z],[x,y,z],tinting,period,[x/period,-Z/period]);
      return;
   }
   // Contact darkening under a return, fading into an unbroken centre.
   const edge=min(.628,width*.237,depth*.237);
   const u=[x,x+edge,X-edge,X],v=[Z,Z-edge,z+edge,z];
   const buf=f.part(membrane);
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const weight=((!i||i===3)?.661:1)*((!j||j===3)?.699:1);
      const k=f.pt(buf,u[i],y,v[j],0,1,0,tinting,u[i]/period,-v[j]/period,weight);
      if(i&&j)buf.i.push(k-5,k-4,k,k-5,k,k-1)
   }
 }
 function cover(x,X,z,Z,y){
   membranePatch(x,X,z,Z,y);
   for(let k of [x,X])rim(k,z,k,Z,y+.064,.211);
   for(let k of [z,Z])rim(x,k,X,k,y+.064,.205)
 }
 // The front light wall is split into seven clear bays. The stairs use
 // a glass return on each jamb, evident in both oblique aerial photographs.
 function screen(x,z,b,t,w,n,H,ears=false){
   const frame=0x26272b,dull=0x45494f;
   B(paint,0x191b20,x,(b+t)*.5,z-.087,w+.088,t-b+.062,.172);
   const pitch=(t-b)/H;
   const spacing=w/n;
   for(let j=0;j<H;j++){
     const y=b+pitch*j;
     for(let i=0;i<n;i++){
       const q=x-w*.5+i*spacing;
       face(lightBox,tint(0xd0dadc,.857+rand()*.163),[q+.018,z+.061],[q+spacing-.018,z+.061],y+.023,y+pitch-.02,
          j===0?.631:.868,j===H-1?.697:.973)
     }
   }
   const e=ears?.407:.164;
   for(let j=0;j<=H;j++){
     const y=b+pitch*j;
     B(paint,frame,x,y,z+.039,w+.058,.079,.171);
     B(paint,dull,x,y+.029,z+.131,w+.071,.031,.032);
     B(paint,0x12181b,x,y-.024,z+.139,w-.033,.022,.017);
     for(let s of [-1,1]){
       B(paint,0x222428,x+s*w*.5,y,z+.135-e*.5,.088,.078,e);
       if(ears&&j<H){
         const u=x+s*(w*.5+.006);
         face(lightBox,tint(0xbcc5c6,.89+rand()*.095),[u,z-.082+.147*s],[u,z-.082-.147*s],y+.03,y+pitch-.024,.84,.9)
       }
     }
   }
   for(let j=0;j<=n;j++){
     const u=x+(j/n-.5)*w;
     B(paint,frame,u,(t+b)*.5,z+.026,.083,t-b+.143,.177);
     B(paint,dull,u-.017,(t+b)*.5,z+.126,.024,t-b+.146,.029);
     B(paint,0x0f191b,u+.021,(t+b)*.5,z+.124,.032,t-b+.131,.029);
     if(ears){
       B(paint,dull,u,(t+b)*.5,z-.258,.133,t-b+.249,.099);
       B(paint,0x6d7174,u,(t+b)*.5,z-.203,.102,t-b+.263,.021)
     }
   }
   B(paint,dull,x,b-.069,z-.027,w+.267,.126,e+.15);
   B(paint,0x7f7f79,x,b-.011,z-.027,w+.277,.032,e+.179);
   B(paint,0x191d20,x,b-.139,z-.008,w+.195,.032,e-.027);
   B(lining,0x7f7b78,x,b-.204,z-.098,w+.161,.094,e+.013);
 }
 function south(){
   const top=3.722,middle=2.095,b=middle-.404,t=middle+.404;
   const z=door,w=26.792,half=w*.5,front=z+.275;
   const body=0x858085,bricks=0x6b686b,lightGrey=0x90898b;
   for(let s of [-1,1]){
     // Keep the public door set, handrails and route floor aligned.
     const lo=1.834;
     veneer((half+lo)*.5*s,z,half-lo,.55,-11.131,1.224,body);
     // Paired engraved bands fill the lower, lighter part of the facade.
     for(let i=0;i<31;i++){
       const y=1.202-i*.1598;
       const start=y>F+3.487?0:lo;
       B(lining,0x645c59,(half+start)*.5*s,y,front+.01,half-start,.035,.037);
       B(lining,0x9a9390,(half+start)*.5*s,y+.048,front+.018,half-start,.041,.026)
     }
   }
   veneer(0,z,3.69,.543,F+3.359,1.225,body);
   veneer(0,z,w,.55,1.224,b,bricks);
   veneer(0,z,w,.55,t,top,bricks);
   const step=1.524,r=.407;
   let left=-half;
   for(let i=0;i<16;i++){
     const x=(i-7.5)*step;
     veneer((left+x-r)*.5,z,x-r-left,.55,b,t,bricks);
     left=x+r;
     // Optical return, metal sash, glazing bead and projecting drip sill.
     B(paint,rubber,x,middle,z-.116,.818,.82,.143);
     face(lightBox,tint(0xd7dce0,.902+rand()*.137),[x-.343,z+.023],[x+.343,z+.023],middle-.338,middle+.338,.875,.808);
     for(let sign of [-1,1]){
       B(paint,0x25262c,x+sign*.377,middle,z+.033,.078,.807,.214);
       B(paint,0x25262b,x,middle+sign*.371,z+.043,.704,.071,.206);
       B(paint,0x48494d,x+sign*.34,middle,z+.124,.023,.695,.029);
       B(paint,0x494d50,x,middle+sign*.339,z+.123,.686,.021,.031);
       B(paint,0x48413e,x+sign*.408,middle,z+.211,.031,.838,.157);
       B(paint,0x393535,x,middle+sign*.399,z+.219,.832,.036,.168)
     }
     B(paint,0x494341,x,b-.007,z+.246,.872,.042,.275);
     B(paint,0x675e5b,x,b-.023,z+.389,.859,.024,.021);
     B(paint,0x766b68,x,t+.016,z+.292,.822,.019,.071);
   }
   veneer((left+half)*.5,z,half-left,.55,b,t,bricks);
   rim(-half-.073,z,half+.073,z,top+.081,.699);
   // The upper wall at the Zodiac gallery crosses the light well. Stop the
   // glass where it meets that wall, then return the cover over the door.
   B(lining,0x918c89,0,3.827,16.237,24.879,.171,2.325);
   membranePatch(-12.472,12.472,15.115,17.387,3.916);
   rim(-12.547,17.286,12.547,17.286,3.925,.193);
   rim(-12.473,15.176,12.473,15.176,3.972,.214);
   for(let h of [1.209,top-.052])B(paint,0x4f4949,0,h,front+.03,w,.033,.084);
   for(let i=0;i<5;i++){
     const u=(i-2)*4.572;
     B(lining,0x5d5656,u,1.465,front+.003,.014,.421,.017);
     B(lining,0x554f50,u,3.035,front+.003,.016,1.007,.017)
   }
   for(let s of [-1,1]){
     veneer(s*12.745,16.566,.315,1.919,-10.707,3.837,lightGrey);
     rim(s*12.745,15.658,s*12.745,17.719,3.915,.435);
     const pier=s*12.529;
     veneer(pier,17.921,.861,.417,-11.122,4.009,bricks);
     rim(pier-.431,17.931,pier+.431,17.931,4.075,.483);
     B(lining,0x757576,pier,3.717,13.413,.769,.651,8.876);
     rim(pier,9.058,pier,17.899,4.087,.854)
   }
   for(const [x,z,w,d,ridge,low]of [
      [-14.967,21.823,4.012,5.221,7.444,-3.409],[14.967,21.823,4.012,5.221,7.444,-3.409],
      [-41.297,23.979,3.611,6.73,7.741,-3.321],[31.42,24.117,3.455,4.252,4.405,-6.297]
   ]){
      const z0=z-d;
      veneer(x,z-d*.5,w,d,-11.381,ridge-.074,lightGrey);
      // Each light tower is a deep return with a flat cap and two rainwater outlets.
      cover(x-w*.5,x+w*.5,z0,z,ridge-.066);
      screen(x,z+.246,low,ridge-.762,w*.819,1,10,true);
      for(let s of [-1,1]){
       const left=x+s*w*.426;
       B(lining,0x615d5a,left,(ridge+low)*.5,z+.006,.016,ridge-low-.255,.029);
       B(paint,iron,left,ridge-.187,z+.014,.039,.13,.067);
       post(paint,rubber,x+s*.87,z-d*.476,ridge-.064,ridge+.022,.114,12)
      }
   }
   // Above this band is an open maintenance slot with regularly spaced outriggers.
   veneer(-27.636,20.358,23.922,.503,-11.151,3.681,0x797673);
   rim(-39.611,20.36,-15.629,20.36,3.734,.596);
   screen(-28.207,20.976,-4.439,2.906,22.424,7,6);
   for(let j=0;j<13;j++){
     const x=-39.193+j*1.832;
     B(paint,graphite,x,3.279,20.827,.077,.147,.613);
     B(paint,0x333338,x,3.176,21.05,.133,.436,.14);
     B(paint,zinc,x,3.395,21.04,.159,.032,.176)
   }
   for(let [u,v,z,t]of [[-57.663,-44.891,26.585,2.287],[15.574,29.918,20.941,1.986]]){
     veneer((u+v)*.5,z,v-u,.384,-11.818,t,0x807a79);
     rim(u,z,v,z,t+.068,.493)
   }
   veneer(-44.891,23.853,.365,5.867,-11.135,2.259,0x8b827c);
   rim(-44.891,21.013,-44.891,26.864,2.356,.481);
   veneer(-43.965,21.346,2.132,.353,-11.147,2.577,0x8b827c);
   for(let s of [-1,1]){
     const u=s*15.77;
     // Clear the staircase to the lecture hall at X=15.77 and the west
     // gallery opening. No masonry is carried across occupied headroom.
     if(s>0){
       veneer(u,8.537,.305,1.646,-10.591,2.347,0xa59e96);
       veneer(u,10.692,.305,2.673,F+.617,2.347,0xa59e96);
       veneer(u,14.815,.305,5.604,-10.591,2.347,0xa59e96)
     }else{
       veneer(u,13.74,.305,7.733,-10.591,2.347,0xa59e96);
       veneer(u,8.791,.305,2.185,2.044,2.347,0xa59e96)
     }
     rim(u,7.764,u,17.653,2.422,.344)
   }
 }
 // A sheet-metal dogleg with banded connectors, damp streaks and a
 // recessed grille. Positions refer to visible rooftop masses only.
 function duct(x,z,y,angle,scale=1){
   const t=angle,c=cos(t),s=sin(t);
   const P=(u,v,h)=>[x+scale*(c*u-s*v),y+h*scale,z+scale*(s*u+c*v)];
   const box=(a,b,h,w,d,H,col,mat=paint)=>B(mat,col,...P(a,b,h),w*scale,H*scale,d*scale,t);
   const hue=tint(0xc8c8c3,.87+.12*rand());
   box(0,0,.075,1.575,1.561,.166,0x33373b);
   box(0,0,.212,1.478,1.466,.178,0x88857c);
   box(0,0,.686,1.244,1.356,.877,hue);
   box(0,.032,1.103,1.31,1.464,.089,0x666865);
   box(0,.185,1.401,1.274,1.66,.523,hue);
   box(0,.176,1.702,1.32,1.701,.111,0xd0d1ce);
   box(0,.193,1.772,1.386,1.794,.063,0x9d9f9e);
   box(0,.691,.727,1.051,.046,.61,0x31363a);
   for(let j=0;j<7;j++)box(0,.719,.473+.0831*j,1.072,.09,.035,0x80888b);
   for(let d of [-1,1]){
     box(.524*d,.724,.735,.041,.08,.66,0xd1d1d2);
     box(.60*d,.279,1.337,.018,.06,.517,0x5d6567);
     box(.644*d,.33,1.419,.039,.057,.526,0x848881)
   }
   // Folded air duct, with a visibly rounded transition from roof to head.
   const top=1.517,p0=.901,rad=.522,ri=.103,w=.478;
   const point=(u,q,a)=>P(u,p0+cos(a)*q,top-rad+sin(a)*q);
   for(let j=0;j<6;j++){
     const a=j*PI/12,b=(j+1)*PI/12;
     Q(paint,point(-w,rad,a),point(w,rad,a),point(w,rad,b),point(-w,rad,b),hue);
     Q(paint,point(-w,ri,b),point(w,ri,b),point(w,ri,a),point(-w,ri,a),0x7a8182);
     for(let sign of [-1,1]){
       const p=sign*w,i=sign>0?a:b,k=sign>0?b:a;
       Q(paint,point(p,rad,i),point(p,ri,i),point(p,ri,k),point(p,rad,k),hue)
     }
   }
   box(0,p0+(rad+ri)*.5,.59,.957,rad-ri,.846,hue);
   for(let h of [.201,.911])box(0,1.21,h,1.02,.481,.053,0x797e7e);
   box(0,1.231,.103,1.176,.711,.206,0x404042)
 }
 function accessory(){
   // Two bright curved extractors appear on the west shoulder of the tower.
   for(let s of [-1,1]){
       duct(-7.341,s*2.172,2.338,PI*.5,1.069);
       B(paint,0x514e4a,-7.245,2.362,s*2.173,2.06,.041,1.821);
       B(paint,0x525054,8.89,2.374,s*1.649,1.052,.068,1.239);
       B(paint,0xa8a9a5,8.89,2.567,s*1.649,.796,.329,1.011);
       B(paint,0x6e7073,8.89,2.75,s*1.649,.872,.053,1.085)
   }
   for(let side of [-1,1]){
      const z=4.02+side*.314;
      // Small folded rail on the east return, behind the forward coping.
      for(let h of [2.922,4.453,5.606]){
        B(paint,0x5b5e5e,5.597,h,z,.514,.06,.042);
        B(paint,0x717171,5.42,h,z,.064,.126,.121)
      }
       B(paint,0x6e747a,5.834,4.616,z,.059,4.55,.067);
      B(paint,0xa4a9aa,5.513,6.868,z,.648,.06,.069);
      B(paint,0x686e73,5.225,6.357,z,.063,1.035,.063);
      B(paint,0xa8aba9,5.239,5.87,z,.246,.058,.108)
   }
   for(let j=0;j<12;j++)R(paint,0x8d989f,[5.844,2.638+j*.278,3.712],[5.844,2.638+j*.278,4.337],.025,.025,8,false);
   for(let h of [5.758,6.515,6.865])B(paint,0x777c80,5.831,h,4.02,.059,.048,.64);
   // Low weather seals and the opaque band of the lantern substructure.
   for(let s of [-1,1]){
      B(paint,0x41444a,0,2.817,s*5.843,7.907,.646,.129);
      for(let j=-3;j<3;j++){
         const u=(j+.5)*1.281;
         B(smoke,0x85989d,u,2.823,s*5.909,1.262,.548,.029);
         B(poles,0xa5a6a4,u-.64,2.823,s*5.938,.036,.599,.037)
      }
      B(paint,0x686c6f,0,3.151,s*5.916,7.944,.041,.135)
   }
 }
 function roofDecks(){
   // Only lower the exposed top face of the four central ceiling slabs.
   // Their undersides and all ceiling-mounted fittings stay at y=2.082.
   const p=exterior.v;
   for(let i=0;i<p.length;i+=3){
     const x=abs(p[i]),z=abs(p[i+2]);
     if(abs(p[i+1]-2.462)>.0002)continue;
     if((abs(z-9.86)<.001&&(abs(x-15.52)<.001||abs(x-2.3)<.001))
       ||(abs(x-2.305)<.001&&(abs(z-9.68)<.001||abs(z-2.30)<.001)))p[i+1]=2.331;
   }
   const original=book.find(line=>line.sf===roof).material;
   Object.assign(original,deckMaps,{normalScale:new T.Vector2(.59,.59),roughness:.846});
   for(let i=0,j=0;i<roof.v.length;i+=3,j+=2){
     const x=roof.v[i],z=roof.v[i+2];
     roof.uv[j]=x/9.782;roof.uv[j+1]=(-z+.04*roof.v[i+1])/9.782
   }
   for(let s of [-1,1]){
     const x=s*3.78;
     rim(-5.405,5.789*s,5.405,5.789*s,5.841,.275);
     rim(5.308*s,-5.778,5.308*s,5.778,5.841,.293);
     B(paint,graphite,0,5.593,5.837*s,10.932,.284,.116);
     B(paint,0x38383c,5.438*s,5.591,0,.094,.288,11.691);
     B(paint,0x706d6b,0,5.363,5.851*s,10.778,.026,.084);
      B(paint,0x5e5a58,0,2.543,5.876*s,10.629,.406,.071);
      B(paint,0x64625e,5.457*s,2.543,0,.049,.406,11.746);
     for(let j=-2;j<=2;j++){
        const u=j*1.956;
        B(lining,0x656362,u,3.99,s*5.824,.014,2.645,.019);
        B(lining,0x656362,5.41*s,3.889,u,.019,2.417,.014)
     }
     // Roof around the central air shaft. It stops clear of the roof glass.
      membranePatch(s<0?-15.601:5.393,s<0?-5.393:15.601,-9.887,9.906,2.344);
      membranePatch(-5.405,5.405,s<0?-9.907:5.766,s<0?-5.766:9.549,2.344);
      rim(s*15.534,-9.819,s*15.534,9.784,2.424,.284);
      rim(-15.598,s*9.824,15.598,s*9.824,2.411,.263);
     for(let v of [-1,1]){
       // Each flat has its own grey upstand, black cove and shallow white head.
       const x=s*10.514,z=v*2.38;
       let w=9.954;
        B(lining,0x969390,x,2.654,v*6.449,w,.648,.205);
        B(paint,0x414144,x,2.417,v*6.333,w,.169,.047);
       rim(x-w*.5,v*6.449,x+w*.5,v*6.449,3.034,.295)
     }
   }
   for(let x of [-15.69,15.694]){
     const low=x<0?2.036:.516;
     B(lining,0x898688,x,(low+3.209)*.5,3.532,.318,3.209-low,25.445);
     rim(x,-9.225,x,16.261,3.279,.421);
   }
   for(let s of [-1,1])for(let j=0;j<2;j++){
      const x=s*6.068,z=-3.693+j*7.438;
       post(paint,0x303033,x,z,2.341,2.385,.228,17);
       post(paint,0x6b6d72,x,z,2.384,2.521,.13,16);
       post(paint,0xc2beb0,x,z,2.519,2.592,.158,16)
   }
   for(let [x,X,z,Z,y]of [
      [-46.282,-38.156,-10.261,9.69,5.296],[-38.318,-19.177,4.62,10.064,2.386],
      [-38.318,-19.177,-10.068,-4.624,2.386],[-46.282,-38.073,9.641,19.964,2.487],
      [-19.043,-15.612,-9.732,9.771,2.082],[-39.91,-18.452,-23.147,-9.882,.386]
   ]){
     if(y===2.487||y===2.082)membranePatch(x,X,z,Z,y);
     for(let q of [x,X])rim(q,z,q,Z,y+.069,.239);
     for(let q of [z,Z])rim(x,q,X,q,y+.061,.239)
   }
 }
 // The upper pane of the double glazing gets its own outward-facing film.
 // No backface or artificial shadow is added to the occupied rooms below.
 const solar=mt('sputtered outer leaf',{transparent:true,opacity:.64,roughness:.153,
                                  metalness:.144,side:T.FrontSide,depthWrite:false});
 function rooflights(){
   for(let [x,z,w,d,at,dx,dz,n,m] of [
      [0,(glassEnd+9.58)*.5,24.58,glassEnd-9.58,2.572+(9.58-9.529)*pitch,0,(glassEnd-9.58)*pitch,20,6],
      [-28.753,.027,18.912,9.193,5.37,-2.198,0,16,7],
      [-51.697,4.98,11.031,30.39,8.14,-3.017,0,10,22]
   ]){
      const point=(u,v,h=0)=>[x+(u-.5)*w,at+dx*u+dz*v+h,z+(v-.5)*d];
      // Respect every original pressure plate below. Fasteners on the outer
      // course are shown separately, intermediate gaskets are in the glass.
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){
         const c=tint(dx?0x243d4e:0x345268,.885+rand()*.284);
         const pane=(a,b)=>point((i+a)/n,(j+b)/m,.011);
         Q(solar,pane(.011,.992),pane(.989,.992),pane(.989,.008),pane(.011,.008),
                c,1,[0,0],[.89,.95,1,.94])
      }
      for(let k of [0,1]){
         const broad=p=>lengthwise(paint,0x4f5357,...p,.204,.12,.011);
         broad([point(k,0,.085),point(k,1,.085)]);
         broad([point(0,k,.095),point(1,k,.095)]);
         for(let i=0;i<n;i++){
           const p=point((i+.5)/n,k,.144);B(paint,0x797d83,...p,.048,.039,.182)
         }
         for(let i=0;i<m;i++){
           const p=point(k,(i+.5)/m,.134);B(paint,0x797d83,...p,.176,.037,.048)
         }
         if(dx){
           // Shallow folded band stops short of the lower daylight opening.
           const v=k+(k-.5)*.014;
           lengthwise(paint,0x8f9396,point(0,v,-.189),point(1,v,-.189),.122,.379);
           lengthwise(paint,0x47515c,point(0,v,-.369),point(1,v,-.369),.135,.03)
         }
      }
   }
 }
 // Rigidly orient a subassembly in the common facade batches. The shared
 // materials, local UVs and door clearances are retained at both portals.
 function place(x,y,z,a,emit){
    const starts=new Map([...f.parts.values()].map(b=>[b,b.p.length]));
    const c=cos(a),s=sin(a);
    function turn(arr,j,X,Z){
       const u=arr[j],v=arr[j+2];
       arr[j]=X+u*c-v*s;
       arr[j+2]=Z+u*s+v*c
    }
    emit();
    for(let b of f.parts.values()){
       for(let j=starts.get(b)||0;j<b.p.length;j+=3){
          turn(b.p,j,x,z);b.p[j+1]+=y;
          turn(b.n,j,0,0)
       }
    }
 }
 const lobby=mt('vestibule glazing',{roughness:.163,metalness:.074,transparent:true,opacity:.425,
                  side:T.DoubleSide,depthWrite:false});
 function portal(x,y,z,a,roomDepth,protrusion,east=false){
    const c=cos(a),s=sin(a);
    const red=0xae1928,cap=0xb92932,crimson=0x731225,fascia=0x281e22;
    const half=3.853,d=roomDepth,walk=protrusion;
    const trim=0x23282b;
    const loc=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    function sash(wide,depth){
       const pitch=wide/6;
       const edge=wide*.5;
       const doorHigh=2.381,transom=2.823;
       for(let i=-3;i<=3;i++){
         B(paint,trim,i*pitch,2.194,.005,.067,4.37,.115);
         B(paint,0x414247,i*pitch,2.041,.069,.022,4.078,.029)
       }
       for(let [h,thick]of [[.039,.073],[doorHigh,.088],[transom,.153],[4.289,.217]]){
          B(paint,trim,0,h,.004,wide+.062,thick,.129)
       }
       for(let i=-3;i<3;i++){
          const u=i*pitch,U=u+pitch;
          const pane=tint(0x546976,.933+.122*rand());
          for(let [b,t]of [[.062,doorHigh-.041],[doorHigh+.035,transom-.073],[transom+.077,4.194]]){
             face(lobby,pane,[u+.02,0],[U-.02,0],b,t,.869,1);
          }
          B(paint,0xb8b9ae,(u+U)*.5,1.381,.011,pitch-.065,.021,.006);
          if(i===-1||i===0){
             const hand=i===0?1:-1,j=hand*.144;
             B(paint,0x414447,hand*pitch*.5,.145,.012,pitch-.075,.204,.091);
             for(let side of [-1,1]){
               B(paint,trim,hand*pitch*.5+side*(pitch*.5-.068),1.213,.034,.052,2.283,.097);
               B(paint,zinc,j,1.147,.136*side,.032,.592,.033,0,.006)
             }
             for(let h of [.887,1.402])B(paint,0xb4babc,j,h,.012,.032,.037,.311);
             B(lining,0x939a96,hand*pitch*.51,1.391,.023,.224,.153,.008);
             for(let k of [-1,0,1])B(lining,0x373f3f,hand*pitch*.515,1.391+k*.031,.029,.146,.009,.003)
          }else{
             B(paint,red,(u+U)*.5,.163,0,pitch-.018,.261,.131)
          }
       }
       // The corner vestibule has a separate glass facade on its return.
       for(let side of [-1,1]){
         const u=edge*side;
         const n=Math.ceil(depth/.981);
         for(let i=0;i<=n;i++){
            const p=-depth*i/n;
            B(paint,trim,u,2.169,p,.117,4.291,.069);
            if(i===n)continue;
            const b=p-depth/n;
            for(let [y,t] of [[.24,2.786],[2.837,4.152]]){
               face(lobby,tint(0x6b7d84,.913+.111*rand()),[u,side>0?p:b],[u,side>0?b:p],y,t,.867,.994)
            }
            B(paint,0x8f9492,u,1.381,(p+b)*.5,.035,.021,p-b-.017)
         }
         for(let [h,t] of [[.149,.265],[2.812,.12],[4.254,.24]]){
            B(paint,h<.25?red:trim,u,h,-depth*.5,.137,t,depth)
         }
       }
    }
    place(x,y,z,a,()=>{
       const metal=(color,u,h,v,w,t,l,b=0)=>B(paint,color,u,h,v,w,t,l,0,b);
       // The closed vestibule has a shadowed second line of doors and a
       // recessed soffit. The secondary doors do not open onto public rooms.
       B(lining,0x535151,0,2.184,-d-.148,7.928,4.616,.301,0,0,1,.46);
       B(lining,0x332e2e,0,1.384,-d+.019,3.913,2.771,.056);
       for(let u of [-1.49,-.482,.482,1.49]){
          B(paint,0x222830,u,1.275,-d+.074,.94,2.44,.052);
          face(lobby,0x636a6e,[u-.425,-d+.112],[u+.425,-d+.112],.188,2.342)
       }
       for(let i of [-1,1])metal(zinc,i*.17,1.089,-d+.156,.035,.437,.033);
       B(lining,0x8e8582,0,4.127,-d*.5,6.098,.231,d+.225);
       for(let i of [-1,0,1]){
         metal(0x292e33,i*1.91,4.001,-d*.57,.485,.056,.497);
         metal(0xffebbf,i*1.91,3.958,-d*.57,.332,.036,.332)
       }
       B(lining,0x4d5256,0,-.229,(walk-d)*.5,8.13,.437,d+walk+.687);
       B(lining,0x293035,0,-1.785,(walk-d)*.5,8,2.795,d+walk+.645);
       const n=east?3:1,step=east?.132:.082,w=east?5.137:3.928;
       for(let k=1;k<=n;k++){
          const h=-.014-k*step;
          const v=walk+.176+k*.342;
          B(lining,0x929390,0,h-.246,v,w,.492,.358);
          B(paint,0x787a7a,0,h-.019,v+.163,w+.017,.041,.052);
          if(east){
             B(lining,0x959593,-3.881-k*.338,h-.253,.817,.344,.505,3.237);
             B(paint,0x767c7e,-4.042-k*.338,h-.019,.817,.047,.04,3.245)
          }
       }
       if(east)for(let u of [-2.459,2.459]){
          for(let v of [walk+.182,walk+1.241]){
             const bottom=v>walk+.65?-.415:0;
             post(paint,iron,u,v,bottom-.049,bottom+.851,.029,9);
             post(paint,graphite,u,v,bottom-.031,bottom+.044,.075,10)
          }
          R(paint,zinc,[u,.907,walk+.027],[u,.394,walk+1.388],.035,.035,9)
       }
       B(lining,0x434544,0,.009,-d*.437,3.901,.031,d*.852);
       B(lining,0x333639,0,.016,walk*.443,3.479,.036,walk*.748);
       metal(0xb4b3b0,0,.027,-.024,6.122,.053,.224);
       for(let i=-4;i<=4;i++){
          metal(0x363c41,i*.979,-.009,.481,.014,.018,walk*1.39)
       }
       sash(5.887,d);
       // Powder-coated red frames return down both sides at two heights.
       const size=.268;
       for(let side of [-1,1]){
         for(let v of [-d+.137,walk]){
            metal(red,side*half,2.342,v,size,4.684,size,.012);
            metal(crimson,side*half,.088,v,.291,.174,.291);
            metal(0x333038,side*half,.012,v,.382,.044,.384);
            metal(0x87202a,side*half,4.684,v,.257,.011,.255)
         }
         for(let h of [2.815,4.548]){
            metal(red,side*half,h,(walk-d)*.5+.065,size,size,d+walk-.138,.011);
            metal(h<3?crimson:cap,side*half,h+size*.482,(walk-d)*.5+.065,
                  size*.982,.017,d+walk-.123)
         }
         metal(red,side*2.962,2.238,.11,.262,4.456,.218,.008);
         metal(cap,side*2.962,.166,-d*.493,.214,.303,d+.225);
         metal(red,side*2.962,2.821,-d*.493,.181,.222,d+.239)
       }
       for(let h of [2.815,4.548]){
          metal(red,0,h,walk,2*half+.248,.264,.269,.011);
          metal(crimson,0,h-.126,walk,2*half+.177,.02,.263);
          metal(red,0,h,.113,6.131,.227,.228)
       }
       metal(fascia,0,4.301,-d*.497,6.311,.213,d+.387);
       membranePatch(-3.113,3.113,-d,.154,4.412);
       rim(-3.14,.119,3.14,.119,4.467,.142);
       metal(0x262e36,0,2.923,1.072,5.957,.152,1.799);
       metal(0x30353d,0,2.921,walk*.815,6.071,.174,walk*.329);
       for(let i=-3;i<=3;i++)metal(0x454952,i*.956,2.838,walk*.5,.076,.12,walk-.133)
    });
    for(let k of [0,1]){
       const [u,v]=k===0?loc(0,walk+.144):loc(half+.144,(walk-d)*.5+.114);
       if(k===0||!east)label(root,'CHARLES  B.  WANG  CENTER',u,y+2.812,v,4.173,.244,a-k*PI*.5,
                            '#f1eee8',null,'500 88px Arial')
    }
 }
 // Membranes share one world-unit lap direction, including the nonrectangular
 // pieces at each service return and at the curved lecture room.
 function deck(poly,y,col=0xc4c4c6){
   const path=poly.map(([u,v])=>new T.Vector2(u,v));
   const triangles=T.ShapeUtils.triangulateShape(path,[]);
   const buf=f.part(membrane),off=buf.p.length/3;
   for(let [x,z]of poly)f.pt(buf,x,y,z,0,1,0,col,x/9.782,-z/9.782,.958+.042*rand());
   for(let [i,j,k]of triangles){
      let [x,z]=poly[i],[u,v]=poly[j],[p,q]=poly[k];
      if((u-x)*(q-z)>(v-z)*(p-x))buf.i.push(off+i,off+k,off+j);
      else buf.i.push(off+i,off+j,off+k)
   }
 }
 function upstand(P,Q,b,t,width=.267,shade=0x96908e,capped=true){
    const [x,z]=P,[X,Z]=Q,len=hypot(X-x,Z-z),bearing=atan2(Z-z,X-x);
    if(len<.027||t<=b)return;
    veneer((x+X)*.5,(z+Z)*.5,len+.032,width,b,t,shade,bearing);
    if(capped)rim(x,z,X,Z,t+.048,width+.086)
 }
 function parapet(points,b,t,col=0x999391,width=.284,closed=false){
    for(let j=0;j<points.length-(closed?0:1);j++){
       upstand(points[j],points[(j+1)%points.length],b,t,width,col)
    }
 }
 function mass(x,X,z,Z,y,b=-11.844,t=.279,col=0x948f8e){
    veneer((x+X)*.5,(z+Z)*.5,X-x,Z-z,b,y-.014,col);
    membranePatch(x,X,z,Z,y);
    const wall=[[x+.111,z+.111],[X-.111,z+.111],[X-.111,Z-.111],[x+.111,Z-.111]];
    parapet(wall,y-.058,y+t,col,.241,true);
    for(let h of [x+.26,X-.26])B(paint,0x4d5155,h,y+.049,(z+Z)*.5,.065,.143,Z-z-.469);
    for(let k of [z+.26,Z-.26])B(paint,0x4c4f53,(x+X)*.5,y+.049,k,X-x-.47,.146,.065)
 }
 function expansion(x,z,b,t,a=0,w=.03){
   const mid=(b+t)*.5;
   B(lining,0x484342,x,mid,z,w,t-b,.024,a);
   B(lining,0x716e6b,x-w*.46*cos(a),mid,z-w*.46*sin(a),w*.24,t-b,.028,a)
 }
 // A loop of cropped cones supplies smooth radial surface normals. The inner
 // and outer sheets follow one continuous coursing coordinate around the bend.
 function lectureCurve(){
    const cx=33.241,cz=7.787,start=.057,end=PI*.5-.012;
    const outside=16.073,inside=15.758,height=-1.173,deckY=-1.573;
    const ring=(a,y,r)=>[cx+r*cos(a),y,cz+r*sin(a)];
    const point=(a,r)=>[cx+r*cos(a),cz+r*sin(a)];
    function jacket(mat,col,b,t,r,inner=false,tiles=4.8768){
       const buf=f.part(mat);
       for(let i=0;i<=46;i++){
          const a=start+(end-start)*i/46;
          const dark=i===0||i===46?.742:1;
          const sign=inner?-1:1;
          const off=buf.p.length/3;
          for(let y of [b,t]){
            const low=mat===block?.718:1;
            f.pt(buf,...ring(a,y,r),sign*cos(a),0,sign*sin(a),col,-a*outside/tiles,y/tiles,(y===b?low:1)*dark)
          }
          if(i){
             if(inner)buf.i.push(off-2,off,off-1,off-1,off,off+1);
             else buf.i.push(off-2,off-1,off,off-1,off+1,off)
          }
       }
    }
    jacket(block,0x928a88,-11.79,height,outside);
    jacket(lining,0x726f70,deckY-.08,height,inside,true);
    jacket(paint,0x393b40,height-.068,height+.047,outside+.042);
    jacket(paint,0x34363b,height-.014,height+.047,inside-.064,true);
    jacket(paint,0x191a21,height-.103,height-.067,outside+.012);
    for(let i=0;i<46;i++){
       const a=start+(end-start)*i/46,b=start+(end-start)*(i+1)/46;
       const lo=inside-.064,hi=outside+.042,t=height+.047;
       Q(paint,ring(a,t,lo),ring(b,t,lo),ring(b,t,hi),ring(a,t,hi),0x4d5155);
       if(i>0&&i%8===1){
          const [x,z]=point(a,outside+.013);
          expansion(x,z,-9.381,height-.109,a-PI*.5,.03);
          B(paint,0x24282d,...ring(a,t+.005,(lo+hi)*.5),hi-lo+.025,.019,.03,a)
       }
    }
    const poly=[[16.811,6.219],[49.244,6.219]];
    for(let i=0;i<=46;i++)poly.push(point(start+(end-start)*i/46,outside-.19));
    poly.push([31.677,23.598],[31.677,20.889],[16.815,20.889]);
    deck(poly,deckY);
    upstand([33.263,23.693],[34.403,23.633],-11.613,height,.307,0x928a88);
    upstand([49.124,8.824],[49.124,6.141],-11.741,height,.303,0x928a88);
    upstand([42.931,6.318],[49.205,6.318],-3.519,height,.289,0x928a88);
    upstand([16.936,6.198],[16.936,20.841],-11.71,-1.158);
    upstand([33.062,23.859],[33.062,19.815],deckY-.051,height,.225);
    for(let u of [19.59,23.675,27.746])expansion(u,21.139,-8.185,1.915);
    // Two diametrically opposite cast rain outlets and a stepped coping.
    for(let a of [.277,1.066]){
       const [u,v]=point(a,inside-.571);
       post(paint,rubber,u,v,deckY,deckY+.022,.211,16);
       post(paint,iron,u,v,deckY+.022,deckY+.124,.128,12)
    }
 }
 function pyramid(x,z,y,w,h){
    const span=w*.5,tip=[x,y+h,z];
    B(paint,0x2d3137,x,y+.098,z,w+.09,.193,w+.09);
    B(paint,0x161f24,x,y+.197,z,w-.059,.027,w-.059);
    const buf=f.part(lobby);
    for(let j=0;j<4;j++){
       const a=PI*.5*j,X=cos(a),Z=sin(a),r=span-.043;
       const p=[x+r*(X-Z),y+.236,z+r*(X+Z)],q=[x+r*(X+Z),y+.236,z+r*(Z-X)];
       const n=new T.Vector3().subVectors(new T.Vector3(...q),new T.Vector3(...p))
                .cross(new T.Vector3().subVectors(new T.Vector3(...tip),new T.Vector3(...p))).normalize();
       const off=buf.p.length/3;
       const c=tint(0x3e5b68,.79+rand()*.253);
       for(let [point,u,v,d]of [[p,0,0,.716],[q,1,0,.716],[tip,.5,1,1]]){
          f.pt(buf,...point,n.x,n.y,n.z,c,u,v,d)
       }
       buf.i.push(off,off+1,off+2);
       lengthwise(paint,0x20272c,p,q,.079,.122);
       lengthwise(paint,0x2a3135,p,tip,.088,.089);
       lengthwise(paint,0x636d6f,[p[0],p[1]+.042,p[2]],[x,y+h+.038,z],.047,.027);
       if(j===0)lengthwise(paint,iron,[x,y+.227,z],tip,.132,.149);
    }
    B(paint,graphite,x,y+h+.014,z,.166,.103,.162)
 }
 function stripLights(){
    for(let i=0;i<3;i++){
       const x=44.613+i*3.022,w=2.947,d=9.077-i*3.028;
       const z=4.841-d*.5,b=-3.444,t=-1.659;
       veneer(x,z,w,d,b-.053,t-.16,0x968e8c);
       B(paint,0x1e262a,x,t-.131,z,w+.019,.132,d+.027);
       const cells=Math.round(d/1.518);
       for(let j=0;j<cells;j++){
          let v=z-d*.5+d*j/cells,V=v+d/cells;
          const col=tint(0x5c737e,.83+.13*rand());
          const l=x-w*.5,r=x+w*.5;
          Q(lobby,[l,t,V],[x,t+.042,V],[x,t+.042,v],[l,t,v],col,1,[0,0],[.825,.959,.948,.785]);
          Q(lobby,[x,t+.042,V],[r,t,V],[r,t,v],[x,t+.042,v],col,1,[0,0],[.959,.825,.785,.948]);
       }
       for(let k of [-1,0,1])B(paint,0x20232a,x+k*w*.5,t+(!k?.041:0),z,.112,.109,d+.111);
       for(let j=0;j<=cells;j++){
          const u=z+d*(j/cells-.5);
          B(paint,0x252b31,x,t+.031,u,w+.068,.095,.113)
       }
    }
 }
 // Shallow shadow wells, banded rectangular units and fan grilles are kept
 // in the same draw batch as the cappings. Conduits converge on service curbs.
 const contact=[];
 function equipment(x,z,y,w,d,h,a=0){
    const cs=cos(a),sn=sin(a);
    const reach=min(.869,.221+h*.346);
    const dx=abs(w*cs)*.5+abs(d*sn)*.5+reach+.413;
    const dz=abs(d*cs)*.5+abs(w*sn)*.5+reach+.413;
    contact.push({x,z,y,cs,sn,u:w*.5,v:d*.5,dx,dz,reach})
 }
 function weatherSeals(){
    // Static contact at the curb of an air handler. Split only the nearby
    // triangles of the existing sheet, keeping its lap UVs, normal map,
    // mesh and material. No coincident decals are needed for the falloff.
    const b=f.part(membrane),edges=new Map(),tri=b.i;b.i=[];
    function split(i,j){
       if(i>j){const k=i;i=j;j=k}
       const key=i*10000000+j;
       let p=edges.get(key);
       if(p!==undefined)return p;
       p=b.p.length/3;edges.set(key,p);
       for(let k of ['p','c','t','n']){
          const arr=b[k],d=k==='t'?2:3;
          for(let n=0;n<d;n++)arr.push((arr[d*i+n]+arr[d*j+n])*.5)
       }
       return p
    }
    function distance(i,j){
       const dx=b.p[3*i]-b.p[3*j],dz=b.p[3*i+2]-b.p[3*j+2];
       return dx*dx+dz*dz
    }
    function refine(i,j,k,areas){
       const x=b.p[3*i],z=b.p[3*i+2],u=b.p[3*j],v=b.p[3*j+2],p=b.p[3*k],q=b.p[3*k+2];
       const lo=min(x,u,p),hi=max(x,u,p),near=min(z,v,q),far=max(z,v,q);
       const a=distance(i,j),d=distance(j,k),e=distance(k,i);
       if(max(a,d,e)>1.076){
          const clips=areas.filter(w=>lo<w.x+w.dx&&hi>w.x-w.dx&&near<w.z+w.dz&&far>w.z-w.dz);
          if(clips.length){
             let I=i,J=j,K=k;
             if(d>a&&d>=e){I=j;J=k;K=i}
             else if(e>a&&e>d){I=k;J=i;K=j}
             const m=split(I,J);
             refine(I,m,K,clips);refine(m,J,K,clips);
             return
          }
       }
       b.i.push(i,j,k)
    }
    for(let k=0;k<tri.length;k+=3){
       const i=tri[k],j=tri[k+1],p=tri[k+2],h=b.p[i*3+1];
       const areas=contact.filter(w=>abs(h-w.y)<.104);
       if(areas.length)refine(i,j,p,areas);else b.i.push(i,j,p)
    }
    for(let i=0;i<b.p.length;i+=3){
       const x=b.p[i],h=b.p[i+1],z=b.p[i+2];
       let weight=1;
       for(let w of contact){
          if(abs(h-w.y)>.104||abs(x-w.x)>w.dx||abs(z-w.z)>w.dz)continue;
          const u=max(0,abs((x-w.x)*w.cs+(z-w.z)*w.sn)-w.u);
          const v=max(0,abs((z-w.z)*w.cs-(x-w.x)*w.sn)-w.v);
          const a=min(1,sqrt(u*u+v*v)/w.reach);
          weight=min(weight,.501+.499*a*(2-a))
       }
       b.c[i]*=weight;b.c[i+1]*=weight;b.c[i+2]*=weight
    }
 }
 function fan(u,h,r){
   // Only the exposed return and cap are present. Their lower rim sits on
   // the top sheet. The dark centre and upper metal guard have separate relief.
   const count=18,y=h+.034,Y=h+.108;
   const buffer=f.part(paint);
   const head=buffer.p.length/3;
   for(let j=0;j<count;j++){
      const a=TAU*j/count,c=cos(a),s=sin(a);
      const x=u+c*r*1.089,z=s*r*1.089;
      f.pt(buffer,x,y,z,c,0,s,0x6a6d6a,j/count,0,.671);
      f.pt(buffer,x,Y,z,c,0,s,0x999d99,j/count,1,1);
      const p=head+2*j,q=head+2*((j+1)%count);
      buffer.i.push(p,p+1,q+1,p,q+1,q)
   }
   const rim=buffer.p.length/3;
   for(let j=0;j<count;j++){
      const a=TAU*j/count,c=cos(a),s=sin(a);
      f.pt(buffer,u+c*r*1.089,Y,s*r*1.089,0,1,0,0x939797,c,s);
      f.pt(buffer,u+c*r,Y,s*r,0,1,0,0x777b79,c*.919,s*.919);
      const p=rim+2*j,q=rim+2*((j+1)%count);
      buffer.i.push(p,p+1,q+1,p,q+1,q)
   }
   const centre=buffer.p.length/3;
   for(let j=0;j<count;j++){
      const a=TAU*j/count,c=cos(a),s=sin(a);
      f.pt(buffer,u+c*r,Y,s*r,0,1,0,0x333737,c,s,1+.141*cos(a*7));
      if(j>1)buffer.i.push(centre,centre+j,centre+j-1)
   }
   post(paint,0x818682,u,0,Y-.003,Y+.03,r*.236,8);
   const bars=Y+.037;
   for(let i=-3;i<=3;i++){
      const z=r*i*.263,b=sqrt(r*r-z*z);
      Q(paint,[u-b,bars,z+.013],[u+b,bars,z+.013],
             [u+b,bars+.003,z-.013],[u-b,bars+.003,z-.013],0x898e8c)
   }
   for(let s of [-1,1]){
      const x=u+s*r*.339;
      B(paint,0x808683,x,bars-.012,0,.018,.053,1.896*r)
   }
 }
 function handler(x,z,y,w,d,h,a=0,propellers=2){
    equipment(x,z,y,w,d,h,a);
    const factor=.936+.077*sin(x*1.765+z*.359);
    const casework=tint(0x919490,factor),cream=tint(0xb3b4ac,factor);
    place(x,y,z,a,()=>{
       B(paint,0x343638,0,.037,0,w+.128,.07,d+.128);
       B(paint,0x606468,0,.102,0,w-.211,.164,d-.218);
       B(paint,casework,0,(h+.17)*.5,0,w,h-.17,d,0,0,1,.582);
       B(paint,cream,0,h,-.007,w+.079,.059,d+.077);
       B(paint,0x757775,0,.204,0,w+.035,.052,d+.05);
       const col=0x919692;
       for(let side of [-1,1]){
          const u=w*.501*side;
          const vent=.673*(h-.176);
          B(paint,0x333536,u,.221+vent*.522,0,.037,vent,d*.823);
          const n=Math.max(3,Math.round(vent/.112));
          for(let j=0;j<n;j++){
              // Sloped metal louvres have one forward turn and one top lip.
              const v=.221+vent*(j+.392)/n,p=side*d*.412;
              const lo=u+side*.061,mid=u+side*.048,hi=u+side*.014;
              Q(paint,[lo,v-.024,p],[lo,v-.024,-p],[mid,v+.014,-p],[mid,v+.014,p],col);
              Q(paint,[mid,v+.014,p],[mid,v+.014,-p],[hi,v+.027,-p],[hi,v+.027,p],0x9ea29f)
          }
          B(paint,0x757876,u+side*.042,.242+.5*vent,0,.037,vent,.044);
          B(paint,col,u,.96*h,0,.022,.042,d-.081)
       }
        const blocks=w>6.62?5:3;
        for(let j=0;j<blocks;j++){
           const spacing=w/blocks,u=-w*.5+spacing*(j+.5);
           B(paint,0x6c6e6d,u,h*.537,d*.5+.013,spacing-.019,h-.33,.032);
           B(paint,cream,u,h*.537,d*.5+.036,spacing-.052,h-.35,.027,0,0,1,.774);
           B(paint,0x505154,u-spacing*.414,h*.521,d*.5+.066,.022,.096,.035);
           B(paint,0x716f6f,u-spacing*.49,h*.514,-d*.5-.009,.03,h-.258,.028);
           B(paint,0x8f9493,u-spacing*.48,h+.031,0,.026,.018,d+.061);
           if(j===0||j===blocks-1){
             B(paint,0x434849,u,h*.511,-d*.5-.024,spacing*.756,h*.452,.035);
             for(let q=1;q<=5;q++)
                B(paint,0x8e918e,u,h*(.298+.074*q),-d*.5-.053,spacing*.759,.034,.045)
           }else{
             B(paint,0xababa5,u,h*.756,-d*.5-.02,spacing*.721,.076,.024);
             B(paint,0x6a6b68,u,h*.769,-d*.5-.041,spacing*.42,.024,.024)
           }
       }
       if(!propellers)return;
       const r=min(.382*d,w*.365/propellers);
        for(let j=0;j<propellers;j++)fan(w*((j+.5)/propellers-.5),h,r)
    })
 }
 function ductLine(a,b,y,width=.464,height=.324){
    const [x,z]=a,[X,Z]=b;
    const len=hypot(X-x,Z-z);
    if(len<.13)return;
    const dir=atan2(Z-z,X-x);
    equipment((x+X)*.5,(z+Z)*.5,y,len,width,height,dir);
    place((x+X)*.5,y,(z+Z)*.5,dir,()=>{
       B(paint,0x9d9d99,0,.147+height*.5,0,len,height,width,0,0,1,.591);
       B(paint,0xb2b4b2,0,.154+height,0,len,.024,width-.019);
       const steps=Math.max(1,Math.round(len/1.532));
       for(let j=0;j<steps;j++){
          const u=len*((j+.5)/steps-.5);
          B(paint,0x6d7173,u,.15+height*.5,0,.047,height+.049,width+.041);
          if(j%2===0){
            B(paint,0x57585b,u,.079,0,.122,.143,width+.147);
            B(paint,0x2d3135,u,.016,0,.213,.041,width+.254)
          }
       }
    })
 }
 function eastWing(poly){
    const charcoal=0x8f8685,inside=0xada9a6,top=.229;
    // The high, windowless volume and its offset low wings follow the survey.
    // Keep the independently fitted low eave at the north water garden.
    // Heights break abruptly at u=29.2 and u=41.0. The lower north curb
    // continues to the gallery edge, outside the water-side retaining wall.
    mass(29.226,41.004,-34.513,-24.424,3.239,-10.698,.184,inside);
    for(let z of [-34.529,-24.407])for(let j=1;j<4;j++){
       expansion(29.226+11.778*j/4,z,-3.19,3.314)
    }
    for(let x of [29.212,41.018])for(let j=1;j<3;j++){
       expansion(x,-34.512+10.086*j/3,-3.19,3.316,PI*.5)
    }
    veneer(28.229,-30.655,2.084,8.166,-9.828,-.697,0x999493);
    membranePatch(27.134,29.285,-34.784,-26.932,-.664);
    upstand([27.151,-34.727],[27.151,-26.943],-2.747,-.588,.232,inside);
    upstand([27.125,-34.727],[29.397,-34.727],-2.784,-.535,.256,inside);
    upstand([29.32,-34.715],[41.137,-34.715],-2.786,-2.468,.297,inside);
    // Slightly offset eaves permit light to slip under the flashing.
    const high=[[15.764,6.361],[15.756,-7.359],[27.135,-7.359],
                [27.141,-24.494],[42.948,-24.494],[42.948,6.364]];
    deck(high,top);
    parapet(high,-6.003,top+.159,0x989290,.276,true);
    for(let q of [-3.381,1.713]){
       B(paint,0x373d40,16.472,top+.023,q,.412,.034,.411);
       post(paint,iron,16.472,q,top+.041,top+.161,.087,12)
    }
    parapet([[15.964,-10.635],[15.967,-7.406],[27.046,-7.396]],-8.95,-.602,inside,.297);
    membranePatch(15.945,27.014,-10.751,-7.338,-.645);
    for(let a of [0,1,2,3])for(let j of [0,1])pyramid(24.209+a*3.291,-3.347+j*3.314,top,3.164,1.58);
    lectureCurve();
    // The fifth vertical light wall turns through ninety degrees at the east curve.
    place(52.887,0,6.736,-PI*.5,()=>{
        veneer(0,-1.893,3.596,3.786,-11.72,4.052,0x96908e);
        cover(-1.796,1.796,-3.785,-.007,4.058);
        screen(0,.231,-6.331,3.415,2.919,1,10,true);
        for(let side of [-1,1]){
           post(paint,0x362e34,side*.86,-1.726,4.058,4.126,.113,12);
           expansion(1.527*side,.007,-8.438,3.962)
        }
    });
    const low=-3.442;
    const lowOuter=[[42.593,6.244],[49.193,6.244],[49.197,5.096],[52.73,5.096],
       ...poly.slice(35,42),[61.431,-20.31],...poly.slice(45,53),
       [42.156,-39.547],[42.144,-34.362],[40.978,-34.408],[40.987,-24.398]];
    deck(lowOuter,low);
    parapet(lowOuter,-12.109,low+.27,charcoal,.324,true);
    for(let z of [-33.012,-29.587,-26.069,-7.127,-3.86]){
       expansion(58.537,z,-10.011,low+.196,PI*.5)
    }
    // The backs of these units hide the service penetrations in the low eave.
    // Three long enclosures occupy staggered strips in the 2024 returns.
    handler(45.085,-13.631,low,8.252,2.394,1.644,PI*.5,3);
    handler(49.527,-15.121,low,8.202,2.543,1.473,PI*.5,3);
    handler(53.552,-22.412,low,8.785,2.759,1.592,PI*.5,3);
    handler(56.426,-20.069,low,2.662,1.659,2.229,PI*.5,1);
    ductLine([45.872,-16.131],[49.592,-16.131],low,.918,.76);
    ductLine([49.618,-13.841],[51.914,-13.841],low,.753,.662);
    ductLine([50.802,-22.103],[53.112,-22.103],low,.751,.858);
    ductLine([50.994,-22.336],[50.994,-19.521],low,.209,.097);
    ductLine([47.209,-24.861],[47.206,-23.887],low,.626,.547);
    // Close the rainscreen at both vertical breaks behind the equipment.
    upstand([43.659,-24.516],[43.659,-10.667],-3.515,-.583,.218,0x928c88);
    upstand([42.904,-10.698],[43.698,-10.698],-3.523,-.596,.213,0x928c88);
    upstand([42.915,-24.527],[43.69,-24.527],-3.521,-.596,.211,0x928c88);
    membranePatch(42.975,43.699,-24.585,-10.649,-.592);
    for(let x of [32.176,37.032])handler(x,11.533,-1.573,7.674,3.343,1.513,-PI*.5,3);
    ductLine([31.927,15.223],[31.927,17.594],-1.572,.853,.694);
    ductLine([37.018,15.124],[37.018,17.586],-1.572,.867,.675);
    ductLine([37.018,17.223],[31.921,17.218],-1.572,.781,.642);
    handler(16.002,-18.945,-.6285,2.431,1.663,1.249,PI*.5,1);
    handler(25.582,-18.691,-.6285,1.641,1.294,.819,0,1);
    ductLine([16.297,-17.916],[16.287,-16.491],-.6285,.376,.267);
    ductLine([16.281,-16.578],[26.631,-16.578],-.6285,.174,.096);
    stripLights();
    // The stair returns behind the brightly painted open portico.
    mass(61.343,65.113,-20.201,-12.594,low+.003,-8.912,.239,charcoal);
    portal(66.269,-9.025,-16.358,-PI*.5,1.23,3.177,true)
 }
 function westEntrance(poly){
    const t=2.354;
    const wing=[poly[2],poly[3],poly[4],poly[5],[-65.315,26.623],[-57.133,26.621],
                [-57.133,17.146],[-61.62,17.147]];
    deck(wing,t);
    parapet(wing,-11.764,t+.177,0x968f8d,.295,true);
    mass(-65.232,-57.234,26.483,29.213,t+.013,-10.644,.152,0x999290);
    portal(-61.211,-3.636,31.61,0,2.442,2.42);
 }
 function westWing(poly){
    const col=0x908a88;
    // Tall wash-paper facade with an open void behind it. The steel
    // outriggers are independent members, rather than a solid roof slab.
    const zf=1.418,width=18.93,tip=-74.69;
    place(tip,0,zf,PI*.5,()=>{
       screen(0,.026,-3.388,6.247,width,7,9);
       for(let i=0;i<8;i++){
          const u=width*(i/7-.5);
          B(paint,0x292d34,u,6.234,-2.718,.133,.198,5.637);
          B(paint,0x4f5358,u,6.344,-2.718,.182,.039,5.663);
          B(paint,0x25292e,u,6.126,-2.718,.18,.047,5.661);
          B(paint,0x272d36,u,.954,-.159,.136,10.482,.159);
          B(paint,0x525963,u,1.311,-.261,.195,9.993,.047);
          lengthwise(paint,0x393f46,[u,6.098,-.218],[u,5.014,-1.67],.074,.087);
          lengthwise(paint,0x363d44,[u,6.104,-5.193],[u,5.017,-3.69],.076,.081);
          B(paint,0x393d41,u,5.018,-2.675,.113,.099,2.163);
          B(paint,iron,u,6.212,-5.413,.289,.39,.178);
          B(paint,iron,u,5.853,-.092,.279,.327,.156)
       }
       B(paint,graphite,0,6.149,-.165,width+.301,.207,.238);
       B(paint,0x515964,0,6.291,-.108,width+.33,.082,.288);
       B(paint,graphite,0,-3.569,-.253,width+.352,.286,.376);
       veneer(0,-.198,width+.167,.35,-11.823,-3.517,0x8e8c8b);
       for(let v of [-1.584,-4.057])B(paint,0x373d42,0,5.115,v,width+.218,.162,.083);
       for(let s of [-1,1]){
          const u=s*width*.5;
          B(paint,0x25292f,u,-.339,-2.796,.145,.205,5.541);
          for(let i of [0,1])lengthwise(paint,0x293037,[u,6.163,i?-5.37:-.169],
            [u,2.474,i?-.196:-5.315],.062,.069);
          B(paint,0x282d34,u,2.447,-2.741,.137,.186,5.541)
       }
    });
    const spine=[[-69.351,-7.956],[-70.462,-7.956],[-70.471,-10.44],
                 [-57.374,-10.44],[-57.374,17.317],[-67.864,17.317],
                 [-67.864,13.905],[-70.76,13.905],[-70.76,10.978],[-69.351,10.978]];
    deck(spine,6.039);
    parapet(spine,-11.761,6.326,col,.313,true);
    upstand([-69.211,-8.103],[-69.211,11.002],-10.768,6.138,.224,col,false);
    for(let k of [-7.919,10.927]){
       upstand([-70.666,k],[-69.363,k],-10.703,6.117,.25,col,false);
       for(let h of [2.449,5.731])B(paint,0x565a5d,-69.533,h,k,.234,.341,.411)
    }
    // Raised service curbs and mechanical wells. The top returns stop
    // at the sloping gallery lights along the east edge.
    mass(-65.996,-57.361,14.851,17.243,8.776,6.008,.156,0x928b88);
    mass(-61.611,-57.402,17.134,20.336,8.776,2.278,.156,0x928b88);
    mass(-57.766,-56.927,-10.236,15.029,8.248,5.985,.158,0x938e8c);
    handler(-61.334,-5.463,6.039,6.512,2.173,1.692,0,3);
    ductLine([-64.917,-5.575],[-64.917,4.613],6.039,.832,.411);
    ductLine([-65.087,4.438],[-58.016,4.438],6.039,.546,.29);
    for(let z of [-.344,6.327,10.393,13.437]){
       handler(-58.592,z,6.039,1.187,1.998,1.719,.001,1)
    }
    // The auditorium end screen is opaque in its entire stepped length.
    // Its inside face is retained as supplied by the public-gallery model.
    const front=20.526,rear=-10.623;
    upstand([-57.647,front],[-45.009,front],-10.376,8.362,.251,col);
    upstand([-57.522,rear],[-40.75,rear],-10.214,7.415,.275,col);
    upstand([-40.751,rear],[-37.134,rear],.322,7.415,.275,col);
    upstand([-57.458,20.831],[-57.001,20.831],2.342,7.003,.155,col);
    upstand([-40.814,-23.121],[-40.814,-10.543],.339,1.431,.257,col);
    upstand([-57.432,rear],[-54.591,rear],7.394,8.382,.279,col);
    membranePatch(-57.536,-45.048,20.095,20.587,8.312);
    membranePatch(-57.411,-37.117,-10.623,-10.137,7.317);
    for(let x of [-57.525,-45.049]){
       upstand([x,19.823],[x,20.532],2.119,8.346,.253,col)
    }
    for(let x of [-57.387,-37.158]){
       upstand([x,-10.612],[x,-9.851],x< -40?-.714:.41,7.336,.257,col)
    }
    for(let i=1;i<=3;i++)expansion(-57.647+i*3.161,front+.14,2.377,8.297);
    for(let i=1;i<=6;i++)expansion(-57.564+i*2.873,rear-.153,.414,7.276);
    // Return over the intermediate wing, following the inside light-well cuts.
    upstand([-46.337,20.136],[-38.154,20.136],-.021,5.417,.301,col);
    upstand([-46.124,9.916],[-46.122,20.091],2.379,5.286,.232,col);
    upstand([-38.211,-10.06],[-38.211,19.786],2.171,5.251,.214,col);
    upstand([-46.144,-10.056],[-46.144,9.794],4.912,5.329,.223,col);
    // Close only the plenum over the cross passage, preserving the room below.
    upstand([-46.278,9.561],[-38.213,9.561],2.289,5.229,.285,col);
    upstand([-46.273,-9.485],[-38.207,-9.485],2.391,5.219,.232,col);
    upstand([-38.224,-10.109],[-19.113,-10.109],.316,2.439,.233,col);
    for(let x of [-35.044,-31.836,-28.582,-25.513,-22.431]){
       expansion(x,-10.236,.363,2.399)
    }
    membranePatch(-46.167,-38.266,9.512,20.109,5.256);
    for(let x of [-46.164,-38.263])rim(x,9.493,x,20.141,5.359,.232);
    handler(-42.263,-1.786,5.296,2.617,1.949,1.182,PI*.5,2);
    ductLine([-42.407,.145],[-42.407,5.721],5.296,.518,.256);
    // Roof and retaining wall return around the north service garden.
    const service=[[-67.645,-10.352],[-67.677,-17.107],[-55.567,-17.116],
        [-55.54,-29.707],[-46.493,-29.807],[-46.286,-39.224],
       [-34.305,-39.224],[-34.305,-23.173],[-40.652,-23.17],
       [-40.652,-10.346]];
    const low=-.666;
    deck(service,low);
    parapet(service,-11.616,low+.191,0x978f8b,.274,true);
    const steps=[...poly.slice(68,72),[-46.445,-39.205]];
    parapet(steps,-11.59,-.997,0xada6a3,.284);
    // Rear retaining screen descends to the garden instead of spanning a void.
    parapet([[-34.148,-42.692],[-34.185,-39.268],[-46.117,-39.268]],
            -8.763,-1.624,0x928c8b,.284);
    deck([[-46.226,-42.774],[-34.189,-42.934],[-34.232,-39.261],[-46.283,-39.261]],-1.997);
    mass(-39.384,-33.992,-31.328,-10.814,2.909,.351,.184,col);
    mass(-39.431,-30.329,-31.228,-23.171,1.151,-7.927,.17,col);
    mass(-33.935,-30.362,-23.183,-11.717,1.13,.345,.184,col);
    // Western banks share the lower (-0.67 m) roof with the loading bay.
    for(let x of [-49.713,-43.717]){
       handler(x,-17.359,low,8.811,3.643,1.911,PI*.5,3);
       ductLine([x,-23.171],[x,-21.341],low,1.042,1.059)
    }
    ductLine([-53.635,-22.531],[-44.567,-22.531],low,1.195,1.11);
    ductLine([-53.583,-25.996],[-53.583,-22.252],low,1.098,1.282);
    ductLine([-54.779,-19.151],[-51.442,-22.773],low,1.148,.904);
    ductLine([-48.212,-25.755],[-48.212,-22.716],low,.643,.723);
    handler(-54.499,-18.663,low,4.36,1.102,1.018,PI*.5,1);
    handler(-55.968,-14.396,low,4.669,1.596,1.013,PI*.5,1);
    mass(-57.497,-55.552,-29.614,-17.021,-2.094,-10.743,.197,col);
    for(let v of [-27.991,-24.743,-21.493,-18.246])expansion(-57.516,v,-5.416,-1.954,PI*.5)
    for(let z of [-35.175,-32.004])handler(-43.066,z,low,2.758,1.518,1.47,0,1);
    // Stepped southern terrace with a full-depth screen behind the light wall.
    veneer(-31.181,15.215,24.197,10.149,-10.294,2.334,0x979190);
    cover(-38.197,-19.057,10.011,20.299,2.367);
    mass(-57.586,-45.046,20.467,26.492,2.339,-11.896,.205,col);
    veneer(-17.504,15.262,3.397,10.281,-10.288,2.277,0x95908e);
    cover(-19.235,-15.749,10.044,20.386,2.34);
    for(let x of [-32.269,-30.511,-28.642]){
       handler(x,16.331,2.367,1.518,1.325,.712,0,1);
       ductLine([x,16.834],[x,17.986],2.367,.38,.382)
    }
    handler(-30.716,10.941,2.367,2.046,1.271,.806,0,1);
    ductLine([-38.646,17.966],[-19.311,17.967],2.367,.573,.415);
    handler(-18.169,18.762,2.346,1.274,1.64,1.026,0,1);
    upstand([-17.156,10.087],[-17.161,20.147],2.036,2.643,.216,col);
    for(let x of [-53.045,-48.93])expansion(x,26.788,-6.295,2.163)
 }
 function wings(poly){
    westEntrance(poly);
    westWing(poly);
    eastWing(poly)
 }
 // The way around the north garden encloses a bank of grass on the east
 // and a separate paved service walk along the west retaining wall.
 // Both are outside the public path and the existing reflecting pool.
 function northMargins(){
    const bank=mt('grass over sloped east bank',{roughness:.932});
    const texture=canvas(384,384,(ctx,w,h)=>{
       const im=ctx.createImageData(w,h),rgb=im.data;
       const dust=new Float32Array(w*h);
       for(let n of [2,4,8,16,32,64]){
          const tex=Array.from({length:n*n},()=>rand()-.5),step=w/n;
          for(let j=0;j<h;j++){
             const z=j/step|0,Z=(z+1)%n,v=j/step-z;
             for(let i=0;i<w;i++){
               const x=i/step|0,X=(x+1)%n,u=i/step-x;
               dust[j*w+i]+=(1-v)*((1-u)*tex[z*n+x]+u*tex[z*n+X])+
                            v*((1-u)*tex[Z*n+x]+u*tex[Z*n+X])
             }
          }
       }
       let q=0;
       for(let j=0;j<h;j++)for(let i=0;i<w;i++){
          const t=dust[j*w+i]*.63;
          const d=(rand()+rand()+rand()+rand()-2)*17;
          rgb[q++]=135+13*t+d;
          rgb[q++]=148+15*t+d*1.19;
          rgb[q++]=79+12*t+d*.73;
          rgb[q++]=255
       }
       ctx.putImageData(im,0,0);
       for(let j=0;j<22140;j++){
          const u=rand()*w,v=rand()*h;
          ctx.strokeStyle=j%2?'rgba(63,72,40,.42)':'rgba(219,197,137,.38)';
          ctx.beginPath();
          ctx.moveTo(u,v);ctx.lineTo(u+.877*(rand()-.5),v+rand()*2.914);ctx.stroke()
       }
    });
    texture.name='Wang • lawn fibres';
    bank.map=texture;
    // Lower only the earlier flat survey proxies, leaving both public
    // walkways and the pool coverage unchanged. Correspondence by level
    // and x/z extent avoids dependence on batch vertex ordering.
    for(let [src,y] of [[roof,-6.899],[exterior,-7.028],[exterior,-7.378]]){
       for(let k=0;k<src.v.length;k+=3){
          const x=src.v[k],z=src.v[k+2];
          if(abs(src.v[k+1]-y)>.0003)continue;
          if(src===roof){
             if(x>27.931&&z< -39.012)src.v[k+1]=y-(x>48?4.27:2.326)
          }else if((abs(x-27.94)<.001||abs(x-42.21)<.001)&&
                   (abs(z+55.267)<.001||abs(z+34.671)<.001))src.v[k+1]=y-2.284
       }
    }
    // Single-return intermediate medians. The long section drops toward
    // the east and meets a shallow drain above the low service building.
    const table=[
      [-63.04,-6.841,-7.163,-7.592,-7.814,-7.977],
      [-59,-6.814,-7.328,-7.587,-7.728,-8.005],
      [-56,-6.946,-7.426,-7.731,-7.894,-8.154],
      [-53,-7.009,-7.517,-7.823,-8.088,-8.264],
      [-50,-7.083,-7.683,-7.986,-8.227,-8.463],
      [-47,-7.131,-7.863,-8.106,-8.352,-8.716],
      [-44,-7.318,-8.096,-8.229,-8.426,-8.842],
      [-41,-7.985,-8.397,-8.314,-8.344,-8.409],
      [-38,-8.226,-8.541,-8.313,-8.251,-8.371],
      [-34.508,-8.334,-8.425,-8.327,-8.26,-8.334]
    ];
    const lo=28.067;
    function height(x,z){
       function value(k){
         const p=min(3.999,max(0,(x-28)/6));
         const j=p|0;
         return table[k][j+1]+(table[k][j+2]-table[k][j+1])*(p-j)
       }
       let j=0;
       while(j+2<table.length&&table[j+1][0]<z)j++;
       const d=min(1,max(0,(z-table[j][0])/(table[j+1][0]-table[j][0])));
       return value(j)*(1-d)+value(j+1)*d
    }
    const buf=f.part(bank);
    function patch(v,V,u=lo,U=51.974,right=U,lower=u){
       const n=Math.ceil(max(right-lower,U-u)/1.122),m=Math.ceil((V-v)/.865);
       const off=buf.p.length/3;
       for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
          const z=v+(V-v)*j/m;
          const l=u+(lower-u)*j/m,r=U+(right-U)*j/m;
          const x=l+(r-l)*i/n;
          const y=height(x,z);
          const normal=new T.Vector3(height(x-.5,z)-height(x+.5,z),1,height(x,z-.5)-height(x,z+.5)).normalize();
          const d=min(x-lo,51.974-x,z+63.971,-34.511-z);
          const light=.71+.233*min(1,max(0,d*.66))+.081*cos(x*1.37+z*.76);
          f.pt(buf,x,y,z,...normal.toArray(),0xe7e2cc,x/5.268,-z/5.268,light);
          const id=off+j*(n+1)+i;
          if(i&&j)buf.i.push(id-n-2,id-1,id,id-n-2,id,id-n-1)
       }
    }
    patch(-66.562,-63.786,24.227,25.043,46.591,24.226);
    patch(-63.786,-57.203,24.226,46.591,52.017,24.227);
    patch(-57.203,-52.109,24.227,52.017,52.117,24.227);
    patch(-52.109,-43.337,lo,52.117,52.117);
    patch(-43.337,-39.314,lo,48.378);
    patch(-39.314,-34.508,lo,42.261);
    // North-west edge of the open bank meets the raised end of the trellis.
    // This strip screens the old continuous dark backing at the cliff toe.
    for(let j=0;j<7;j++){
       const z=-62.963+j*1.464;
       B(lining,0x958f88,22.227,-6.979,z+.725,3.923,.384,1.45);
       B(lining,0x989087,23.999,-6.776,z+.725,.181,.128,1.46)
    }
    upstand([24.169,-63.003],[24.169,-52.067],-9.057,-6.619,.211,0x918a85);
    // Follow the falling grade down the building's rainwater channel.
    for(let i=0;i<5;i++){
       const a=-39.25+i*.927,b=a+.912,u=42.011;
       lengthwise(paint,0x3b4042,[u,height(u,a)+.012,a],[u,height(u,b)+.012,b],.164,.057)
    }
    // Cast-concrete border and a recessed drain separate grass from water.
    upstand([28.091,-52.109],[28.091,-34.511],-10.461,-6.651,.258,0x8e8983);
    upstand([24.249,-52.107],[28.109,-52.107],-9.617,-6.653,.294,0x9f9991);
    for(let i=0;i<15;i++){
       const z=-52.025+i*1.149;
       let y=-6.927;
       B(lining,0xaaa298,28.37,y-.132,z+.541,.428,.261,1.156);
       B(paint,0x3f4247,28.332,y+.011,z+.541,.061,.018,1.123)
    }
    // Western service strip is a raised stone pavement at the gallery datum.
    const y=-5.325;
    const stone=0xaca69d;
    const sample=book.find(line=>line.material.name.endsWith('gateway paving'));
    const paving=sample?sample.material.clone():lining;
    if(paving!==lining)paving.name='Wang • service terrace pavers';
    // The upper pavement has a continuous joint grid. In a narrow strip
    // near the pool, a second plateau occurs at y=-6.92, 1.59 m below it.
    const bankX=-23.736,far=-21.098,north=-40.737,south=-28.352,lower=-6.901;
    function terrace(x,X,z,Z,h){
        const w=1.282,d=1.148;
        B(lining,0x69645f,(x+X)*.5,h-.199,(z+Z)*.5,X-x,.357,Z-z);
        const start=bankX+w*Math.floor((x-bankX)/w);
        const edge=north+d*Math.floor((z-north)/d);
        const shade=(u,v)=>{
          const againstWall=min(abs(v+23.361),abs(u+30.353),abs(u+34.164));
          return .691+.261*min(1,againstWall*1.657)
        };
        for(let i=start;i<X;i+=w)for(let j=edge;j<Z;j+=d){
           const a=max(i,x)+.008,b=min(i+w,X)-.008,c=max(j,z)+.008,e=min(j+d,Z)-.008;
           if(a+.009>=b||c+.009>=e)continue;
           const col=tint(stone,.86+.121*sin(i*14.368+j*32.433));
           Q(paving,[a,h,e],[b,h,e],[b,h,c],[a,h,c],col,1.091,[a/1.091,-e/1.091],
                 [shade(a,e),shade(b,e),shade(b,c),shade(a,c)])
        }
    }
    terrace(-33.998,bankX,-45.937,-31.32,y);
    terrace(-30.429,bankX,-31.32,-22.97,y);
    terrace(-27.946,bankX,-48.935,-45.937,y);
    terrace(bankX,far,-48.935,north,y);
    terrace(bankX,far,south,-22.972,y);
    terrace(bankX,far,north+2.544,south-1.54,lower);
    // Return the paving into the corner next to the original gallery walk.
    terrace(far,-18.491,-26.107,-22.982,y);
    veneer(-19.788,-24.551,2.642,3.124,-8.038,y-.247,0x938b85);
    const middle=(bankX+far)*.5,span=far-bankX;
    for(let [v,width,count] of [[north,.318,8],[south,-.22,7]]){
       for(let j=0;j<count;j++){
          const h=y-(j+1)*(y-lower)/count,z=v+width*(j+.5);
          B(lining,0x938b86,middle,h-.19,z,span,.362,abs(width)+.01);
          B(paving,stone,middle,h-.016,z,span,.031,abs(width)-.011);
          B(paint,0x696561,middle,h-.003,z+width*.387,span-.189,.011,.019)
       }
    }
    upstand([bankX,north],[bankX,south],-7.556,y+.184,.184,0x958f88);
    upstand([far-.079,north],[far-.079,south],-7.448,lower+.193,.163,0x958f88);
    for(let [a,b]of [[-44.173,north],[south,-23.164]]){
       upstand([-21.183,a],[-21.183,b],-8.207,y+.134,.277,stone)
    }
    for(let i=0;i<=8;i++){
       const v=north+.194+(south-north-.378)*i/8;
       post(paint,0x56534e,bankX,v,y+.203,y+.87,.021,8);
       post(paint,0x7c7976,bankX,v,y+.208,y+.248,.067,8)
    }
    R(paint,0x898889,[bankX,y+.868,north+.172],[bankX,y+.868,south-.163],.028,.028,10);
    for(let z of [-28.61,-26.472,-24.338])expansion(-30.314,z,y,.971,PI*.5);
    for(let u of [-32.963,-30.965])expansion(u,-31.246,y,1.023);
    for(let v of [-37.894,-35.231,-32.556]){
       expansion(-34.151,v,y,-.437,PI*.5)
    }
    // Finish the tiny return behind the stepped retaining wall.
    B(lining,0x989389,-30.947,y-.215,-46.247,6.051,.318,.689);
    upstand([-30.513,-23.284],[-18.932,-23.284],-8.023,.961,.269,0x928b8a);
    upstand([-18.874,-23.281],[-18.874,-22.782],-7.227,.941,.217,0x928b8a);
    for(let x of [-27.819,-24.978,-22.138]){
       expansion(x,-23.432,y+.079,.892);
       B(lining,0x635d5b,x,y+.124,-23.487,2.81,.238,.123)
    }
    B(paint,0x495055,-24.533,.736,-23.439,11.117,.061,.091);
    B(paint,0x45494a,-24.533,.612,-23.439,11.109,.039,.085);
    for(let j=0;j<13;j++){
       const v=-43.945+j*1.611;
       if(v+1.612>north&&v<south)continue;
       B(lining,0x989183,-21.379,y+.018,v+.768,.091,.123,1.612);
       B(paint,0x504f4e,-21.678,y+.006,v+.768,.182,.01,1.592);
       B(paint,0x696a6a,-21.649,y+.015,v+.768,.031,.019,1.564)
    }
 }
 function portico(){
   // Local contact shade on the *outside* batches only. These sheets also
   // carry the garden trellis and north paving, which remain unchanged.
   const ramp=(x,a,b)=>min(1,max(0,(x-a)/(b-a)));
   function tone(sf,i,r,g=r,b=r){
      sf.c[i]*=r;sf.c[i+1]*=g;sf.c[i+2]*=b
   }
   for(let line of book){
      const g=line.sf;
      if(line.name==='carmine trellis'){
         for(let i=0;i<g.v.length;i+=3){
            const u=abs(g.v[i]),h=g.v[i+1]-F,v=g.v[i+2];
            if(v<17.461||v>28.031||u>8.21)continue;
            const depth=.673+.327*ramp(v,17.615,25.688);
            const foot=.631+.369*ramp(h,.035,.639);
            // Cool grazing return at the neck of a coated post.
            const light=depth*foot;
            tone(g,i,light,.789*light,1.134*light)
         }
      }else if(line.name==='gateway paving'){
         for(let i=0;i<g.v.length;i+=3){
            const u=abs(g.v[i]),h=g.v[i+1]-F,v=g.v[i+2];
            if(v<17.66||v>27.974||u>1.635||abs(h)>.021)continue;
            const under=.351+.551*ramp(v,17.645,27.847);
            tone(g,i,under*.954,under,under*1.011)
         }
      }else if(g===exterior){
         for(let i=0;i<g.v.length;i+=3){
            const x=abs(g.v[i]),h=g.v[i+1],z=abs(g.v[i+2]);
            if(h<1.799||h>5.612||x>5.462||z>5.84)continue;
            const front=abs(x-5.33)<.001&&(abs(z-5.563)<.001||abs(z-5.817)<.001);
            const side=abs(z-5.695)<.001&&(abs(x-5.155)<.001||abs(x-5.405)<.001);
            if(front||side){
               const light=h<3?.628:.762;
               tone(g,i,light,light*.983,light*1.023)
            }
         }
      }
   }
   for(let sign of [-1,1]){
      const x=1.681*sign;
      B(paint,0x272529,x,F+1.667,door+.066,.097,3.312,.19);
      B(paint,0x3b3636,x-sign*.034,F+1.667,door+.164,.015,3.304,.044);
      B(paint,0x211d21,sign*1.826,F+1.696,door+.094,.171,3.383,.142)
   }
   B(paint,0x222226,0,F+3.31,door+.064,3.529,.091,.193);
   B(paint,0x514746,0,F+3.269,door+.156,3.548,.021,.042);
   // The small bevel catches sunlight at the top edges of the red girders.
   for(let [half,y]of [[7.939,F+2.913],[4.821,F+4.405]]){
      B(paint,0xbc272b,0,y,27.949,half*2,.021,.014);
      if(y>F+4)B(paint,0x842024,0,y-.302,27.949,half*2,.014,.014)
   }
 }
 function gateGarden(){
    // Short planting bands sit on either side of the measured paving. The
    // existing stalks and beds stay in place. Bent two-sided branchlets
    // have fixed orientations in the world, including in GLB exports.
    let garden=27311985;
    const seed=()=>((garden=(Math.imul(1664525,garden)+1013904223)>>>0)/4294967296);
   const sprigs=canvas(768,768,(ctx,W,H)=>{
      const w=W/2;
      ctx.lineCap='round';
      function colour(level){
        const n=Math.round(min(255,max(0,level)));
        return 'rgb('+n+','+n+','+n+')'
      }
      function line(x,y,X,Y,thick,tone){
         ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
         ctx.lineWidth=thick;ctx.strokeStyle=colour(tone);ctx.stroke()
      }
      function blade(x,y,a,l,r,light){
         ctx.save();ctx.translate(x,y);ctx.rotate(a);
         ctx.beginPath();ctx.moveTo(0,0);
         ctx.bezierCurveTo(.35*l,-1.111*r,l*.711,-r,l,0);
         ctx.bezierCurveTo(l*.83,r*.82,l*.29,1.172*r,0,0);
         const g=ctx.createLinearGradient(0,-r,0,r);
         g.addColorStop(0,colour(light*.756));g.addColorStop(.48,colour(light*.922));
         g.addColorStop(.56,colour(light*1.099));g.addColorStop(1,colour(light));
         ctx.fillStyle=g;ctx.fill();
         if(r>3)line(0,0,l*.84,0,.866,light*1.123);
         ctx.restore()
      }
      // Four independent arrangements of broad, pointed, narrow and seed leaves.
      for(let n=0;n<4;n++){
         ctx.save();ctx.translate((n&1)*w,H-(n>>1)*w);
         ctx.scale(1,-1);ctx.beginPath();ctx.rect(4,4,w-8,w-8);ctx.clip();
         if(n<3){
            const length=n===2?63:45,amount=n===1?16:14;
            const at=t=>[w*.5+12*sin(t*5.39+n)+t*9*t,5+322*t];
            for(let j=0;j<amount;j++){
               const start=j/amount,end=(j+1)/amount,p=at(start),q=at(end);
               line(...p,...q,5.27-3.977*start,128+67*start)
            }
            for(let side of [-1,1])for(let k=1;k<=7;k++){
               const t=k*.115+(side>0?.058:0);
               const [x,y]=at(t);
               const dx=side*(.83+.21*seed())*(148-109*t),dy=(.713+seed()*.39)*(78-43*t);
               const points=6+Math.floor(4*seed());
               for(let j=0;j<points;j++){
                  const a=j/points,b=(j+1)/points;
                  const u=x+dx*a,v=y+dy*(1.21*a-.21*a*a);
                  line(u,v,x+dx*b,y+dy*(1.21*b-.21*b*b),2.894-1.908*a,144+59*seed());
                  const direction=side>0?.491:PI-.491;
                  const angle=direction+side*(j%2?1:-1)*(.347+.734*seed());
                  const l=length*(.461+.69*seed())*(1-.413*t*t);
                  const thick=l*(n===2?.091:n===1?.221:.292);
                  blade(u,v,angle,l,thick,181+71*seed());
               }
               blade(x+dx,y+dy,side>0?.7:2.1,length*.681,length*.142,243)
            }
            blade(...at(1),1.43,41,8.47,245)
         }else{
            for(let i=0;i<13;i++){
               const d=seed()*2-1,x=w*(.5+.074*d),dx=d*134,h=203+seed()*123;
               const P=t=>[x+dx*t*t,h*t+3];
               for(let j=0;j<10;j++)line(...P(j*.1),...P(j*.1+.1),2.21-.098*j,139+58*seed());
               const angle=atan2(h,dx*1.817);
               const [X,Y]=P(1);
               for(let j=0;j<14;j++){
                 const d=(j%2?1:-1),angleB=angle+d*(.125+seed()*.399),m=j*3.192;
                 blade(X+m*cos(angle),Y+m*sin(angle),angleB,16+seed()*14,1.16+seed()*2.813,211+48*seed())
               }
            }
         }
         ctx.restore()
      }
   },false);
   sprigs.name='Wang • gate plant atlas';
   const leaves=mt('gate branchlets',{map:sprigs,alphaTest:.38,roughness:.813,
                                    side:T.DoubleSide,metalness:0});
   const reed=mt('gate grasses',{roughness:.76,side:T.DoubleSide});
   const mat=f.part(leaves);
   function limb(p,q,r,col,xz,width,kind,low,mid,high){
      const wing=(u,v,t)=>[u[0]+xz[0]*v,u[1]+t,u[2]+xz[1]*v];
      // Separate crease on each card, tapered toward the new growth.
      const s=width*.5,t=s*(.828+.157*seed()),m=s*(1.047+.092*seed());
      const a=wing(p,-s,.016),b=wing(p,s,-.016),c=wing(q,m,.035),
            d=wing(q,-m,-.035),e=wing(r,t,-.019),h=wing(r,-t,.019);
      const U=(kind&1)*.5,V=(kind>>1)*.5;
      Q(leaves,a,b,c,d,col,1,[0,0],[low,low,mid,mid]);
      Q(leaves,d,c,e,h,col,1,[0,0],[mid,mid,high,high]);
      mat.t.splice(-16,16,U,V,U+.5,V,U+.5,V+.249,U,V+.249,
                           U,V+.249,U+.5,V+.249,U+.5,V+.5,U,V+.5);
   }
   const cs=cos(.157),sn=sin(.157);
   const ground=(u,v)=>(D.groundAt||D.g)(277+u*cs-v*sn,-93+u*sn+v*cs);
   function border(x,z,w,d){
      const n=35;
      function at(a,s){
         const u=x+w*s*cos(a)*(1+.053*sin(5*a)),v=z+d*s*sin(a)*(1+.131*cos(4*a));
         return [u,ground(u,v)+(1-s)*.165+.033,v]
      }
      for(let i=0;i<n;i++){
         const a=TAU*i/n,b=TAU*(i+1)/n;
         for(let j=1;j<=3;j++){
            const s=.006+(j-1)*.331,t=s+.331;
            Q(lining,at(a,s),at(b,s),at(b,t),at(a,t),tint(0x483a32,.746+.248*seed()),1,[0,0],[.637,.698,.898,.918])
         }
      }
   }
   const palettes=[0x597b39,0x863e47,0x849348,0x476d34,0x996d3b,0x683848];
   function bush(x,z,H,w,variant,slender=false){
      const y=ground(x,z)-.072;
      const count=Math.ceil(22+H*6.427+w*17.821);
      const tone=palettes[variant],base=0x544438;
      const colour=(gain)=>tint(tone,gain);
      const n=7;
      for(let i=0;i<n;i++){
         const a=i*2.4,depth=w*.51*sqrt(i/n);
         const dx=depth*cos(a),dz=depth*sin(a);
         const hh=H*(1-.433*(i/n)**1.8)*(.824+.166*seed());
         const A=[x+.174*dx,y,z+.174*dz],B0=[x+.48*dx,y+.412*hh,z+.47*dz],
               C0=[x+dx,y+.838*hh,z+dz];
         R(paint,base,A,B0,.032,.022,4,false);
         R(paint,0x644d3b,B0,C0,.022,.008,4,false);
      }
      for(let i=0;i<count;i++){
         const a=2.398*i+.217*seed(),t=seed();
         const ca=cos(a),sa=sin(a);
         const rr=w*(.646+.452*seed())*sqrt(1-(t-.371)**2*1.793);
         const endY=y+H*(.229+.731*t)*(.871+.169*seed());
         const depth=slender?.752:1;
         const hh=min(H*.638,.756+.463*w+.492*seed());
         const start=[x+.219*rr*ca,max(y-.016,endY-hh),z+.219*rr*sa*depth];
         const end=[x+rr*ca,endY,z+rr*sa*depth];
         const middle=[x+rr*ca*.557,(endY+start[1])*.5+.163,z+rr*sa*.557*depth];
         const gain=(.688+.655*seed())*(.885+.277*t);
         const width=min(.566+w*.44,hh*.953);
         const kind=slender?2:(i%3?0:1);
         const turn=a+1.579+.864*(seed()-.5);
         limb(start,middle,end,colour(gain),[cos(turn),sin(turn)],width,kind,.287,.711,1.022);
         if(i%2===0){
            const side=i%4?1:-1,b=a+side*(.467+.433*seed());
            const p=[end[0]+cos(b)*width*.183,end[1]-.141,end[2]+sin(b)*width*.178];
            const q=[end[0]+cos(b)*width*.337,end[1]+width*.139,end[2]+sin(b)*width*.32];
            limb(middle,p,q,colour(gain*(.892+.321*seed())),[-sin(b),cos(b)],width*.815,kind,.53,.796,1.152)
         }
      }
   }
   function meadow(x,z,h,w){
      const y=ground(x,z);
      for(let i=0;i<34;i++){
         const a=2.4*i,dx=cos(a),dz=sin(a),d=w*(.314+.813*seed()),l=h*(.431+.617*seed());
         const side=.713+.673*seed();
         const colour=tint(i%3===0?0xa3a668:i%2?0xb59e56:0x819539,.812+.545*seed());
         function P(t,offset){
            return [x+dx*d*(.131+.821*t*t)-dz*offset,y-.057+l*(2.178*t-side*t*t),
                    z+dz*d*(.131+.821*t*t)+dx*offset]
         }
         for(let k=0;k<3;k++){
            const t=k/3,T=t+1/3,r=.019-.006*k;
            Q(reed,P(t,-r),P(t,r),P(T,r-.0058),P(T,.0058-r),colour,1,[0,0],
                 [.33+.197*k,.33+.197*k,.534+.228*k,.534+.228*k])
         }
         if(i%6===1){
            const start=P(.288,0),mid=P(.672,0),end=P(1,0);
            mid[1]+=.182;end[1]+=.489;end[0]+=.141*dx;end[2]+=.141*dz;
            limb(start,mid,end,0xe2cfa4,[-dz,dx],.489,3,.69,.891,1.17)
         }
      }
   }
   for(let s of [-1,1]){
      border(s*7.518,39.963,3.246,2.198);
      veneer(s*7.458,22.441,7.771,9.524,-10.619,-5.472,0x736961);
      for(let [x,z,h,w,v,t]of [
         [7.846,29.696,3.983,1.268,1],[6.486,30.123,3.211,1.299,3],
         [5.796,31.346,2.324,.913,0],[9.363,30.933,2.537,1.238,5],
         [7.497,32.346,2.859,1.044,5],[6.341,33.147,1.511,.842,2],
         [9.588,32.713,1.813,1.087,0],
         [4.842,25.763,5.26,.729,3,true],[7.151,25.971,5.91,.883,3,true],
         [9.165,24.721,5.679,.953,0,true],[10.186,24.669,4.789,.753,0,true],
         [6.241,38.943,s<0?2.947:2.298,1.198,s<0?1:0],
         [8.307,39.247,s<0?4.241:3.444,1.481,s<0?5:1],
         [9.487,39.973,s<0?3.446:2.721,1.329,3],
          [5.718,40.341,1.221,.901,3],[7.357,40.628,1.618,.828,0],
          [5.346,41.137,1.207,.616,2],[6.361,41.558,1.213,.729,s<0?3:1],
          [7.527,41.706,1.418,.746,3],[8.747,41.181,1.564,.848,s<0?0:5]
      ]){
         const u=s*(x+.171*(seed()-.5));
         bush(u,z+.181*(seed()-.5),h*(.942+.123*seed()),w,v,!!t)
      }
      for(let [x,z,h,w] of [[5.064,32.893,1.276,.691],[5.761,33.294,1.137,.881],[8.902,31.428,1.594,.927],
          [7.531,33.286,.913,.857],[7.888,39.627,1.863,1.214],[4.879,39.201,.846,.454],
          [5.129,39.735,1.016,.636],[5.918,40.531,.918,.683],[6.715,40.96,.676,.743],
          [4.966,40.677,.691,.503],[5.331,41.387,.694,.595],[6.226,41.852,.588,.577]])
         meadow(x*s,z,h,w)
   }
   // The west cross-path remains open, with a lower grass mass to the east.
   border(6.562,35.871,1.987,2.483);
   bush(6.473,36.842,1.693,.936,0,true);
   bush(7.356,35.714,1.915,.838,1,true);
   bush(5.833,35.126,1.206,.766,2,true);
   for(let [x,z,h,w] of [[5.04,35.486,1.248,.604],[6.461,35.111,1.771,.857],
          [7.479,36.648,2.026,1.228],[5.414,36.921,1.055,.74],[6.02,37.104,1.464,.854]])meadow(x,z,h,w)
 }
 function finish(){
    portico();
    northMargins();
    roofDecks();
    rooflights();
    accessory();
    gateGarden();
    weatherSeals();
    const objects=f.flush();
    for(const o of objects)if(o.material===smoke||o.material===solar||o.material===lobby){
       o.castShadow=false;
       if(o.material===solar)o.renderOrder=2
    }
 }
 return {lantern,south,wings,finish,pitch,glassEnd}
}
