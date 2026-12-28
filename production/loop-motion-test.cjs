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
    const trip=line.travel(p,q);
    assert.equal(trip.count,line.upcoming(p).indexOf(q)+1);
    assert.ok(Math.abs(trip.meters-line.ahead(p.d,q.d))<.01);
    assert.ok(trip.seconds>line.travel(p,q,2).seconds);
    assert.ok(line.travel(p,q,2).seconds>line.travel(p,q,4).seconds);
    clock.skip(q);
    assert.equal(clock.next,q);
    assert.ok(clock.distance<=17.01&&!clock.open);
    assert.ok(Math.abs(clock.progress-(1-clock.distance/clock.current.distance))<.001);
    const before=clock.d;clock.skip(q);
    assert.equal(clock.d,before);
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

// Every stop on each route, including return to SAC. The simulated time
// of opening the destination doors must match the planner at all rates.
for(const id of ['I','O'])for(const rate of [1,2,4]){
  const line=new CampusLoop(data,id),clock=new ShuttleClock(line);
  clock.departIn(ShuttleClock.boardTime);
  const estimates=line.upcoming(clock.current).map(dest=>line.travel(clock.current,dest,rate));
  const goal=clock.current;
  let last=Infinity,elapsed=0,count=0,peak=0;
  for(let step=0;step<54000&&count<line.stops.length;step++){
    const dt=1/30,wasOpen=clock.open;
    clock.tick(dt,rate);elapsed+=dt;
    if(!wasOpen&&clock.open){
      assert.equal(clock.current.index,++count%line.stops.length);
      peak=Math.max(peak,Math.abs(elapsed-estimates[count-1].seconds))
    }
    if(clock.current===goal&&count>0)continue;
    const remaining=line.travel(clock.current,goal,rate,clock);
    assert.ok(remaining.meters<=last+.01);last=remaining.meters;
    assert.ok(Math.abs(remaining.seconds+elapsed-estimates.at(-1).seconds)<5)
  }
  assert.equal(count,line.stops.length);
  assert.ok(peak<5,'Arrival estimate off by '+peak+' s');
  console.log(id,rate+'x · peak arrival time error',peak.toFixed(2),'s');
}
