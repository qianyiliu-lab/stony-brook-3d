const fs=require('fs');
module.exports=async(p,a)=>{
if(a[0]=='qa')return require('./qa.cjs')(p,a);
if(a[0]=='export')return require('./export.cjs')(p);
if(a[0]=='unit')return require('./picture/unit.cjs')(p,a.slice(1));
if(a[0]=='film')return require('./filming.cjs')(p,a.slice(1));
let views=[[[322,181,283],[28,1,-40],45,.83],[[146,3.4,19],[118,2,40],40,.68],[[274,1,-23],[277,8,-90],39,.48],[[120,42,80],[115,4,-34],52,.52],[[-124,74,-236],[-110,0,-431],44,.6],[[-82,3,343],[-70,1,338],43,.9],[[116,2,29],[118,2,40],54,.32],[[290,70,12],[278,5,-93],44,1.75]];
await p.evaluate(()=>{renderer.setSize(1100,619,false);camera.aspect=1100/619})
for(let j of a.length?a.map(Number):views.keys()){
let data=await p.evaluate(([eye,at,f,k])=>{if(eye[0]==-82){eye[1]=g(-70,338)+1.31;at[1]=g(-70,338)+.43}light(k);pose(eye,at,f);draw(3);return canvas3.toDataURL('image/jpeg',.93)},views[j]);
fs.writeFileSync('preview'+j+'.jpg',Buffer.from(data.split(',')[1],'base64'))
}
}
