
  // Score displays show a neutral preset. No broadcast, donor advertising
  // or field photography is baked into the scene.
  function scorePanel(north){
    return label(north?1080:608,north?472:186,'#0b1427',(c,w,h)=>{
       const grad=c.createLinearGradient(0,0,w*.326,h);
       grad.addColorStop(0,'#1c4775');grad.addColorStop(.57,'#123662');grad.addColorStop(1,'#172239');
       c.fillStyle=grad;c.fillRect(0,0,w,h);
       c.fillStyle='#111827';c.fillRect(0,0,w,.157*h);
       c.fillStyle='#932038';c.fillRect(0,h*.841,w,h*.169);
       c.fillStyle='#c2253b';c.fillRect(0,h*.143,w,h*.018);
       for(let s of signs){
          c.fillStyle=s>0?'#203756':'#802238';
          c.beginPath();c.moveTo(w*(.5+s*.5),h*.17);c.lineTo(w*(.5+s*.203),h*.17);c.lineTo(w*(.5+s*.255),h*.829);c.lineTo(w*(.5+s*.5),h*.829);c.fill();
          c.fillStyle='#e9e6cf';c.fillRect(w*(.5+s*.334),.338*h,w*.039,h*.008);
          text(c,s>0?'GUEST':'HOME',w*(.5+s*.349),h*.267,w*.164,h*.071,'#fffcf5',null,7);
          text(c,'0',w*(.5+s*.349),h*.578,w*.111,h*.369,'#f8f8f1')
       }
       text(c,north?'STONY BROOK':'LAVALLE STADIUM',w*.5,h*.077,w*.373,h*.092,'#f2eee5',null,6);
       text(c,'15:00',w*.5,h*.466,w*.355,h*.215,'#fff8e9',null,1,'bold 100px Consolas,monospace');
       text(c,'QTR  1',w*.5,h*.696,w*.154,h*.064,'#c3deff',null,7);
       text(c,north?'STONY BROOK UNIVERSITY':'KEHOE FAMILY SCOREBOARD',w*.5,h*.916,w*.594,h*.073,'#f8f6f3',null,6);
       c.fillStyle='rgba(0,0,0,.197)';
       for(let y=0;y<h;y+=3)c.fillRect(0,y,w,.768);
       for(let x=0;x<w;x+=3)c.fillRect(x,0,.642,h)
    })
  }
  const videoFace=scorePanel(true),clockFace=scorePanel(false);
  {
    const y=13.753,z=-74.114,w=16.66,h=7.351;
    B(0,y,z,w,h,.604,0x17202a,steel);
    F.panel(videoFace,0,y,z+.323,w-.246,h-.238,1,cast);
    B(0,17.502,z-.08,w+.454,.153,.734,iron,steel);
    B(0,10.027,z-.14,w+.244,.125,.887,ink,steel);
    B(0,9.866,z-.112,w-.355,.231,.095,0x172742,steel);
    for(let n of [-7.433,-3.605,0,3.605,7.433]){
       const a=gardenY(n,z-.51,-.121),b=17.354;
       B(n,(a+b)*.5,z-.526,.305,b-a,.425,ink,steel);
       B(n,a+.276,z-.526,.69,.71,.843,washed,stone);
       R(n,a+2.488,z-.5,n,10.048,z-1.643,.124,iron,steel);
       B(n,a+.477,z-.436,.454,.162,.603,smoke,steel)
    }
    for(let y of [10.054,13.729,17.352])B(0,y,z-.613,w,.174,.233,iron,steel);
    for(let j=0;j<9;j++)for(let n of [0,1]){
       const u=(j-4)*1.825;
       B(u,11.91+n*3.608,z-.435,1.786,3.574,.147,j%3===1?0x41494b:0x353d40,steel);
       for(let d of [0,.103,.206])B(u,10.76+d+3.608*n,z-.537,1.051,.051,.061,ink,steel,FRONT|TOP)
    }
    // Rear service platform, cage and ladder are visible from the training hall.
    B(0,10.032,z-1.145,w,.11,1.395,iron,steel);
    F.guard(-w*.5,w*.5,10.101,z-1.829,1.052,smoke,false);
    for(let s of signs){
       R(s*.327-3.607,5.785,z-1.914,s*.327-3.607,11.128,z-1.914,.078,silver);
       F.fence(P(s*w*.5,10.101,z-1.816),P(s*w*.5,10.101,z-.355),1.052,smoke,false)
    }
    for(let j=0;j<15;j++)R(-3.957,5.835+j*.285,z-1.914,-3.253,5.835+j*.285,z-1.914,.042,silver);
    // South board sits above the field-side edge of the clerestory.
    const back=79.812;
    B(0,14.006,back,7.902,2.614,.477,ink,steel);
    F.panel(clockFace,0,14.006,back-.258,7.683,2.381,-1,cast);
    for(let j=0;j<7;j++){
       const u=(j-3)*1.065;
       for(let v of [13.45,14.569]){
          B(u,v,back+.279,1.026,1.04,.189,0xbdc7c9,steel);
          for(let i of [-1,1])B(u,v+i*.357,back+.393,.823,.042,.059,0x6d7778,steel)
       }
       B(u-.483,14.024,back+.424,.092,2.297,.094,iron,steel)
    }
    for(let y of [12.739,13.972,15.242])B(0,y,back+.453,7.96,.087,.19,iron,steel);
    for(let x of [-3.554,-1.789,0,1.789,3.554]){
       B(x,13.495,back+.551,.135,3.664,.161,ink,steel);
       R(x,14.425,back+.506,x,12.911,back+1.774,.116,iron,steel)
    }
    // Three white poles on the north-west concourse.
    for(const [x,z,h] of [[-42.56,-69.37,11.23],[-39.83,-71.56,12.724],[-37.1,-73.75,11.23]]){
       const y=terrain(x,z);
       R(x,y-.12,z,x,y+h,z,.187,aluminum,steel,7,.099,true);
       R(x,y+h-.098,z,x,y+h+.099,z,.191,0xad9055,steel,6,.131,true);
       R(x,y-.09,z,x,y+.378,z,.54,warm,stone,8,.416,true)
    }
  }
  // Seven high masts located from the 2024 returns. Facing and lens pitch
  // vary at each bank. Heads are tapered reflectors with separate flat glass.
  const poles=[
    [-66.629,.633,34.32,[3,3]],[-59.384,65.659,33.6,[3]],[-59.31,-67.873,34.19,[3]],
    [63.892,-65.606,35.40,[3]],[63.932,28.822,35.44,[3,2,2]],
    [64.08,65.809,35.55,[3]],[64.267,-28.709,35.39,[3,2,2]]
  ];
  const optical=label(196,196,'#39434d',(c,w,h)=>{
     const g=c.createRadialGradient(96,94,6,98,98,98);
     for(const [t,col] of [[0,'#fffceb'],[.115,'#e4e4d5'],[.18,'#b7b6af'],[.245,'#8898a0'],
       [.46,'#ede9df'],[.63,'#adc0cc'],[.75,'#798d9b'],[.81,'#263445'],[.85,'#495668'],
       [.865,'#1a2638'],[.88,'#d3d9dc'],[.927,'#b2babd'],[.954,'#4d5963'],[1,'#39434d']])g.addColorStop(t,col);
     c.fillStyle=g;c.fillRect(0,0,w,h);
     c.translate(w*.5,h*.5);
     for(let i=0;i<24;i++){
        c.rotate(tau/24);c.fillStyle=i%3===0?'rgba(245,248,251,.36)':'rgba(48,67,80,.19)';
        c.beginPath();c.moveTo(1,26);c.lineTo(9,74);c.lineTo(-1,74);c.fill()
     }
     c.strokeStyle='rgba(249,250,245,.74)';c.lineWidth=6.35;
     c.beginPath();c.arc(0,0,62,3.753,5.09);c.stroke();
     c.fillStyle='#fffbea';c.fillRect(-6.29,-17.1,12.58,34.2)
  });
  function discFace(center,axis,d,col,b,n=10){
     axis=axis.clone().normalize();
     const k=b.count,c=pigment(col);
     const u=V(0,0,0).crossVectors(up,axis).normalize(),v=V(0,0,0).crossVectors(axis,u);
     for(let i=0;i<n;i++){
        const a=i*tau/n,p=center.clone().addScaledVector(u,d*.5*cos(a)).addScaledVector(v,d*.5*sin(a));
        point(b,p,axis,c,.917+.083*sin(a),mix(optical[0],optical[2],.5+.499*cos(a)),mix(optical[1],optical[3],.5+.499*sin(a)));
        if(i>=2)b.idx.push(k,k+i-1,k+i)
     }
  }
  function lightTower(x,z,top,layers){
     const aim=z*(abs(z)>40?.447:.576),range=hypot(x,z-aim);
     const f=frame(x,z,atan2(-x,z-aim)),{P,B,R}=f;
     const y=terrain(x,z),tip=top-.307;
     let bottom=y-.234;
     for(let i=0;i<14;i++){
       const a=i*tau/14;
       bottom=min(bottom,terrain(x+.58*cos(a),z+.58*sin(a))-.102)
     }
     R(0,bottom,0,0,y+.758,0,1.092,0xa29b91,stone,10,.987,true);
     R(0,y+.725,0,0,y+.899,0,.837,0x89969c,steel,10,.859,true);
     R(0,y+.895,0,0,y+.946,0,.658,0x636c74,steel,10,.578);
     for(let i=0;i<6;i++){
       const a=i*tau/6,u=.365*cos(a),v=.365*sin(a);
       R(u,y+.895,v,u,y+.966,v,.066,0x4e5861,steel,6,.063,true)
     }
     R(0,y+.781,0,0,top-.045,0,.574,0xaebac1,steel,10,.298,true);
     for(let a of [y+6.149,y+13.217,top-4.57]){
       const w=.598-(a-y)/(top-y)*.275;
       R(0,a,0,0,a+.184,0,w+.019,0x8e9da7,steel,9,w+.012)
     }
     B(.298,y+1.744,.091,.264,1.102,.46,0x74838b,steel);
     R(.191,y+2.26,.19,.105,top-.194,.121,.029,ash,steel,4);
     for(let i=0;i<layers.length;i++){
        const count=layers[i],Y=tip-(i===0?0:i===1?3.915:6.674),deck=Y-(count-1)*.969-.821;
        B(0,deck,.525,3.21,.088,1.156,0x8e9797,steel);
        B(0,deck-.072,.525,.768,.11,.995,0x646f79,steel);
        for(let s of signs)R(s*.939,deck-.044,.528,s*.108,deck-.563,.044,.074,iron);
        for(let s of signs){
           const a=1.54*s;
           R(a,deck,.983,a,Y+.088,.983,.052,aluminum);
           R(a,deck,.996,a,Y-.047,-.052,.047,silver);
           R(a,deck,.991,-a,Y-.146,.991,.04,aluminum,steel,4);
           R(a,deck,.06,s*.29,Y-.316,.061,.061,0xa5b4b9);
           B(a,deck+.611,.539,.046,.05,1.014,aluminum,steel)
        }
        R(-1.574,Y+.063,.986,1.574,Y+.063,.986,.076,silver);
        R(-1.575,deck+.614,.985,1.575,deck+.614,.985,.052,silver);
        for(let j=0;j<count;j++){
           const H=Y-j*.969;
           R(-1.918,H,.03,1.918,H,.03,.121,0xa0acb1,steel,6);
           for(let s of signs)for(let k=0;k<3;k++){
              const u=s*(.395+.64*k),A=P(u,H+.033,-.024);
              const tilt=atan2(H-.061,range)+.077*(j-.5*(count-1))+.073*(i-.5*(layers.length-1));
              const a=s*(.074+.114*k);
              const dir=P(sin(a)*cos(tilt),-sin(tilt),-cos(a)*cos(tilt)).sub(P(0,0,0));
              const rim=A.clone().addScaledVector(dir,.517),end=A.clone().addScaledVector(dir,.586);
              tube(A,rim,.166,0xb9c1c1,steel,10,.568);
              tube(rim,end,.572,0x768a93,steel,10,.586);
              discFace(end,dir,.588,0xf4f8f8,lenses)
           }
        }
     }
  }
  for(const prop of poles)lightTower(...prop);
