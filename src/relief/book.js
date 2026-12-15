// Milton Glaser's book outside the library. Modelled from the public
// library archive photo, OSM artwork 7793384041 and a small cluster of
// classified and elevated laser returns. No campus photograph is mapped.
function addLibraryBook(T,root,D){
  const {cos,sin,PI}=Math,group=new T.Group();
  group.name='Melville • Library Book / 2002';group.position.set(93,0,-46);group.rotation.y=-.157;root.add(group);
  const F=new Fabric(T,group),B=F.block.bind(F),R=F.rod.bind(F);
  const alloy=F.surface('Melville • weatherproof powder coat',{roughness:.364,metalness:.219});
  const stone=F.surface('Staller • site concrete',{roughness:.785});
  const bench=F.surface('Melville • steel park bench',{roughness:.392,metalness:.305});
  const satin=F.surface('Melville • book inscription',{roughness:.36,metalness:.238});
  const silver=F.surface('Melville • brushed fasteners',{roughness:.33,metalness:.715});
  const mark=(u,v,r)=>D.mallFittings.push([...D.fromLawn(u,v),r]);
  const at=(u,v)=>D.g(...D.fromLawn(u,v));
  const l=1.527,H=2.407,h=.745,th=.0226;
  const edgeX=-26.953,edgeZ=62.264;
  const vector=x=>new T.Vector2(...x);
  const letterform=melvilleInlay.flat().map(([outer,...holes])=>{
     const s=new T.Shape(outer.map(vector));
     for(const b of holes)s.holes.push(new T.Path(b.map(vector)));
     return s;
  });
  const relief=new T.ExtrudeGeometry(letterform,{steps:1,depth:.00163,bevelEnabled:false});
  const panel=new T.Shape([[-l/2,0],[l/2,0],[l/2,H],[-l/2,H]].map(vector));
  const hole=new T.Path();hole.absarc(-.012,1.181,.376,0,PI*2,true);panel.holes.push(hole);
  const profile=new T.ExtrudeGeometry(panel,{steps:1,curveSegments:48,depth:th,bevelThickness:.0043,bevelSize:.0037,bevelEnabled:true,bevelSegments:3});
  const feed=(m,col,g,tr,ty)=>{
    const b=F.part(m),p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),pos=tr(x,y,z+ty),N=tr(n.getX(i),n.getY(i),n.getZ(i),true);
        const v=F.pt(b,...pos,...N,col,x,y,1.-.246*Math.exp(-14*y));
        b.i.push(v);
    }
  };
  for(const side of [-1,1]){
     const a=-side*.373,c=cos(a),s=sin(a);
     const X=edgeX-l*.5*c,Z=edgeZ-side*.033-l*.5*s;
     const p=(x,y,z,normal=false)=>[(normal?0:X)+c*x-s*z,(normal?0:h)+y,(normal?0:Z)+s*x+c*z];
     const tint=side===-1?0x007f81:0x264582;
     B(stone,0xbeb8a9,X,h-.142+.0021*side,Z,l+.354,.284,.362,a,.015,1,.72);
     B(alloy,0x34423b,X,h-.003,Z,l-.055,.029,.098,a,.004);
     feed(alloy,tint,profile,p,-th/2);
     for(const f of [-1,1]){
        const sign=(x,y,z,n=false)=>p(f*x,y,f*z,n);
        feed(satin,0xfdf9ea,relief,sign,th/2+.005);
        for(const t of [-1,1]){
          R(silver,0x8e8778,p(.693*t,-.004,.096*f),p(.693*t,.011,.096*f),.012,.011,10);
          R(silver,0xb5ac96,p(.693*t,.011,.096*f),p(.693*t,.016,.096*f),.0082,.0082,6);
        }
     }
     for(let u of [-.6,0,.6]){const [x,_,v]=p(u,0,0);mark(x,v,.196)}
  }
  relief.dispose();profile.dispose();
  // Iron slats visible behind the sign. Bench centres follow the three mapped
  // seats along the south walkway. Each slat bends below the leading edge.
  for(const [u,v] of [[-35.67,65.30],[-31.87,65.34],[-28.36,65.37],[-14.624,9.326]]){
     let y=D.forecourtY(u,v)??at(u,v);
     const legs=[-.893,.893];
     const P=(x,w,z)=>[u+x,y+w,v+z];
     for(const x of legs){
       let leg=at(u+x,v);
       for(const s of [-1,1]){
          R(bench,0x283530,[u+x,leg-.088,v+s*.227],P(x,.405,.204*s),.024,.021,10);
          B(bench,0x232926,u+x,leg+.012,v+s*.227,.102,.024,.136,0,.004);
       }
       R(bench,0x26322e,P(x,.373,-.212),P(x,.41,.185),.022,.022,10);
       R(bench,0x323733,P(x,.376,-.19),P(x,.841,-.293),.026,.019,12);
       R(bench,0x31312b,P(x,.41,.179),P(x,.621,.156),.016,.016,12);
       R(bench,0x303531,P(x,.621,.156),P(x,.628,-.236),.017,.017,12)
     }
     for(const [w,z] of [[.35,.239],[.397,-.19],[.809,-.291]]){
        B(bench,0x242a28,...P(0,w,z),1.943,.033,.044,0,.006);
     }
     for(let i=-18;i<=18;i++){
       let x=i*.0512,C=i%5===1?0x343935:0x292f2a;
       const run=[[.351,.258],[.423,.243],[.449,.213],[.431,-.126],[.476,-.193],[.63,-.23],[.827,-.278],[.85,-.304]];
       for(let j=0;j<run.length-1;j++)R(bench,C,P(x,...run[j]),P(x,...run[j+1]),.0145,.0145,6,false)
     }
     for(let k=-2;k<=2;k++)mark(u+k*.385,v,.305);
  }
  F.flush();
  return group
}
