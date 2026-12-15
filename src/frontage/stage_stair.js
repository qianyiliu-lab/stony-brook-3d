// Brass rubbed bright on top, steel stanchions with countersunk shoes and
// inset grip strips. Each tread has its own joints and shadow line.
for(let j=0;j<18;j++){
  let tread=4.52/18,q=-54.72-tread*(j+.5),y=floor0+(j+1)*3.17/18,edge=q+.5*tread;
  let tone=color(0xc5bbad,.916+.041*sin(j*4.81)+.021*cos(.81*j));
  block(stepMat,tone,Um,(floor0+y)*.5-.077,q-.006,4.56,y-floor0+.089,tread-.01,0,.0041,1.96,.754);
  block(stepMat,tone,Um,y-.0165,q+.007,4.565,.033,tread+.013,0,.0048,1.96);
  block(iron,0x625749,Um,y-.0358,edge-.009,4.548,.0047,.012,0,.001);
  block(iron,0x786862,Um,y+.0007,edge-.021,4.308,.0027,.041,0,.0009);
  for(let m=0;m<3;m++)block(grip,m===2?0x534a41:0x463e37,Um,y+.0021,edge-.008-.0125*m,4.301,.0018,.0084,0,.00058,.76);
  for(let side of [-1,1]){
    let k=Um+2.095*side;
    rod(iron,0x928875,[k,y+.001,edge-.021],[k,y+.003,edge-.021],.005,.006,8);
    block(iron,0x332b23,Um+side*.736,y-.0026,q-.006,.004,.005,tread+.014);
    block(iron,0x564a40,Um+side*.736,y-.083,edge-.0008,.003,.159,.001)
  }
}
// Rises between mounting points follow the slope of the treads; both sides
// terminate in a rounded return, with a break in the railing at the landing.
for(let f of [-1,1]){
  let X=Um+2.199*f,q0=-54.806,run=4.52/18,rise=3.17/18;
  let at=j=>[X,floor0+.938+(j+1)*rise,q0-j*run];
  rod(stanchion,0x936438,at(0),at(17),.0331,.0331,22);
  const q=at(0),p=at(17);
  rod(stanchion,0x86512f,q,[X,q[1],q[2]+.136],.0331,.0331,20);
  let prev=[X,q[1],q[2]+.136];
  for(let i=1;i<=14;i++){
    let a=PI*i/14,r=[X,q[1]-.085*(1-cos(a)),q[2]+.136+.085*sin(a)];
    rod(stanchion,0x946740,prev,r,.0331,.0331,20,false);prev=r
  }
  rod(stanchion,0x90603d,prev,[X,prev[1],q0],.0331,.0331,20);
  rod(stanchion,0x946134,p,[X,p[1],-59.324],.0331,.0331,20);
  for(let j of [0,3,6,9,12,15,17]){
     let h=at(j),y=h[1]-.938,z=h[2];
     rod(iron,0x382f29,[X,y,z],[X,h[1]-.028,z],.0218,.0209,16);
     for(let [a,b,r,t,m,c] of [[.002,.012,.065,.062,iron,0x413c35],[.012,.024,.046,.033,iron,0x4f4036],
        [.024,.051,.031,.03,stanchion,0x815f3e],[.845,.855,.027,.027,stanchion,0x987050],[.872,.912,.024,.031,iron,0x302922]]){
       rod(m,c,[X,y+a,z],[X,y+b,z],r,t,18)
     }
     for(let b=0;b<3;b++){
       let a=b*2*PI/3,u=X+.052*cos(a),v=z+.052*sin(a);
       rod(iron,0x786852,[u,y+.01,v],[u,y+.016,v],.0062,.005,6)
     }
  }
  collision(X,-56.925,.118,4.489)
}
