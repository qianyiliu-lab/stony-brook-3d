
  // Field hardware uses the same yard and sideline references as the map.
  const yellow=0xffdc28,signal=0xef5821;
  const benchFootprints=[];
  for(let s of signs){
    const z=s*54.864,pad=s*56.706,cross=3.102;
    R(0,.013,pad,0,2.113,pad,.146,yellow,steel,8);
    R(0,.049,pad,0,1.962,pad,.424,0x841729,satin,10,.406,true);
    for(let y of [.187,1.788])R(0,y,pad,0,y+.065,pad,.437,0xa61934,satin,10);
    const arc=t=>P(0,2.083+1.02*sin(t),z+s*(.822+1.02*cos(t)));
    for(let i=0;i<7;i++)tube(arc(i*quarter/7),arc((i+1)*quarter/7),.132,yellow,steel,7);
    R(0,cross,z+.849*s,0,cross,z,.135,yellow,steel,8);
    R(-2.873,cross,z,2.873,cross,z,.122,yellow,steel,8,.122,true);
    for(let k of signs){
       const x=2.819*k;
       R(x,cross,z,x,10.837,z,.106,yellow,steel,8,.088,true);
       R(x,10.839,z,x+.195,10.749,z-.048,.042,0xf06d27,satin,5,.022,true);
       for(let v of [45.72,54.875])B(24.489*k,.268,v*s,.116,.449,.116,signal,satin,TOP|FRONT|BACK|SIDES);
       for(let v of [28.2,21.03,13.215]){
          const x=(s<0?35.447:34.638)*s,z=v*k,f=frame(x,z,-s*quarter);
          const {B,R}=f,y=turfY(x,z)+.004;
          B(0,y+.457,0,5.824,.092,.451,s<0?0xa4474a:aluminum,steel);
          B(0,y+.758,.211,5.844,.321,.087,s<0?red:0xb8bbb3,steel);
          for(let a of [-1,1]){
             B(0,y+.758+a*.054,.165,5.839,.011,.011,s<0?wine:0x999a94,steel,FRONT|TOP);
             B(0,y+.498,a*.088,5.814,.013,.011,s<0?wine:0xa7a8a0,steel,TOP)
          }
          for(let u of [-2.188,0,2.188]){
             R(u,y+.191,.152,u,y+.723,.172,.054,ash);
             R(u,y+.02,-.191,u,y+.415,.094,.065,ash);
             R(u,y+.02,.254,u,y+.812,.262,.064,ash);
             R(u,y+.025,-.255,u,y+.025,.334,.057,ash)
          }
          benchFootprints.push([x,z,.542,3.152])
       }
    }
    const f=frame(s*34.94,s*5.196,-s*quarter);
    const {B:Rack,R:Cyl}=f;
    const h=turfY(s*34.94,s*5.196)+.018;
    Rack(0,h+.864,0,2.136,.075,.759,white,steel);
    for(let a of signs){
       Cyl(a*.863,h,-.313,a*.863,h+.815,.311,.042,ink);
       Cyl(a*.863,h,.313,a*.863,h+.815,-.311,.042,ink)
    }
    for(let u of [-.572,.119,.689]){
       const c=u<0?0xe26f26:0xb93128;
       Cyl(u,h+.888,0,u,h+1.434,0,.383,c,satin,8,.415,true);
       Cyl(u,h+1.424,0,u,h+1.516,0,.451,white,satin,8,.415,true);
       Rack(u,h+1.049,-.22,.071,.069,.115,white,steel)
    }
    benchFootprints.push([s*34.94,s*5.196,.631,1.27])
  }
  // North public service building. Distinguish the deep serving opening,
  // pale stone panels and a recessed pedestrian passage from solid walls.
  const concessionSign=legend('CONCESSIONS',396,54,null,'#163444',6);
  const restroomSign=legend('RESTROOMS',334,54,null,'#163444',6);
  {
    const west=-41.83,east=-10.17,x=(west+east)*.5,w=east-west;
    const front=-88.278,back=-105.025,z=(front+back)*.5,d=front-back;
    const pale=0xe8e6e1;
    B(x,7.843,z-1.569,w,4.692,d-3.14,pale,steel);
    B(x,9.882,z,w,.41,d,0xd6dbdc,steel);
    for(let s of signs){
       const X=x+s*(w*.5-.101),Z=z+s*(d*.5-.106);
       B(X,8.909,front-1.708,.189,2.39,3.226,pale,steel);
       B(X,10.507,z,.214,1.127,d,0xc4c9c7,stone);
       B(x,10.507,Z,w,1.129,.216,0xe7e8e4,steel);
       B(X,11.081,z,.302,.11,d+.111,0xbcbfbb,steel);
       B(x,11.088,Z,w+.111,.119,.321,0xbcbfbb,steel)
    }
    quad(steel,0xc5c4c2,P(west,10.348,front),P(east,10.348,front),P(east,10.212,z),P(west,10.212,z));
    quad(steel,0xbfc0bd,P(west,10.212,z),P(east,10.212,z),P(east,10.339,back),P(west,10.339,back));
    for(const [u,v] of [[-36.3,-98.61],[-33.26,-99.074],[-30.31,-96.61],[-25.615,-94.71],[-21.38,-92.15],[-15.368,-92.074]]){
       B(u,10.537,v,1.119,.431,1.07,0xafb5b4,steel);
       B(u,10.916,v,.991,.582,.904,0xd4d4d1,steel);
       B(u,11.324,v,1.131,.271,1.176,0xe4e1d6,steel);
       for(let s of signs){
          B(u,10.938,v+s*.471,.854,.345,.057,smoke,steel);
          for(let j=0;j<3;j++)B(u,10.815+j*.118,v+s*.513,.901,.034,.055,washed,steel,TOP|FRONT|BACK)
       }
    }
    B(x,9.384,front-.568,w,1.541,1.113,pale,steel);
    for(let i=0;i<18;i++){
       const u=west+w*(i+.5)/18;
       B(u,9.79,front+.069,w/18-.018,2.419,.174,0xe1e5e6,steel,FRONT|BACK|SIDES,.889+.101*random())
    }
    for(let [a,b] of [[west,-38.165],[-30.341,-21.363],[-14.367,east]]){
       const t=(a+b)*.5,W=b-a;
       B(t,7.146,front-1.535,W,3.214,3.287,pale,steel);
       for(let j=0;j<5;j++){
          const n=round(W/1.52),h=6.259+j*.518;
          for(let i=0;i<n;i++){
             B(a+(i+.5)*W/n,h,front+.142,W/n-.017,.504,.101,pale,steel,BACK|TOP,.73+.189*random())
          }
       }
    }
    const h=6.103;
    B(-34.253,7.287,front-2.129,7.847,2.745,.119,0x212729,steel);
    B(-34.253,6.688,front-1.687,7.847,1.184,1.01,0x5a6062,steel);
    B(-34.253,7.188,front-.969,7.946,.115,.832,0xcdd0ca,steel);
    for(let j=-2;j<=2;j++)B(-34.253+j*1.939,7.955,front-1.158,.073,1.379,.072,smoke,steel);
    B(-34.253,8.549,front-1.035,7.868,.102,1.983,0x646967,steel);
    B(-17.865,7.543,front-2.904,7.074,2.925,.396,night,steel);
    B(-17.865,h+.045,front-1.088,7.123,.147,4.104,0xc4c3ba,stone);
    for(let s of signs){
       B(-17.877+s*2.079,7.246,front-2.608,1.004,2.208,.26,0x364550,steel);
       B(-17.877+s*2.079,7.289,front-2.456,.823,1.977,.079,0x303b41,steel);
       B(-17.877+s*1.721,7.093,front-2.38,.096,.072,.103,silver,steel)
    }
    F.panel(concessionSign,-34.23,9.553,front+.188,8.166,.976,1);
    F.panel(restroomSign,-17.771,9.553,front+.188,6.843,.976,1);
    // Slim cantilever covers the west utility walk.
    B(west-1.066,9.17,z,2.198,.175,13.42,0xbbc1c3,steel);
    for(let v of [-102.891,-96.273,-90.172])B(west-2.011,7.565,v,.108,3.156,.129,0x98a4ad,steel);
    for(let s of signs)for(let u of [-34.29,-17.86]){
       const X=u+s*2.951;
       R(X,6.001,front+1.127,X,6.962,front+1.127,.14,0x99372d,steel,7,.14,true)
    }
    for(let x of [-35,-31,-27,-23,-19,-15]){
       B(x,10.309,-86.968,1.094,.155,2.751,0xc1c5c4,steel);
       B(x,10.479,-85.735,1.064,.249,.332,0xd8deda,steel)
    }
  }
  function picnicTable(x,z,a=0,col=0xa0333e){
     const f=frame(x,z,a),{B,R}=f,y=gardenY(x,z,.062);
     for(let j=-2;j<=2;j++)B(0,y+.822,j*.141,1.936,.061,.133,col,steel,TOP|FRONT|BACK|SIDES);
     for(let s of signs){
        B(0,y+.478,s*.795,1.936,.065,.331,col,steel);
        for(let i of signs){
           R(i*.592,y-.075,s*.617,i*.592,y+.792,-s*.22,.078,silver,steel,4);
           R(i*.592,y+.392,s*.814,i*.592,y+.416,0,.075,silver,steel,4);
        }
     }
  }
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)picnicTable(-29.427+3.017*i,-83.011+j*2.904,.06*(j-i*.5));
  for(let i=0;i<3;i++)picnicTable(12.1+i*4.881,-93.51+i*2.914,.286,0xad845b);
