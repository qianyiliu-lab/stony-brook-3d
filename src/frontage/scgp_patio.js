// Landing at the end of the bridge and a double flight to the south.
// Local v is the stair axis. The tilted paving terminates on the DEM.
const porphyry=0xa9a9aa,poolstone=0x747778,wet=0x53595c;
const left=14.447,right=20.711,mid=-3.408,end=-4.771;
const v1=14.612,v2=17.839,v3=19.461,v4=23.548,T0=entry;
const slabY=(u,v)=>max(south.at(u,v)+.067,T0-.021+.014*cos(v*.368));
const lowerY=(u,v)=>{
 const g=south.at(u,v)+.086;
 const water=min(1,max(0,(u-8.831)/5.612));
 const far=min(1,max(0,(v-v4)/3.848));
 return max(g,(-5.267+.525*water)*(1-far)+g*far)
};
const para=[];
function landing(l,r,b,t,depth,lev,m=flags,color=0xb2b1ad){
 south.B(aggregate,color,(l+r)*.5,lev-depth*.5-.033,(b+t)*.5,r-l,depth,t-b,0,.751,3.728);
 flagstone(south,l,r,b,t,{m,level:()=>lev,step:1.142,scale:3.443});
 walkHeight(south,l,r,b,t,()=>lev)
}
south.B(aggregate,0x909395,8.971,-4.366,10.669,23.867,3.874,5.976,0,.754,3.166);
south.B(aggregate,0x818385,8.592,-4.367,7.173,23.199,3.987,2.688,0,.692,3.146);
south.B(aggregate,0x929597,17.543,-3.804,12.251,6.487,2.843,4.651,0,.767,3.334);
south.B(aggregate,0x98999a,.245,-4.289,11.271,6.167,3.793,3.647,0,.732,3.418);
const apronY=(u,v)=>{
 const t=min(1,max(0,(u-20.614)/6.159));
 return (1-t)*slabY(u,v)+t*(south.at(u,v)+.092)
};
flagstone(south,-2.773,26.889,7.719,v1+.041,{level:apronY,scale:3.423,step:.578});
walkHeight(south,-2.765,26.896,7.711,v1+.042,apronY);
flight(south,left,right,v1,v2,T0,mid,8,false,gray);
landing(left,right,v2-.017,v3+.025,2.824,mid);
flight(south,left,right,v3,v4,mid,end,9,false,gray);
for(let [v,V,x,y]of [[v1,v2,T0,mid],[v3,v4,mid,end]]){
 south.B(aggregate,0xadadae,(left+right)*.5,y-.924,(v+V)*.5,right-left-.021,1.617,V-v+.017,0,.78,3.313)
}
for(let x of [left-.051,right+.059]){
 slopeWall(south,x,T0+.261,mid+.262,v1,v2,.193,-5.976,gray);
 south.B(precast,gray,x,-4.519,(v2+v3)*.5,.199,2.828,v3-v2+.007,0,.746,5);
 slopeWall(south,x,mid+.263,end+.256,v3,v4,.193,-5.978,gray);
 para.push([x,(v1+v4)*.5,.213,v4-v1+.019])
}
for(let x of [left+.161,(left+right)*.5,right-.155]){
 const y0=T0+.023,y1=mid+.028,y2=end+.018,c=0x8c9293;
 banister(south,x,v1-.111,v2,y0,y1,c,.937,false,1.21);
 banister(south,x,v3,v4-.079,y1,y2,c,.937,false,1.21);
 for(let [a,b,h]of [[v1-.431,v1-.111,y0],[v2,v3,y1],[v4-.079,v4+.316,y2]]){
  south.rod(silver,c,[x,h+.938,a],[x,h+.938,b],.029,.029,8);
  const z=a<v1?a:b;
  if(b-a<.5)south.rod(silver,c,[x,h+.646,z],[x,h+.942,z],.026,.026,7)
 }
 para.push([x,(v1+v4)*.5,.071,v4-v1+.439])
}
pipeRail(south,12.948,14.438,entry,v1-.094,.981,1.327,0xabb0b3);
pipeRail(south,right+.019,22.626,entry,v1-.133,.974,1.346,0xadb4b5);
for(let h of [.196,.344,.662,.826])for(let [l,r]of [[12.954,14.411],[right+.026,22.658]])
 south.B(silver,0x8e9699,(l+r)/2,entry+h,v1-.113,r-l,.013,.02);
para.push([21.723,v1-.093,1.858,.062]);
para.push([9.308,7.741,22.672,1.372]);
para.push([.247,13.708,6.343,1.879]);
flagstone(south,-8.743,25.196,v4-.043,28.496,{level:lowerY,scale:3.353,step:.889});
flagstone(south,-8.786,14.446,20.563,v4+.004,{level:lowerY,scale:3.353,step:.632});
flagstone(south,-.231,3.251,14.545,20.553,{level:lowerY,scale:3.353,step:.654});
walkHeight(south,-8.745,25.196,v4-.042,28.496,lowerY);
walkHeight(south,-8.78,14.446,20.566,v4,lowerY);
walkHeight(south,-.231,3.251,14.544,20.56,lowerY);
clearLights(south,-2.601,26.709,6.991,26.224);
// Handset granite, brushed bronze letters and a recessed water curtain.
const cLeft=3.303,cRight=14.081,cx=(cLeft+cRight)*.5,cw=cRight-cLeft;
const stripless=std('grey granite waterfall',{map:aggregateMap,normalMap:reliefMap(aggregateMap,.777),normalScale:new T.Vector2(.641,.771),metalness:.121,roughness:.411});
const frontY=-1.528,bandBase=-2.819,wall=v1-.615;
south.B(aggregate,0xadadae,cx,(frontY+bandBase)/2,v1-.675,cw,frontY-bandBase,1.253,.019,.812,3.622);
for(let j=0;j<5;j++){
 const x=cLeft+j*cw/5;
 south.B(precast,tint(gray,.968+.063*rand()),x+cw/10,(frontY+bandBase)*.5,v1-.046,cw/5-.012,frontY-bandBase-.013,.108,0,.742,5)
}
cast(south,'SIMONS CENTER FOR GEOMETRY AND PHYSICS',cx-.117,frontY-.398,v1+.015,cw-.765,.233,0x493e31,.051);
south.B(aggregate,0xabadac,cLeft+.188,-4.089,v1-.636,.452,3.826,1.277,0,.758,3.926);
south.B(stripless,poolstone,cx,-4.397,wall-.357,cw-.336,3.426,.638,0,.63,3.234);
for(let j=0;j<7;j++){
 let y=-5.581+.384*j;
 const l=cLeft+.379,r=cRight-.2;
 for(let k=0;k<=7;k++){
  const w=(r-l)/7;
  const a=max(l,l+w*(k-(j%2?.5:0))),b=min(r,l+w*(k+1-(j%2?.5:0)));
  if(b>a)south.slab(stripless,tint(wet,.969+rand()*.131),a+.014,b-.011,y+.013,y+.374,wall+.008,.093)
 }
}
const basin=20.957;
south.B(stripless,0xa3a5a4,cx,-5.66,(basin+wall)*.5,cw,.824,basin-wall,0,.737,2.229);
for(let x of [cLeft+.123,cRight-.119])south.B(aggregate,porphyry,x,-5.408,17.302,.255,1.029,7.412,.017,.832,3.442);
south.B(aggregate,0x9fa19f,cx,-5.411,basin-.113,cw,1.013,.324,.015,.761,2.471);
const fallMap=canvas(256,256,(ctx,w,h)=>{
 ctx.fillStyle='#6c888b';ctx.fillRect(0,0,w,h);
 for(let i=0;i<1831;i++){
  ctx.fillStyle=pick(['#d8eeef81','#a5c5c960','#19272847','#c5dbdc5d','#efeded69']);
  let x=rand()*w,Y=rand()*h,dy=.93+rand()**2*67;
  for(let z of [Y,Y-h])ctx.fillRect(x,z,.44+rand()*.973,dy)
 }
});
const water=std('stepped cascade and weirs',{map:fallMap,normalMap:reliefMap(fallMap,.73),normalScale:new T.Vector2(.424,.357),roughness:.152,metalness:.293,transparent:true,opacity:.619,side:T.DoubleSide,depthWrite:false});
const darkWater=std('pooled reflections',{normalMap:reliefMap(fallMap,.42),normalScale:new T.Vector2(.161,.116),metalness:.429,roughness:.105});
const foam=std('cascade spray',{transparent:true,opacity:.791,depthWrite:false,side:T.DoubleSide,roughness:.597,map:canvas(256,128,(ctx,w,h)=>{
 for(let i=0;i<2247;i++){
  let x=rand()*w,y=rand()**.741*h;ctx.fillStyle=rand()<.6?'#e8f2f4bd':'#aabedc87';
  ctx.beginPath();ctx.ellipse(x,y,rand()*1.71+1,rand()*2.61,rand()*PI,0,2*PI);ctx.fill()
 }
},false)});
for(let m of [water,darkWater,foam]){
 m.customProgramCacheKey=()=>m===water?'SCFalls5':m===foam?'SCAir5':'SCStill5';
 m.onBeforeCompile=sh=>{
  sh.uniforms.flowSeconds=D.wangJetClock||{value:0};
  sh.uniforms.dusk=typeof skyU!=='undefined'?skyU.night:{value:0};
  sh.fragmentShader='uniform float flowSeconds,dusk;\n'+sh.fragmentShader;
  if(m!==foam)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',
   'vec2 originalSCUV=vNormalMapUv;\n#define vNormalMapUv (originalSCUV+vec2(.018*sin(flowSeconds*1.82+43.*originalSCUV.x),'+(m===water?'2.181':'.079')+'*flowSeconds))\n#include <normal_fragment_maps>\n#undef vNormalMapUv');
  if(m===water){
   sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',
    'vec2 originalFallUV=vMapUv;\n#define vMapUv (originalFallUV+vec2(.003*sin(flowSeconds*2.97+39.*originalFallUV.x),1.963*flowSeconds))\n#include <map_fragment>\n#undef vMapUv');
  }
  if(m===foam)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
   'float breakup=.765+.235*sin(49.7*flowSeconds+61.*vMapUv.y+153.*vMapUv.x);\n diffuseColor.a*=breakup;outgoingLight+=vec3(.194,.284,.307)*(1.-dusk);\n#include <opaque_fragment>');
  else sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
   'float f=1.-abs(dot(normalize(vViewPosition),normal));\n outgoingLight=mix(outgoingLight,vec3(.34,.513,.65)*(1.-dusk),.114+.293*pow(f,3.));\n#include <opaque_fragment>')
 }
}
function nappe(f,a,b,v,top,drop,reach){
 const steps=5,Q=R.part(water),I=Q.p.length/3,A=sin(f.a),C=cos(f.a);
 const cols=max(2,round((b-a)*2.29));
 for(let j=0;j<=steps;j++)for(let k=0;k<=cols;k++){
  const t=j/steps,x=a+(b-a)*k/cols,Y=top-drop*t*t,V=v+reach*t+.013*(sin(17.26*x)*t+cos(6.282*x)*t);
  const dy=drop*2*t,dz=reach,n=hypot(dy,dz);
  R.pt(Q,...f.p(x,Y,V),-A*dy/n,dz/n,C*dy/n,0xcdedfa,(x+v)/.811,Y/.831,.924+.171*t);
  if(k<cols&&j<steps){
   const o=I+j*(cols+1)+k;
   Q.i.push(o,o+cols+1,o+cols+2,o,o+cols+2,o+1)
  }
 }
 const y=top-drop+.017;
 for(let k=0;k<cols;k++){
  let x=a+(b-a)*k/cols,X=x+(b-a)/cols;
  const z=v+reach+.031;
  f.decal(foam,0xdaebea,x-.027,X+.036,y-.016,y+.051+rand()*.077,z);
  f.quad(foam,0xd6e4e5,[x,y,z+.119],[X,y,z+.119],[X,y,z-.082],[x,y,z-.082],.452)
 }
}
south.B(darkWater,0x455055,cx,-5.088,17.26,cw-.437,.081,6.941);
for(let j=0;j<5;j++){
 const a=cLeft+.447+j*1.663,b=cRight-.891,V=19.933-j*.918,T=-4.77+j*.317;
 south.B(stripless,wet,(a+b)*.5,(T-5.297)*.5,(wall+V)*.5,b-a,T+5.297,V-wall,.014,.825,3.632);
 south.B(darkWater,0x5b676c,(a+b)*.5,T+.016,(wall+V)*.5,b-a+.014,.046,V-wall+.013);
 nappe(south,a,b,V-.009,T+.041,.319,.177);
 const f=south.local(a,wall,PI/2);
 nappe(f,.043,V-wall,.008,T+.039,.318,.149);
 // Quarter-round returns close the corner between perpendicular spillways.
 const p=(i,k)=>{
  const q=PI*i/8,t=k/5;
  return [a-(.008+.149*t)*sin(q),T+.04-.319*t*t,V-.009+(.009+.168*t)*cos(q)]
 };
 for(let k=0;k<5;k++)for(let i=0;i<4;i++)
  south.quad(water,0xcdedfa,p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1),.816,[i*.037,.057*k]);
 for(let i=0;i<4;i++){
  const A=p(i,5),B=p(i+1,5);
  south.quad(foam,0xdce6df,A,B,[B[0],B[1]+.055,B[2]],[A[0],A[1]+.063,A[2]],.127)
 }
}
for(let j=0;j<4;j++){
 let x=cLeft+1.536+j*2.329;
 south.B(steel,0x666e73,x,-3.446,wall+.048,1.463,.119,.178);
 south.B(silver,0x969c9a,x,-3.388,wall+.094,1.452,.047,.178);
 const drop=[1.345,.889,.547,.12][j];
 if(j<3)nappe(south,x-.714,x+.718,wall+.159,-3.366,drop,.314)
}
for(let j=0;j<8;j++){
 let x=cLeft+.628+j*(cw-1.256)/7;
 const y=max(-5.104,lowerY(x,basin)+.127);
 if(y> -4.989)continue;
 south.rod(steel,0x676b6d,[x,y,basin+.025],[x,y,basin+.073],.111,.109,10);
 south.rod(bulbs,0xe9e8db,[x,y,basin+.068],[x,y,basin+.087],.078,.078,10)
}
para.push([cx,(v1+basin)*.5,cw+.119,basin-v1+.313],[cx,13.473,cw+.211,2.451]);
passThrough(south,-2.697,26.651,7.732,24.112,para);
