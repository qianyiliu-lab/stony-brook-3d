// Staller Center for the Arts. Roof elevations and stair landings use the
// measured local datum, rather than an extrusion of the whole OSM polygon.
function theatreFrontage(F,b){
 const {T,A,plane,hatch,ribbon,toGrid,roll,one,raw,pc,clay,common,clinker,cstone,concrete,metal,silver,interior,
        grille,clear,glare,clerestory,trim,vent,rubber,alloy,light}=F;
 const stage=plane(A),{B,glazed,frame,pane,inscription,runoff}=stage,p=b.p.map(toGrid);
 const lobby=-4.17,musicRoof=8.07,artsRoof=12.62,hallRoof=13.12,flyRoof=17.98;
 const bronze=0x312f30,beam=0x3f3e40,capTone=0x514841,paving=raw(cstone,1.13);
 const rect=(x1,z1,x2,z2)=>[[x1,z1],[x1,z2],[x2,z2],[x2,z1]];
 const side=plane(A,48.55,0,pi/2);
 const east=plane(A,76.70,0,-pi/2);
 // Recital block and lower portions of the main theatre. Openings to the
 // two-story lobby are omitted from the perimeter at construction time.
 const shallow=[[48.55,-54.4],[48.55,-92.49],[44.94,-92.49],[44.94,-97.38],
      [16.15,-97.38],[16.15,-98.43],p[6],p[7],p[8],p[9],p[10],[-15.56,-54.4]];
 hatch(A,shallow,musicRoof,0x59585f,[rect(16.55,-96.97,44.60,-61.76)]);
 const perimeter=(a,b,y0,y1,band=false)=>{
  let w=hypot(a[0]-b[0],a[1]-b[1]),r=ribbon(A,a,b,y0,y1,common,clay,.366);
  r.B(w/2,y1+.057,-.117,w+.076,.145,.459,capTone,metal);
  if(band){
   const count=Math.max(1,Math.round(w/5.84)),sw=w/count;
   for(let j=0;j<count;j++){
    let x=(j+.5)*sw;
    r.glazed(x,.094,sw-.804,y1-4.246,y1-2.63,3,{bar:.102,depth:.099});
    r.B(x,y1-3.399,.023,sw-.91,1.575,.051,one([0x3d4c57,0x55646a,0x70685a]),interior);
    r.B(x,y1-4.283,.069,sw-.727,.08,.206,vent,metal)
   }
  }
  return r;
 };
 for(let j=0;j<shallow.length-1;j++){
  // The fly tower is continuous with the main house beneath the stage grid.
  if(j!==3)perimeter(shallow[j],shallow[j+1],-9.37,musicRoof,[7,8,10].includes(j))
 }
 const up=rect(16.18,-97.44,44.98,-61.33);
 const high=rect(16.18,-109.13,44.98,-97.3);
 for(let [ring,h,floor] of [[up,hallRoof,musicRoof-.4],[high,flyRoof,-8.35]]){
  hatch(A,ring,h,0x53545a);
  for(let j=0;j<4;j++){
   let a=ring[j],d=ring[(j+1)%4];
   const wall=perimeter(a,d,h===flyRoof&&j===1?hallRoof-.5:floor,h);
   let w=hypot(a[0]-d[0],a[1]-d[1]);
   for(let x=4.22;x<w-.65;x+=8.26)wall.B(x,(h+musicRoof)*.5,.008,.029,h-musicRoof,.018,0xa49484,interior);
  }
 }
 // The west acoustic wing has four separate high ribbon windows over the
 // masonry return to the auditorium and a deep shadowed joint at the end.
 B(-.78,-2.935,-54.63,29.58,11.71,.46,common,clay);
 B(-.78,6.45,-54.63,29.58,3.24,.46,common,clay);
 for(let i=0;i<4;i++){
  const q=-6.99+5.27*i;
  B(q-2.634,3.874,-54.63,.711,1.929,.46,common,clay);
  glazed(q,-54.62,4.59,2.94,4.87,3,{room:true,shade:.49,bar:.087,split:3.48,depth:.15});
  B(q,2.936,-54.52,4.639,.078,.432,0x736459,metal);
 }
 B(-12.6,3.884,-54.63,5.96,1.935,.461,common,clay);
 B(12.05,3.884,-54.63,1.486,1.935,.461,common,clay);
 B(-.79,8.117,-54.547,29.68,.135,.558,capTone,metal);
 for(let [x,w]of [[13.49,6.42],[46.18,4.8]]){
  B(x,-.46,-54.565,w,17.084,.638,common,clay);
  B(x,8.127,-54.575,w+.035,.157,.755,capTone,metal);
  B(x-w/2+.188,1.964,-54.24,.034,12.05,.022,0xc3afa1,interior)
 }
 // Soffit and lintel with a soldier course and paired light-colored joints.
 B(30.42,5.422,-53.156,27.99,5.428,3.201,new T.Color().setRGB(1.749,2.303,1.953),clay);
 runoff(30.42,5.422,-51.552,27.99,5.428);
 B(30.42,8.186,-53.042,28.27,.153,3.358,capTone,metal);
 B(30.42,2.614,-53.086,27.97,.213,3.094,shadeColor(),pc);
 B(30.42,2.673,-51.563,27.987,.318,.06,clinker,clay);
 function shadeColor(){return raw(concrete,.64)}
 for(let j=0;j<267;j++)B(16.52+j*.1044,2.673,-51.524,.012,.31,.02,0xa78e7b,interior);
 for(let x of [17.16,26.47,27.009,35.91,36.437,43.9]){
  B(x,5.461,-51.554,.029,5.323,.012,0x988773,interior)
 }
 inscription(2,30.94,5.38,-51.529,10.9,.522,.047,0xeae6d7);
 for(let j=0;j<6;j++){
  let q=19.32+j*4.316;
  B(q,4.12,-51.311,.214,.195,.59,beam,metal);
  B(q,4.172,-50.986,.451,.231,.329,0x3b3d40,metal);
  B(q,4.066,-50.918,.349,.038,.196,0xbca07b,light)
 }
 // Mullion hierarchy includes transoms, deep returns and slim applied caps.
 for(let [x,w] of [[18.89,5.14],[42.18,4.27]]){
  glazed(x,-54.43,w,lobby+.045,2.567,2,{outer:.093,depth:.176,bar:.089,view:clear,split:.565});
  for(let h of [-3.46,-2.41,-.99,1.91])B(x,h,-54.393,w,.077,.113,bronze,metal)
 }
 for(let [x,f]of [[21.45,-1],[40.1,1]]){
  let r=plane(A,x,-53.587,-pi*.5*f);
  r.glazed(0,0,1.74,lobby+.04,2.567,1,{outer:.096,depth:.109,bar:.088,view:clear,split:.565});
  B(x,-.811,-52.736,.188,6.766,.21,bronze,metal)
 }
 // Two central leaves are swung inward. No full-width pane behind the door.
 const doorU=30.5,doorV=-52.75,leaf=1.115;
 for(const f of [-1,1]){
  const a=f<0?21.45:doorU+2*leaf,b=f<0?doorU-3*leaf:40.1;
  let w=b-a;
  glazed((a+b)*.5,doorV,w,lobby+.079,-1.621,3,{view:clear,outer:.101,bar:.083,split:-3.384});
  B((a+b)/2,lobby+.074,doorV,w,.166,.23,0x8b8072,metal)
 }
 for(let j of [-2.5,-1.5,1.5]){
  let q=doorU+j*leaf;
  frame(q,-2.933,doorV+.055,leaf,2.475,.109,.16,bronze);
  pane(q,-2.934,doorV+.027,leaf-.16,2.313,0x536a73,clear);
  B(q,-3.403,doorV+.114,leaf-.16,.123,.118,bronze,metal);
  B(q,-4.052,doorV+.109,leaf-.134,.231,.104,bronze,metal);
  B(q,-3.35,doorV+.187,leaf-.208,.041,.055,alloy,silver);
 }
 // Of five leaves the third and fourth open on the approach at u=30.50.
 for(let f of [-1,1]){
  let r=plane(A,doorU+f*leaf,doorV-.526,pi/2);
  r.frame(0,-2.933,0,leaf,2.475,.109,.111,bronze);
  r.pane(0,-2.934,0,leaf-.144,2.286,0x5d707a,clear);
  r.B(0,-3.43,0,leaf-.149,.132,.105,bronze,metal);
  r.B(0,-3.38,.093,leaf-.222,.061,.067,alloy,silver)
 }
 B(doorU-leaf*.5,-4.184,doorV,5*leaf,.067,.42,0x7c7b72,silver);
 B(30.775,-.826,-52.588,18.67,1.475,.608,paving);
 runoff(30.775,-.826,-52.28,18.67,1.475);
 B(30.775,-.874,-52.279,18.59,.022,.019,0x968878,interior);
 for(let i=0;i<4;i++){
  let w=(40.1-21.45)/4,q=21.45+w*(i+.5);
  glazed(q,doorV,w,-.126,2.621,2,{view:glare,outer:.088,depth:.17,bar:.061,split:1.7});
  B(q-w/2,1.173,doorV+.041,.162,2.805,.215,bronze,metal)
 }
 // Door to the external upper stair.
 for(let f of [-1,1]){
  let x=23.899+f*.548;
  frame(x,.105,doorV+.134,1.094,2.225,.084,.093,trim);
  pane(x,.111,doorV+.142,.924,2.07,0x35404b,glare);
  B(x,-.032,doorV+.192,.947,.094,.069,trim,metal)
 }
 // Graphic panels are original, fixed programme art. No borrowed posters.
 function poster(x,y,z,w,h,title,col,wide=false){
  const map=canvas(wide?1024:256,wide?256:384,(ctx,W,H)=>{
   ctx.fillStyle=wide?'#f8e9c9':'#dab981';ctx.fillRect(0,0,W,H);
   if(wide){
    let sky=ctx.createLinearGradient(0,0,W,H);sky.addColorStop(0,'#e3b269');sky.addColorStop(.57,'#d9894b');sky.addColorStop(1,'#973045');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#241933';ctx.textBaseline='middle';
    ctx.font='bold 36px Arial';ctx.fillText('S T A L L E R     /     M A I N   S T A G E',40,45);
    ctx.font='italic bold 140px Georgia';ctx.fillText('In Concert',29,153,588);
    ctx.save();ctx.translate(706,238);ctx.rotate(-.574);
    for(let i=0;i<16;i++) {
     ctx.fillStyle='#362337';ctx.fillRect(i*40,-131,40,192);
     ctx.fillStyle='#f3cf8d';ctx.fillRect(i*40+1,-130,38,187)
    }
    for(let i=0;i<15;i++)if(![2,6].includes(i%7)){
     ctx.fillStyle='#381731';ctx.fillRect(i*40+27,-132,24,114)
    }
    ctx.restore();
    ctx.fillStyle='rgba(41,21,21,.24)';
    for(let i=0;i<H;i+=3)ctx.fillRect(0,i,W,.71);
    for(let i=0;i<W;i+=3)ctx.fillRect(i,0,.59,H)
   }else{
    ctx.fillStyle=col;ctx.fillRect(13,12,W-26,H-24);
    ctx.fillStyle='#f9e7c8';ctx.textAlign='center';
    ctx.font='bold 13px Arial';ctx.fillText('ST A L L E R',W/2,44);
    ctx.save();ctx.beginPath();ctx.rect(16,57,W-32,193);ctx.clip();
    for(let j=0;j<12;j++){
     ctx.beginPath();ctx.ellipse(W*.5,H*.406,97,38,j*.207,0,2*pi);ctx.strokeStyle=j%3?'#ffe1aa':'#eba267';ctx.lineWidth=3;ctx.stroke()
    }ctx.restore();
    ctx.font='bold 43px Arial';ctx.fillText(title,W/2,307,W-42);
    ctx.font='14px Arial';ctx.fillText('CENTER FOR THE ARTS',W/2,344)
   }
  },false);
  let mt=mat('Staller • programme '+title,0xffffff,{map,emissive:0xffe6c8,emissiveMap:map,emissiveIntensity:wide?.53:.11});
  const o=mesh(A,'Staller • '+title,new T.PlaneGeometry(w,h),mt,false);
  o.position.set(...stage.p(x,y,z));o.rotation.y=-.157;
  B(x,y,z-.073,w+.092,h+.082,.112,wide?0x393335:0xa58457,metal)
 }
 poster(32.08,-.823,-52.1,6.99,1.365,'STALLER',null,true);
 for(let i=0;i<6;i++){
  let x=27.24+i*2.288;
  poster(x,.853,-53.039,.804,1.23,['LIVE','JAZZ','DANCE','ART','MUSIC','FILM'][i],['#705644','#433a3d','#7c3936','#846747','#514438','#533c33'][i]);
  B(x,1.975,-53.094,.016,1.078,.016,grille,metal)
 }
 // Exterior board-formed concrete staircase. Laser returns follow the rising
 // flights, the landing at -1.00 and the convex balustrade out to v=-47.4.
 const U0=13.24,U1=20.82,steps=20,run=(U1-U0)/steps,rise=3.17/steps;
 const stair=plane(A,0,0,pi/2);
 stair.wedge(-50.703,2.373,-U1,U1-U0,-1.462,lobby-.46,-1.178,lobby-.177,concrete,pc);
 for(let j=0;j<steps;j++){
  let x=U0+run*(j+.5),h=lobby+(j+1)*rise;
  B(x,h-.166,-50.699,run+.004,.332,2.229,paving);
  B(x-run*.5+.013,h+.004,-50.699,.031,.017,2.109,0x78705f,metal)
 }
 for(let v of [-51.892,-49.489]){
  stair.wedge(v,.233,-U1,U1-U0,-1.48,lobby-.48,-.008,lobby+.96,paving,pc);
  stair.wedge(v,.239,-U1,U1-U0,-.936,lobby+.072,-.918,lobby+.091,raw(concrete,.62),pc)
 }
 for(let x of [U0-.116,U1+.162]){
  B(x,x<U0?lobby+.35:-2.581,-50.69,.327,x<U0?1.42:3.178,2.168,concrete)
 }
 B(23.45,-1.235,-51.062,5.625,.476,3.623,paving);
 B(23.45,-.523,-49.584,5.633,.989,.332,paving);
 B(25.972,-.527,-50.705,.533,1.06,2.441,paving);
 B(25.905,-2.707,-49.134,.293,2.989,3.547,concrete);
 B(23.564,-2.804,-48.57,4.683,2.923,.269,raw(concrete,.832));
 B(21.647,-2.792,-48.425,.313,2.953,1.917,concrete);
 B(23.591,-2.881,-48.425,4.192,2.732,.039,raw(concrete,.825));
 runoff(23.564,-2.804,-48.396,4.683,2.91);
 runoff(23.564,-3.784,-48.392,4.683,.773);
 B(23.791,-1.248,-49.45,4.233,.491,4.233,0xc8bda9,plain,new T.CylinderGeometry(.5,.5,1,48));
 // Circular return and the formwork lines of the stair balcony.
 for(let j=0;j<52;j++){
  let q=pi*(j+.5)/52,x=23.791-2.094*cos(q),z=-49.45+2.094*sin(q);
  let section=plane(A,x,z,pi/2-q);
  section.B(0,-.715,0,.129,1.47,.159,raw(paving,.957+.074*roll()));
  section.B(0,-.763,.081,.134,.018,.006,0x958d7e,interior)
 }
 // Green canvas umbrella and slatted picnic table at the stair's foot.
 // Each gore bows between radial spars, with a separate vent cap.
 {
  const frame=new T.Group(),[X,,Z]=stage.p(17.68,0,-47.453);
  frame.name='Staller • terrace seating';
  frame.position.set(X,g(X,Z)+.03,Z);frame.rotation.y=-.197;
  A.add(frame);
  const r=new Fabric(T,frame);
  const oak=r.surface('Staller • oiled picnic slats',{roughness:.593});
  const steel=r.surface('Staller • park steel',{metalness:.437,roughness:.364});
  const sail=r.surface('Staller • parasol cloth',{roughness:.964,side:T.DoubleSide});
  const tub=(a,b,p=.019,shade=0x323539)=>r.rod(steel,shade,a,b,p,p,9);
  for(let j=-4;j<=4;j++){
   const col=one([0x77654d,0x584e41,0x594f46,0x6a584b]);
   if(!j){for(let f of [-1,1])r.block(oak,col,.467*f,.766,0,.863,.041,.071,0,.008)}
   else r.block(oak,col,0,.766,j*.079,1.819,.041,.071,0,.007)
  }
  for(let f of [-1,1]){
   for(let j=0;j<3;j++)r.block(oak,0x51453a,0,.463,(.579+j*.106)*f,1.826,.047,.101,0,.009);
   let x=.638*f;
   for(let s of [-1,1]){
    tub([x,.028,s*.544],[x,.708,s*.203],.031);
    tub([x,.403,s*.779],[x,.416,s*.232],.033);
    tub([x,.39,s*.767],[x,.091,s*.565],.021);
    tub([x,.052,s*.491],[x*.17,.72,s*.227],.019)
   }
   tub([x,.719,-.331],[x,.719,.331],.026);
   tub([x,.016,-.553],[x,.016,.553],.026)
  }
  tub([0,.034,0],[0,2.613,0],.022,0x817365);
  tub([0,1.71,0],[0,1.868,0],.046,0x253533);
  for(let i=0;i<8;i++){
   const ang=i*pi*.25;
   let pt=(f,t)=>[f*1.339*(cos(ang)*(1-t)+cos(ang+pi*.25)*t),
      2.62-.554*f+.081*f*(1-f)-.085*f*t*(1-t),
      f*1.339*(sin(ang)*(1-t)+sin(ang+pi*.25)*t)];
   tub([0,2.564,0],pt(1,0),.008);
   tub([0,1.78,0],pt(.679,0),.009);
   for(let j=0;j<6;j++)for(let k=0;k<4;k++){
    let a=.062+j*.938/6,b=a+.938/6,c=k*.25;
    r.quad(sail,pt(a,c),pt(a,c+.25),pt(b,c+.25),pt(b,c),i%2?0x307166:0x256964,1,
      [a,c],[.97,.99,.89,.86])
   }
  }
  r.rod(sail,0x335a4f,[0,2.577,0],[0,2.675,0],.212,.027,8);
  r.flush()
 }
 for(let x of [15.97,16.627,26.75,27.43]){
  let v=x<20?-48.65:-49.105,c=x>27||x<16?0x245287:0x253638;
  B(x,lobby+.49,v,.546,.963,.546,0x171b1f,metal,pole);
  for(let j=0;j<22;j++){
   let a=j*pi/11;
   B(x+.278*sin(a),lobby+.498,v+.278*cos(a),.052,.92,.042,c,metal,cube,-a)
  }
  for(let h of [.057,.935])B(x,lobby+h,v,.597,.083,.597,c,metal,pole)
 }
 // Arts wing. The high window band is carried over a real open undercroft.
 const wing=[[48.55,-92.49],[48.55,22.66],p[18],p[19],p[20],p[21],p[0],p[1]];
 hatch(A,wing,artsRoof,0x5a5a60);
 for(let j=1;j<wing.length;j++){
  let a=wing[j],d=wing[(j+1)%wing.length];
  if(j===6)continue;
  perimeter(a,d,-10.55,artsRoof,hypot(d[0]-a[0],d[1]-a[1])>10)
 }
 perimeter([48.55,-92.49],[48.55,-54.4],musicRoof-.24,artsRoof,true);
 const facadeBand=(r,begin,end,base,n,high)=>{
  let pitch=(end-begin)/n;
  const middle=(end+begin)/2,span=end-begin;
  r.B(middle,base+.484,-.247,span+.02,.968,.494,common,clay);
  r.B(middle,high-.941,-.247,span+.02,1.883,.494,common,clay);
  r.B(middle,high+.043,-.167,span+.059,.145,.52,capTone,metal);
  for(let j=0;j<n;j++){
   let x=begin+(j+.5)*pitch;
   for(let f of [-1,1])r.B(x+f*(pitch/2-.185),(base+high-.910)/2,-.247,.372,high-base-2.85,.494,common,clay);
   r.glazed(x,-.165,pitch-.708,base+.93,high-1.84,3,{room:true,shade:.49,bar:.102,depth:.154});
   r.B(x,base+.952,-.086,pitch-.657,.071,.301,vent,metal)
  }
 };
 facadeBand(side,-54.45,22.66,8.02,13,artsRoof);
 facadeBand(east,-22.74,92.46,8.02,19,artsRoof);
 east.B(34.861,1.895,-.344,115.24,12.266,.688,common,clay);
 east.B(72.82,-6.742,-.344,39.41,6.761,.688,clinker,clay);
 for(let h of [1.29,5.13])for(let i=0;i<18;i++){
  const q=-19.31+i*6.21;
  east.glazed(q,.124,4.83,h-1.02,h+.887,3,{depth:.119});
  east.B(q,h-.035,.051,4.759,1.811,.074,0x3b4a50,interior)
 }
 // The rear face of the covered arcade sits 6.9 m behind the upper lintel.
 side.B(-15.93,8.086,-3.499,77.079,.266,7.119,shadeColor());
 side.B(-15.93,1.412,-7.042,77.072,13.108,.274,clinker,clay);
 for(let j=0;j<13;j++){
  let z=-51.484+j*5.912;
  side.B(z,7.859,-3.496,.137,.28,6.902,0x685f53,interior);
  for(let x of [-1.655,-5.008]){
   side.B(z-.63,7.928,x,.548,.08,.551,grille,metal);
   side.B(z-.63,7.885,x,.417,.037,.411,0xbf9463,light)
  }
  if(j>1){
   side.glazed(z,-6.692,5.27,.76,4.298,3,{bar:.105,split:3.14});
   side.B(z,2.446,-6.82,5.214,3.584,.066,0x28363e,interior)
  }
 }
 for(let v of [-37,-19.4,-3.22,14.82]){
  B(49.12,4.233,v,1.246,7.736,1.172,common,clay);
  B(49.12,.683,v,1.385,.364,1.261,concrete)
 }
 for(let v of [-50.71,-46.47]){
  B(54.77,1.92,v,.257,11.93,.327,0x967864,metal)
 }
 B(47.17,-.53,-54.174,1.052,7.31,.223,clinker,clay);
 B(47.08,-2.49,-54.036,.77,3.035,.089,0x44352f,interior);
 B(47.09,-1.1,-53.991,.88,.155,.38,0x47352e,metal);
 B(47.12,-2.516,-53.9,.062,.411,.052,alloy,silver);
 // Two inset teaching-studio projections, with the narrow paired strips
 // visible from the steps below the long clerestory.
 for(let [v,w]of [[-27.65,17.393],[.8,18.467]]){
  side.B(v,4.626,-3.477,w,1.128,6.949,common,clay);
  side.B(v,6.644,-3.477,w,2.941,6.904,common,clay);
  for(let i=0;i<3;i++){
   let x=v+(i-1)*w*.308;
   side.glazed(x,.12,w*.247,6.254,7.638,4,{split:7.138});
   side.B(x,6.946,.051,w*.25,1.42,.08,0x473e33,interior);
   if(i!==0){
    let q=x-Math.sign(i)*w*.171;
    side.glazed(q,.123,.948,5.17,7.63,1,{depth:.146});
    side.B(q,6.411,.047,.883,2.421,.066,0x354148,interior)
   }
  }
 }
 // Upper walk. The platform at the northern end is a cantilever, so its
 // underside remains clear for the route at the foot of the lawn.
 B(49.909,.302,-9.335,11.884,.433,63.935,concrete);
 B(44.346,-1.842,-2.694,.571,4.577,49.561,common,clay);
 B(44.219,-.041,-9.327,.624,1.105,63.84,common,clay);
 B(44.352,.489,-9.332,.834,.072,63.879,0x746961,metal);
 B(44.148,.308,-34.439,9.521,.422,13.467,concrete);
 B(39.622,-.254,-34.47,.465,1.475,13.438,common,clay);
 for(let z of [-41.038,-27.956])B(45.277,-.243,z,11.78,1.479,.445,common,clay);
 for(let x of [41.46,45.238,49.014])B(x,-.116,-34.397,.28,.554,13.379,plinthClr());
 function plinthClr(){return raw(concrete,.69)}
 const rail=(r,x0,x1,z)=>{
  let w=x1-x0,h=.53,n=Math.round(w/.145);
  for(let i=0;i<=n;i++){
   const heavy=!(i%12)||i===n;
   r.B(x0+w*i/n,h+.536,z,heavy?.058:.024,1.107,heavy?.061:.025,heavy?alloy:0x939597,silver)
  }
  for(let y of [.115,1.102])r.B((x0+x1)*.5,h+y,z,w+.062,.052,.066,alloy,silver);
 };
 rail(side,-41.176,-27.814,9.068);
 rail(side,-27.814,21.32,4.508);
 rail(stage,39.483,51.079,-41.176);
 rail(stage,39.483,44.08,-27.814);
 // North-light monitors on the workshops align with the original individual
 // ridges. Their glazed faces point north, not toward the ceremonial lawn.
 for(let z of [-81.66,-77.09,-72.52,-67.95,-63.38,-54.24,-49.67,-35.95,-31.38,-22.24,-17.67,-13.1,-8.53,-3.96,.61,5.18,9.75,14.32]){
  let x=62.718;
  stage.wedge(x,11.88,z,3.914,12.574,12.574,15.133,13.222,0x727679,clerestory);
  stage.wedge(x,11.93,z-.011,3.979,15.11,13.16,15.189,13.291,0x929391,clerestory);
  let row=plane(A,x,z,pi);
  row.pane(0,13.986,.038,11.451,1.964,0x557183,clerestory);
  row.frame(0,13.97,.063,11.673,2.104,.108,.159,0x616366,metal);
  for(let j=-3;j<=3;j++)row.B(j*1.435,13.977,.03,.077,2.021,.142,0x69696a,metal);
 }
 for(let [x,z,h] of [[57.6,-44.37,artsRoof],[68.51,-57.78,artsRoof],[71.39,-18.8,artsRoof],[54.85,-32.75,artsRoof],[40.8,-58,musicRoof],[19.73,-57.83,musicRoof],[15.01,-75.4,musicRoof],[-9.71,-57.92,musicRoof]]){
  B(x,h+.501,z,2.656,1.031,1.793,0x9b9993,metal);
  B(x,h+1.069,z,2.769,.117,1.85,0xb8b6ae,silver);
  for(let t of [-.657,.657]){
   B(x+t,h+1.25,z,.922,.287,.928,0xb8b4a9,silver,pole);
   B(x+t,h+1.404,z,.818,.057,.818,0x3c4246,metal,pole);
   for(let i=-2;i<=2;i++)B(x+t+i*.113,h+1.45,z,.031,.042,.631,alloy,silver)
  }
 }
}
