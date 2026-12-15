// Earth and Space Sciences. The principal facade faces local east and
// the north leg returns behind it. A second lower street level is exposed
// on the west and on the long service elevation. Units in metres.
{
 const F=start('Earth and Space Sciences',54722289,.1538919419);
 const {B,lid,rim,rod}=F;
 const deck=-.809,low=10.13,high=13.638,main=-2.243,back=12.137,finishLine=-11.338;
 const form=rgb(3.276,3.947,4.293),edge=rgb(3.582,4.238,4.648),stained=rgb(1.858,2.129,2.273);
 const darkJoin=0x343333;
 const deckPlan=[
  [-28.286,-9.741,-60.11,-11.217,low],
  [-20.17,main,finishLine,19.681,high],
  [-22.67,-19.925,19.68,31.368,high],
  [-20.171,15.199,19.672,31.368,high],
  [main,15.199,back,19.731,high],
  [15.198,51.945,back,31.368,low],
  [38.179,57.825,-1.427,17.779,low],
  [38.153,43.668,-4.036,-1.337,low],
  [23.67,29.857,9.981,12.272,low],
  [-41.262,-20.139,-2.114,16.895,-.793]
 ];
 // A shared soffit and roof membrane. The relief shows a true low roof,
 // not a fourth-storey extrusion, over the western loading terrace.
 for(let j=0;j<deckPlan.length;j++){
  const [l,r,v,V,t]=deckPlan[j];
  const x=(l+r)/2,z=(v+V)/2;
  B(precast,form,x,t-.232,z,r-l,.351,V-v,0,.766,5);
  B(roofmem,rgb(2.688,2.748,2.917),x,t-.086-j*.0015,z,r-l,.172,V-v,0,.839,5);
  if(t<0){
   B(precast,stained,x,-3.299,z,r-l-.143,4.513,V-v-.173,0,.679,5);
   rim([[l,v],[r,v],[r,V],[l,V]],t+.095,.247,.171,0xa79e92)
  }
 }
 const entry=F.local(main,back,-PI/2),north=F.local(15.199,back,PI);
 function elevation(f,w,n,opts={}){
  const {B,slab,panel}=f;
  const {top=4,bottom=0,hero=false,entryway=false,stair=false,south=false,door=-1}=opts;
  const dx=w/n,height=top===4?high:low;
  const colour=tint(form,.94+.131*rand());
  let z=hero?0:-.034;
  // Recessed spandrels with separate shadow reveals and band joints.
  slab(precast,stained,-.027,w+.034,-5.281,bottom<0?-3.45:deck+.039,z-.277,.623);
  for(let j=bottom;j<top;j++){
   const base=.024+j*3.504;
   const b=base,t=b+1.944;
   const entrance=entryway&&j===0;
   const last=j===top-1;
   const low=j===bottom;
   const opening=entrance?dx*3+.34:0;
   const sill=low?(bottom<0?-4.65:deck-.049):b;
   const c=tint(colour,.967+.043*rand());
   if(low&&!entrance)slab(precast,colour,-.021,w+.027,sill,b,z-.071,.848);
   if(entrance)slab(precast,colour,opening,w,deck-.061,b,z-.081,.638);
   slab(precast,c,-.021,w+.021,t-.004,last?height+.151:b+3.286,z-.171,.769,.677);
   B(precast,c,w*.5,t+.098,z-.159,w+.091,.221,.421,0,.725,5);
   B(precast,edge,w*.5,t+.292,z-.087,w+.051,.194,.301,0,.872,5);
   const H=last?height+.196:b+3.52;
   slab(precast,c,-.044,w+.033,entrance?t+.714:t+.844,H,z,.439,.83);
   if(!last)panel(damp,0x777165,-.039,w+.029,H-.05,H-.019,z+.009,3.881);
   if(hero)B(precast,tint(edge,.976),w*.5,H-.079,z-.056,w+.06,.164,.253,0,.859,5);
   // The recessed central panels alternate in tone. The paired strips
   // between casements are cast fins, not aluminium glazing dividers.
   for(let k=0;k<n;k++){
    const L=k*dx,U=L+dx,x=L+dx*.5;
    const c1=tint(c,.986+.032*rand());
    if(!entrance||k>=3){
     const l=L+.224,r=U-.224;
     if(k===door&&j===bottom){
      lobby(f,x,sill+.045,z-.126,min(3.72,dx-.48),t-sill-.048);
     }else{
      const lip=hero||j===0;
      const narrow=!hero||dx<3.423;
      const L0=stair?l+.393:l,R0=stair?r-.393:r;
      const corner=hero&&((entryway&&k===0)||(!entryway&&k===n-1));
      const mid=j>=1&&!stair&&((entryway&&k>=2)||rand()<.25);
      windowBay(f,L0,R0,b,t,z-.053,narrow?3:2,{inset:hero?.233:.172,rear:.505,blind:stair?.063:hero?.152:.43,lit:j<1?.214:.116,edge:.061,cross:mid?b+.639:0,color:darkJoin,m:stair?wallglass:hero?skyglass:glass,lip});
      if(narrow&&stair){
       slab(precast,c1,l,L0,b,t,z-.086,.442);slab(precast,c1,R0,r,b,t,z-.085,.442)
      }
      if(hero&&!narrow){
       for(let sign of [-1,1]){
        const A=x+sign*(dx*.5-.747);
        B(precast,edge,A,(b+t)*.5,z-.056,.191,t-b+.041,.544,0,.818,5);
        B(paint,0x454548,A+sign*.14,(b+t)*.5,z-.145,.054,t-b,.102);
        if(!corner)B(steel,darkJoin,x+sign*.098,(b+t)*.5,z-.239,.045,t-b,.092)
       }
      }
     }
     slab(precast,c1,L,L+.231,b-.031,t+.046,z+.004,.765);
     slab(precast,c1,U-.228,U,b-.038,t+.026,z+.002,.758)
    }
    // Notches under the horizontal ribbon, repeated at each structural bay.
    const Y=entrance?t+.736:t+.862;
    if(k>0){
     B(precast,c1,L,(Y+t+.237)*.5,z-.064,.36,Y-t-.077,.336,0,.74,5);
     panel(damp,0x73685b,L-.017,L+.016,t+.881,H-.085,z+.019,3.33)
    }
    if(hero){
     panel(aggregate,0xd8d0c5,L+.171,U-.166,t+.413,Y-.041,z-.153,3.33,[L*.301,b*.301],[.917,.817,.454,.605]);
     B(precast,form,L+.024,(t+b)*.5,z+.046,.206,t-b+.073,.137,0,.786,5)
    }
   }
   if(entrance){
    B(precast,c,w-.073,(t+deck)*.5,z-.078,.154,t-deck+.141,.637,0,.791,5);
    for(let k of [1,2,3]){
     const x=dx*k;
     B(precast,c,x,(t+deck)*.5,z-.411,.566,t-deck+.121,1.233,.037,.713,5);
     B(precast,stained,x,deck+.106,z-.394,.635,.211,1.263,0,.643,5)
    }
    // Vestibule set back from the column grid. Two pairs of actual leaves
    // share the backlit strip under the lettered concrete lintel.
    const centre=dx*1.531;
    B(precast,stained,dx*1.53,1.94,-1.604,dx*3.052,.159,3.595,0,.579,5);
    B(precast,stained,opening-.183,.539,-1.7241,.413,2.857,3.657,0,.645,5);
    for(let a of [0,1,2]){
     const u=dx*(a+.5);
     if(a===1)lobby(f,u,deck+.031,-3.143,dx-.239,2.586);
     else windowBay(f,max(a*dx,.077),(a+1)*dx-.048,deck+.082,1.901,-3.05,4,{edge:.079,m:wallglass,rear:1.984,blind:0,inset:.133,lit:true,color:0x81827d,frameDepth:true,cross:1.314});
     B(bulbs,0xefdfbf,u,1.832,-1.86,1.253,.051,.243);
     B(steel,0xb5b5ae,u,1.873,-1.86,1.337,.048,.323)
    }
    cast(f,'EARTH AND SPACE SCIENCES',centre,3.074,.062,9.141,.412,0x231f1e,.063)
   }
  }
  slab(steel,0x918775,-.061,w+.063,height+.171,height+.244,z+.064,.51);
  if(hero)pipeRail(f,.389,w-.347,height+.127,-.414,.474,1.343,0x777d7e)
 }
 elevation(entry,back-finishLine,5,{hero:true,entryway:true});
 elevation(north,15.199-main,4,{hero:true});
 // Inside return of the covered doorway and the slender movement joint
 // between the two perpendicular runs of precast units.
 B(precast,form,main-.04,7.811,back+.011,.316,11.785,.374,0,.831,5);
 B(precast,stained,main-1.637,.588,back-.024,3.518,2.933,.282,0,.739,5);
 B(precast,stained,main-.114,deck-.48,back-.67,.679,.973,2.677,0,.674,5);
 // Northern return and loading yard.
 elevation(F.local(-9.741,-15.576,-PI/2),33.532,7,{top:3,bottom:-1});
 elevation(F.local(-28.286,-60.11,PI/2),48.892,11,{top:3,bottom:-1});
 elevation(F.local(-10.367,-60.11,PI),17.919,4,{top:3,bottom:-1,door:1});
 elevation(F.local(-28.286,-11.217),8.16,2,{top:3,bottom:-1});
 elevation(F.local(-20.17,-11.217,PI/2),30.91,7,{bottom:-1});
 elevation(F.local(-22.67,19.679,PI/2),11.692,3,{bottom:-1});
 B(precast,stained,-21.468,4.548,19.69,2.584,18.352,.471,0,.758,5);
 elevation(F.local(-22.671,31.368),37.87,8,{bottom:-1,door:2});
 elevation(F.local(15.199,31.368),36.747,8,{top:3,bottom:-1,door:3});
 // Three lower storeys wrap the opposite court entrance.
 elevation(F.local(51.945,31.368,-PI/2),13.589,3,{top:3});
 elevation(F.local(51.945,17.779),5.88,1,{top:3});
 elevation(F.local(57.825,17.779,-PI/2),19.206,4,{top:3});
 elevation(F.local(57.825,-1.427,PI),14.165,3,{top:3,door:1});
 elevation(F.local(38.179,-.151,PI/2),12.288,3,{top:3});
 elevation(F.local(38.179,back,PI),8.322,2,{top:3});
 elevation(F.local(23.67,back,PI),8.471,2,{top:3});
 elevation(F.local(29.857,9.981,PI),6.187,2,{top:3,stair:true,door:1});
 for(let u of [23.67,29.857])B(precast,form,u,3.2,11.14,.358,14,2.483,0,.772,5);
 // Fluted stair cores, with relieved sides and safety rails.
 function shaft(l,r,v,V,y,t,entry=null){
  const w=r-l,d=V-v;
  B(precast,form,l+w*.5,(y+t)*.5,v+d*.5,w,t-y,d,0,.731,5);
  const q=[[l,v],[l,V],[r,V],[r,v]];
  for(let k=0;k<4;k++){
   const [x,z]=q[k],[u,a]=q[(k+1)%4];
   const p=F.local(x,z,atan2(a-z,u-x));
   const width=hypot(u-x,a-z);
   let b=y;
   for(let j=-1;j<=6;j++){
    const h=3.504*j+.031;
    if(h<y+.381||b>t-.41)continue;
    const toe=min(t-.369,h-.388);
    if(toe<=b+.076)continue;
    p.panel(aggregate,0xe2e1d9,.242,width-.212,b,toe,.022,2.568,[.2,h*.379]);
    if(k===1||k===2||k===3){
     const n=round(width/.331);
     for(let i=1;i<n;i++){
      const x=i*width/n;
      p.panel(paint,0x8c837a,x-.016,x+.016,b,toe,.027)
     }
    }
    p.panel(damp,0x9b9185,.019,width-.021,toe+.085,toe+.115,.024,2.53);
    b=toe+.591
   }
   B(steel,0xa09b93,(u+x)/2,t+.035,(a+z)/2,width+.177,.089,.173,0,.731,1,atan2(a-z,u-x));
   if(t>13)pipeRail(p,.369,width-.369,t-.019,-.371,.614,1.428,0x6f7779)
  }
  if(entry){
   const [f,c,base]=entry;
   lobby(f,c,base,.522,3.622,2.477);
   f.B(precast,form,c,base+2.653,.593,5.552,.398,1.568,0,.78,5)
  }
 }
 shaft(-9.779,-2.11,-15.637,finishLine,-4.661,16.292);
 shaft(15.179,22.617,14.435,20.77,-4.337,16.536);
 shaft(-12.204,-3.889,-59.444,-55.903,-4.738,12.755);
 shaft(-9.886,-1.637,-55.957,-49.096,-4.737,12.773,[F.local(-1.633,-49.096,-PI*.5),3.411,-2.669]);
 // The east wing actually cantilevers by 3.9 m. Points on the underside
 // are at y5.5, with a clear path and thinner bearing walls below.
 shaft(38.391,43.97,-4.043,-.105,5.451,10.157);
 for(let x of [38.477,43.786]){
  B(precast,form,x,1.833,-1.167,.394,7.813,3.013,0,.765,5);
  B(precast,edge,x,5.521,-2.816,.581,.37,2.301,0,.819,5)
 }
 const eastGate=F.local(43.786,-.117,PI);
 B(precast,form,41.247,3.842,.065,5.362,4.487,.377,0,.716,5);
 lobby(eastGate,2.569,-1.953,.278,4.837,2.981);
 eastGate.B(paint,0x9a2025,2.601,1.262,.758,5.044,.593,1.411);
 eastGate.B(steel,0xb6aba2,2.601,1.573,.746,5.122,.077,1.443);
 eastGate.B(steel,0x52473a,2.601,.962,.737,5.038,.066,1.453);
 passThrough(F,37.97,44.243,-4.972,-.009,[[38.471,-1.173,.412,3.029],[43.797,-1.147,.431,3.027],[41.151,-.329,5.184,.412]]);
 // Cores back the opaque ends of the upper-level steps in plan.
 B(precast,form,15.119,11.791,21.774,.381,3.795,19.189,0,.693,5);
 B(precast,form,-14.855,11.778,finishLine,10.479,3.85,.392,0,.771,5);
 /* @observatory */
 /* @entry */
 /* @court */
 finish()
}
