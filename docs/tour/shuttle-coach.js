'use strict';
// Campus shuttle. All fittings are in metres. Local +X faces forward, +Z
// points to the passenger side. Batch the fixed hardware by finish, leaving
// the door leaves, wheel hubs, lighting and display on independent pivots.
function campusCoach(T, D, parent) {
  const {PI,sin,cos}=Math, tau=PI*2;
  const V=(...a)=>new T.Vector3(...a);
  const group=(name,p=parent)=>{const o=new T.Group();o.name=name;p.add(o);return o};
  const bus=group('SBU • campus shuttle'), coach=group('Low floor • cabin',bus);
  const paint=(roughness,metalness=.05)=>new T.MeshStandardMaterial({roughness,metalness,vertexColors:true});
  const glass=(opacity)=>new T.MeshPhongMaterial({color:0x7197ae,specular:0xc3d4df,shininess:87,
    transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
  const glow=(color)=>new T.MeshBasicMaterial({color,toneMapped:false});
  const mats={body:paint(.38,.21),tread:paint(.86),steel:paint(.29,.51),cloth:paint(.86,.025),
    glass:glass(.255),front:glass(.14),lit:glow(0xffebc8),red:glow(0xc82022),amber:glow(0xffab39),
    stop:glow(0xd02328),ceiling:glow(0xfff1d8)};
  const BLACK=0x1e2228, GRAY=0x41434a, SEAM=0x555758, RUBBER=0x202023, SILVER=0xb4b5ac,
        BODY=0xeee9dd, RED=0xb21830, BERRY=0x7f1227, BAR=0xeaa622, W=0xffffff;
  const unit=new T.BoxGeometry(1,1,1);
  const capsule=new T.SphereGeometry(1,12,8);
  const cache=new Map();
  const point=V(),normal=V(),col=new T.Color(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3();
  const rot=new T.Euler(),orientation=new T.Quaternion(),sc=V();
  function rounded(a,b,c,r) {
    r=Math.min(r,a*.498,b*.498,c*.498);
    const key=[a,b,c,r].join('/');
    if(cache.has(key))return cache.get(key);
    const g=new T.BoxGeometry(a,b,c,3,3,3);
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);
      for(const [k,h] of [['x',a*.5],['y',b*.5],['z',c*.5]]){
        const t=point[k],u=Math.sign(t)*(h-r);
        normal[k]=Math.abs(t)>h*.72?Math.sign(t):0;point[k]=u;
      }
      normal.normalize();point.addScaledVector(normal,r);
      p.setXYZ(i,...point.toArray());n.setXYZ(i,...normal.toArray());
    }
    cache.set(key,g);return g;
  }
  function batch(p,shadow=true){
    const groups=new Map();
    function add(m,color,g,x,y,z,a,b,c,rx=0,ry=0,rz=0,q){
      if(!groups.has(m))groups.set(m,{v:[],n:[],c:[],i:[]});
      const out=groups.get(m),base=out.v.length/3;
      matrix.compose(point.set(x,y,z),q||orientation.setFromEuler(rot.set(rx,ry,rz)),sc.set(a,b,c));
      normalMatrix.getNormalMatrix(matrix);col.set(color);
      const pos=g.attributes.position,nor=g.attributes.normal;
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
        normal.fromBufferAttribute(nor,i).applyMatrix3(normalMatrix).normalize();
        out.v.push(point.x,point.y,point.z);out.n.push(normal.x,normal.y,normal.z);out.c.push(col.r,col.g,col.b);
      }
      if(g.index){for(const i of g.index.array)out.i.push(base+i)}
      else for(let i=0;i<pos.count;i++)out.i.push(base+i);
    }
    function box(m,color,x,y,z,a,b,c,r=0,rx=0,ry=0,rz=0){
      if(r)add(m,color,rounded(a,b,c,r),x,y,z,1,1,1,rx,ry,rz);
      else add(m,color,unit,x,y,z,a,b,c,rx,ry,rz)
    }
    function rod(m,color,A,B,r,n=10,R=r) {
      const a=V(...A),b=V(...B),v=b.clone().sub(a),k=v.length();
      const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize());
      const key='rod'+n+'/'+R/r;
      if(!cache.has(key))cache.set(key,new T.CylinderGeometry(R/r,1,1,n));
      add(m,color,cache.get(key),...a.lerp(b,.5).toArray(),r,k,r,0,0,0,q);
    }
    const oval=(m,color,x,y,z,a,b,c)=>add(m,color,capsule,x,y,z,a,b,c);
    function finish(){
      for(const [key,data] of groups){
        const geo=new T.BufferGeometry();
        for(const [attr,values] of [['position',data.v],['normal',data.n],['color',data.c]])
          geo.setAttribute(attr,new T.Float32BufferAttribute(values,3));
        geo.setIndex(data.i);geo.computeBoundingSphere();
        const mesh=new T.Mesh(geo,mats[key]);mesh.name=p.name+' • '+key;
        mesh.castShadow=shadow&&!mats[key].transparent&&!mats[key].isMeshBasicMaterial;
        mesh.receiveShadow=!mats[key].isMeshBasicMaterial;p.add(mesh);
      }
      groups.clear();
    }
    return {box,rod,oval,finish};
  }
  function label(p,x,y,z,width,height,ry,color,draw,light=false){
    const el=document.createElement('canvas'),w=768,h=Math.round(w*height/width);
    el.width=1;el.height=1;
    const ctx=el.getContext('2d'),map=new T.CanvasTexture(el);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=light?new T.MeshBasicMaterial({map,toneMapped:false}):
      new T.MeshStandardMaterial({map,roughness:.57,transparent:!color,alphaTest:.25});
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),mat);
    mesh.position.set(x,y,z);mesh.rotation.y=ry;mesh.receiveShadow=!light;p.add(mesh);
    const paint=(fn,res=w)=>{
       if(el.width!==res){
         // Releasing the previous GPU allocation is essential when a sign
         // changes resolution. No canvas at all needs to stay large offscreen.
         map.dispose();el.width=res;el.height=res===1?1:Math.round(h*res/w)
       }
       ctx.setTransform(el.width/w,0,0,el.height/h,0,0);
       ctx.clearRect(0,0,w,h);
       if(color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h)}
       ctx.textAlign='center';ctx.textBaseline='middle';
       if(res>1)fn(ctx,w,h);map.needsUpdate=true;
    };
    paint.mesh=mesh;
    if(draw)paint(draw);
    return paint;
  }
  const {box:B,rod:R,oval:E,finish}=batch(coach);
  // Chassis, rubber flooring, rear engine platform and body panels.
  B('tread',BLACK,-.07,.39,0,9.84,.19,2.37,.066);
  B('tread',0x4d5254,-.02,.508,0,9.92,.062,2.39);
  B('tread',GRAY,-3.45,.637,0,2.97,.24,2.36,.05);
  B('tread',0x293037,-4.68,1.095,0,.7,1.15,2.37,.09);
  B('body',BAR,-1.956,.762,0,.049,.022,2.26);
  for(const side of [-1,1]){
    B('tread',0x393b3f,0,.554,side*.455,9.49,.017,.03);
    B('tread',0x292b30,2.42,.83,side*.974,1.43,.65,.48,.134);
    B('tread',0x292b30,-3,.918,side*.904,1.43,.7,.51,.158);
    const panels=side===1?[[-4.98,-1.72],[-.39,3.31],[4.61,4.98]]:[[-4.98,4.98]];
    for(const [a,b] of panels){
      const x=(a+b)*.5,w=b-a, s=side;
      B('body',BODY,x,1.1,1.2*s,w,.61,.086,.03);
      B('body',RED,x,.692,1.202*s,w,.347,.09,.02);
      B('body',BERRY,x,.873,1.247*s,w,.049,.012);
      B('body',RED,x,.957,1.247*s,w,.033,.012);
      B('steel',SILVER,x,1.319,1.25*s,w,.043,.017);
      B('tread',BLACK,x,1.381,1.222*s,w,.092,.065);
      for(let j=a+.83;j<b-.02;j+=.91)B('tread',SEAM,j,.72,1.25*s,.008,.328,.01);
      for(const [l,h] of [[-4.95,-3.665],[-2.335,1.745],[3.095,4.95]]){
        let u=Math.max(l,a),v=Math.min(h,b);if(v<=u)continue;
        B('body',BERRY,(u+v)/2,.463,1.187*s,v-u,.121,.118,.019);
        B('tread',BLACK,(u+v)/2,.389,1.182*s,v-u,.06,.102);
      }
    }
    const pillars=s=>s===1?[-4.91,-3.96,-2.86,-1.77,-.34,.65,1.71,2.57,3.26,4.67,4.92]:
                                  [-4.91,-3.96,-2.86,-1.77,-.69,.4,1.48,2.57,3.39,4.18,4.92];
    const bars=pillars(side);
    for(let j=0;j<bars.length;j++){
      const u=bars[j],v=bars[j+1];
      B('tread',BLACK,u,2.029,1.196*side,.094,1.317,.107,.017);
      if(v===undefined || (side===1&&[-1.77,3.26].includes(u)))continue;
      const x=(v+u)/2;
      B('glass',W,x,2.023,1.202*side,v-u-.084,1.175,.012);
      B('tread',BLACK,x,2.317,1.217*side,v-u,.043,.052);
      B('tread',GRAY,x,2.475,1.213*side,.026,.295,.041);
      B('body',0xd6d4c8,x,1.373,1.143*side,v-u,.069,.102);
      B('steel',0x9d9a91,x,1.452,1.116*side,v-u,.022,.023);
    }
    B('tread',BLACK,0,2.657,side*1.187,9.94,.219,.121,.026);
    B('body',RED,0,2.837,side*1.161,9.951,.187,.157,.049);
    B('body',BERRY,.02,2.773,side*1.229,9.84,.038,.024);
    B('body',SILVER,0,2.94,side*1.198,9.81,.036,.05);
    for(const x of [-4.68,-1.98,.73,4.79]){
      B('amber',W,x,2.861,1.239*side,.166,.055,.026,.009);
      B('amber',W,x,.676,side*1.255,.104,.058,.03,.012);
    }
    label(coach,.675,1.14,side*1.252,1.894,.258,side>0?0:PI,null,(c,w,h)=>{
      c.font='bold 83px Georgia';c.fillStyle='#9e1230';c.fillText('Stony Brook',w*.29,h*.54,w*.55);
      c.font='bold 51px Arial';c.fillStyle='#191d24';c.fillText('UNIVERSITY',w*.788,h*.56,w*.394);
    });
    for(let j=0;j<9;j++)B('tread',GRAY,-4.41,.58+.065*j,side*1.252,.87,.021,.017);
    for(const ax of [-3,2.42]){
      B('tread',RUBBER,ax,.7,side*1.248,1.23,.425,.038,.02);
      for(let t=0;t<9;t++){
        const dz=(t+.5)*.025;
        B('tread',RUBBER,ax,.91+dz,side*1.252,2*Math.sqrt(Math.max(.0001,.624**2-(.41+dz)**2)),.031,.025);
      }
      for(let j=0;j<18;j++){
        const ring=k=>[ax+.628*cos(k*PI/18),.5+.628*sin(k*PI/18),side*1.255];
        R('tread',0x2b2d2d,ring(j),ring(j+1),.041,6);
        const u=(j+.5)*PI/18;
        B('tread',RUBBER,ax+.619*cos(u),.5+.619*sin(u),1.245*side,.1,.114,.03,0,0,0,u);
      }
      B('tread',BLACK,ax-.672,.439,side*1.04,.046,.583,.34);
    }
  }
  // Roof cap, roof-mounted condenser, vents, strip lighting and rails.
  B('body',BODY,0,2.997,0,9.962,.221,2.448,.093);
  B('body',0xe0e0d7,-1.83,3.224,0,3.26,.287,1.961,.121);
  for(let j=0;j<2;j++){
    const x=-2.61+j*1.48;
    R('tread',GRAY,[x,3.369,0],[x,3.391,0],.536,28);
    for(let i=-4;i<=4;i++)B('steel',SILVER,x+.105*i,3.404,0,.027,.024,2*Math.sqrt(.536**2-(.105*i)**2));
  }
  for(const x of [-4.27,2.72])B('body',SILVER,x,3.125,0,.96,.104,1.034,.052);
  B('body',0xd3d1c5,-.06,2.797,0,9.71,.202,2.324,.083);
  for(const s of [-1,1]){
    B('tread',SEAM,0,2.69,s*.567,9.38,.055,.167,.02);
    B('ceiling',W,0,2.664,s*.567,9.29,.031,.106);
    B('body',0xdddcd5,0,2.62,s*.978,9.37,.214,.315,.068);
    R('steel',BAR,[-4.37,2.365,s*.569],[3.45,2.365,s*.569],.024);
    for(let i=-4;i<=3;i++){
      R('steel',SILVER,[i,2.36,s*.57],[i,2.676,s*.57],.019);
      if(i===-4)continue;
      const k=i+.386;
      B('tread',BLACK,k,2.283,s*.57,.047,.189,.016,.007);
      for(let k0=0;k0<3;k0++){
        const ends=[[k,2.224,s*.57],[k-.098,2.051,s*.57],[k+.098,2.051,s*.57]];
        R('tread',BAR,ends[k0],ends[(k0+1)%3],.016);
      }
    }
  }
  // Aisle, grab rails, folding ramp and paired upholstered seats.
  for(const s of [-1,1]){
    for(const x of [-4.27,-3.45,-2.63,-1.86,-1.04,-.22,.6,1.42,2.24,3.06]){
      if((s===1 && ((x>=-1.86&&x<-.22)||x>=2.24))||(s<0&&x>1.45))continue;
      const base=x<-2?.77:.54, lift=(x===-3.45||x===-2.63)?.13:0;
      R('steel',SILVER,[x,base,.766*s],[x,base+.45+lift,.766*s],.056,8);
      B('steel',GRAY,x,base+.387+lift,.762*s,.328,.081,.865,.03);
      for(const z of [.522,.952]){
        const y=base+lift;
        B('cloth',0x233a50,x,y+.443,z*s,.444,.109,.4,.053);
        B('cloth',0x253b53,x-.215,y+.757,z*s,.122,.638,.421,.056,0,0,.112);
        B('cloth',0x375b73,x-.151,y+.778,z*s,.056,.475,.356,.026,0,0,.112);
        B('tread',BLACK,x-.256,y+1.074,z*s,.086,.06,.429,.025);
        R('steel',SILVER,[x-.242,y+1.1,(z-.123)*s],[x-.242,y+1.1,(z+.123)*s],.02);
      }
    }
  }
  for(const [x,s] of [[-2.14,-1],[.91,-1],[2.83,-1],[-1.826,1],[-.281,1],[2.99,1]]){
    R('steel',BAR,[x,.55,.46*s],[x,2.368,.57*s],.027,12);
    B('body',RED,x,1.299,.494*s,.083,.172,.074,.027);
    B('body',0xf3e9d9,x,1.343,.451*s,.052,.035,.014);
  }
  for(const [x,w] of [[-1.055,1.33],[3.96,1.30]]){
    B('tread',0x50545b,x,.507,.901,w,.069,.687);
    B('body',BAR,x,.549,1.138,w,.016,.094);
    for(const k of [-1,1])R('steel',BAR,[x+k*w*.456,.552,1.083],[x+k*w*.456,2.609,1.09],.022);
  }
  // Windscreen, gasket, wipers and mirrors.
  B('body',BODY,4.916,.936,0,.213,.79,2.462,.083);
  B('body',RED,5.022,.836,0,.03,.432,2.254,.014);
  B('tread',BLACK,4.98,.515,0,.244,.249,2.483,.095);
  B('tread',BLACK,4.96,1.292,0,.146,.158,2.423,.049);
  B('tread',BLACK,4.922,2.708,0,.207,.451,2.431,.081);
  B('tread',BLACK,4.955,1.945,0,.094,1.179,.051);
  B('body',RED,4.914,2.979,0,.167,.186,2.381,.061);
  B('tread',BLACK,-4.955,1.61,0,.115,2.433,2.472,.06);
  B('body',BODY,-5.016,1.366,0,.053,1.891,2.36,.025);
  B('body',RED,-5.051,.915,0,.047,.566,2.333,.022);
  B('tread',GRAY,-5.065,.535,0,.215,.218,2.451,.071);
  for(let j=0;j<11;j++)B('tread',BLACK,-5.061,1.339+j*.057,0,.037,.032,1.482);
  for(const s of [-1,1]){
    B('front',W,4.927,1.932,s*.6,.022,1.18,1.154,0,0,0,.052);
    B('tread',BLACK,4.931,1.907,s*1.153,.198,1.297,.121,.044,0,0,.044);
    R('tread',BLACK,[5.07,1.272,.875*s],[4.984,1.559,.403*s],.016);
    R('tread',BLACK,[4.982,1.447,.183*s],[4.975,1.7,.951*s],.018);
    R('tread',GRAY,[4.72,2.47,1.117*s],[5.126,2.453,1.487*s],.036);
    R('tread',GRAY,[5.126,2.453,1.487*s],[5.126,2.18,1.486*s],.033);
    B('tread',BLACK,5.135,2.037,1.509*s,.138,.529,.236,.052,0,.192*s);
    B('steel',0x8194a2,5.071,2.052,1.523*s,.037,.403,.198,.017,0,.192*s);
    B('tread',BLACK,5.046,.937,.957*s,.042,.287,.421,.023);
    for(let k=0;k<2;k++){
      const z=s*(.873+k*.181);
      R('steel',SILVER,[5.061,.99,z],[5.083,.99,z],.078,18);
      R('lit',W,[5.083,.99,z],[5.097,.99,z],.061,18);
    }
    B('amber',W,5.079,.861,.963*s,.03,.037,.295);
    B('tread',BLACK,-5.07,1.113,1.006*s,.052,.806,.217,.024);
    for(let j=0;j<4;j++)R(['lit','red','stop','amber'][j],W,[-5.097,.854+j*.178,1.006*s],[-5.112,.854+j*.178,1.006*s],.072,16);
    B('stop',W,-5.042,2.495,1.026*s,.032,.246,.174,.014);
  }
  for(const x of [-5.021,5.013]){
    for(const s of [-1.05,-.22,0,.22,1.05])B(x>0?'amber':'red',W,x,2.986,s,.038,.048,.108,.019);
    B('body',0xeeb453,x>0?5.114:-5.178,.516,0,.024,.141,.312,.011);
  }
  // Steering pedestal, fare box and a seated operator (left-hand drive).
  B('tread',BLACK,4.583,1.129,-.56,.487,.446,1.072,.104);
  B('tread',GRAY,4.246,.911,.215,.266,.752,.277,.046);
  B('tread',0x34414b,4.24,1.356,.22,.295,.149,.293,.028,0,0,.232);
  B('body',0x77aeae,4.19,1.422,.22,.174,.021,.211,.01,0,0,.232);
  B('tread',BLACK,3.443,1.356,-.619,.178,.862,.606,.071);
  B('tread',BLACK,3.72,.954,-.619,.558,.189,.584,.065);
  B('tread',BLACK,3.547,.756,-.619,.316,.501,.325,.085);
  R('tread',BLACK,[4.315,.821,-.632],[4.123,1.359,-.632],.05);
  for(let i=0;i<20;i++){
    const at=j=>[4.134+.154*cos(j*tau/20),1.357+.089*cos(j*tau/20),-.632+.191*sin(j*tau/20)];
    R('tread',BLACK,at(i),at(i+1),.018,7);
    if(i%5===0)R('tread',GRAY,at(i),[4.13,1.345,-.632],.018);
  }
  const skin=0xb67b56, navy=0x263347, boot=0x252831;
  R('cloth',navy,[3.717,1.076,-.621],[3.677,1.537,-.621],.158,12,.209);
  E('cloth',navy,3.692,1.491,-.621,.172,.123,.228);
  R('body',skin,[3.708,1.523,-.621],[3.73,1.692,-.621],.069);
  E('cloth',0x354961,3.711,1.568,-.621,.096,.049,.118);
  R('tread',0x1b2638,[3.761,1.534,-.45],[3.575,1.226,-.512],.013,8);
  B('body',0xebe8d8,3.841,1.469,-.555,.018,.055,.096,.007,0,0,.105);
  B('body',RED,3.851,1.479,-.556,.009,.012,.083);
  E('body',skin,3.744,1.767,-.621,.109,.142,.095);
  E('body',skin,3.778,1.702,-.621,.074,.067,.076);
  E('body',0xae6d51,3.837,1.716,-.621,.013,.011,.033);
  R('body',skin,[3.852,1.779,-.621],[3.863,1.755,-.621],.012,12,.018);
  E('body',skin,3.869,1.75,-.621,.012,.012,.018);
  E('tread',0x322722,3.698,1.801,-.621,.092,.12,.099);
  E('cloth',navy,3.741,1.871,-.621,.127,.081,.112);
  E('cloth',0x314762,3.849,1.852,-.621,.095,.011,.099);
  E('cloth',0x3a5169,3.742,1.951,-.621,.011,.005,.01);
  B('cloth',0xe0ddce,3.864,1.884,-.621,.009,.026,.03,.004);
  B('cloth',0xb92235,3.869,1.884,-.621,.005,.019,.021,.003);
  for(const s of [-1,1]){
    const a=-.621+.192*s,b=-.621+.117*s;
    R('cloth',navy,[3.712,1.505,a],[3.813,1.265,a+.033*s],.076,9,.052);
    R('body',skin,[3.813,1.265,a+.033*s],[4.119,1.376,a],.046,9,.032);
    E('body',skin,4.123,1.37,a,.059,.04,.04);
    R('cloth',GRAY,[3.711,1.078,b],[4.056,1.042,b],.102,9,.077);
    R('cloth',GRAY,[4.056,1.042,b],[4.138,.655,b],.08,9,.052);
    E('body',skin,3.73,1.749,-.621+.092*s,.019,.029,.012);
    E('body',0x98533d,3.73,1.752,-.621+.103*s,.011,.018,.003);
    R('tread',BLACK,[3.846,1.796,-.621+.06*s],[3.714,1.783,-.621+.102*s],.004,8);
    B('tread',0x161f2a,3.844,1.789,-.621+.047*s,.018,.038,.078,.011,0,.23*s);
    B('steel',0x465b67,3.85,1.792,-.621+.047*s,.011,.029,.066,.006,0,.23*s);
    R('steel',0xabb5b4,[3.849,1.794,-.621],[3.846,1.794,-.621+.02*s],.003,8);
    R('cloth',0x344760,[3.779,1.357,a+.023*s],[3.791,1.33,a+.026*s],.062,10,.06);
    E('body',skin,3.812,1.267,a+.031*s,.046,.048,.046);
    E('body',skin,4.09,1.395,a-.011*s,.027,.019,.022);
    for(let i=0;i<4;i++)E('body',skin,4.159-i*.019,1.365-i*.005,a+.018*s,.009,.023,.019);
    if(s>0){
      R('tread',BLACK,[4.024,1.342,a+.008],[4.054,1.352,a+.008],.041,14);
      E('steel',SILVER,4.037,1.362,a+.04,.019,.018,.008);
    }
    E('cloth',GRAY,4.045,1.039,b,.078,.079,.077);
    R('cloth',0x242c33,[4.138,.67,b],[4.141,.613,b],.047,10,.044);
    E('tread',boot,4.182,.604,b,.113,.05,.054);
    B('tread',0x14181b,4.176,.563,b,.224,.034,.111,.014);
    for(let i=0;i<3;i++)R('cloth',SEAM,[4.164+.014*i,.653-i*.003,b-.026],[4.165+.014*i,.653-i*.003,b+.026],.0035,6);
    B('tread',0x1b1f26,4.3,.576,b,.076,.023,.083,.009,0,0,.21);
  }
  // Dials, switches and an illuminated contactless reader.
  for(let i=0;i<6;i++){
    B('tread',0x20242b,4.364,1.319,-.981+i*.146,.057,.022,.106,.005,0,0,-.08);
    B(i===4?'amber':'lit',W,4.355,1.33,-.981+i*.146,.021,.007,.047,.002);
  }
  B('body',0x131e24,4.16,1.418,.22,.113,.01,.153,.003,0,0,.232);
  for(let i=0;i<3;i++)B('lit',W,4.143+i*.017,1.427+i*.004,.217,.005,.006,.062-.014*i);
  R('steel',SILVER,[4.115,.99,.215],[4.103,.99,.215],.05,18);
  R('lit',W,[4.104,.99,.215],[4.101,.99,.215],.016,16);
  B('tread',BLACK,3.234,1.001,-.618,.058,.858,1.052);
  B('tread',GRAY,3.201,1.009,-.618,.022,.733,.968);
  B('front',W,3.24,1.957,-.618,.016,1.094,1.003);
  for(const z of [-1.11,-.123])R('steel',GRAY,[3.24,.646,z],[3.24,2.565,z],.022);
  B('steel',GRAY,3.24,2.541,-.618,.046,.038,1.032);
  // Sight line through the front glass is from the aisle or right side.
  finish();
  const wheels=[];
  for(const ax of [-3,2.42]){
    for(const s of [1,-1]){
      const axle=group(ax>0?'Steering knuckle':'Rear hub',bus),hub=group('Wheel',axle);
      axle.position.set(ax,.51,1.081*s);hub.position.z=-axle.position.z;
      const rim=batch(hub);
      const cylinder=(m,c,r,a,b,n=28)=>rim.rod(m,c,[0,0,a*s],[0,0,b*s],r,n);
      cylinder('tread',RUBBER,.51,.893,1.272,32);
      cylinder('tread',0x35363b,.486,1.272,1.279,36);
      cylinder('tread',0x202124,.471,1.279,1.283,36);
      cylinder('tread',0x16181a,.435,1.283,1.295,36);
      cylinder('tread',0x37393b,.342,1.295,1.296,36);
      for(let i=0;i<28;i++){
        const a=i*tau/28;
        rim.box('tread',0x181a1d,.506*cos(a),.506*sin(a),1.084*s,.011,.018,.34,0,0,0,a)
      }
      cylinder('steel',SILVER,.315,1.296,1.307);
      cylinder('steel',SEAM,.257,1.309,1.312);
      cylinder('steel',SILVER,.191,1.315,1.337);
      cylinder('steel',0x777b7e,.103,1.331,1.363);
      for(let i=0;i<10;i++){
        const a=i*tau/10;
        rim.rod('steel',0x515453,[.143*cos(a),.143*sin(a),1.336*s],[.143*cos(a),.143*sin(a),1.353*s],.019,6);
        rim.rod('tread',BLACK,[.229*cos(a),.229*sin(a),1.31*s],[.229*cos(a),.229*sin(a),1.315*s],.029,8);
      }
      rim.finish();wheels.push(axle);
    }
  }
  const leaves=[];
  for(const x of [-1.055,3.96])for(const s of [-1,1]){
    const door=group('Folding entrance',bus),d=batch(door);
    for(const edge of [-1,1]){
      d.box('tread',BLACK,edge*.28,1.563,0,.061,2.135,.077,.015);
      d.box('tread',BLACK,0,1.563+edge*1.012,0,.591,.097,.081,.017);
    }
    d.box('tread',BLACK,0,1.313,0,.539,.103,.073,.017);
    d.box('glass',W,0,1.547,0,.532,1.967,.016);
    d.rod('steel',BAR,[.177*s,.949,-.074],[.177*s,2.282,-.074],.019);
    d.finish();leaves.push({door,x,s});
  }
  const signs=[label(coach,5.03,2.698,0,2.216,.33,PI*.5,'#12191b',null,true),
    label(coach,-5.044,2.498,0,1.641,.237,-PI*.5,'#12191b',null,true),
    label(coach,2.347,2.467,1.266,1.643,.23,0,'#12191b',null,true)];
  const nextStop=label(coach,3.026,2.446,-.005,1.467,.202,-PI*.5,'#171f20',null,true);
  const led=(text,color)=>(c,w,h)=>{
    c.fillStyle=color;c.font='bold '+Math.floor(h*.806)+'px monospace';c.fillText(text,w*.5,h*.527,w*.94);
    c.fillStyle='#0e100f59';for(let i=0;i<w;i+=7)c.fillRect(i,0,1.5,h);
    for(let i=0;i<h;i+=7)c.fillRect(0,i,w,1.5);
  };
  const shadow=document.createElement('canvas');shadow.width=512;shadow.height=192;
  const ctx=shadow.getContext('2d');
  ctx.fillStyle='#070b11';ctx.shadowBlur=24;ctx.shadowColor='#090e18';ctx.fillRect(46,33,420,126);
  ctx.shadowBlur=10;
  for(const x of [-3,2.42])for(const s of [-1,1]){
    ctx.beginPath();ctx.ellipse(256+x*512/12.22,96+s*56,20,12,0,0,tau);ctx.fill()
  }
  const shade=new T.Mesh(new T.PlaneGeometry(12.22,3.96,20,6),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shadow),opacity:.59,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
  shade.geometry.rotateX(-PI/2);shade.frustumCulled=false;parent.add(shade);
  const X=V(),Y=V(),Z=V(),basis=new T.Matrix4(),tmp=V();
  let display='',next='',lastNight=-1,lastD,lastDoor,lastLine,lastBrake,lastBay;
  const floor=(x,z)=>D.groundAt(x,z);
  function sync(clock,hour,show){
    bus.visible=shade.visible=show;
    if(!show)return;
    if(lastD===clock.d&&lastDoor===clock.door&&lastLine===clock.line&&lastBrake===clock.brake&&lastNight===hour&&lastBay===clock.inBay)return;
    const move=lastD!==clock.d||lastLine!==clock.line;
    const travelled=lastLine===clock.line?clock.line.ahead(lastD,clock.d):0;
    lastD=clock.d;lastDoor=clock.door;lastLine=clock.line;lastBrake=clock.brake;lastBay=clock.inBay;
    const {x,z,tx,tz}=clock.line.pose(clock.d);
    const level=(i,j=0)=>floor(x+i*tx-j*tz,z+i*tz+j*tx)+.016;
    const yF=(level(2.42,.96)+level(2.42,-.96))*.5;
    const yB=(level(-3,.96)+level(-3,-.96))*.5;
    const h=(yF-yB)/5.42;
    const roll=Math.max(-.066,Math.min(.066,(level(.5,1)-level(.5,-1)+level(-2,1)-level(-2,-1))*.25));
    X.set(tx,h,tz).normalize();Z.set(-tz,roll,tx).normalize();
    Y.crossVectors(Z,X).normalize();Z.crossVectors(X,Y).normalize();
    bus.quaternion.setFromRotationMatrix(basis.makeBasis(X,Y,Z));
    bus.position.set(x,yF-2.42*h,z);
    for(const {door,x:a,s} of leaves)door.position.set(a+s*(.323+clock.door*.596),0,1.207-clock.door*.106);
    if(move){
      const before=clock.line.pose(clock.d-2.9),after=clock.line.pose(clock.d+2.9);
      const bend=(before.tx*after.tz-before.tz*after.tx)/5.8;
      for(const wheel of wheels){
        // Centre the tyre on the actual triangle underneath it. The body has
        // limited roll, independent wheel travel absorbs the remaining crown.
        const {x:u,z:v}=wheel.position;
        tmp.set(u,0,v).applyQuaternion(bus.quaternion).add(bus.position);
        const delta=floor(tmp.x,tmp.z)+.012-tmp.y;
        wheel.position.y=.51+delta/Y.y;
        const ratio=1-bend*v,steer=u<0?0:Math.max(-.36,Math.min(.36,Math.atan2(5.42*bend,ratio)));
        wheel.rotation.order='YXZ';wheel.rotation.y=-steer;
        if(travelled<15)wheel.rotation.z=(wheel.rotation.z-travelled*ratio/(.51*cos(steer)))%tau;
      }
    }
    if(display!==clock.line.id){
      display=clock.line.id;
      signs.forEach(paint=>paint(led(display==='I'?'I  INNER LOOP':'O  OUTER LOOP','#ffb435')));
    }
    const name=(clock.inBay?clock.current:clock.next).label;
    if(name!==next){
      next=name;nextStop(led(name.toUpperCase(),'#f9c650'));
    }
    if(lastNight!==hour){
      lastNight=hour;mats.ceiling.color.set(0xe8ded0).multiplyScalar(.77+hour*.4);
      mats.lit.color.set(0xffefd4).multiplyScalar(.57+hour*.99);
    }
    mats.stop.color.set(clock.brake?0xff2824:0x8f1019);
    if(!move)return;
    const a=shade.geometry.attributes.position,uv=shade.geometry.attributes.uv;
    for(let i=0;i<a.count;i++){
      const u=(uv.getX(i)-.5)*12.22,v=(.5-uv.getY(i))*3.96;
      tmp.set(x+tx*u-tz*v,level(u,v)+.029,z+tz*u+tx*v);
      a.setXYZ(i,tmp.x,tmp.y,tmp.z);
    }
    a.needsUpdate=true;
  }
  cache.clear();
  return {bus,shade,wheels,sync,group,batch,label,mats};
}
