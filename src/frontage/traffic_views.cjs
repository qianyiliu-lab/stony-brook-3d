const {cars}=require('./parking/bays.json');
const list={
 recFriends:[[-84.22,-1.961,-215.381],[-80.529,-2.502,-218.083],36,.268,0,54,true],
 recFriends2:[[-77.316,-2.128,-220.667],[-80.526,-2.514,-218.097],35,.411,0,54,true],
 recFaces:[[-82.611,-2.068,-216.711],[-80.517,-2.139,-218.064],32,.384,0,54,true],
 sim:[[-338.164,1.661,-31.832],[-331.432,9.38,-73.294],45,.36],
 simClose:[[-345.115,1.521,-42.263],[-337.041,3.882,-68.372],46,.54],
 simWalk:[[-317.987,1.687,-43.577],[-355.331,2.239,-53.946],41,.32],
 wide:[[-382.413,66.133,-12.662],[-320.313,2.544,-37.461],53,.532],
 bird:[[-508.734,110.438,151.728],[-371.621,5.117,63.934],41,.46],
 sbu:[[-273.163,1.819,64.743],[-218.764,1.968,55.614],46,.47],
 sac:[[-58.104,2.065,165.478],[-26.143,2.691,161.327],46,.498],
 chemistry:[[-164.534,1.755,-189.716],[-143.74,6.118,-157.55],44,.46],
 anchor:[[-150.224,38.479,-218.352],[-156.323,1.377,-175.873],48,.319],
 toll:[[-121.994,1.648,-201.497],[-78.113,2.174,-194.212],39,.602],
 admin:[[229.956,1.728,96.776],[240.123,1.926,115.805],45,.42],
 roth:[[134.423,1.677,372.386],[162.044,2.241,389.155],44,.33],
 theatre:[[26.684,1.668,-170.731],[65.556,2.171,-170.924],42,.522],
 field:[[-374.864,3.144,50.876],[-310.814,2.236,59.347],43,.541],
 aerial:[[344.677,127.255,57.925],[-43.631,6.721,-94.315],39,.493]
};
const bulk=['recNoon','recPhoto','recGate','recTop','simCenter','simElev','simGlass','essDome','essTerrace','mathTorus','nHill','vanSky','vanWest','chemNorth','chemBird','physRear','harrPhoto'];
for(let k of bulk){
 const [id,a,[eye,aim,f,k1,rise,wide]]=require('./north_cameras.cjs')[k];
 const b=require('../campus.json').b.find(p=>p.id===id)||{x:0,z:0};
 const X=([u,y,v])=>[b.x+u*Math.cos(a)-v*Math.sin(a),y,b.z+u*Math.sin(a)+v*Math.cos(a)];
 list[k]=[X(eye),X(aim),f,k1,rise,wide,true]
}
for(let t=0;t<8;t++){
 let candidates=[];
 const step=([x,z,a],u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
 for(let row of cars){
  const [x,z,a,k,tone]=row;
  if(k!==t||Math.hypot(x,z)>460||tone===1)continue;
  for(let s of [1,-1]){
   let score=0;
   for(let [u,v]of [[5,3],[5.441,2.1],[4.97,1.21],[3.146,2.596],[1.811,2.192],[.393,2.55],[2.824,5.312]]){
    const [X,Z]=step(row,u,v*s);
    for(let p of cars)if(row!==p&&Math.hypot(X-p[0],Z-p[1])<2.737)score++
   }
   candidates.push([score+Math.hypot(x,z)*.002,tone,row,s])
  }
 }
 candidates.sort((a,b)=>a[0]-b[0]);
 let [_,c,row,s]=candidates[0];
 const point=(u,h,v)=>{let [x,z]=step(row,u,s*v);return [x,h,z]};
 list['car'+t]=[point(5.621,1.418,3.386),point(.11,.844,0),36,.393];
 list['side'+t]=[point(-.4,1.015,6.611),point(.078,.911,0),33,.466];
 list['tail'+t]=[point(-4.743,1.113,3.026),point(-.621,.899,0),44,.475];
 list['wheel'+t]=[point(2.591,.692,2.491),point(1.591,.518,.79),39,.457];
 list['hood'+t]=[point(4.183,1.017,1.771),point(1.522,.949,.257),46,.319]
}
const verges=require('./parking/verges.json');
for(let [j,[id,x,z,a]]of verges.posts.entries()){
 const view=(u,v,y)=>[x+u*Math.cos(a)-v*Math.sin(a),y,z+u*Math.sin(a)+v*Math.cos(a)];
 list['lot'+j]=[view(4.691,1.341,1.641),view(-.671,0,1.468),42,.478]
}
for(let [j,[x,z,a]]of verges.drains.entries()){
 const view=(u,v,y)=>[x+u*Math.cos(a)-v*Math.sin(a),y,z+u*Math.sin(a)+v*Math.cos(a)];
 list['grate'+j]=[view(1.573,.744,1.001),view(0,0,.135),41,.424]
}
const garages={
 garageGate:[[68.583,1.738,-54.231],[70.05,3.216,-27.372],47,.458],
 garageLeft:[[55.817,1.679,-46.738],[69.677,2.467,-30.501],51,.47],
 garageEntry:[[74.65,1.477,-38.698],[68.31,1.846,-22.86],48,.373],
 garageRoad:[[76.135,2.131,-48.821],[47.02,2.537,-29.232],41,.498],
 garageTower:[[35.238,1.697,-32.697],[43.95,2.421,-28.65],47,.448],
 garageSouth:[[98.733,1.651,131.735],[68.34,4.27,109.17],45,.401],
 garageWalk:[[31.366,1.635,92.171],[41.156,2.288,74.351],45,.501],
 garageEast:[[107.661,1.953,16.381],[96.4,2.871,49.117],48,.479],
 garageFly:[[137.743,78.472,-59.346],[66.143,7.553,38.473],52,.46],
 garageTop:[[54.271,19.437,-75.387],[69.44,8.91,31.036],41,.418],
 garageRamp:[[68.221,4.09,1.117],[68.76,6.658,81.63],44,.386,0,56,true],
 garageRise:[[88.173,7.461,73.95],[41.321,3.855,41.3],37,.391,0,56,true],
 garageParking:[[49.95,4.548,36.171],[44.571,3.657,56.141],47,.464,0,56,true]
};
for(let [key,[eye,aim,...opts]]of Object.entries(garages)){
 const X=([x,y,z])=>[224+x*Math.cos(.157)-z*Math.sin(.157),y,34.3+x*Math.sin(.157)+z*Math.cos(.157)];
 list[key]=[X(eye),X(aim),...opts]
}
module.exports=list;
