// The seat map specifies 1,040 positions without the two optional lift rows.
// Separate instanced shells, pads and hardware preserve metered texture UVs.
{
 const prototype=new T.Group(),S=new Fabric(T,prototype),P=new Fabric(T,prototype);
 const red=0x77294f,maroon=0x531a39,shell=0x56504b,black=0x292424;
 function backAt(i,j){
  let dx=(i-3)*.0709,k=dx/.2127,bend=k*k;
  let [h,v,cap]=[[.349,.081,.98],[.449,.094,1],[.89,.169,1],[1.029,.195,.963],
    [1.052,.217,.929],[1.032,.24,.936],[.354,.143,.989]][j];
  // Slight bucket contour, splayed head corners and a padded roll at the top.
  return [dx*cap,h-.026*bend*(j>1&&j<6),v-.038*bend];
 }
 for(let i=0;i<6;i++){
  for(let j=0;j<6;j++){
   let m=j<4?felt:wood;
   S.quad(m,backAt(i+1,j),backAt(i,j),backAt(i,j+1),backAt(i+1,j+1),
      [maroon,red,red,0x873157,0x605953,shell][j],1,[.106+i*.07,.74-j*.085],j===1?[.33,.33,1,1]:j===5?[1,1,.46,.46]:[.86,.86,.97,.97]);
  }
 }
 for(let side of [0,6]){
  let a=backAt(side,0),b=backAt(side,3),c=backAt(side,5),d=backAt(side,6);
  S.quad(wood,...(side?[d,c,b,a]:[a,b,c,d]),shell)
 }
 const pad=[[-.313,.396],[-.299,.441],[-.239,.467],[.049,.451],[.107,.421],[.1,.353],[-.274,.352]];
 function seatAt(i,l){return [(i-2)*.104, pad[l][1]-.017*((i-2)/2)**2,pad[l][0]+.012*((i-2)/2)**2]}
 for(let i=0;i<4;i++)for(let j=0;j<7;j++){
  const k=(j+1)%7;
  P.quad(felt,seatAt(i+1,j),seatAt(i,j),seatAt(i,k),seatAt(i+1,k),j<5?0x862f59:0x572043,1,
     [i*.104,j*.079],j===2?[1,1,.63,.63]:[.78,.78,.92,.92])
 }
 for(let i of [0,4]){
  let p=[0,2,4,5].map(j=>seatAt(i,j));P.quad(felt,...(i?p.reverse():p),maroon)
 }
 // The rolled edge and side seam catch grazing light from the stage.
 for(let i=0;i<6;i++){
  const hem=(x,h)=>{let [u,y,v]=backAt(x,3);return [u,y+h,v-.004]};
  S.quad(felt,hem(i+1,-.012),hem(i,-.012),hem(i,-.005),hem(i+1,-.005),0x4c1633)
 }
 // Shared arms between neighbouring chairs, metal brackets and end caps.
 S.block(iron,black,.23,.266,.046,.042,.518,.122,0,0,1,.58);
 S.block(iron,black,.23,.049,.021,.058,.052,.403);
 S.block(iron,black,.23,.55,-.033,.041,.072,.354);
 S.block(wood,0x794c31,.23,.606,-.058,.055,.055,.376);
 S.block(iron,0x514342,.23,.573,-.236,.054,.067,.062);
 S.block(iron,0x423124,.004,.787,.222,.316,.019,.023);
 S.block(brass,0x9d8467,.141,.982,.23,.074,.031,.015);
 S.block(iron,black,-.013,.306,.094,.424,.083,.101);
 const components=S.flush(),pads=P.flush(),chairs=[],matrix=new T.Object3D();
 const hinge=new T.Matrix4().makeTranslation(0,.389,.052)
  .multiply(new T.Matrix4().makeRotationX(1.178))
  .multiply(new T.Matrix4().makeTranslation(0,-.389,-.052));
 const extras=new Set(['B','E','H','K','R','X']);
 const audience=new Map([['D',[[13,6],[14,4]]],['H',[[27,5],[28,2]]],['L',[[18,8]]],['P',[[8,1],[9,2]]],['S',[[23,9],[24,0]]],['V',[[12,11]]]]);
 let capacity=0,wheelchairs=0;
 for(let i=0;i<rowData.length;i++){
  const [label,count]=rowData[i],y=level(i);
  let groupStart=null;
  for(let j=0;j<=count;j++){
   const slot=j===count?'end':ticketSlot(label,j);
   if(slot==='wc'){capacity++;wheelchairs++}
   if(slot!=='chair'||groupStart!=null&&j-groupStart===6){
    if(groupStart!=null){
     let dx=((groupStart+j-1)/2-(count-1)*.5)*seatWidth,run=(j-groupStart)*seatWidth;
     collision(Um+dx,rowCenter(i,dx)-.017,run-.023,.482,atan2(-.0137*dx,1),y-.069,y+1.084);
     groupStart=null
    }
    if(slot!=='chair')continue
   }
   if(groupStart==null)groupStart=j;
   let dx=(j-(count-1)*.5)*seatWidth,x=Um+dx,v=rowCenter(i,dx),a=atan2(-.0137*dx,1);
   matrix.position.set(x,y,v);matrix.rotation.y=-a;matrix.updateMatrix();
   let pool=exp(-((dx/3.16)**2+((v+91)/3)**2));
   let zone=.64+.211*cos((dx+.58)*2.122)*cos((v+.15)*1.75);
   if(extras.has(label)&&(j===0||j===count-1)||label==='O'&&(j<5||j>=count-5))zone*=.54;
   let tint=min(1,zone+.095+.148*rand()+pool*.25);
   const occupied=audience.get(label)?.find(([idx])=>idx===j);
   const angleMatrix=matrix.matrix.clone();
   if(!occupied)angleMatrix.multiply(hinge);
   chairs.push([matrix.matrix.clone(),new T.Color().setRGB(tint,.929*tint,.942*tint),angleMatrix]);
   capacity++;
   if(occupied)actor(x,v-.05,y,y+.452,PI-a,'talk',occupied[1]);
   if(j===0||ticketSlot(label,j-1)!=='chair'){
    block(iron,0x242020,x-.232,y+.305,v+.014,.044,.585,.126,a);
    block(wood,0x553427,x-.232,y+.606,v-.065,.055,.055,.397,a)
   }
  }
 }
 if(capacity!==1040||chairs.length!==1036||wheelchairs!==4)throw Error('Staller seating layout out of sync');
 root.userData.seating={positions:capacity,chairs:chairs.length,wheelchairPositions:wheelchairs,rows:rowData.length};
 for(let component of components.concat(pads)){
  const {geometry,material}=component,fold=pads.includes(component);
  const o=new T.InstancedMesh(geometry,material,chairs.length);
  chairs.forEach(([transform,c,tilt],i)=>{o.setMatrixAt(i,fold?tilt:transform);o.setColorAt(i,c)});
  o.name=(fold?'Staller • hinged pads • ':'Staller • house seats • ')+material.name.split(' • ').pop();
  o.castShadow=false;o.receiveShadow=true;root.add(o)
 }
}
