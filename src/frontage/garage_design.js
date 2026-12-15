 // Split-level parking structure. A through ramp rises between two rows of bays in the centre.
 const cross=[40.53,59.34,77.66,96.904],halfDeck=3.114,length=69.407;
 D.garageMaterials={roofM,roadMark};
 const apronThreshold=x=>{
   const X=clamp(x,cross[0],cross[3]),j=X<cross[1]?0:X<cross[2]?1:2;
   const lip=t=>ground(t,-27.422)+.052;
   return mix(lip(cross[j]),lip(cross[j+1]),(X-cross[j])/(cross[j+1]-cross[j]))
 };
 const Y=(x,z,rise,level=0)=>{
   const plane=1.352-.03339*(x-69)+.01084*z+halfDeck*(level+rise);
   if(level===-2&&z<0){
    const mid=1.352-.03339*(x-69)+halfDeck*level;
    return mix(mid,apronThreshold(x),clamp(-z/27.422,0,1))
   }
   return plane
 };
 const topHeight=(x,z)=>Y(x,z,x>=59.34&&x<=77.66?clamp(z/length,0,1):+(z>=length));
 function lane(x0,x1,z0,z1,r,a,L=0){
  const height=(x,z)=>Y(x,z,r+(a-r)*(z-z0)/(z1-z0),L);
  const at=(x,z,h)=>[x,height(x,z)+h,z];
  function bed(m,c,left,right,start,end,lo,hi,scale=3.72){
   const corners=[[left,end],[right,end],[right,start],[left,start]];
   let top=corners.map(([x,z])=>at(x,z,hi)),bottom=corners.map(([x,z])=>at(x,z,lo));
   if(m===roofM&&L<0&&hi===0&&z0<0){
    const parts=12,strips=17;
    const point=(i,j)=>at(mix(left,right,i/parts),mix(start,end,j/strips),0);
    const light=(i,j)=>{
      const side=.495+.211*Math.abs(i-parts*.5)/parts;
      const beam=Math.cos((i-2)*Math.PI/4)**4;
      const pool=Math.cos((j-2)*Math.PI/5.56)**4;
      return side+.263*beam+.569*beam*pool+.5*Math.max(0,1-j/4)
    };
    for(let i=0;i<parts;i++)for(let j=0;j<strips;j++){
     const l=point(i,j+1),r=point(i+1,j+1),R=point(i+1,j),L0=point(i,j);
     P.quad(m,l,r,R,L0,0x999795,4.173,[l[0]/4.173,-l[2]/4.173],[light(i,j+1),light(i+1,j+1),light(i+1,j),light(i,j)])
    }
   }else P.quad(m,...top,c,scale);
   if(hi>lo){
    P.quad(m,...bottom.slice().reverse(),c,scale,[0,0],[.43,.43,.43,.43]);
    for(let t=0;t<4;t++){
     let n=(t+1)%4;
     P.quad(garageM,bottom[t],bottom[n],top[n],top[t],0xd6d0bd,3.006,[0,0],[.548,.548,1,1])
    }
   }
  }
  bed(roofM,L<0?0x777572:0xb4b2ad,x0,x1,z0,z1,-.371,0);
  for(let s of [-1,1]){
   const x=s<0?x0:x1,edge=s<0?x0<41:x1>96,inside=z0===0&&!edge&&s>0;
   if(edge){
    bed(garageM,cream,x-.131,x+.131,z0,z1,-.124,.768);
    bed(railP,al,x-.163,x+.163,z0,z1,.727,.792);
    bed(railP,0x6e6758,x-.033,x+.033,z0,z1,1.038,1.106)
   }else if(inside){
    const y=L===0&&x>70?.912:.453;
    bed(garageM,sand,x-.082,x+.082,z0,z1,0,y);
    if(L===0)for(let h of [y+.142,y+.265,y+.382])line(P,railP,al,at(x,z0,h),at(x,z1,h),.018,5)
   }
  }
  const opening=z0<0&&L===-2&&x0===cross[1];
  if((z0<0||z1>106)&&!opening){
   let v=z0<0?z0:z1;
   bed(garageM,0xc0b7a2,x0,x1,v-.109,v+.109,-.186,.799);
   bed(railP,al,x0,x1,v-.139,v+.139,.76,.8);
   bed(railP,0x807768,x0,x1,v-.033,v+.033,1.061,1.118);
   for(let x=x0+.822;x<x1-.7;x+=2.881)line(P,railP,al,at(x,v,.72),at(x,v,1.107),.026,5)
  }
  if(z1===length&&x0!==59.34)bed(garageM,cream,x0,x1,z1-.11,z1+.09,0,.949);
  if(z0===length&&x0!==59.34)bed(garageM,sand,x0,x1,z0-.104,z0+.139,-.353,.863);
  for(let z=z0;z<z1-.71;z+=5.34){
    bed(garageM,0xb2a991,x0,x1,z,z+.293,-.632,-.366);
    if(L<0)continue;
    bed(roofM,0x777778,x0,x1,z+.022,z+.039,.009,.009);
    if(x0===cross[0]||x1===cross[3]){
     let x=x0===cross[0]?x0:x1;
     for(let k=0;k<2;k++)line(P,railP,al,at(x,z+k*2.629,.777),at(x,z+k*2.629,1.099),.023,4)
    }
  }
  if(L<0){
   if(L===-2&&z0<0){
    const mid=.5*(x0+x1);
    for(let z=-26.311;z< -1.28;z+=3.872){
     bed(roadMark,0xdbc37e,mid-.041,mid+.041,z,z+.984,.021,.021)
    }
    for(let s of [-1,1]){
     const x=s<0?x0+.541:x1-.511;
     for(let k=0;k<=5;k++){
      const z=-15.014+k*2.682;
      bed(roadMark,0xc5c0b6,Math.min(x,x-s*4.977),Math.max(x,x-s*4.977),z,z+.084,.018,.018)
     }
    }
   }
   if(z1>0&&L>=-2&&x0!==cross[1]){
    const west=x0===cross[0],x=west?x0+.51:x1-.51;
    const u=west?x+5.081:x-5.081;
    const begin=z0<1?.116:80.22,end=z1>110?103.11:67.21;
    for(let z=begin;z<end;z+=2.682)bed(roadMark,0xbcb7a6,Math.min(x,u),Math.max(x,u),z,z+.084,.018,.018)
   }
   return
  }
  // The orthophoto shows little occupancy on the open deck. Leave the ramp and cross aisles clear.
  const creamPaint=0xf1edce;
  let start=z0<0?-15.014:z0<1?.116:80.22;
  let end=z0<0?-.6:z1>110?103.11:67.21;
  for(let s of [-1,1]){
    let x=s<0?x0+.492:x1-.45;
    for(let j=0;j<44&&start+2.682*j<=end;j++){
     let z=start+j*2.682;
     for(let d of [0,.145]){
      let tone=ran()<.33?0xd7d2b6:creamPaint;
      bed(roadMark,tone,Math.min(x,x-s*5.002),Math.max(x,x-s*5.002),z+d,z+d+.084,.018,.018)
     }
    }
    for(let z=start;z<end;z+=4.11)bed(roadMark,0xe4cd81,(x1+x0)*.5-.027,(x1+x0)*.5+.027,z,z+.76,.017,.017)
  }
  for(let z of z0<0?[-19.01]:z0===0?[12.23,54.91]:[75.764,97.98]){
    for(let s of [-1,1]){
     let x=(x0+x1)*.5+s*1.877,h=.023;
     let az=(u,t)=>at(x+u,z+s*t,h);
     P.quad(roadMark,az(-.12,-1.032),az(.12,-1.032),az(.12,.392),az(-.12,.392),creamPaint);
     P.quad(roadMark,az(-.554,.216),az(.554,.216),az(.038,1.182),az(-.038,1.182),creamPaint)
    }
  }
  if(z0<0||z1>106){
    let z=z0<0?z0+.324:z1-5.453;
    for(let x=x0+.54;x<x1;x+=2.677)bed(roadMark,creamPaint,x,x+.103,z,z+5.129,.018,.018)
  }
 }
 for(let k=0;k<3;k++)for(let L=-3;L<=0;L++){
   let x=cross[k],X=cross[k+1];
   lane(x,X,-27.422,0,0,0,L);
   lane(x,X,0,length,0,k===1?1:0,L);
   lane(x,X,length,112.341,1,1,L)
 }
 for(let x of cross){
   for(let [z0,z1,n]of [[-27.365,-.011,5],[0,length,13],[length,112.277,8]]){
    for(let j=0;j<=n;j++){
     if(j===n&&n<8)continue;
     let z=mix(z0,z1,j/n),y=topHeight(x,z)+1.16,g=ground(x,z)-.66;
     p(garageM,cream,x,.5*(g+y),z,.43,y-g,.498,0,0,3.103,.551);
     p(garageM,sand,x,y+.018,z,.47,.089,.547);
     for(let k=0;k<3;k++)p(garageM,cream,x,y-1.571-k*halfDeck,z,.738,.433,.701);
     if(n===13&&x>50&&x<92&&j>0){
      for(let t of [0,-1,-2])p(roadMark,0xdcac41,x,y-1.119+t*halfDeck,z,.471,.208,.546)
     }
    }
   }
 }
 for(let x of [59.343,77.66])for(let z of [-15.088,1.114,22.041,43.357,64.741,75.127,96.721]){
   let y=topHeight(x,z);
   line(P,garageM,cream,[x,y,z],[x,y+1.317,z],.318,9,.246);
   line(P,railP,0x5c5850,[x,y+.197,z],[x,y+7.157,z],.097,7,.063);
   p(railP,0x665f59,x,y+7.114,z,2.317,.099,.147);
   for(let k of [-1,1]){
    p(railP,0x535251,x+k*1.189,y+7.146,z,.831,.159,.348);
    p(pLamp,white,x+k*1.189,y+7.063,z,.767,.018,.323)
   }
 }
 for(let [x,z,w,d]of [[43.61,-28.688,5.349,4.179],[39.742,74.135,4.211,5.421],[97.467,4.811,3.977,4.91],[97.872,95.553,4.227,5.177]]){
   let y=topHeight(x,z)+3.115;
   p(garageM,0xf1e5cf,x,(y-7.82)/2,z,w,y+7.82,d,0,0,3.3,.773);
   p(roofM,0x676463,x,y+.047,z,w+.149,.136,d+.176);
   for(let k=0;k<3;k++){
    let g=y-k*halfDeck;
    p(concrete,0x928f8a,x,g-.441,z,w+.051,.073,d+.062);
    for(let s of [-1,1]){
     if(g-1.69<ground(x+s*w*.5,z)+2.781)continue;
     p(blind,0x434541,x+s*(w*.5+.025),g-1.69,z,.112,2.236,d*.41);
     p(steel,0x8b8582,x+s*(w*.5+.074),g-1.69,z,.041,2.291,.044);
     p(steel,0x8b8582,x+s*(w*.5+.076),g-1.312,z,.042,.031,d*.433)
    }
   }
   p(garageM,cream,x,y+.282,z,1.067,.405,1.186);
   for(let j=0;j<3;j++)p(railP,0x86796b,x,y+.262+j*.069,z,1.139,.034,1.228)
 }
 /* @entry */
 /* @detail */
 /* @fleet */
