// Additional elevations of Melville. Return true where the exterior shell is
// complete. Positions are in the elevation plane (axis, height, distance out).
function melvilleWing(F,i,E,W){
 const {T,L,plane,raw,clay,common,clinker,cstone,pc,concrete,metal,silver,interior,
    grille,clear,glare,clerestory,trim,vent,rubber,alloy,light,one,roll}=F;
 const {B,glazed,wedge,pane,frame,runoff}=E;
 const sand=0x928a7d,edge=0x575656,seal=0x262a2d,deck=20.80;
 const pale=raw(cstone,.92),base=raw(cstone,.68),russet=raw(clinker,.805),umber=raw(clinker,.71);
 const lid=(x,w,z=-.191)=>B(x,20.872,z,w+.043,.151,.503,0x323236,interior);
 const cap=(a,b,y0,y1,d=.470,z=0,c=cstone,m=pc)=>B((a+b)*.5,(y0+y1)*.5,z-d/2,b-a,y1-y0,d,c,m);
 const split=(a,b,y,z=.005,clr=sand)=>B((a+b)*.5,y,z,b-a,.017,.014,clr,interior);
 function attic(start,end,n){
    const pitch=(end-start)/n,lo=16.40,hi=18.579;
    cap(start,end,15.258,lo);cap(start,end,hi,deck);
    runoff((start+end)/2,19.687,.003,end-start,2.221);
    split(start,end,19.875);split(start,end,15.292);
    lid((start+end)/2,end-start);
    let x=start,span=(pitch-.657)*.5;
    for(let j=0;j<=n;j++){
      let a=start+j*pitch;
      cap(Math.max(a-span,start),Math.min(a+span,end),lo,hi);
      if(j===n)break;
      if(j&&j%3===0)B(a,18.453,.004,.016,4.709,.017,0x9a9283,interior);
      let q=a+pitch*.5;
      glazed(q,-.158,.68,lo-.001,hi+.001,1,{outer:.047,room:true,depth:.084,shade:.282});
      B(q,lo+.02,-.084,.668,.077,.253,sand,metal)
    }
 }
 if(i===0){
    // The western elevation drops a full storey toward the lower walk.
    // The thirteen monitor positions come from the survey above this facade.
    const step=4.572,margin=(W-step*16)*.5,post=.43;
    attic(0,W,48);
    for(let j=0;j<=16;j++){
      const x=margin+j*step;
      B(x,5.919,-.958,post,18.832,2.021,cstone);
      B(x,-3.249,-.953,post+.04,.635,2.046,base);
      runoff(x,-2.276,.057,.432,1.967);
      for(let y of [3.598,7.415,11.411,14.741])split(x-post*.5,x+post*.5,y,.059);
      if(j===16)continue;
      const n=x+.5*step,a=x+post/2-.006,b=x+step-post/2+.006,span=b-a;
      const red=j>=8&&j<=13;
      const upperTint=one([0x6d99a7,0x6f9395,0x859fa5,0x587180,0xa4bcc1]);
      cap(a,b,-4.83,-3.436,1.145,-.354,base);
      glazed(n,-1.137,span+.088,-3.495,-.732,3,{room:true,bar:.09,split:-1.186,shade:.117});
      cap(a,b,-.777,.702,.659,-.03,pale);
      cap(a,b,-.875,-.781,1.205,-.028,base);
      // Seven visible floor bands, deep jambs and a full-width loggia.
      glazed(n,-1.027,span+.093,.63,3.513,3,{room:true,bar:.103,shade:.41});
      cap(a,b,3.476,5.067,.72);
      cap(a,b,3.469,3.621,1.591,-.037,base);
      runoff(n,4.271,.003,span,1.549);
      split(a,b,4.512);
      for(let k=0;k<3;k++){
        let q=a+span*(k+.5)/3;
        glazed(q,-.135,span/3-.068,5.044,7.27,1,{room:true,outer:.055,depth:.12,shade:.21,tint:upperTint});
        if(k)B(a+span*k/3,6.148,-.222,.097,2.231,.439,cstone);
      }
      cap(a,b,7.219,8.836,.638);
      cap(a,b,8.69,8.871,2.04,-.153,base);
      runoff(n,8.038,.003,span,1.557);split(a,b,8.22);
      for(let [lo,hi] of [[8.805,10.826],[12.665,14.319]]){
        glazed(n,-1.779,span+.038,lo,hi,3,{room:true,bar:.099,shade:.183,tint:upperTint});
        cap(a,b,hi-.059,hi+.481,1.926,-.063,base);
        cap(a,b,hi+.429,Math.min(hi+1.813,15.302),.534,-.308,concrete);
        if(hi>13)continue;
        B(n,hi+.624,-1.054,span,.086,1.791,0xb1a796,interior);
      }
      for(let y0 of [8.773,12.52]){
        B(n,y0+.097,-1.025,span,.151,2.047,pale);
        B(n,y0+.165,-.618,span-.063,.066,1.181,0x575555,interior);
      }
      if(red){
        // Raised canopy ribs, stitched valance and an aluminium drip rail.
        const d=span-.06;
        wedge(n,d,-1.192,2.087,.147,-.247,.192,-.202,one([0xc11c27,0xcc1e2b,0xc21622]),interiorFace());
        B(n,-.334,.899,d,.248,.027,0xb71622,interior);
        B(n,-.462,.904,d,.021,.025,0x8b1920,interior);
        B(n,-.271,.846,d,.052,.067,0x683331,metal);
        for(let k=-2;k<=2;k++){
          let m=n+k*(d-.104)/4;
          wedge(m,.032,-1.189,2.043,.084,-.319,.14,-.264,0x434145,clerestory);
          wedge(m,.021,-1.186,2.06,.19,-.204,.203,-.185,0xda4341,interiorFace())
        }
      }
    }
    for(let s of [-1,1]){
      let q=(s===1?W:0)-s*.11;
      B(q,5.967,-.791,.273,18.84,1.589,cstone)
    }
    return true
 }
 function interiorFace(){
    // Vertex colours are required by the shared sloping-prism buffer.
    return F.textile||(F.textile=mat('Melville • stitched awning',0xffffff,{vertexColors:true,roughness:.89}))
 }
 if(i===17){
    // Seven bays on the north side meet the reading-room lining. The
    // comparison view is now through genuine openings in BOTH walls.
    const a=-31.82,face=plane(L,a,-55.839,pi);
    const w=a+93.04,first=4.83,step=7.618;
    const rims=raw(cstone,.88),dark=raw(clinker,.82);
    face.B(w/2,20.88,-.148,w+.038,.16,.437,0x343638,interior);
    face.B(w/2,-4.021,-.252,w+.022,1.547,.553,base);
    let pos=0;
    for(let j=0;j<7;j++){
       const X=-42.322-step*j,x=a-X,q=x-3.158,h=x+3.158;
       // The pier between windows is broad so the thin internal wall,
       // cast outer frame and underside of each soffit meet without gaps.
       let left=pos,right=j===6?w:h+(step-6.316)*.5;
       const stack=(a,b,lo,top,brick=false)=>{
          if(b-a<.001)return;
          face.B((a+b)*.5,(lo+top)*.5,-.254,b-a+.006,top-lo,.509,brick?dark:cstone,brick?clay:pc)
       }
       face.B((left+right)*.5,-1.71,-.52,right-left+.022,3.679,1.044,dark,clay);
       stack(left,right,.042,1.175);
       for(let [lo,top,end] of [[1.175,3.489,5.557],[5.557,7.871,9.066]]){
          stack(left,q,lo,top,true);stack(h,right,lo,top,true);
          // The glass itself belongs to this exterior frame.
          face.glazed(x,-.322,6.327,lo-.016,top+.016,6,{bar:.073,outer:.061,view:clear,room:false});
          face.B(x,lo-.052,-.488,6.395,.148,1.163,rims);
          face.B(x,top+.055,-.524,6.37,.142,1.089,rims);
          for(let s of [-1,1])face.B(x+s*3.211,(lo+top)*.5,-.562,.124,top-lo,.989,dark,clay);
          stack(left,right,top,end);
          face.runoff((left+right)/2,(end+top)/2,.005,right-left,end-top-.013)
       }
       if(j===0||j===6){
          const b=j?1:-1,q=x+b*4.315;
          face.glazed(q,-.042,1.414,-3.416,-.611,2,{room:true,split:-1.12,outer:.111});
       }
       pos=right;
    }
    // Paired brick recesses and tall individual lights above the commons.
    let last=9.049;
    for(let [lo,hi,n] of [[9.049,11.236,20],[12.966,15.101,20],[16.849,19.388,40]]){
       if(lo>last)face.B(w/2,(lo+last)/2,-.22,w,lo-last,.445,cstone);
       let sw=w/n,voidW=.753;
       for(let j=0;j<n;j++){
          let x=sw*(j+.5);
          face.glazed(x,-.107,voidW,lo,hi,1,{outer:.061,room:true,shade:.274});
          for(let f of [-1,1])face.B(x+f*(voidW+sw)*.25,(lo+hi)/2,-.237,(sw-voidW)*.5,hi-lo,.474,dark,clay)
       }
       last=hi
    }
    face.B(w/2,(last+deck)/2,-.236,w+.041,deck-last,.474,cstone);
    for(let j=0;j<9;j++)face.B(j*w/8,14.33,-.141,.404,10.669,.367,pale);
    return true
 }
 // Predominantly blind flank walls and their stair cores. End piers,
 // air screens and brick bays are visible from the Arts wing and the plaza.
 const tower=[2,3,8,9,10,14,15,19,20,21].includes(i);
 if(tower){
   cap(0,W,-4.819,.054,.448,0,umber,clay);
   cap(0,W,.059,deck,.437,0,russet,clay);
   lid(W/2,W);
   for(let y of [.055,4.219,7.725,11.99,15.98,19.53])split(0,W,y,.002,0x493c38);
   if(W>4.3){
      for(let f of [-1,1])B(W*.5+f*(W-.279)*.5,10.469,.007,.063,20.58,.044,0x503e39,interior);
      B(W*.5,.219,.028,W,.416,.074,0x76716a,interior)
   }
   if(i===8)melvilleBanner(F,E,W);
   return true
 }
 if([4,16,18,22].includes(i)){
   const W0=W-.068,step=W0/(W<12?1:W<20?2:i===4?3:6),n=Math.round(W0/step);
   cap(0,W,-5.352,-3.306,.538,0,base);lid(W/2,W);
   cap(0,W,-3.351,.45,.517,-.034,umber,clay);
   for(let y of [3.44,7.506,11.513,15.513]){
     cap(0,W,y,y+1.281,.481);
     runoff(W/2,y+.639,.003,W,1.278);split(0,W,y+.856)
   }
   cap(0,W,19.458,deck);
   for(let j=0;j<n;j++){
      const x=.034+step*(j+.5);
      const a=.034+step*j+.211,b=.034+step*(j+1)-.211;
      for(let [k,height] of [[0,.42],[1,4.713],[2,8.77],[3,12.781],[4,16.764]]){
         let hi=[3.47,7.52,11.532,15.533,19.474][k];
         const blinds=k===4&&(i===18||i===4&&j===2||i===22&&j===0);
         const slots=(i===16&&(k>2||j<3&&j>0)||i===4&&j===0||i===4&&j===1&&k>0||i===22&&j===1);
         const lights=k===0&&i!==18;
         if(blinds){
            B(x,(height+hi)/2,-.231,b-a,hi-height,.198,0x20262e,interior);
            let q=Math.ceil((b-a)/.213);
            for(let r=0;r<q;r++){
              let pos=a+(r+.5)*(b-a)/q;
              B(pos,(height+hi)/2,-.092,.072,hi-height,.188,one([0x292d35,0x343133,0x363739,0x363b42]),metal,cube,-.415)
            }
         }else if(lights){
            glazed(x,-.897,b-a+.061,height,hi,Math.max(2,Math.round(step/1.524)),{room:true,bar:.092,shade:.35});
            B(x,hi-.066,-.731,b-a,.182,1.526,base);
            B(x,height,-.736,b-a,.209,1.524,pale)
         }else if(slots){
            const count=i===16&&k>=3?3:i===22?2:1;
            let w=(b-a)/count,t=(i===4&&j===1?.94:.76);
            for(let r=0;r<count;r++){
               const center=a+w*r+Math.max(t*.5+.085,Math.min(w-t*.5-.069,i===4?w*.118:w*.465));
               const m=center-t*.5,g=center+t*.5;
               cap(a+r*w,m,height,hi,.415,-.029,russet,clay);
               cap(g,a+(r+1)*w,height,hi,.415,-.029,russet,clay);
               glazed(center,-.173,t+.023,height,hi,1,{room:true,outer:.058,shade:.221})
            }
         }else cap(a,b,height,hi,.412,-.031,russet,clay)
      }
   }
   for(let j=0;j<=n;j++){
      const x=.034+step*j;
      B(x,10.026,-.235,.469,19.078,.536,cstone);
      B(x,2.053,-.687,.467,3.908,1.391,concrete);
      for(let y of [4.169,8.111,12.113,16.173])split(x-.218,x+.218,y,.036)
   }
   return true
 }
 return false
}

// An original two-tone textile banner, tensioned at the face and return.
// Only lettering, no portraits or scanned graphics are embedded.
function melvilleBanner(F,e,w){
 const {T,L,metal,silver,raw}=F,x=w*.44,W=Math.min(w-.609,3.446),H=12.48,Y=12.487;
 const cloth=canvas(464,1680,(ctx,a,b)=>{
   ctx.fillStyle='#8b0c25';ctx.fillRect(0,0,a,b);
   for(let j=0;j<9;j++){
     ctx.fillStyle=['#b11b2b','#d32733','#770f21','#a81122','#8a0c20'][j%5];
     ctx.beginPath();ctx.moveTo(0,b*.098*j+102);ctx.lineTo(a,b*.084*j-38);
     ctx.lineTo(a,b*.084*j+152);ctx.lineTo(0,b*.098*j+272);ctx.fill()
   }
   ctx.fillStyle='rgba(14,15,19,.71)';ctx.beginPath();ctx.moveTo(0,b*.564);ctx.lineTo(a,b*.741);ctx.lineTo(a,b);ctx.lineTo(0,b);ctx.fill();
   ctx.fillStyle='white';ctx.font='bold 74px Georgia';
   ctx.fillText('Stony',36,b-312);ctx.fillText('Brook',36,b-241);
   ctx.font='bold 27px Arial';ctx.fillText('U N I V E R S I T Y',38,b-169);
   for(let i=0;i<1200;i++){
     const k=1+Math.sin(i*1.134)*.26+Math.cos(i*13.78)*.2;
     ctx.fillStyle='rgba(50,18,24,'+(.096*k*k)+')';ctx.fillRect(0,b*i/1200,a,1);
   }
 },false);
 const drape=mat('Melville • collegiate cloth',0xffffff,{side:T.DoubleSide,map:cloth,roughness:.949,vertexColors:true});
 const s=new Surface(),N=42;
 for(let j=0;j<N;j++){
   const pt=(u,v)=>e.p(x+W*(u-.5),Y+H*(v-.5),.124+.011*Math.sin(u*41.65)+.051*Math.sin(pi*u)*Math.sin(pi*v));
   for(let k=0;k<8;k++){
      const u=j/N,a=(j+1)/N,v=k/8,b=(k+1)/8;
      s.quad(pt(u,v),pt(a,v),pt(a,b),pt(u,b),1/N,.125,raw(0xffffff,.937+.053*Math.cos(u*41.65)),u,v)
   }
 }
 mesh(L,'Melville • southeast hanging textile',s.geom(),drape);
 for(let f of [-1,1]){
   e.B(x,Y+f*(H/2+.041),.105,W+.179,.081,.124,0xa5a4a5,silver);
   e.B(x+f*(W/2+.021),Y,.085,.042,H+.13,.031,0x403937,metal)
 }
}
