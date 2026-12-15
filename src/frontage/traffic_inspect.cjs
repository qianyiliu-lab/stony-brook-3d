const fs=require('fs'),T=require('../three.min.js'),vm=require('vm'),path=require('path');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
function source(){
 let data=JSON.parse(read('parking/bays.json'));
 let src=read('traffic_core.js').replace('/* @survey */',JSON.stringify({cars:data.cars,fleet:data.fleet})).replace('/* @deck */','{}');
 for(let k of ['body','cabin','lights','details','wheels'])src=src.replace('/* @'+k+' */',read('traffic_'+k+'.js'));
 return src.replace('/* @runtime */','return {buildCar,series,combined}')
}
const ctx=vm.createContext({THREE:T,console});
vm.runInContext(source(),ctx);
const {buildCar,series,combined}=ctx.addTraffic(T,new T.Group(),{});
for(let [j,row] of series.entries()){
 let n=[];
 for(let q=0;q<3;q++){
  let parts=buildCar(j,q);
  let g=combined(parts),v=g.attributes.position;
  if(![...v.array].every(Number.isFinite))throw Error('nonfinite car vertex');
  g.computeBoundingBox();
  const b=g.boundingBox;
  n.push([g.index.count/3,...parts.map(p=>p.i.length/3)]);
  let bad=0,flip=0,zero=0,thin=0;
  let a=g.attributes.normal,i=g.index.array;
  for(let k=0;k<i.length;k+=3){
   const P=id=>new T.Vector3().fromBufferAttribute(v,id);
   const N=id=>new T.Vector3().fromBufferAttribute(a,id);
   let A=P(i[k]),B=P(i[k+1]),C=P(i[k+2]),n=B.clone().sub(A).cross(C.clone().sub(A));
   if(n.lengthSq()<1e-14)zero++;
   if(n.lengthSq()<1e-9)thin++;
   const d=n.clone().normalize().dot(N(i[k]).add(N(i[k+1])).add(N(i[k+2])).normalize());
   if(d<-.1)flip++;
   if(!Number.isFinite(d))bad++
  }
  if(bad||zero||flip)console.log('Warnings',j,q,{bad,flip,zero,thin});
  if(q===2)n.push(b.getSize(new T.Vector3()).toArray().map(d=>+d.toFixed(3)))
 }
 console.log(row[0],JSON.stringify(n))
}
