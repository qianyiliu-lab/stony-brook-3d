// Edge detailing is visible in oblique passes, even from the plaza.
 // Fronts follow the compound deck pitches instead of a horizontal box.
 {
   const edgeTone=face('parking edge coping',{metalness:.265,roughness:.41});
   const shadow=face('garage recessed joints',{roughness:.917});
   const deckLight=face('parking soffit lights',{emissive:0xffefd7,emissiveIntensity:.763,roughness:.367});
   const rows=[[-27.396,0,5,0],[0,length,13,0],[length,112.338,8,1]];
   const delta=(x,z,r,k)=>Y(x,z,r,k);
   for(let s of [-1,1]){
    const x=s<0?40.53:96.904;
    for(let [a,b,N,r] of rows)for(let j=0;j<N;j++){
     const z0=mix(a,b,j/N)+.231,z1=mix(a,b,(j+1)/N)-.232;
     const Z=(z0+z1)*.5;
     for(let k=0;k>=(r===1?-3:-2);k--){
      const at=(d,z,v)=>[x+d*s,delta(x,z,r,k)+v,z];
      const run=(m,c,d,lo,hi,a=z0,b=z1,ao=[1,1,1,1])=>P.quad(m,at(d,a,lo),at(d,b,lo),at(d,b,hi),at(d,a,hi),c,2.891,[a*.38,lo],ao);
      run(shadow,0x665f55,.139,-.143,-.087);
      run(garageM,0xd8cfb8,.144,-.327,-.149,z0,z1,[.71,.697,.927,.912]);
      run(garageM,0xe7decb,.137,-.071,.685,z0,z1,[.643,.716,.968,.987]);
      run(edgeTone,0x9e978a,.173,.684,.721);
      for(let d of [z0+.069,z1-.069]){
       run(shadow,0x7a7260,.151,.064,.649,d-.012,d+.012,[.824,.843,.952,.968])
      }
      if(k===0)run(garageM,0xe0d2b3,.141,.006,.647,Z-.017,Z+.017);
      if(k<0){
       const lower=delta(x,Z,r,k)+1.564;
       for(let v of [.716,.956])line(P,railP,0x7b776d,at(.124,z0,v),at(.124,z1,v),.017,4,.017,false);
       if((j+k)%2===0){
        p(edgeTone,0x6f6c64,x-s*5.61,lower+.987,Z,.339,.071,1.369);
        p(deckLight,0xe6ddcd,x-s*5.61,lower+.932,Z,.241,.037,1.217)
       }
      }
      // Small dark drip runs terminate before the lower reveal.
      const mid=mix(z0,z1,.19+.442*((13*j+17*N+4*s)%23)/23);
      run(garageM,0xb7ad99,.142,.391,.683,mid,mid+.066,[.699,.751,.933,.889]);
      run(garageM,0xd7cbb5,.142,.19,.397,mid+.008,mid+.031,[.721,.744,.936,.941])
     }
    }
    for(let v of [-20.487,16.051,53.39,87.41]){
     const rise=v>length?1:0,yy=Y(x,v,rise)+.651;
     const bottom=ground(x+s*.423,v)+.142;
     line(P,edgeTone,0x8f8980,[x+s*.341,bottom,v],[x+s*.341,yy,v],.07,7,.07,false);
     for(let h=bottom+.43;h<yy;h+=1.872)p(railP,0x665e52,x+s*.271,h,v,.191,.049,.16);
     line(P,edgeTone,0x787266,[x+s*.341,bottom,v],[x+s*.52,bottom-.082,v],.07,7)
    }
   }
   // Low guard rails cross the ends of the upper deck.
   for(let f of [-1,1]){
    const z=f<0?-27.419:112.34,b=f<0?0:1;
    for(let j=0;j<3;j++){
     const u=cross[j],U=cross[j+1];
     for(let level=0;level>=(f>0?-3:-2);level--){
      if(level===-2&&f===-1&&j===1)continue;
      const at=(x,h,w)=>[x,Y(x,z,b,level)+h,z+f*w];
      const edge=(m,c,l,r,a,d,w)=>P.quad(m,at(l,a,w),at(r,a,w),at(r,d,w),at(l,d,w),c,3.542,[l*.39,a],[.752,.758,.991,.988]);
      const x0=u+.232,x1=U-.232;
      edge(garageM,0xdfd5c1,x0,x1,-.401,.659,.127);
      edge(shadow,0x655f5b,x0,x1,-.083,-.058,.143);
      edge(edgeTone,0x9f958c,x0,x1,.689,.766,.146);
      for(let t=1;t<7;t++){
       const x=mix(x0,x1,t/7);
       edge(shadow,0xaea18c,x-.014,x+.015,-.371,.636,.142)
      }
      if(level<0)for(let n=0;n<3;n++){
       const x=mix(x0,x1,(n+.5)/3);
       const y=Y(x,z,b,level)+2.516;
       p(edgeTone,0x676461,x,y,z-f*3.491,1.261,.09,.227);
       p(deckLight,0xe4ddc8,x,y-.052,z-f*3.491,1.156,.023,.193)
      }
     }
    }
   }
   // Cabinet doors, cast thresholds and parapet kerbs at the stair towers.
   for(let [x,z,w,d,s]of [[43.61,-28.688,5.349,4.179,-1],[39.742,74.135,4.211,5.421,-1],[97.467,4.811,3.977,4.91,1],[97.872,95.553,4.227,5.177,1]]){
    const cap=topHeight(x,z)+3.115;
    for(let side of [-1,1]){
     p(garageM,cream,x+side*(w*.5-.074),cap+.161,z,.176,.222,d+.124);
     p(edgeTone,al,x+side*(w*.5-.074),cap+.286,z,.203,.038,d+.137);
     p(garageM,cream,x,cap+.16,z+side*(d*.5-.094),w-.249,.231,.172);
     p(edgeTone,al,x,cap+.282,z+side*(d*.5-.094),w-.207,.041,.213)
    }
    const t=x+s*(w*.5+.031),F=ground(t+s*.781,z)+.019;
    for(let side of [-1,1]){
     const U=z+side*(d*.5+.017);
     const h=cap-F-.286;
     for(let k of [-1,1]){
      p(shadow,0xb3a78f,x+.292*w*k,F+h*.5,U,.026,h,.03);
      p(garageM,0xdacdb3,x+(.292*w+.041)*k,F+h*.5,U,.051,h,.041)
     }
     for(let j=0;j<4;j++)p(edgeTone,0x817868,x,cap-.527-.121*j,U,.94,.069,.103);
     p(garageM,0xb7af9f,x,F+.101,U,w-.118,.38,.108)
    }
    const door=(h,dx,dz,ww,hh,dd,m,c)=>p(m,c,t+s*dx,F+h,z+dz,ww,hh,dd);
    door(1.194,.011,0,.111,2.388,1.611,steel,0x66655f);
    for(let side of [-1,1]){
     door(1.149,.092,.378*side,.064,2.274,.694,coat,0x41464b);
     door(1.48,.139,.378*side,.049,1.432,.574,blind,0x586064);
     door(.301,.131,.378*side,.033,.307,.669,railP,0x8e9190);
     door(1.524,.172,.378*side,.018,.034,.598,edgeTone,0xb9b7ab);
     door(1.038,.197,.113*side,.056,.487,.036,railP,0xbabbb5)
    }
    door(-.013,.633,0,1.271,.219,2.177,garageM,0xbcb3a2);
    door(.076,1.258,0,.036,.027,2.148,railP,0x90867a);
    door(2.581,.399,0,.973,.034,2.297,edgeTone,0x777265);
    door(2.493,.398,0,.926,.162,2.262,garageM,0xcec5af);
    door(2.391,.396,0,.089,.033,.734,deckLight,white);
    door(1.412,.047,1.043,.083,.421,.32,coat,0x514e48);
    door(1.489,.092,1.043,.026,.138,.221,edgeTone,0x898b82);
    door(1.302,.093,1.043,.029,.052,.108,railP,0xb4b1a3)
   }
   for(let j=0;j<3;j++){
    const b=cross[j];
    for(let z of [-23.269,-17.937,-12.597,-7.257,-1.917]){
     for(let d of [3.541,14.863]){
      const x=b+d,t=Y(x,z,0,-1)-.736;
      p(edgeTone,0x47494a,x,t,z,1.522,.097,.251);
      p(deckLight,0xefdfc4,x,t-.059,z,1.379,.024,.199);
      for(let s of [-1,1])p(railP,0x72736d,x+s*.569,t+.165,z,.027,.269,.041)
     }
    }
   }
 }
