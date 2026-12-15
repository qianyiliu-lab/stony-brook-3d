// Raised satin metalwork. The backboard sits on blind fixings proud of the
// brick and each separate letter casts its own side shadow.
{
 /* @type */
 const satin=material('satin channel letters',{metalness:.707,roughness:.253});
 const backing=material('oiled walnut',{roughness:.34});
 const Z=houseBack+.312;
 block(iron,0x322724,Um,1.871,houseBack+.213,7.764,2.158,.043,0,.008);
 block(backing,0x533023,Um,1.871,houseBack+.269,7.914,2.249,.077,0,.015);
 for(let f of [-1,1]){
    block(stanchion,0xac8d70,Um+f*3.928,1.871,Z-.006,.011,2.206,.006);
    block(stanchion,0xba9578,Um,1.871+f*1.095,Z-.006,7.847,.01,.006);
    for(let j=0;j<4;j++){
       const x=Um+3.792*f,y=.953+.606*j;
       rod(stanchion,0x735743,[x,y,Z-.006],[x,y,Z+.013],.019,.015,16);
       block(iron,0x58402f,x,y,Z+.014,.017,.002,.002,.12)
    }
 }
 for(let k=0;k<words.length;k++){
   const one=words[k].map(([outer,...holes])=>{
     let shape=new T.Shape(outer.map(p=>new T.Vector2(...p)));
     for(let hole of holes)shape.holes.push(new T.Path(hole.map(p=>new T.Vector2(...p))));
     return shape
   });
   const g=new T.ExtrudeGeometry(one,{steps:1,depth:k?.025:.047,bevelEnabled:true,bevelThickness:k?.00083:.00189,bevelSize:k?.00082:.0021,bevelSegments:3});
   const p=g.attributes.position,n=g.attributes.normal,part=R.part(satin);
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nz=n.getZ(i);
     let off=R.pt(part,x+Um,y,z+Z,n.getX(i),n.getY(i),nz,k?0xe4c78d:0xf3e7cf,x,y,.742+.252*max(0,nz));
     part.i.push(off)
   }
 }
}
