/* Radial retaining stones and split edges at the Academic Fountain.
 * Course profiles and the changes from polished to fractured faces are
 * interpreted from three views. All units, including the joints, in metres.
 */
function quarry(T,basin,F,granite,bed){
  let state=194669;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const {sin,cos,PI,exp,min,max,abs,pow}=Math,tau=2*PI;
  function P(a,r,h){return [r*cos(a),h,r*sin(a)]}
  const palette=[0xbfb5a7,0xc6bfb5,0xc1baae,0xcac1af,0xb8b2a6,0xc5bcab,0xc7c0b1];
  const worn=F.surface('Granite • recessed casting seam',{roughness:.845,side:T.DoubleSide});
  const chunk=F.part(granite);
  const tier=(low,hi,r,R,off,cap)=>{
     const profiles=[],H=hi-low;
     const n=cap?5:15,bevel=cap?.006:.012;
     profiles.push([r+.009,low,.49],[R-.024,low,.54],[R-.007,low+.006,.718]);
     for(let j=0;j<=n;j++)profiles.push([R,low+.012+(H-.026)*j/n,.925]);
     profiles.push([R-bevel,hi-.004,.93],[R-.013,hi,.964]);
     for(let j=1;j<=7;j++)profiles.push([R-.013-(R-r-.031)*j/7,hi,1.]);
     profiles.push([r+.008,hi-.003,.99],[r,hi-.013,.92],[r,low+.007,.588],[r+.009,low,.49]);
     const step=tau/24,N=47,stride=N+1;
     for(let k=0;k<24;k++){
        const start=off+k*step,center=start+step*.5;
        const col=new T.Color(palette[ Math.floor(rand()*palette.length) ]).multiplyScalar((cap?1.13:1.)*(.94+rand()*.15));
        const id=chunk.p.length/3;
        const stains=[],bites=[],nail=rand()*.004;
        for(let j=0;j<10;j++)stains.push([rand(),.008+rand()*.075,.01+rand()*.22]);
        for(let j=0;j<16;j++)bites.push([rand(),rand(),.017+rand()*.129,.083+rand()*.41,.003+rand()*.021]);
        for(let j=0;j<profiles.length;j++){
           const [radius,h,shade]=profiles[j],b=(h-low)/H;
           for(let i=0;i<=N;i++){
             const t=i/N,lip=i===0||i===N;
             const ang=start+.00088+t*(step-.00176)+(rand()-.5)*(lip?.00064:.00136);
             const jolt=sin(37*t+4.64*b+.714*k)*cos(14*b+11*t);
             let wet=1.,chip=.0;
             for(const [x,w,p] of stains)wet-=p*exp(-(((t-x)/w)**2))*(.922-.46*b);
             const rough=radius>R-.02,up=h>=hi-.004;
             if(rough){
                for(const [x,z,w,l,p] of bites)chip+=p*exp(-((t-x)**2/(w*w)+(b-z)**2/(l*l)));
             }
             const r1=radius+(rough?(.016*(rand()-.5)+.00585*jolt-min(.0285,chip))*(cap?.624:1.):0)-(lip?.002:0);
             const v=h+(up?(.0013*(rand()-.5)+nail+.00088*jolt)-min(.007,chip*.26):0);
             const u=rough?t*step*R+k*.41:r1*cos(ang),z=rough?v+.114*k:r1*sin(ang);
             const albedo=(.937+.148*rand())*shade*wet*(1-min(.27,chip*5.5))*(lip?.696:1.);
             const index=F.pt(chunk,...P(ang,r1,v),cos(ang),0,sin(ang),col,u/.902,z/.902,albedo);
             if(i&&j)chunk.i.push(index-stride-1,index-1,index,index-stride-1,index,index-stride)
           }
        }
        for(const a of [start+.00073,start+step-.00073]){
          const v=a<center?-1:1;
          const face=[P(a,R-.011,low),P(a,r+.006,low),P(a,r+.006,hi-.005),P(a,R-.011,hi-.005)];
          F.quad(worn,...(v<0?face:face.reverse()),0x756b5e,1,[0,0],[.62,.71,.49,.59])
        }
     }
     // The joint is packed under both courses. This avoids slit light leaks.
     F.rod(worn,0x6e675e,[0,low+.004,0],[0,hi-.008,0],R-.057,R-.057,242,false)
  };
  tier(.073,.641,4.459,4.999,0,false);
  tier(.647,.765,4.478,5.04,PI/24,true);
  F.rod(worn,0x52483e,[0,.634,0],[0,.649,0],4.962,4.959,242,false);
  // Radial fieldstone skirting. Seven uneven rows with staggered joints.
  const p=F.part(bed);
  const colors=[0x998875,0xa3917d,0x9e917f,0x928878,0x948778,0xab9b87,0xa0907b];
  for(let j=0;j<7;j++){
    const mid=4.939+(j+.5)*.1218,n=Math.round(tau*mid/.209),start=rand()*.14;
    for(let i=0;i<n;i++){
       const a=start+i*tau/n,d=(.005+.004*rand())/mid,w=PI/n-d;
       const col=colors[(rand()*colors.length)|0],height=.1059+rand()*.007;
       const base=p.p.length/3;
       for(let k=0;k<2;k++){
          for(let [r,t] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
            const b=a+t*(w-.00125*k),m=mid+r*(.057-.004*k)+rand()*.002;
            const q=P(b,m,height+k*.007+(rand()-.5)*.002);
            F.pt(p,...q,0,1,0,col,q[0]*2,q[2]*2,(.625+.095*min(4,j))*(k?.96:.331))
          }
       }
       for(let l=0;l<4;l++){
          let i=base+l,t=base+(l+1)%4;
          p.i.push(i,t,t+4,i,t+4,i+4)
       }
       p.i.push(base+4,base+5,base+6,base+4,base+6,base+7)
    }
  }
  F.rod(worn,0x7a6a56,[0,.081,0],[0,.099,0],5.783,5.783,157,true);
  for(const o of F.flush())if(o.material===granite||o.material===bed)o.geometry.computeVertexNormals();
}
