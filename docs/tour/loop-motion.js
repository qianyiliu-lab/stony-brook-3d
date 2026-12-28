'use strict';
// One local simulation clock. Path points are equally spaced by arc length,
// including the interval over the wrap. Positive Z is SOUTH, hence motor
// vehicles keep to (-tz, tx), the passenger side of the bus.
class CampusLoop {
  static wrap(t, end) {return t - end * Math.floor(t / end)}
  constructor(data, route) {
    this.id = route;
    this.data = data.lines[route];
    this.stops = this.data.stops;
    this.length = this.data.length;
    this.n = this.data.line.length / 2;
    this.step = this.length / this.n;
    const limits = this.limits = new Float32Array(this.n);
    for (let i=0; i<this.n; i++) {
      const d = i * this.step, [x,z] = this.at(d);
      const [u,v] = this.at(d-5), [a,b] = this.at(d+5);
      const bend = Math.hypot(u+a-2*x, v+b-2*z) / 25;
      const main = (z < -202 || x > 322 || z > 445) && !(x < -223 && z < -659);
      limits[i] = Math.min(main ? 11.3 : 7.35, Math.sqrt(1.71 / Math.max(.001, bend)));
    }
    // Propagate upcoming corner limits backwards, including over the seam.
    for (let i=this.n*2-1; i>=0; i--) {
      const j = i%this.n;
      limits[j] = Math.min(limits[j], Math.sqrt(limits[(j+1)%this.n]**2 + 2.9*this.step));
    }
    this.stops.forEach((p,i)=>{
      p.index = i;
      p.pose = this.pose(p.d);
      p.key = route + '-' + p.id;
      p.distance = this.ahead(p.d, this.stops[(i+1)%this.stops.length].d);
    });
  }
  at(d) {
    const pts = this.data.line, n = this.n, u = CampusLoop.wrap(d/this.step, n);
    const j = Math.floor(u), f = u-j, f2=f*f, f3=f*f2;
    const a = ((j+n-1)%n)*2, b = (j%n)*2, c = ((j+1)%n)*2, e=((j+2)%n)*2;
    const v = .5*(2*f2-f3-f), w = 1+.5*(3*f3-5*f2), x = .5*(f+4*f2-3*f3), y = .5*(f3-f2);
    return [v*pts[a]+w*pts[b]+x*pts[c]+y*pts[e],
            v*pts[a+1]+w*pts[b+1]+x*pts[c+1]+y*pts[e+1]];
  }
  pose(d) {
    const [x,z] = this.at(d), [a,b] = this.at(d-3), [c,e] = this.at(d+3);
    const len = Math.hypot(c-a,e-b);
    return {x,z,tx:(c-a)/len,tz:(e-b)/len};
  }
  ahead(from,to) {return CampusLoop.wrap(to-from, this.length)}
  limit(d) {
    const s=CampusLoop.wrap(d/this.step,this.n), j=Math.floor(s), u=s-j;
    return this.limits[j%this.n]*(1-u)+this.limits[(j+1)%this.n]*u;
  }
  // First departure at the head of the list, including across the seam.
  upcoming(from) {
    const i=from.index+1;
    return this.stops.slice(i).concat(this.stops.slice(0,i));
  }
  // Time the same steering/braking model once, off the animation path.
  // Samples are metres travelled at 1/4 s. Distances alone are misleading
  // around the small-radius bends and near a platform.
  timetable() {
    if (this.times)return this.times;
    const sim=new ShuttleClock(this);
    this.times=this.stops.map(s=>{
      sim.arrive(this,s.index,0,false);
      const trace=[0];
      while(!sim.tick(.25)){
        trace.push(this.ahead(s.d,sim.d));
        if(trace.length>7200)throw Error('Shuttle failed to reach next stop');
      }
      trace.push(s.distance);
      const remainder=ShuttleClock.dwell-sim.hold;
      return {trace,seconds:(trace.length-1)*.25-remainder};
    });
    return this.times;
  }
  travel(from,to,rate=1,clock=null){
    const times=this.timetable(),n=this.stops.length;
    const count=(n+to.index-from.index)%n||n;
    let meters=0,run=0;
    for(let i=0;i<count;i++){
      const j=(i+from.index)%n;
      meters+=this.stops[j].distance;run+=times[j].seconds;
    }
    if(clock&&!clock.inBay){
      const done=Math.max(0,from.distance-clock.distance),trace=times[from.index].trace;
      let lo=0,hi=trace.length-1;
      while(hi-lo>1){const k=(hi+lo)>>1;if(trace[k]>done)hi=k;else lo=k}
      const frac=(done-trace[lo])/Math.max(.0001,trace[hi]-trace[lo]);
      run-=lo*.25+frac*(Math.min(hi*.25,times[from.index].seconds)-lo*.25);
      meters-=done;
    }
    const seconds=(clock?clock.hold:ShuttleClock.boardTime)+(count-1)*ShuttleClock.dwell+
      Math.max(0,run)/rate+ShuttleClock.doorOpen;
    return {count,meters,seconds};
  }
  // Signed distance from the front-door centre. Crossing the street or
  // approaching behind the bus never triggers the board/leave action.
  onPlatform(stop,x,z) {
    const {tx,tz} = stop.pose, a=x-stop.pad[0], b=z-stop.pad[1];
    const along=a*tx+b*tz, side=b*tx-a*tz;
    return side >= -1.18 && side < 3.9 && along > -7.1 && along < 4.6;
  }
}

class ShuttleClock {
  static boardTime=2.35;
  static dwell=6.25;
  static doorOpen=.88;
  constructor(line, i=0){this.arrive(line,i,22)}
  get line(){return this._line}
  get current(){return this.line.stops[this.stop]}
  get next(){return this.line.stops[this.nextIndex]}
  get inBay(){return this.hold > 0}
  get open(){return this.inBay && this.door > .94}
  get distance(){return this.line.ahead(this.d,this.next.d)}
  arrive(line,i,hold=9,open=true){
    this._line=line;
    this.stop=i;this.nextIndex=(i+1)%line.stops.length;
    this.d=this.current.d;
    this.hold=hold;this.total=hold;
    this.v=0;this.door=open?1:0;this.initialOpen=open;
    this.brake=1;this.progress=0;
  }
  departIn(sec){
    if (!this.open)return;
    this.total=this.hold=sec;this.initialOpen=true;
  }
  skip(destination=this.next){
    // Rejoin the final approach at the stop BEFORE the requested destination.
    // Skipping never sets the rider down while the bus or its doors are moving.
    if(destination!==this.next){
      const line=this.line,i=line.stops.indexOf(destination);
      if(i<0)return;
      this.arrive(line,(i+line.stops.length-1)%line.stops.length,0,false)
    }
    const dist=Math.min(17,this.distance);
    if(!this.inBay && this.distance<=17)return false;
    this.d=CampusLoop.wrap(this.next.d-dist,this.line.length);
    this.v=Math.min(this.line.limit(this.d),Math.sqrt(2.7*dist));
    this.progress=1-dist/this.current.distance;
    this.door=0;this.hold=0;
    return true;
  }
  tick(dt,rate=1){
    const ease=x=>x*x*(3-2*x);
    let arrived=false;
    while(dt>1e-6) {
      // Drive faster only while moving. A long frame crossing a stop must
      // not consume the first half of the door animation at 4× speed.
      const speed=this.inBay?1:rate;
      const h=Math.min(dt*speed,1/30);dt-=h/speed;
      if (this.inBay) {
        this.hold = Math.max(0,this.hold-h);
        const opening=this.initialOpen?1:(this.total-this.hold-.16)/.84;
        this.door=ease(Math.max(0,Math.min(1,opening,(this.hold-.34)/.84)));
        continue;
      }
      const gap=this.distance;
      // Use the distance at the end of this step. Solving the constant
      // deceleration stopping distance for the next speed avoids a final
      // few-centimetre lurch when rendering above 60 fps.
      const decel=1.52;
      const stopSpeed=Math.max(0,Math.sqrt(Math.max(0,(decel*h*.5)**2+decel*(2*gap-this.v*h)))-decel*h*.5);
      const target=Math.min(this.line.limit(this.d),stopSpeed);
      const a=Math.max(-1.87,Math.min(1.39,(target-this.v)/h));
      const v=Math.max(0,this.v+a*h), dx=h*(v+this.v)*.5;
      this.brake=a<-.34?1:0;
      if(gap<=Math.max(dx,.00015)){
        this.arrive(this.line,this.nextIndex,ShuttleClock.dwell,false);
        arrived=true;
      } else {
        this.d=CampusLoop.wrap(this.d+dx,this.line.length);
        this.v=v;
        this.progress=1-(gap-dx)/this.current.distance;
      }
    }
    return arrived;
  }
}
if(typeof module!=='undefined' && module.exports)module.exports={CampusLoop,ShuttleClock};
