
  // Press suites. Two continuous glazed bands face the pitch, the equipment
  // and camera deck are screened by a stepped parapet. The third level is
  // recessed. The gate elevation faces east, toward the stadium parking lot.
  const glazeColors=[0x2b3e4d,0x243a48,0x1a3245,0x344958,0x1f3546,0x314554,0x213a48];
  const redLetter='#84263a',serif='bold 100px Georgia,Times New Roman,serif';
  const pressLegend=label(1376,108,null,(c,w,h)=>{
     text(c,'STONY BROOK UNIVERSITY',w*.5+2,h*.519,w*.933,h*.522,'#95877d',null,4,serif);
     text(c,'STONY BROOK UNIVERSITY',w*.5,h*.49,w*.929,h*.52,redLetter,null,4,serif)
  });
  const entryLegend=label(1144,96,null,(c,w,h)=>{
     text(c,'KENNETH P. LAVALLE STADIUM',w*.5+3,h*.56,w*.939,h*.63,'#7d6a57',null,7,'100px Arial,sans-serif');
     text(c,'KENNETH P. LAVALLE STADIUM',w*.5,h*.516,w*.939,h*.63,'#dfb174','#c99962',7,'100px Arial,sans-serif',1.3)
  });
  const fluted=picture('Horizontal reveals on stair drums',256,128,(c,w,h)=>{
     c.fillStyle='#dbd9d4';c.fillRect(0,0,w,h);
     let q=c.createLinearGradient(0,0,0,h);
     q.addColorStop(0,'#766f67');q.addColorStop(.056,'#7a7873');
     q.addColorStop(.131,'#bebdb9');q.addColorStop(.194,'#d3d1ca');
     q.addColorStop(.836,'#cdcac4');q.addColorStop(.914,'#e3dfd5');
     q.addColorStop(1,'#edeae2');c.fillStyle=q;c.fillRect(0,0,w,h);
     for(let j=0;j<320;j++){c.fillStyle='rgba(65,58,53,.084)';c.fillRect(random()*w,random()*h,1.8,.54+random()*5.89)}
  },true);
  const ribWall=material('Fluted stair towers',{map:fluted,roughness:.89});
  const gates=[];
  function gateDisk(f,num,u,y,v,r=.55){
     const {P,R,panel}=f;
     tube(P(u,y,v-.067),P(u,y,v+.068),r*2.29,0x22437a,steel,16,r*2.29,true);
     const badge=label(64,82,'#22437a',(c,w,h)=>text(c,''+num,w/2,h/2,w*.611,h*.746,'#f8f6ee'));
     panel(badge,u,y,v+.077,r*.96,r*1.34,1)
  }
  function eastMedia(){
     const f=frame(64.76,.04,-quarter);
     const {P,B,R,panel,guard,fence}=f;
     const low=13.278,roof=24.471,top=25.58,back=4.681,front=-4.687,wide=19.756;
     B(0,(roof+low)*.5,.014,wide*2,roof-low,9.12,0xecedea,steel,ALL,.933);
     B(0,low-.028,.011,39.62,.151,9.461,0xc2c4bd,steel);
     B(0,roof+.013,.005,39.65,.094,9.313,0x989794,stone);
     for(let sign of signs){
       const v=sign===1?back:front;
       B(0,(top+roof)*.5,v,39.53,top-roof,.174,0xe6e7e5,steel);
       B(0,top,v,39.59,.076,.277,silver,steel);
       B(sign*(wide-.084),(top+roof)*.5,0,.184,top-roof,9.31,chalk,steel);
       B(sign*wide,top,0,.216,.078,9.45,white,steel);
       const side=sign*1,outer=side>0;
       const floors=outer?[[16.05,17.88],[20.87,22.38]]:[[15.37,17.56],[19.61,22.03]];
       // Thin rainscreen panels. Deep window reveals and brighter sills are
       // distinct from the two rows of tinted panes.
       let edges=[low, ...floors[0], ...floors[1],23.987,top];
       for(let i=0;i<edges.length-1;i++){
         const lo=edges[i],hi=edges[i+1];
         if(i===1||i===3)continue;
         for(let j=0;j<10;j++){
           const w=wide*.2,u=(j-4.5)*w;
           B(u,(lo+hi)/2,v,w-.02,hi-lo-.018,.192,j%3===1?0xdee1e1:0xe3e6e6,steel,TOP|FRONT|BACK|SIDES,.951+.038*random())
         }
         B(0,lo+.002,v-side*.035,wide*2,.039,.154,0x6c7479,steel)
       }
       for(let i=0;i<2;i++){
         let [lo,hi]=floors[i],H=hi-lo;
         const count=outer?30:29,step=2*wide/count;
         B(0,(lo+hi)*.5,v,wide*2,H,.114,iron,steel);
         B(0,lo-.015,v+side*.131,wide*2+.069,.09,.374,white,steel);
         B(0,hi+.011,v+side*.132,wide*2+.088,.097,.39,white,steel);
         for(let k=0;k<count;k++){
            const u=-wide+(k+.5)*step;
            const blind=outer&&i===1&&(abs(u)>11.839&&abs(u)<15.91);
            if(blind){
              B(u,(lo+hi)*.5,v+.019,step-.012,H-.013,.199,0xdfe3e5,steel);
              continue
            }
            const tint=glazeColors[(k+3*i+(outer?3:0))%glazeColors.length];
            const d=v+side*.084;
            const a=u-side*(step-.075)*.5,b=u+side*(step-.075)*.5;
            quad(darkGlass,tint,P(a,lo+.04,d),P(b,lo+.04,d),P(b,hi-.04,d),P(a,hi-.04,d),null,[.658,.64,1.18,1.21]);
            B(u-step*.5,(lo+hi)*.5,v+side*.134,.077,H,.148,0xe3e5e4,steel,TOP|FRONT|BACK|SIDES);
            if(i===1&&!outer||outer&&i===0&&abs(u)<11.88){
              B(u,hi-.452,v+side*.164,step-.025,.068,.124,0xced3d3,steel);
              if(!outer&&[5,6,7,14,21,22,23,24,25].includes(k)){
                const J=hi-.463;
                for(let s of signs)R(u+s*step*.463,J,d,u+s*step*.463,J-.146,d-.907,.048,chalk);
                B(u,J-.138,d-.902,step,.044,.067,silver,steel);
                quad(darkGlass,0x4a5b63,P(a,J-.139,d-.895),P(b,J-.139,d-.895),P(b,J,d),P(a,J,d))
              }
            }
         }
       }
       for(let sign of signs){
         B(sign*(wide-.043),(top+low)*.5,v+.016,.139,top-low,.246,white,steel);
         for(let [lo,hi] of floors){
            B(sign*(wide+.013),(lo+hi)*.5,v*.857,.086,hi-lo,1.307,0x2e404b,darkGlass);
            B(sign*(wide+.027),lo-.022,v*.85,.146,.098,1.412,white,steel)
         }
       }
     }
     panel(pressLegend,0,23.752,front-.151,27.17,2.49);
     panel(entryLegend,0,14.674,back+.127,22.05,1.904,1);
     // Door towers behind the upper seating have a semicircular outer wall,
     // square returns, and a horizontal joint every 30 cm.
     for(const sign of signs){
        const away=sign*22.664,center=.422,r=2.769,bottom=4.23,high=27.465;
        const at=(theta,h)=>P(away+sign*r*cos(theta),h,center+r*sin(theta));
        const pointAt=(theta,h,L)=>{
          const p=at(theta,h),normal=P(sign*cos(theta),0,sin(theta)).sub(P(0,0,0)).normalize();
          point(ribWall,p,normal,pigment(0xede9df),h<5?.72:1,L,(h-bottom)/.302)
        };
        const k=ribWall.count,count=28;
        for(let j=0;j<=count;j++){
           const a=sign*(-quarter+pi*j/count);
           pointAt(a,bottom,j/4);pointAt(a,high,j/4);
           const h=k+2*j;if(j<count)ribWall.idx.push(h,h+1,h+2,h+2,h+1,h+3);
           if(j>0)triangle(stone,0xc7c2b7,P(away,high,center),at(a,high),at(a-sign*pi/count,high));
        }
        const si=sign*19.17;
        for(let s of signs){
           let near=center+s*r;
           const right=s*sign>0?away:si,left=s*sign>0?si:away;
           quad(ribWall,0xede9df,P(left,bottom,near),P(right,bottom,near),P(right,high,near),P(left,high,near),[0,0,3.4,(high-bottom)/.302]);
           B(away,(high+bottom)*.5,near,.082,high-bottom,.057,chalk,steel);
           B(sign*19.416,(high+bottom)*.5,near,.224,high-bottom,.128,warm,stone)
        }
        B(sign*20.981,high-.05,center,3.55,.103,2*r,0xc2bdad,stone);
        const u=sign*20.667;
        B(u,24.343,center,2.936,5.966,5.417,0xbab4a6,stone);
        B(u,26.004,center+2.737,1.205,2.284,.054,0x303638,steel);
        B(u,26.015,center+2.774,1.001,2.093,.067,0xe1e6e1,steel);
        R(u,26.438,center+2.81,u,26.438,center+2.89,.311,iron,steel,12,.311,true);
        B(sign*20.098,15.734,-3.12,1.207,.256,4.113,warm);
        B(sign*20.086,15.738,-3.16,1.213,.109,4.16,0x883135,steel);
        fence(P(sign*20.689,15.862,-5.18),P(sign*20.689,15.862,-1.04),.984);
        // Red girder pedestrian links below the seats.
        B(sign*19.15,7.42,-6.24,2.36,.28,9.319,0x902636,steel);
        B(sign*19.15,7.56,-6.24,2.34,.103,9.33,ash);
        for(let r of signs)fence(P(sign*19.15+r*1.149,7.607,-10.81),P(sign*19.15+r*1.149,7.607,-1.664),.996);
     }
     // South elevator cap, rooftop plant and service access covers.
     B(-18.07,26.734,.742,3.06,4.716,4.955,0xbd3e2d,steel);
     B(-18.07,29.117,.742,3.165,.127,5.075,0xe45d3d,steel);
     for(let y of [25.23,26.155,27.198,28.253])B(-18.07,y,3.234,3.055,.021,.031,0x8d3429,steel);
     B(-17.868,27.984,-1.753,1.072,1.984,.125,0x912c22,steel);
     for(const u of [-7.37,6.85]){
        B(u,24.75,.49,3.843,.43,2.774,smoke,steel);
        B(u,25.84,.60,3.755,1.604,2.605,0xe6e8e6,steel);
        B(u,26.691,.61,3.913,.132,2.725,0xe8e8e4,steel);
        for(let s of signs){
          const v=.61+s*1.328;
          B(u,25.987,v,3.296,1.057,.066,0x253037,steel);
          for(let j=0;j<9;j++)B(u,25.525+j*.118,v+s*.046,3.286,.023,.026,ash,steel,FRONT|BACK|TOP);
          B(u,25.981,v+s*.058,.067,1.176,.13,chalk,steel)
        }
        for(let p of signs){
           R(u+p*.82,26.741,.53,u+p*.82,26.914,.53,1.242,ash,steel,14,1.242,true);
           R(u+p*.82,26.916,.53,u+p*.82,26.948,.53,1.094,iron,steel,14,1.094,true)
        }
     }
     for(const u of [-13.96,-4.092,12.31,16.28]){
       B(u,24.808,-1.365,.736,.69,.854,0xa3a5a2,steel);
       B(u,25.248,-1.365,.928,.194,1.102,0xd5d5cc,steel)
     }
     for(let u of [-18.9,18.9]){
        R(u,25.55,4.25,u,26.602,4.25,.061);
        R(u,26.586,4.25,u,26.59,5.502,.073);
        B(u,26.475,5.47,.225,.178,.217,smoke,steel)
     }
     // A deep open colonnade below the gate name. Circular holes in the
     // precast webs reveal the shaded mezzanine, not an image on the wall.
     B(0,8.924,-2.242,38.627,8.976,3.47,0x4a555a,stone);
     B(0,7.04,2.219,39,.295,5.011,0xbeb9b0,stone);
     for(let i=0;i<5;i++){
        const a=(i-2)*7.512;
        B(a,11.215,-.36,5.19,3.16,.191,0x142937,darkGlass);
        B(a,12.98,1.47,3.34,.09,.19,0xfaf8dc,lenses);
        for(let s of signs)B(a+1.73*s,11.019,-.118,.133,3.344,.297,smoke,steel);
        B(a,7.982,4.378,7.39,2.55,.479,0xd3cec2,stone);
        const y=11.21,v=3.995,rx=3.759,ry=2.066,rr=1.627;
        function arc(k,edge,w){
          const t=k*pi/16,c=cos(t),s=sin(t),d=edge?1/max(abs(c)/rx,abs(s)/ry):rr;
          return P(a+c*d,y+s*d,v+w)
        }
        for(let k=0;k<32;k++){
           quad(stone,0xb6afa4,arc(k,true,0),arc(k+1,true,0),arc(k+1,false,0),arc(k,false,0));
           quad(stone,ash,arc(k,false,0),arc(k+1,false,0),arc(k+1,false,-.307),arc(k,false,-.307))
        }
        B(a+rx,9.768,3.05,.211,6.995,3.251,0xe5e3dc,stone);
        if(i%2===0){
          const id=3+i/2;
          B(a,8.209,4.724,4.84,2.812,.247,0x25323b,steel);
          for(let s of signs){
            B(a+s*1.18,8.195,4.858,2.29,2.738,.041,0x8d2935,steel);
            B(a+s*1.18,8.67,4.884,2.104,1.33,.035,0x2b3341,darkGlass);
            B(a+s*1.148,8.083,4.913,2.224,.045,.082,silver,steel)
          }
          for(let k=-2;k<=2;k++)B(a+k*1.173,8.14,4.928,.075,2.778,.112,red,steel);
          B(a,9.647,4.926,5.735,.245,1.117,0xbebdb6,steel);
          B(a,9.624,5.485,5.708,.057,.126,red,steel);
          gateDisk(f,id,a,10.33,4.713,.529);
          gates.push([a,id])
        }else{
          B(a,8.24,4.779,6.742,1.313,.152,white,steel);
          panel(bands[i],a,8.26,4.881,6.45,1.204,1)
        }
     }
     B(0,6.834,5.98,39.199,.18,3.92,warm);
     for(let u of [-18.932,-12.273,-2.863,2.831,12.23,18.909]){
       const y=terrain(74.884,-u+.04);
       R(u,y+.921,10.124,u,7.937,5.74,.054);
       R(u,y+.643,10.124,u,7.647,5.74,.033);
       R(u,6.821,6.37,u,7.877,6.37,.063);
       R(u,y-.075,9.906,u,y+.951,9.906,.063)
     }
     // Ticket and service openings are recessed on the concourse face.
     for(let j=-2;j<=2;j++){
        const u=j*7.457;
        B(u,5.811,-4.059,5.412,2.82,.16,0x343635,steel);
        B(u,6.21,-4.125,4.965,1.585,.19,0x23303b,darkGlass);
        for(let k=-3;k<=3;k++)B(u+.717*k,6.24,-4.205,.055,1.643,.106,iron,steel);
        B(u,5.49,-4.488,5.49,.129,.781,silver,steel);
        B(u,7.326,-4.568,5.81,.265,1.347,red,satin);
        panel(j===0?legend('CONCESSIONS',384,48,'#802139'):bands[(j+2)%bands.length],u,7.331,-5.252,5.74,.258)
     }
  }
  eastMedia();
