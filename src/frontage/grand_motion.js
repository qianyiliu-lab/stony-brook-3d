// Independent hinges. Press a white key by 9.8 mm at the front. The ebony
// has its own cut-out in each adjacent key and travels around 9.0 mm.
const action=[],keywell=.4493;
let currentNote=21;
function mount(part,x,y,black){
 const [obj]=part.flush();
 obj.position.set(...pos(x,y,keywell));
 obj.rotation.order='YXZ';obj.rotation.y=-angle;
 obj.name='Staller • action '+String(currentNote).padStart(3,'0');
 obj.userData={midi:currentNote,skipContact:true,keyDip:black?.009:.0098};
 action[currentNote++]={obj,amplitude:black?.009/(.8056-keywell):.0098/(.8968-keywell),last:-1}
}
for(let i=0;i<52;i++){
  const x=(i-25.5)*key,w=key-.00136,left=sharp(i-1),right=sharp(i);
  const tone=color(0xe7e5de,.936+.06*abs(sin(1.315*i-2.01)));
  const y=.758+(sin(i*1.86)+cos(i*3.13))*.000104;
  const keycap=new Fabric(T,root),lo=-w*.5,hi=w*.5;
  const stemL=left?lo+.00691:lo,stemR=right?hi-.00691:hi;
  // The dark eased side of each key catches less light than the polished top.
  const ply=(u,w,front,back,h,d,tint,r)=>{
     let k=keycap.part(ivory),base=k.p.length;
     keycap.block(ivory,tint,u,h,(front+back)*.5-keywell,w,d,front-back,0,r);
     for(let j=base;j<k.p.length;j+=3){
        let lateral=abs(k.n[j]),lower=sat((h+d*.5-k.p[j+1])/(2.1*r));
        const dark=1.-lateral*(.39+.503*lower)-.175*max(0,-k.n[j+1]);
        k.c[j]*=dark;k.c[j+1]*=dark;k.c[j+2]*=dark
     }
  };
  ply((stemL+stemR)*.5,(stemR-stemL)-.00034,.8904,.6834,-.0173,.0266,color(0x7e7258),.00039);
  ply(0,w-.00083,.8908,.8069,-.01663,.0264,color(0xbcad95),.00069);
  ply(0,w-.00049,.8929,.88935,-.01449,.0235,color(0xe3e0d9),.00052);
  // Eight-point cap with two notches and a swept rim. Each ring shares
  // the same outline so the top has no seam at the change in section.
  const bowl=keycap.part(ivory),a=.6829-keywell,b=.80692-keywell,c=.8968-keywell;
  let rim=[[lo,c], [hi,c]];
  if(right)rim.push([hi,b],[stemR,b]);
  rim.push([stemR,a],[stemL,a]);
  if(left)rim.push([stemL,b],[lo,b]);
  const rimN=rim.length;
  const tris=T.ShapeUtils.triangulateShape(rim.map(([u,z])=>new T.Vector2(u,-z)),[]);
  const rings=[[.00017,-.00383,.62],[0,-.00353,.18],[0,-.00058,.18],[.000089,-.00032,.27],[.00031,-.000079,.76],[.00055,0,1]];
  const base=bowl.p.length/3;
  for(let n=0;n<rings.length;n++)for(let j=0;j<rimN;j++){
    let [u,z]=rim[j],[m,h,gain]=rings[n];
    let [U,Z]=rim[(j+rimN-1)%rimN],[X,W]=rim[(j+1)%rimN];
    const nx=Math.sign(Z-z)+Math.sign(z-W),nz=Math.sign(u-U)+Math.sign(X-u);
    let ny=[-1,0,0,.421,1.56,20][n],fac=1./hypot(nx,nz,ny);
    const value=gain+(1.-gain)*max(0,nz)*.68;
    const off=keycap.pt(bowl,u-m*nx,h,z-m*nz,nx*fac,ny*fac,nz*fac,tone,u+x,z,value);
    if(n){
      let q=base+n*rimN+(j+1)%rimN;
      bowl.i.push(off-rimN,q-rimN,off,off,q-rimN,q)
    }
  }
  for(const tri of tris){
    let t=base+(rings.length-1)*rimN;
    bowl.i.push(...tri.map(j=>t+j),...tri.slice().reverse().map(j=>base+j))
  }
  mount(keycap,x,y,false);
  if(right){
    const bed=y-.01286,rise=.02606,front=.80561,heel=.68237;
    const blank=new Fabric(T,root),part=blank.part(sharps),X=x+key*.5;
    blank.block(sharps,color(0x141519,.881+.19*abs(cos(i*1.37))),0,rise*.5,(heel+front)*.5-keywell,.01357,rise,front-heel,0,.00117);
    for(let k=0;k<part.p.length;k+=3){
      const u=part.p[k],w=part.p[k+2]+keywell-heel,f=part.p[k+1]/rise;
      const a=.191,b=.00582/(front-heel),r=1.-a*f,s=1.-b*f;
      const i=part.n[k]/r,l=part.n[k+2]/s,h=part.n[k+1]+(i*a*u+l*b*w)/rise;
      const n=1./hypot(i,l,h);
      part.p[k]=u*r;part.p[k+2]=heel-keywell+w*s;
      part.n[k]=i*n;part.n[k+1]=h*n;part.n[k+2]=l*n
    }
    mount(blank,X,bed,true);
  }
}
if(currentNote!==109)throw Error('Keyboard range');
// The web score has a separate 28-bar edit. The actual audio clock drives
// the pivots, so a throttled browser or a seek cannot lose sync.
// Right pedal. The web arrangement omits bars 17–18. The two clearances
// in the cadenza move forward by 5 s, along with the notes they release.
const sustain=new Fabric(T,root);
sustain.block(brass,gold,0,0,.092,.035,.019,.188,0,.008);
sustain.block(brass,0xdbab5a,0,.003,.163,.0427,.0234,.075,0,.0103);
const [pedal]=sustain.flush();
pedal.position.set(...pos(.082,.146,.645));
pedal.rotation.order='YXZ';pedal.rotation.y=-angle;
pedal.name='Staller • sustain lever';pedal.userData={skipContact:true};
const splitBars={7:[2.25,3.67],15:[2.05,3.95],17:[2.114,3.99],27:[2.17,4]};
function sustainAt(t){
   if(t<0)return 0;
   const bar=down(t/2.5),beat=(t-2.5*bar)/.625;
   let gap=min(beat,4-beat);
   for(let f of splitBars[bar]||[])gap=min(gap,abs(beat-f));
   const h=sat((gap*.625-.018)/.078);
   return h*h*(3.-2.*h)
}
D.playAction=t=>{
   let changed=false,sustain=sustainAt(t);
   let angle=sustain*.08546;
   if(pedal.rotation.x!==angle){pedal.rotation.x=angle;changed=true}
   for(let i=21;i<=108;i++){
     let k=action[i],pressure=0;
     if(t>=0)for(let [on,up] of keyboardScore[i]||[]){
        let h=t;
        if(on>69&&t<2)h+=70;
        let p=sat(min(1+(h-on)/.044,1.-(h-up)/.083));
        pressure=max(pressure,p*p*(3-2*p))
     }
     if(i<87){
       const d=dampers[i],v=max(sustain,sat((pressure-.46)/.54));
       if(v!==d.previous){d.obj.position.y=d.zero+.0052*v;d.previous=v;changed=true}
     }
     if(pressure!==k.last){
       k.obj.rotation.x=k.amplitude*pressure;
       k.last=pressure;changed=true
     }
   }
   return changed
};
