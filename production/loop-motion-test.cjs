'use strict';
const {CampusLoop,ShuttleClock}=require('../docs/tour/loop-motion.js');
const data = require('../docs/tour/loops.json');
const assert = require('node:assert/strict');
const routes = {I:[1,2,3,4,5,6,7,8],O:[1,9,17,20,19,24,23,25,26,15,13,11,4,5,6,7,8]};
for(const id of ['I','O']){
  const line = new CampusLoop(data,id);
  const clock = new ShuttleClock(line);
  assert.deepEqual(line.stops.map(p=>p.id),routes[id]);
  for (const p of line.stops){
    const {x,z,tx,tz}=p.pose;
    const [a,b]=p.pad;
    const along=(a-x)*tx+(b-z)*tz, side=(b-z)*tx-(a-x)*tz;
    assert.ok(Math.abs(along-3.96)<.08 && side>2.87 && side<3.55, p.label+' alignment');
    assert.ok(line.onPlatform(p,a,b));
    assert.ok(!line.onPlatform(p,x+tz*side+along*tx,z-tx*side+along*tz));
    assert.ok(!line.onPlatform(p,x,z));
    clock.arrive(line,p.index);
    clock.departIn(2);
    clock.skip();
    assert.ok(!clock.open);
    for(let k=0;k<200&&!clock.open;k++)clock.tick(.09);
    assert.equal(clock.open,true);
    assert.equal(clock.current.index,(p.index+1)%line.stops.length);
  }
  // Fast-forward between arbitrary stops, including across the route seam.
  for(const p of line.stops)for(const q of line.stops)if(q!==p){
    clock.arrive(line,p.index);
    clock.skip(q);
    assert.equal(clock.next,q);
    assert.ok(clock.distance<=17.01&&!clock.open);
    for(let k=0;k<220&&!clock.open;k++)clock.tick(.05);
    assert.ok(clock.open&&clock.current===q&&clock.v===0);
  }
  for(const hz of [7,30,60]){
    let seconds=0, count=0, peak=0;
    clock.arrive(line,0,2);
    while(count<line.stops.length && seconds<1800){
      const x=clock.d, dx=1/hz;
      if(clock.tick(dx)){
        assert.equal(clock.current.id,routes[id][++count%routes[id].length]);
        assert.equal(clock.v,0);
        assert.equal(clock.d,clock.current.d);
      }
      if(clock.v>0)assert.equal(clock.door,0);
      assert.ok(clock.line.ahead(x,clock.d)<12*dx+.06);
      seconds+=dx;
      peak=Math.max(peak,clock.v);
    }
    assert.equal(count,line.stops.length);
    console.log(id,hz+' fps',count+' stops',line.length+' m',Math.round(seconds)+' s',peak.toFixed(1)+' m/s');
  }
}
