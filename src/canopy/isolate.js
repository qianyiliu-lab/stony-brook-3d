// Neutral lighting laboratory. Use the real campus shader programs with synthetic
// test coordinates, heights and lighting. Never loaded by the application.
const testRows=[
 ['broad',-12.8,12.7,7.85,7.17,0.84,0xa3a033,0],
 ['young',-6.4,11.3,6.7,6.21,1.77,0x738739,2],
 ['spreading',0,12,7.2,6.45,2.33,0xc19232,0],
 ['fir',6.4,12.4,5.7,4.9,.46,0x3d5e4c,0],
 ['firB',12.8,13,6.04,5.82,-1.75,0x4a6e62,0]
];
const testTiers=['near','mid','far','stand','skyline'];
window.isolatedViews=[
 ...testTiers.map(level=>[level,[0,7,39],[0,6,0],33,.41]),
 ...testTiers.map(level=>[level,[0,43,11],[0,6,0],33,.41]),
 ...testTiers.map(level=>[level,[8,20,30],[0,6,0],32,.62]),
 ['near',[1.9,1.64,2.24],[-1.6,7.5,2.4],56,.58],
 ['near',[-12.1,1.54,-4.3],[-13.8,8,1.7],51,.62],
 ['near',[-4.2,3,1],[-5.9,7.6,2.3],54,.45],
 ['near',[6.7,1.65,2.3],[6.8,6.75,1],52,.45],
 ['mid',[0,4,14],[0,7.8,0],45,.25],
 ['mid',[-13.5,3.65,14],[-12.8,7,0],52,.38],
 ['mid',[-6.4,11,12],[-6.4,7,0],52,.38],
 ['near',[.5,6,3.12],[.31,6,1.84],43,.2],
 ['near',[-12.6,7.4,3.24],[-12.8,7.26,1.6],38,.21],
 ['near',[-6.4,8.5,3.9],[-6.44,8.7,1.6],46,.48],
 ['near',[7.2,7.1,3.7],[6.4,7.7,1.8],45,.23],
 ['near',[-1.4,7,1.2],[.3,7.3,2.35],41,.37],
 ['near',[1,1.69,-3.4],[-1,5,1.65],39,.32],
 ...testTiers.map(level=>[level,[6,18,-39],[0,6,0],31,.55]),
 ['near',[-11.1,1.64,-1.9],[-12.61,7.39,1.7],58,.61,0xb95330],
 ['near',[-11.7,6.17,4.18],[-13.2,7.51,1.7],42,.56,0xb95330],
 ['near',[-12.6,7.4,3.24],[-12.8,7.26,1.6],38,.47,0xb95330],
 ['near',[-9.76,5.2,-3.2],[-13.65,7.7,.31],47,.27,0xb95330],
 ['near',[-10.11,7.4,-2.62],[-11.39,8.71,-1.5],49,.74,0xb95330],
 ['near',[-12.21,4.37,2.92],[-15.18,6.42,2.11],48,.5,0xb95330],
 ['near',[-12.21,4.37,2.92],[-15.18,6.42,2.11],48,.5,0x768241],
 ['near',[-2.17,3.86,-2.16],[.83,6.35,.4],43,.27,0xc98438],
 ['near',[-1.87,5.6,-2.63],[.22,6.24,-.7],46,.72,0xd49a54],
 ['near',[5.63,5.1,2.92],[6.81,5.64,1.91],44,.48,0x557363],
 ['near',[5.27,4.3,-2.46],[6.81,6.12,-.37],46,.68,0x557363],
 ['near',[6.6,3.38,1.53],[5.34,7.47,1.73],51,.42,0x557363],
 ['near',[-12.1,1.54,-4.3],[-13.8,8,1.7],51,.62,0xb95330],
 ['mid',[-12.1,1.54,-4.3],[-13.8,8,1.7],51,.62,0xb95330],
 ...testTiers.slice(0,3).map(level=>[level,[9.4,3.24,16],[8.9,7.4,0],43,.54]),
 ...testTiers.slice(0,3).map(level=>[level,[12.3,23,.2],[9.3,7,0],47,.53]),
 ...testTiers.slice(0,3).map(level=>[level,[-3.27,5.8,-17.1],[9.9,7.55,0],33,.17]),
 ...testTiers.slice(0,3).map(level=>[level,[8.3,2.43,8.3],[6.39,8.41,0],48,.45])
];
async function isolatedSetup(small){
  woodlandFloor=()=>0;
  addStemZones=()=>{};addWaterfront=()=>{};
  const season=SBU_WOODLAND.season;
  season.surveyPatches=[];
  season.anchors=testRows.map(([name,x,h,w,d,a,color,form])=>[x,0,name,color.toString(16),form]);
  D.measuredGrove=testRows.map(([name,x,h,w,d,a])=>[x,0,h,w,d,a,name.startsWith('fir')?'conifer':'deciduous']);
  scene.background=C(0x93b5d3);
  sun.shadow.mapSize.setScalar(2048);
  const floor=new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshStandardMaterial({color:0x76814c,roughness:.934}));
  floor.geometry.rotateX(-pi/2);floor.receiveShadow=true;
  scene.add(floor);
  branches=addCanopies(flora);
  await branches.ready;
  displayView=makeDisplay(T,renderer,small);
  window.testFloor=floor;
  window.isolateClock=0;
}
function isolatedRender(index,t,plain,probe,wood=false){
  const [tier,from,target,angle,k,paint]=probe?.entry||isolatedViews[index];light(k);
  pose(from,target,angle);shadows(0,0,22);
  if(probe?.roll)camera.rotateZ(probe.roll);
  sky.position.copy(camera.position);
  branches.update(t);
  const tmp=new T.Object3D();
  for(const item of branches.woods.children){
    if(!item.isInstancedMesh)continue;
    const [name,level]=item.name.replace('Campus trees • ','').split(' / ');
    item.visible=tier===level&&!(wood&&item.userData.woodPart==='leaf');
    if(!item.visible)continue;
    const i=testRows.findIndex(p=>p[0]===name);
    if(probe&&(i!==probe.id||item.userData.woodPart!=='leaf')){item.visible=false;continue}
    const [,x,h,w,d,a,tint,form]=testRows[i];
    tmp.position.set(probe?0:x,0,0);tmp.rotation.y=a;tmp.scale.set(w,h,d);
    tmp.updateMatrix();
    item.count=1;item.setMatrixAt(0,tmp.matrix);item.instanceMatrix.needsUpdate=true;
    if(item.instanceColor){item.setColorAt(0,C(paint??tint));item.instanceColor.needsUpdate=true}
    const attr=item.geometry.attributes.sbuForm;
    attr.setX(0,i*4+form);attr.needsUpdate=true;
    const fade=item.geometry.attributes.sbuFade;
    if(fade){fade.array[0]=0;fade.needsUpdate=true}
  }
  renderer.shadowMap.needsUpdate=true;
  if(!displayView||plain)renderer.render(scene,camera);else displayView.draw(scene,camera,night)
}

