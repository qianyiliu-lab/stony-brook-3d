/* Additional seated conversation samples. Every transform is a value copy. */
const source=require('fs').readFileSync(__dirname+'/palms.cjs','utf8');
const script=source.replace('for(const t of [0,1.54,2.19,3.15,4.37])','for(let t=0;t<5;t+=1/24)')
  .replace('for(const p of cast.actors){','for(const p of cast.actors){ if(!p.sit||!p.talk)continue;')
  .replace('palms.json','gestures.json')
  .replace('out[out.length/5]','out[1]');
require('vm').runInNewContext(script,{require,__dirname,process,console,atob,URLSearchParams});
