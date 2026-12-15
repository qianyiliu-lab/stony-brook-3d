// The scene catalogue stores permanent, readable URL fragments, camera
// position/target, room membership and independent, walkable street points.
function campusDestinations(D){
  const places=[
    ['主校区全景','Campus overview',[214,99,143],[68,1,-18],39,'west-campus','', [138.3,35.1]],
    ['学术广场','Academic Mall',[144.12,3.42,27.03],[117.88,1.59,41.98],43,'academic-mall','',[132.35,34.8]],
    ['梅尔维尔图书馆','Melville Library',[130.416,2.176,-5.618],[65.51,5.96,-39.1],42,'melville','',[76.91,-43.821]],
    ['斯托勒艺术中心','Staller Center',[125.308,1.164,-29.22],[128.234,-1.17,-91.171],39,'staller','',[118.9,-23.81]],
    ['王嘉廉中心','Charles B. Wang Center',[270.89,-1.94,-33.124],[275.062,4.996,-87.625],43,'wang-center','',[271.07,-50.73]],
    ['学生活动中心','Student Activities Center',[-32.83,24.07,-12.753],[-51.106,5.18,56.17],50,'sac','',[-32,23]],
    ['拉瓦勒体育场','LaValle Stadium',[-116,86,-238],[-108,-2,-433],42,'lavalle','',[-112,-410]],
    ['罗斯池塘','Roth Pond',[-82,D.siteSurvey.pond+1.31,343],[-70,D.siteSurvey.pond+.5,338],44,'roth-pond','',[-105,344]],
    ['西区公寓','West Apartments',[-722,130,446],[-932,-2,285],48,'west-apartments','',[-747,335]],
    ['东校区远眺','Health Sciences',[214,189,672],[586,26,543],46,'east-horizon','',[370,441]],
    ['行政楼','Administration',[166.7,4.365,27.84],[219.72,5.819,38.48],45,'administration','',[177.14,34.42]],
    ['草阶上的午后','Staller Steps',[114.25,.507,-51.35],[105.334,.221,-34.38],46,'steps','',[114.25,-51.35]],
    ['图书馆东阶','East approach',[105.68,.747,-36.774],[69.854,1.945,-45.532],41,'east-walk','',[106.26,-36.732]],
    ['喷泉水弧','Academic Fountain',[125.086,1.256,43.442],[117.894,1.537,41.98],48,'fountain','water',[125.2,43.392]],
    ['叠水长廊','The Brook',[161.68,1.108,14.631],[185.881,-.84,-6.163],46,'the-brook','water',[161.68,14.631]],
    ['水面跟拍 · 绿头鸭','Mallard',[1.43,.219,.191],[0,.085,.046],29,'mallard','water',[-105,344],0],
    ['水面跟拍 · 雌鸭','Hen',[-1.321,.308,.34],[0,.074,.038],30,'hen','water',[-105,344],1],
    ['水面跟拍 · 加拿大雁','Canada goose',[2.717,.427,.92],[0,.118,.068],29,'goose','water',[-105,344],4],
    ['群鸟与倒影','Across the pond',[-4.411,1.09,4.429],[-1,.013,-.827],43,'flock','water',[-105,344],0]
  ];
  const zones={library:[2,'梅尔维尔图书馆'],theatre:[3,'斯托勒艺术中心'],wang:[4,'王嘉廉中心'],admin:[10,'行政楼'],sac:[5,'学生活动中心']};
  for(let item of places)item[6]||='out';
  for(let id of Object.keys(zones)){
    const zi=zones[id];
    for(let x of D.rooms.views.filter(o=>o.id===id)){
      const slug=x.en.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
      let eye=x.eye,aim=x.aim,fov=x.fov;
      places.push([x.name,x.en,eye,aim,fov,slug,id,[eye[0],eye[2]]])
    }
  }
  if(new Set(places.map(x=>x[5])).size!==places.length)throw Error('Duplicate place in scene directory');
  const tour=['west-campus','academic-mall','fountain','the-brook','wang-center','zodiac-gallery','skylight-gallery','administration','administration-majungasaurus','melville','melville-library-galleria','north-reading-room','central-reading-room','steps','staller','staller-lobby','main-stage','concert-grand','sac','sac-lobby','sac-dining','lavalle','roth-pond','goose','mallard'];
  const route=tour.map(k=>places.findIndex(o=>o[5]===k)).filter(i=>i>=0);
  const items=places.map(([name,en,eye,aim,fov,id,zone,spawn,swimmer],i)=>({name,en,eye,aim,fov,id,i,zone,spawn,swimmer,indoor:zone in zones}));
  const groups={out:'校园',inside:'室内',water:'水景'};
  return {places,zones,items,route,groups}
}

function campusWalk(D){
 const tall=1.65;
 function locate(x,z,y,check=true){
    const hit=D.rooms.at(x,z,y);
    if(hit){
       if(check&&hit.room.solid(hit.u,hit.v,hit.floor,.233))return null;
       return hit
    }
    if(check){
       const [s,t]=D.toBrook(x,z);
       if(s>30.18&&s<91.177&&Math.abs(t)<2.035)return null;
       if(Math.hypot(x-117.88,z-41.98)<5.32||Math.hypot(x-223.4,z+34.66)<5.5)return null;
       if(x>79&&x<114&&z< -63&&z> -94&&D.retainedBank?.(...D.toLawn(x,z)))return null;
       for(let [px,pz,r] of D.mallFittings||[])if(Math.hypot(px-x,pz-z)<r+.224)return null;
       if(x>59&&x<98&&z>4&&z<24)for(let [px,pz,_,a] of D.southBenches||[]){
         let dx=x-px,dz=z-pz,c=Math.cos(a),s=Math.sin(a);
         const u=Math.max(0,Math.abs(dx*c+dz*s)-1.25);
         const v=Math.max(0,Math.abs(dz*c-dx*s)-.3255);
         if(u*u+v*v<.049284)return null
       }
       if(D.traffic?.blocked(x,z))return null;
       const quad=D.quadWalk?.(x,z);
       if(quad===false)return null;
       if(quad==null)for(let b of D.b){
         if(Math.abs(x-b.x)<246&&Math.abs(z-b.z)<246&&inside(x,z,b.p)&&!b.holes.some(p=>inside(x,z,p)))return null
       }
       if(D.water.some(p=>inside(x,z,p)))return null
    }
    return {floor:D.outdoorY(x,z),id:null}
 }
 function nearest(x,z,y,requested=null){
    for(let i=0;i<=560;i++){
       const d=i<130?.029*i:.091*(i-130)+3.782,a=i*2.399963;
       let X=x+d*Math.cos(a),Z=z+d*Math.sin(a);
       const o=locate(X,Z,y);
       if(o&&(!requested||requested===o.id)&&Number.isFinite(o.floor))return {...o,x:X,z:Z};
    }
    return null
 }
 function move(q,dx,dz){
    // Small substeps avoid jumping through thin walls and losing the correct
    // level where a single plan position contains several floors.
    const n=Math.ceil(Math.hypot(dx,dz)/.081);
    if(!n)return q;
    let {x,z,floor,id}=q;
    const tryStep=(X,Z)=>{
       const t=locate(X,Z,floor);
       if(!t||Math.abs(t.floor-floor)>((t.id||id) ? .289 : .548))return false;
       x=X;z=Z;floor=t.floor;id=t.id;return true
    };
    for(let j=0;j<n;j++){
       const a=dx/n,b=dz/n;
       if(!tryStep(x+a,z+b)){
         if(Math.abs(a)>Math.abs(b)){if(!tryStep(x+a,z))tryStep(x,z+b)}
         else if(!tryStep(x,z+b))tryStep(x+a,z)
       }
    }
    return {x,z,id,floor}
 }
 return {locate,nearest,move,tall}
}
