/* Ground replay for offline motion, sampled at the exact positions where
   the actor solver queried the assembled campus. Heights are in metres. */
module.exports=function applyGrade(D,input){
 const g=input.grade;
 if(!g)return;
 const original=D.floorY,k=(x,z)=>x+' '+z;
 const samples=new Map(g.corrections.map(([x,z,y])=>[k(x,z),y]));
 D.floorY=(x,z,h)=>samples.get(k(Math.round(x*g.scale),Math.round(z*g.scale)))??original(x,z,h);
 return samples.size
}
