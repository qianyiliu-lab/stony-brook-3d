// Print robust A/B measurements from verify.cjs --compare --bench.
const fs=require('fs'),path=require('path');
function summary(data){
 if(!data.length)return [0];
 const a=data.slice().sort((p,q)=>p-q),q=p=>a[Math.max(0,Math.ceil(a.length*p)-1)];
 const mean=a.reduce((s,v)=>s+v,0)/a.length;
 const median=(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
 return [a.length,+mean.toFixed(3),+median.toFixed(3),q(.95)]
}
for(const key of process.argv.slice(2)){
 if(!/^[a-z0-9_-]+$/i.test(key))throw Error('Use a test name');
 const d=JSON.parse(fs.readFileSync(path.join(__dirname,'proof',key,'report.json'),'utf8'));
 const views=Object.values(d.views);
 if(d.pan){
  for(const who of d.compare?['old','current']:['current']){
   console.log(key,who,'1-pixel change, substep excess, total path / direct change');
   for(const needle of [false,true])for(const tier of ['near','mid','far']){
    const set=d.pan.filter(it=>it.version===who&&it.name.startsWith('fir')===needle&&it.tier===tier);
    console.log(needle?'needle':'broad',tier,['direct','excess','ratio'].map(field=>summary(set.map(it=>it[field]))[1]));
   }
  }
 }
 if(d.stability){
  for(const who of d.compare?['old','current']:['current']){
   const data=d.stability.filter(it=>it.version===who);
   console.log(key,who,'mean change [0..255] roll, adjacent, .5 s, 2 s, repeated time, centroid shift (px at 2 s)');
   for(const tier of ['near','mid','far','stand','skyline','all']){
    const set=tier==='all'?data:data.filter(it=>it.tier===tier);
    if(!set.length)continue;
    console.log(tier,['roll','adjacent','half','later','repeat'].map(field=>summary(set.map(it=>it[field].mean))[1]),
     summary(set.map(it=>it.later.centre))[1]);
   }
   console.log('Max repeated pixels changed',Math.max(...data.map(it=>it.repeat.changed)));
  }
 }
 if(d.motion){
  for(const who of d.compare?['old','current']:['current']){
   const data=d.motion.filter(it=>it.version===who);
   if(data.some(it=>it.states.length<2))throw Error('No boundary crossed');
   console.log(key,who,'mean peak image change, peak p95, path length, peak image change per specimen');
   for(const tier of ['near','mid','far','stand','all']){
    const set=tier==='all'?data:data.filter(it=>it.tier===tier);
    console.log(tier,[summary(set.map(it=>it.max))[1],summary(set.map(it=>it.max))[3],summary(set.map(it=>it.sum))[1]],
     tier==='all'?'':set.map(it=>it.max.toFixed(1)).join(' '));
   }
  }
 }
 if(!views.length&&!d.metrics)continue;
 if(d.metrics){
  for(const version of d.compare?['old','current']:['current']){
   const data=d.metrics.filter(it=>it.key===version);
   const rich=data.every(x=>Number.isFinite(x.variation));
   console.log(key,version,'mean area ratio, absolute relative area change, light change, IoU'+(rich?', relative TV change':''));
   const format=set=>[summary(set.map(x=>x.area))[1],summary(set.map(x=>Math.abs(x.area-1)))[1],summary(set.map(x=>Math.abs(x.light-1)))[1],summary(set.map(x=>x.iou))[1],
     ...(rich?[summary(set.map(x=>Math.abs(x.variation-1)))[1]]:[])];
   for(const tier of ['near','mid','far','stand']){
    const group=data.filter(x=>x.before===tier);
    console.log(tier,format(group),'individual area / light',
     ['broad','young','spreading','fir','firB'].map(name=>{
      const items=group.filter(x=>x.name===name);
      return summary(items.map(x=>x.area))[1]+'/'+summary(items.map(x=>x.light))[1]
     }).join(' '));
   }
   console.log('All',format(data));
  }
  if(!views.length)continue;
 }
 const groups=d.site?[['all',views],['aerial',views.filter(v=>v.view[0][1]>=34)],['ground',views.filter(v=>v.view[0][1]<34)]]:[['all',views]];
 console.log(key,d.info);
 for(const [name,set]of groups)for(const version of d.compare?['old','current']:['current']){
  const data=set.map(it=>it[version]);
  if(!data.length)continue;
  const report={};
  for(const field of ['total','calls','leaf','stems','ms'])report[field]=summary(data.flatMap(it=>it[field]));
  console.log(name,version,'n,mean,median,p95',report)
 }
}
