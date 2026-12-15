// Original parametric architecture in project metres. References in facades.md.
// Existing footprint shells in world.js provide the dark interior behind the outer wythe.
function addFacades(THREE,detail,D){
  'use strict';
  const T=THREE,pi=Math.PI,{cos,sin,hypot,atan2}=Math;
  const output=new T.Group();output.name='West Campus • five surveyed buildings';detail.add(output);
  const data=new Map();
  let seed=164263;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  function texture(name,w,h,fn,repeat=false){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const c=cv.getContext('2d');fn(c,w,h);
    const tx=new T.CanvasTexture(cv);tx.name=name;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
    if(repeat)tx.wrapS=tx.wrapT=T.RepeatWrapping;
    return tx;
  }
  function grain(c,w,h,amount){
    const im=c.getImageData(0,0,w,h),a=im.data;
    for(let j=0;j<a.length;j+=4){let d=(rand()-.5)*amount;
      a[j]+=d;a[j+1]+=d;a[j+2]+=d;
    }c.putImageData(im,0,0);
  }
  function stoneTex(block){
    return texture(block?'Limestone • bond':'Brick • bond',1024,1024,(c,w,h)=>{
      const rows=block?18:64,cols=block?9:24;
      c.fillStyle=block?'#c2c3bc':'#f8f4e9';c.fillRect(0,0,w,h);
      for(let r=0;r<rows;r++){
        for(let j=0;j<cols;j++){
          const x=(j-(r%2)*.5)*w/cols,y=r*h/rows;
          const k=block?205+rand()*48:198+rand()*47;
          for(const a of x<0?[x,x+w]:[x]){
            c.fillStyle='rgb('+[k,k-5+rand()*12,k-4+rand()*12]+')';
            c.fillRect(a,y,w/cols-1.5,h/rows-1.46);
            c.fillStyle='#2c221d26';c.fillRect(a,y,w/cols-1.4,1);
            c.fillStyle='#fcf9ed51';c.fillRect(a,y+h/rows-2.3,w/cols-1.5,.85);
          }
        }
      }
      for(let j=0;j<150;j++){
        const x=rand()*w,y=rand()*h;
        c.fillStyle='#4b392b07';c.fillRect(x,y,rand()*7,rand()*97);
      }grain(c,w,h,block?19:31);
    },true);
  }
  function batch(name,props={}){
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,...props});
    m.name=name;const b={m,p:[],t:[],i:[],c:[]};data.set(b,m);return b;
  }
  const brick=batch('Facade • fired clay',{map:stoneTex(false)}),ashlar=batch('Facade • buff limestone',{map:stoneTex(true)});
  const matte=batch('Facade • coping and precast concrete'),metal=batch('Facade • dark bronze and aluminum',{roughness:.46,metalness:.24});
  const dark=0x253039,steel=0x5b6469,silver=0xb3bdc0,ivory=0xe5e1d5,trim=0xcfc6b6;
  const tile=144,tiles=16;
  const values=Array.from({length:tiles},(_,i)=>[i<4?0:pick([.14,.24,.37,.5,.67,.9]),rand()>.57?rand()*.62+.19:.004,rand()]);
  function panes(light){
    return texture(light?'Room light • variation':'Window • interior depth',tiles*tile,256,(c,w,h)=>{
      for(let i=0;i<tiles;i++){
        const [blind,energy,v]=values[i],x=i*tile;
        c.save();c.translate(x,0);c.beginPath();c.rect(0,0,tile,h);c.clip();
        if(light){
          c.fillStyle='#030303';c.fillRect(0,0,tile,h);
          c.globalAlpha=energy;
          const gr=c.createLinearGradient(0,0,0,h);
          gr.addColorStop(0,v<.35?'#fff7d6':'#ffe4bb');gr.addColorStop(1,'#a3653d');
          c.fillStyle=gr;c.fillRect(4,5,tile-8,h-7);
          c.fillStyle='#fffae5';c.fillRect(28,39,81,7);
          if(blind){c.fillStyle='#37291a';c.fillRect(0,0,tile,h*blind)}
          for(let j=0;j<6;j++){c.fillStyle='#3b2f24';c.fillRect(rand()*tile,h*.73+rand()*56,11+rand()*20,75)}
        }else{
          const gr=c.createLinearGradient(0,0,0,h);
          gr.addColorStop(0,'#89a7bb');gr.addColorStop(.4,'#54778f');gr.addColorStop(.76,'#354957');gr.addColorStop(1,'#313936');
          c.fillStyle=gr;c.fillRect(0,0,tile,h);
          c.fillStyle='rgba(4,13,23,'+v*.43+')';c.fillRect(0,0,tile,h);
          for(let j=0;j<29;j++){
            const u=rand()*tile,a=rand()*36;
            c.fillStyle='#16272228';c.beginPath();c.ellipse(u,182+rand()*32,a*.54,a,0,0,2*pi);c.fill();
          }
          c.fillStyle='#17263177';c.fillRect(0,0,9,h);
          if(blind){
            c.fillStyle=pick(['#bcb4a5c7','#d3cab3b3','#77848cbf','#c5b99d8c']);
            c.fillRect(0,0,tile,h*blind);
            c.fillStyle='#1e273c38';
            for(let j=0;j<h*blind;j+=4)c.fillRect(0,j,tile,1);
            c.fillRect(0,h*blind,tile,4);
          }
          c.fillStyle='#17243255';c.fillRect(0,0,tile,10);
          c.fillStyle='#f4e8cd47';c.fillRect(4,0,2,h);
        }
        c.restore();
      }
      if(!light)grain(c,w,h,8);
    });
  }
  const glazing=batch('Campus • Detailed glazing',{map:panes(false),emissive:0xffffff,emissiveMap:panes(true),emissiveIntensity:.06,roughness:.25,metalness:.06});
  const hedgeTex=texture('Low shrubs • leaf clusters',256,256,(ctx,w,h)=>{
    for(let i=0;i<3600;i++){
      const a=rand()*2*pi,r=rand()**.61,u=129+118*r*cos(a),v=148+118*r*sin(a);
      const shade=135+rand()*89+(139-v)*.41;
      ctx.fillStyle='rgb('+[shade,shade,shade*.891]+')';
      ctx.beginPath();ctx.ellipse(u,v,1.73+rand()*3.13,2+rand()*5.28,a,0,2*pi);ctx.fill();
    }
  });
  const hedge=batch('Facade • low planting',{map:hedgeTex,side:T.DoubleSide,alphaTest:.32});
  function foundation(f,start,end,h,n=1.185){
    f.box((start+end)*.5,.029,n,end-start,.097,1.31,0x514435);
    f.box((start+end)*.5,.081,n+.67,end-start,.112,.143,0x85776d);
    for(let i=start+.42;i<end-.35;i+=.56){
      const s=h*(.69+.47*rand()),c=pick([0x607035,0x697c4b,0x647249,0x7e8134,0x485b2c]);
      for(let k=0;k<10;k++){
        const a=k*2.399,e=n+(rand()-.5)*.71,u=i+(rand()-.5)*.44;
        const w=.41+.34*rand(),l=s*(.77+.39*rand()),tilt=(rand()-.5)*.81;
        const v=(x,y)=>f.pt(u+w*x*cos(a)+y*tilt*sin(a),.067+l*y,e+w*x*sin(a)-y*tilt*cos(a));
        quad(hedge,v(-1,0),v(1,0),v(1,1),v(-1,1),c);
      }
    }
  }
  const color=new T.Color();
  function quad(b,a,u,v,d,col,w=1,h=1,l=0,m=0,shade=1){
    const k=b.p.length/3;color.set(col).multiplyScalar(shade);
    b.p.push(...a,...u,...v,...d);b.t.push(l,m,l+w,m,l+w,m+h,l,m+h);
    for(let i=0;i<4;i++)b.c.push(color.r,color.g,color.b);
    b.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  // Edge frames use tangent along a clockwise map outline and an outward horizontal normal.
  function frame(start,end,base=0){
    let [x,z]=start,a=atan2(end[1]-z,end[0]-x),c=cos(a),s=sin(a),L=hypot(end[0]-x,end[1]-z);
    function pt(u,y,n){return [x+c*u-s*n,base+y,z+s*u+c*n]}
    function panel(u,y,n,w,h,col,b=matte,shade=1){
      const map=b===brick||b===ashlar;
      quad(b,pt(u-w*.5,y-h*.5,n),pt(u+w*.5,y-h*.5,n),pt(u+w*.5,y+h*.5,n),pt(u-w*.5,y+h*.5,n),col,map?w/5.11:1,map?h/5.11:1,0,map?(y-h*.5)/5.11:0,shade)
    }
    function box(u,y,n,w,h,d,col,b=matte){
      const x0=u-w/2,x1=u+w/2,y0=y-h/2,y1=y+h/2,n0=n-d/2,n1=n+d/2;
      const A=pt(x0,y0,n1),B=pt(x1,y0,n1),C=pt(x1,y1,n1),D=pt(x0,y1,n1);
      const E=pt(x0,y0,n0),F=pt(x1,y0,n0),G=pt(x1,y1,n0),H=pt(x0,y1,n0);
      const m=b===brick||b===ashlar,uw=m?w/5.11:1,vh=m?h/5.11:1,du=m?d/5.11:1,v0=m?y0/5.11:0;
      quad(b,A,B,C,D,col,uw,vh,0,v0);quad(b,F,E,H,G,col,uw,vh,0,v0);
      quad(b,B,F,G,C,col,du,vh,0,v0,.94);quad(b,E,A,D,H,col,du,vh,0,v0,.94);
      quad(b,D,C,G,H,col,uw,du);quad(b,E,F,B,A,col,uw,du,0,0,.74);
    }
    function line(u,y,n,U,Y,N,width,col,b=metal){
      const p=pt(u,y,n),q=pt(U,Y,N),v=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
      const normal=new T.Vector3(c,0,s);if(Math.abs(normal.dot(v))>.9)normal.set(0,1,0);
      const r=normal.cross(v).normalize().multiplyScalar(width*.5),t=r.clone().cross(v);
      const f=(P,i)=>[P[0]+r.x*cos(i)+t.x*sin(i),P[1]+r.y*cos(i)+t.y*sin(i),P[2]+r.z*cos(i)+t.z*sin(i)];
      for(let i=0;i<6;i++){const j=pi*i/3,k=j+pi/3;quad(b,f(p,j),f(q,j),f(q,k),f(p,k),col)}
    }
    function pane(u,y,n,w,h,col=0xffffff,clear=false){
      const id=Math.floor(rand()*(clear?4:tiles));
      quad(glazing,pt(u-w/2,y-h/2,n),pt(u+w/2,y-h/2,n),pt(u+w/2,y+h/2,n),pt(u-w/2,y+h/2,n),col,.984/tiles,.987,(id+.008)/tiles,.006);
    }
    function label(txt,u,y,n,w,h,tone='#f5f3ea'){
      const map=texture(txt,1024,108,(ctx,W,H)=>{
        ctx.fillStyle=tone;ctx.font='600 85px Arial, sans-serif';ctx.textAlign='center';
        ctx.textBaseline='middle';ctx.fillText(txt,W/2,H*.545,W*.96);
      });
      const m=new T.MeshStandardMaterial({map,alphaTest:.18,roughness:.57,emissive:0x342412,emissiveMap:map,emissiveIntensity:.36});
      m.name='Facade lettering • '+txt;
      const plane=new T.Mesh(new T.PlaneGeometry(w,h),m);
      plane.position.set(...pt(u,y,n));plane.name=txt;plane.rotation.y=-a;plane.receiveShadow=true;output.add(plane);
    }
    function entry(u,w,h,n=.21,N=2){
      box(u,h*.5,n,w,h,.18,0x243038,metal);
      const count=Math.max(N*2,Math.round(w/1.16)),unit=w/count;
      for(let j=0;j<count;j++){
        let d=u+(j+.5-count/2)*unit;
        pane(d,1.22,n+.098,unit-.082,2.28,0xb7c1c0,true);
        if(h>2.56)pane(d,(h+2.42)*.5,n+.099,unit-.08,h-2.53,0xcdd4d4,true);
        box(d-unit/2,1.2,n+.126,.074,2.42,.09,silver,metal);
        if(j>=count/2-N/2&&j<count/2+N/2){
          box(d,.15,n+.124,unit-.03,.17,.061,silver,metal);
          box(d+unit*.31*(j%2?-1:1),1.12,n+.195,.033,.47,.052,ivory,metal);
        }
      }
      box(u,2.408,n+.13,w,.09,.11,silver,metal);
      box(u,.034,n+.365,w+.32,.079,.67,trim);
    }
    function drain(u,H,n=.285){
      box(u,H*.49,n,.103,H*.979,.12,0x726964,metal);
      for(let i=.31;i<H-.35;i+=2.62)box(u,i,n,.14,.055,.16,0x423f3c,metal);
      line(u,.28,n,u,.14,n+.26,.105,0x68645f);
      box(u,H-.14,n,.28,.28,.23,steel,metal);
    }
    return {L,pt,panel,box,line,pane,label,entry,drain};
  }
  const building=id=>D.b.find(q=>q.id===id);
  function site(b){
    const c=cos(.159),s=sin(.159);
    const xy=(u,v)=>[b.x+u*c-v*s,b.z+u*s+v*c];
    const F=frame(xy(0,0),xy(1,0),b.y);
    return {xy,F};
  }
  function roofCap(p,y,col=0x66656a){
    const shape=p.map(([x,z])=>new T.Vector2(x,z));
    const tri=T.ShapeUtils.triangulateShape(shape,[]),j=matte.p.length/3;
    color.set(col);
    for(let [x,z] of p){matte.p.push(x,y,z);matte.t.push(x/9,z/9);matte.c.push(color.r,color.g,color.b)}
    for(let [a,b,c] of tri)matte.i.push(j+a,j+c,j+b);
  }
  function edge(B,k){return frame(B.p[k],B.p[(k+1)%B.p.length],B.y)}
  function plant(F,x,z,H,w=5,d=3,h=1.48){
    const box=F.box;
    box(x,H+.134,z,w+.31,.26,d+.3,steel,metal);
    box(x,H+h*.5+.18,z,w,h,d,0xa7a59c,metal);
    box(x,H+h+.24,z,w+.14,.12,d+.12,0xd6d3c9,metal);
    for(let j=0;j<6;j++){
      box(x,H+.45+j*.127,z+d*.5+.044,w*.68,.068,.13,0x444542,metal);
    }
    for(let s of [-1,1]){
      box(x+s*w*.245,H+h+.32,z,w*.4,.06,d*.73,0x363937,metal);
      for(let j=-4;j<=4;j++)box(x+s*w*.245+j*w*.039,H+h+.38,z,.043,.072,d*.76,0x747875,metal);
    }
  }
  function vent(f,u,y,n,w,h){
    f.box(u,y,n,w,h,.24,steel,metal);
    for(let j=0;j<5;j++)f.box(u,y+h*(j-2)*.185,n+.131,w*.94,.024,.09,0xb5b6ac,metal);
  }

  // Psychology A: paired precast window bays, tall glazed stair hall.
  // Psychology B: single narrow units on a four-storey courtyard grid.
  function psychology(b,isA){
    const h=b.h,rows=isA?3:4,sf=(h-.915)/rows,wall=isA?0x937764:0x8f7660;
    function unit(f,u,y,W,j){
      const {box,pane,panel}=f,H=sf-.21;
      box(u,y,.168,W-.025,H,.183,0xc4bfb2);
      const w=W*.643,wh=H*.595;
      box(u,y+.018,.265,w+.124,wh+.16,.029,0x565952,metal);
      pane(u,y+.028,.285,w,wh,pick([0xe5e9e8,0xe6e7e0,0xf3f8ff]));
      for(let s of [-1,1]){
        box(u+s*(W*.5-.059),y,.322,.121,H+.02,.225,trim);
        box(u+s*(w/2+.027),y,.316,.049,wh+.146,.063,silver,metal);
        box(u,y+.025+s*wh/2,.321,w+.11,.056,.076,silver,metal);
      }
      const mid=y-.093*H;
      box(u,mid,.314,w+.08,.065,.059,ivory,metal);
      box(u,y-H/2+.024,.293,W,.09,.32,0xe5dfd1);
      panel(u,y+H*.411,.273,W-.21,.129,0xa9a8a3,matte);
      if(rand()<(isA?.14:.091)&&j>0){
        box(u,mid-wh*.144,.498,w*.82,.419,.526,0xe3ded0,metal);
        vent(f,u,mid-wh*.144,.674,w*.64,.299);
        for(let s of [-1,1])f.line(u+s*.31,mid-wh*.144-.21,.692,u+s*.31,mid-wh*.144-.53,.285,.027,silver);
      }
    }
    function run(f,k,court=false){
      const {L,box}=f;
      // A continuous backing plane and proud masonry piers create a physical reveal.
      const entrance=isA&&k===9,wallH=entrance?h+.54:h;
      box(L/2,wallH/2-.48,.039,L+.012,wallH+.96,.094,wall,brick);
      box(L/2,.034,.11,L+.14,.46,.186,0xaba396);
      box(L/2,wallH-.403,.155,L+.27,.906,.31,0xd3cec3);
      box(L/2,wallH+.111,.14,L+.39,.108,.41,0x484849,metal);
      if(entrance){
        f.entry(L/2,L-1.26,3.38,.16,2);
        box(L/2,3.612,.428,L-.8,.31,.89,trim);
        box(L/2,3.429,.422,L-.82,.094,.872,steel,metal);
        const dx=(L-1.57)/4;
        for(let j=0;j<4;j++){
          const x=L/2+(j-1.5)*dx;
          box(x,7.95,.42,dx,8.36,.36,steel,metal);
          for(let k=0;k<4;k++)f.pane(x,4.88+2.02*k,.612,dx-.094,1.94,0xe9f4ff,true);
          box(x,4.02,.637,dx-.07,.54,.114,ivory);
        }
        for(let j=-2;j<=2;j++)box(L/2+j*dx,7.907,.627,.124,8.27,.36,ivory);
        for(let s of [-1,1])box(L/2+s*(L/2-.304),6.09,.27,.618,12.19,.72,wall,brick);
        box(L/2,12.46,.403,L,.946,.82,trim);box(L/2,h+.65,.41,L+.05,.11,.895,steel,metal);
        f.label('P S Y C H   A',L/2,2.86,.33,3.1,.49);
        return;
      }
      let count=0,n=isA?2:1;
      if(court)count=5;
      else if(isA)count=({0:5,1:1,2:4,3:5,4:1,5:5})[k]||0;
      else if(k===0||k===10)count=10;
      else if(k===5||k===15)count=9;
      if(!count){
        box(L/2,(h-.85)*.5,.135,L+.078,h-.84,.165,wall,brick);
        return;
      }
      const step=L/count,W=isA?1.741:1.565;
      for(let j=0;j<rows;j++){
        const y=(j+.5)*sf+.112;
        if(j>0)box(L/2,j*sf+.104,.205,L+.016,.217,.269,0xc7c2b5);
        for(let i=0;i<count;i++){
          const x=(i+.5)*step;
          if(!isA&&k===15&&i===4&&j===0){
            f.entry(x,3.02,sf-.136,.195,2);f.label('P S Y C H   B',x,sf+.087,1.498,2.7,.238);
            box(x,sf+.089,.73,3.7,.21,1.51,steel,metal);continue;
          }
          for(let s=0;s<n;s++)unit(f,x+(s-(n-1)*.5)*W,y,W,j);
          const margin=step-W*n;
          if(i>0)box(x-step*.5,y,.145,margin,sf-.12,.182,wall,brick);
          for(let s of [-1,1])if((s<0&&i===0)||(s>0&&i===count-1))
            box(x+s*(step*.5-margin*.25),y,.144,margin*.5+.045,sf-.12,.194,wall,brick);
        }
      }
      if(L>23)f.drain(L-.46,h-.85);
    }
    b.p.forEach((q,i)=>run(edge(b,i),i));
    for(const hole of b.holes)for(let j=0;j<hole.length-1;j++)run(frame(hole[j],hole[j+1],b.y),-1,true);
    const {F}=site(b);
    if(isA){
      foundation(edge(b,5),.63,43.41,1.102);
      foundation(edge(b,4),2.2,17.92,.867);
      plant(F,15,-10,h,6.94,3.62,2.29);plant(F,3,-8.1,h,4.58,6.26,1.72);
      plant(F,-13.5,9,h,5.8,3.41,2.02);
      for(let i=0;i<3;i++){
        F.box(-12+i*.41,h+.519,-3.73,.311,.341,25.82,0xb3bdc0,metal);
        F.box(10.5,h+.519,-16.46+i*.41,45.5,.341,.311,0xb3bdc0,metal);
      }
      for(let j=0;j<8;j++)F.box(j*6.28-11.8,h+.21,-16,.23,.383,1.87,steel,metal);
    }else{
      plant(F,11.64,12.21,h,3.81,4.4,2.03);
      for(let i=0;i<4;i++)F.box(0,h+.12+i*.045,-15+i*.33,28.14,.13,.15,0x797779,metal);
    }
  }
  // Humanities has a recessed curved corner, brick soldier courses, cream spandrels
  // and a two-storey west elevation. Different roof heights follow the LiDAR profile.
  function humanities(b){
    const {xy,F}=site(b),warm=0xa6644e,cream=0xe4d9b8,bronze=0x434948;
    const H=[7.41,7.41,7.41,8,7.41,7.41,7.41,8.67,8.67,5.91,5.91,5.91,5.91,5.91,5.91,5.91,5.91,5.91,5.91,5.91,9.37,9.37,9.37,9.37,9.37,9.37];
    for(let i=0;i<b.p.length;i++){
      const f=edge(b,i),{L,box,pane}=f,h=H[i],curve=i>=21&&i<=24;
      box(L/2,h*.5-.43,.042,L+.077,h+.86,.12,warm,brick);
      box(L/2,h-.21,.13,L+.157,.402,.246,warm,brick);
      box(L/2,h+.059,.13,L+.25,.139,.349,0xd5d2c5,metal);
      box(L/2,.013,.16,L+.158,.43,.31,0xb9a999);
      if(i>=9&&i<=19){
        box(L/2,3.27,.164,L+.122,1.98,.239,cream,brick);
        for(let sy of [2.28,4.27])box(L/2,sy,.219,L+.165,.102,.235,bronze,metal);
        continue;
      }
      const sill=h>8.5?4.63:3.85,head=h>8.5?6.88:5.89;
      box(L/2,(sill+3.19)/2,.241,L+.157,sill-3.17,.378,cream,brick);
      for(let sy of [3.14,sill,head])box(L/2,sy,.32,L+.212,.095,.265,bronze,metal);
      const bays=Math.max(1,Math.round(L/5.71)),bay=L/bays;
      for(let k=0;k<bays;k++){
        let x=(k+.5)*bay;
        for(let j=0;j<2;j++){
          if(curve&&j===0){
            if(i===22||i===23)f.entry(L/2,L-.044,3.027,.194,2);
            else {
              box(L/2,1.54,.235,L,3.06,.12,dark,metal);
              for(let q of [.25,.75])pane(L*q,1.466,.305,L*.5-.1,2.632,0xc1d7dd,true);
              box(L/2,1.433,.335,.081,2.853,.095,silver,metal);
              box(L/2,.127,.374,L,.197,.141,silver,metal);
            }
            for(let j=0;j<3;j++)box(L/2,-.025-.129*j,.794+.294*j,L+.087,.167,.34,trim);
            continue;
          }
          const bottom=j?sill:.761,top=j?head:2.97;
          const width=curve?bay-.1:Math.min(bay-.53,4.54);
          if(width<.51)continue;
          const count=Math.max(1,Math.round(width/1.144)),dx=width/count;
          box(x,(top+bottom)*.5,.151,width,top-bottom,.075,bronze,metal);
          for(let k=0;k<count;k++){
            const u=x+(k+.5-count*.5)*dx;
            pane(u,(top+bottom)*.5,.201,dx-.071,top-bottom-.09,0xe3ebed,curve);
            box(u-dx/2,(top+bottom)*.5,.239,.061,top-bottom,.096,silver,metal);
          }
          box(x,bottom+.57,.226,width,.061,.07,silver,metal);
          box(x,bottom,.27,width+.021,.109,.326,trim);
          if(!curve){
            for(let s of [-1,1])box(x+s*(bay+width)*.25,(top+bottom)*.5,.201,(bay-width)*.5,top-bottom,.33,warm,brick);
          }
        }
      }
      if(curve){
        box(L/2,3.171,1.31,L+.09,.148,2.49,0x567c78,metal);
        box(L/2,3.222,2.532,L+.094,.123,.09,bronze,metal);
        if(i===21||i===24)f.line(L*.5,3.3,2.45,L*.5,7.49,.25,.041,steel);
      }
      if(L>30)for(let s of [1,L-1])f.drain(s,h-.42,.494);
    }
    const gate=frame(b.p[21],b.p[25],b.y);
    gate.label('H U M A N I T I E S',gate.L/2,7.94,.31,5.45,.58);
    foundation(edge(b,25),1.2,27.31,.83,1.18);
    const ring=gate.pt(gate.L/2,0,8.5);
    for(let j=0;j<96;j++){
      const u=j*2*pi/96,v=(j+1)*2*pi/96;
      const arc=(a,r)=>[ring[0]+r*cos(a),.067,ring[2]+r*sin(a)];
      for(const r of [2.57,6.4])quad(matte,arc(u,r-.34),arc(v,r-.34),arc(v,r),arc(u,r),0x9a5e45);
    }
    roofCap(b.p.slice(9,21),b.y+5.814,0x726867);
    roofCap(b.p.slice(0,9).concat([xy(-16,-37.35),b.p[25]]),b.y+7.365,0x605f5e);
    roofCap([...b.p.slice(20),b.p[0],xy(-7.92,44.58),xy(-7.92,-41.24)],b.y+9.19,0x67676b);
    F.box(-15.86,8.05,5.03,15.39,2.13,77.63,0x706762);
    F.box(-4.67,8.051,-25.11,24.59,1.672,22.43,0x695b55);
    F.box(-11.84,7.448,-40.91,7.53,3.693,.39,0x855f51,brick);
    F.box(-7.887,7.408,1.673,.15,3.829,85.74,0x706762);
    F.box(3.08,7.039,-37.28,21.92,3.191,.273,0xa56351,brick);
    F.box(-11.96,7.393,-41.15,6.92,2.439,.147,0x5e3d34,metal);
    for(let i=0;i<15;i++)F.box(-11.96,6.317+i*.156,-41.244,6.95,.052,.134,0x926055,metal);
    F.box(-15.476,7.39,-39.265,.213,3.531,3.62,0x915340,brick);
    F.box(-15.94,8.24,44.47,16.12,1.95,.26,0x835a4b);
    F.box(3.77,8.49,16.62,18.92,3.27,37.67,0x907f73);
    F.box(3.77,10.251,16.62,19.04,.346,37.77,0xb7b3a7,metal);
    for(let i=0;i<12;i++){
      const n=(i+.5)/12,h=10.52+3.27*Math.min(n,1-n);
      F.box(3.8+(n-.5)*18.77,h,16.62,1.69,.46,37.62,0x979a99,metal);
    }
    for(let i of [6.2,25.45])plant(F,4.71,i,12,8.16,4.94,2.23);
    for(let i=0;i<31;i++){
      const z=i*2.35-32.4;
      for(let k=0;k<4;k++)F.box(-12.84+k*1.65,9.439+Math.min(k,3-k)*.49,z,1.61,.127,2.243,0x73919b,metal);
      F.box(-10.29,9.287,z-1.14,6.87,.195,.105,steel);
    }
    plant(F,8.4,-19.63,8.82,8.15,5.99,2.76);
  }
  // Chávez Hall and Tubman Hall share a kit of aluminum, limestone and brick.
  // The main end walls have two vertical glazed corner bays, framing a blank panel.
  function residences(b,isT){
    const {F,xy}=site(b),rust=isT?0xbd7e61:0xc78961,stone=0xe4cba3;
    const white=0xdddcd8,aluminum=0xb8bfc0,copper=0x735e54;
    function tower(f,id,base,h,mode,levels=4){
      const {box,pane,L,panel}=f;
      const entry=mode==='entry',end=mode==='end',recess=mode==='recess';
      const m=entry?ashlar:brick,c=entry?stone:rust,ht=h-base;
      box(L/2,base+ht*.5,.052,L+.014,ht,.137,c,m);
      if(L<2.5){
        box(L/2,h-1.99,.141,L+.081,3.59,.147,white,metal);
        box(L/2,h-.137,.149,L+.141,.24,.288,steel,metal);return;
      }
      const topEntry=entry?0:3.665,step=(ht-topEntry-.38)/(levels-(entry?0:1));
      const windows=entry?4:end?2:Math.max(1,Math.round(L/3.24));
      const bay=L/windows;
      if(!entry){
        box(L/2,h-1.94,.162,L+.116,3.56,.185,white,metal);
        box(L/2,h-3.81,.221,L+.176,.198,.392,silver,metal);
        for(let j=0;j<3;j++)panel(L/2,h-.69-j*1.16,.263,L,.011,0x646a68,metal);
      }
      box(L/2,h-.159,.33,L+.845,.26,.957,0x71665e,metal);
      box(L/2,h+.019,.345,L+.892,.152,.971,white,metal);
      box(L/2,h-.325,.326,L+.619,.085,.794,dark,metal);
      for(let j=0;j<windows;j++){
        const band=end||entry||(!recess&&((j+1)%4<3));
        const x=end?(j===0?1.22:L-1.22):bay*(j+.5);
        const w=end?2.293:entry?1.34:Math.min(bay*.628,1.867);
        const n=end?.329:.235,low=base+.34,high=h-(entry?.72:4.14);
        if(band){
          box(x,(low+high)/2,n-.068,w+.159,high-low,.126,0x43505a,metal);
          for(let s of [-1,1])box(x+s*(w/2+.035),(low+high)/2,n+.036,.061,high-low+.14,.126,aluminum,metal);
          for(let y of [low,high])box(x,y,n+.045,w+.128,.063,.133,aluminum,metal);
        }
        for(let k=0;k<levels-(entry?0:1);k++){
          let y=base+k*step;
          const lower=y+(band?1.165:1.261),upper=Math.min(high-.076,y+step-.43);
          if(upper-lower<.2)continue;
          if(band){
            box(x,y+.756,n+.026,w-.021,.675,.043,0x646d70,metal);
            for(let i=-2;i<=2;i++)panel(x,y+.758+i*.109,n+.059,w-.15,.028,0x989b95,metal);
            box(x,lower-.039,n+.034,w,.078,.101,silver,metal);
            if(k!==0)box(x,y+.093,n+.034,w,.079,.092,aluminum,metal);
          }else{
            box(x,(lower+upper)*.5,n-.03,w+.174,upper-lower+.162,.064,0x36383a,metal);
            box(x,lower-.05,n+.031,w+.21,.079,.24,aluminum,metal);
          }
          pane(x,(lower+upper)*.5,n+.02,w,upper-lower,0xa5bed5);
          if(end||!band)box(x,(lower+upper)*.5,n+.082,.063,upper-lower,.092,aluminum,metal);
          if(k===0&&j%3===2&&!end)panel(x,lower+.427,n+.055,w,.06,silver,metal);
        }
        if(!entry){
          box(x,h-1.97,.297,w+.14,3.171,.117,0x454f56,metal);
          pane(x,h-1.744,.362,w,2.422,0xb3ccdd);
          box(x,h-2.972,.398,w,.082,.108,silver,metal);
          box(x,h-1.848,.392,.061,2.787,.099,silver,metal);
          box(x,h-3.312,.378,w,.482,.05,0x828887,metal);
          if(!end)box(j*bay,h-2,.28,.028,3.44,.044,0x767c7e,metal);
        }
      }
      if(!end&&!entry&&L>13)f.drain(.258,h-3.78,.29);
      box(L/2,base+.146,.15,L+.071,.171,.22,0x9c7d6c,metal);
    }
    function lower(f,h,kind){
      const {L,box,pane,entry,label}=f;
      box(L/2,h*.5-1,.069,L+.023,h+2,.148,kind==='entrance'?stone:rust,kind==='entrance'?ashlar:brick);
      box(L/2,h-.138,.22,L+.292,.29,.417,copper,metal);
      box(L/2,.184,.16,L+.142,.431,.309,trim);
      if(kind==='entrance'){
        const w=Math.min(7.18,L*.78);
        entry(L/2,w,3.748,.249,2);
        box(L/2,3.91,1.59,L+.73,.358,3.17,0x735f56,metal);
        box(L/2,3.655,1.71,L+.526,.132,2.967,dark,metal);
        box(L/2,3.81,3.152,w+.67,.52,.278,0x86766a,metal);
        for(let s of [-1,1]){
          box(L/2+s*(L*.5-.36),1.842,2.546,.241,3.863,.24,steel,metal);
          box(L/2+s*(L*.5-.36),.229,2.546,.34,.54,.34,0xaaa99b);
        }
        label(isT?'T U B M A N   H A L L':'C H Á V E Z   H A L L',L/2,3.83,3.297,w-.4,.386);
        return;
      }
      if(L<3.1)return;
      const wall=kind==='glazed';
      const count=Math.round(L/(wall?1.56:3.51)),s=L/count;
      for(let k=0;k<count;k++){
        let x=(k+.5)*s,hh=wall?h-.57:h-1.7,w=wall?s-.098:Math.min(s*.55,1.91);
        box(x,h-.356-hh*.5,.155,w+.087,hh+.148,.136,dark,metal);
        pane(x,h-.327-hh*.5,.235,w,hh,0xc4d7e6,wall);
        box(x-w/2,h-.284-hh*.5,.272,.073,hh+.135,.116,silver,metal);
        box(x,h-1.376,.272,w,.094,.111,silver,metal);
      }
    }
    if(isT){
      b.p.forEach((q,id)=>{
        const f=edge(b,id),end=[8,36,62].includes(id);
        lower(f,4.526,id===79?'entrance':id===0||id===78?'glazed':'solid');
        tower(f,id,4.533,b.h,id===79?'entry':end?'end':[1,5,11,18,22,26,31,39,45,53].includes(id)?'recess':'regular');
      });
      plant(F,-26.97,2.03,b.h,6.56,5.12,2.86);
      plant(F,22.99,1.63,b.h,7.24,4.18,2.11);
      plant(F,-.83,-5.7,b.h,7.06,9.11,2.76);
    }else{
      b.p.forEach((p,i)=>lower(edge(b,i),5.323,i===12?'entrance':[0,1,2,3,5,7,9,10].includes(i)?'glazed':'solid'));
      const mass=(list,h,types,r=4)=>{
        const pts=list.map(q=>typeof q==='number'?b.p[q]:xy(...q));
        roofCap(pts,b.y+h-.181,0xe2e2dc);
        for(let i=0;i<pts.length;i++){
          const f=frame(pts[i],pts[(i+1)%pts.length],b.y);
          if(types[i]==='plain'){
            f.box(f.L*.5,(h+5.3)*.5,0,f.L+.085,h-5.3,.12,rust,brick);continue;
          }
          tower(f,i,5.31,h,types[i]||'regular',r);
        }
      };
      // Four upper floors sit on a low dining podium. The north connector steps down.
      mass([[-24.79,-30.16],4,5,6,7,[-8.72,-30.28]],18.69,['regular','regular','end','regular','recess','regular']);
      mass([[23.22,-30.27],8,9,10,11,[38.11,-30.27]],18.73,['recess','regular','end','regular','regular','regular']);
      mass([[-8.722,-30.22],[-8.71,-12.33],[23.19,-12.33],[23.21,-30.22]],15.42,['plain','regular','plain','regular'],3);
      mass([15,16,17,18,[-24.78,-19.83],[-24.78,-30.21]],15.21,['regular','plain','plain','regular','plain','regular'],3);
      mass([[38.15,-30.27],11,12,13,14],15.42,['plain','regular','entry','entry','regular'],3);
      const list=[0,1,2,3,4,[-24.76,-19.83],18,19,20];
      const p=list.map(q=>typeof q==='number'?b.p[q]:xy(...q));
      roofCap(p,b.y+9.109,0xbfc0b9);
      p.forEach((q,i)=>{
        const f=frame(q,p[(i+1)%p.length],b.y);
        f.box(f.L/2,7.195,.075,f.L+.124,3.78,.188,0x8b8379,metal);
        if(i<=2){
          let n=Math.round(f.L/1.46),s=f.L/n;
          for(let j=0;j<n;j++){
            f.pane((j+.5)*s,7.131,.196,s-.059,3.15,0xacc3d6,true);
            f.box(j*s,7.131,.234,.063,3.26,.128,silver,metal);
          }
          f.box(f.L/2,7.57,.237,f.L,.068,.121,silver,metal);
        }
        f.box(f.L/2,9.078,.16,f.L+.311,.218,.614,copper,metal);
        if(i===1)f.label('E A S T   S I D E   D I N I N G',f.L/2,5.187,.438,8.9,.302);
      });
      plant(F,-18.31,-18.67,18.59,6.21,4.03,2.73);
      plant(F,32.08,-18.41,18.61,5.18,4.01,2.53);
      plant(F,5.3,-19.63,15.26,9.81,9.65,4.72);
    }
  }
  for(let id of [55675447,55675448,60912001,509971885,510000932]){
    if(typeof replacesQuad==="function"&&replacesQuad(id))continue;
    const b=building(id);if(!b)continue;
    if(id===60912001)humanities(b);
    else if(id===55675447||id===55675448)psychology(b,id===55675447);
    else residences(b,id===510000932);
  }
  let triangles=0;
  for(let [bundle,m] of data){
    if(!bundle.i.length)continue;
    const g=new T.BufferGeometry();
    for(let [name,arr,k] of [['position',bundle.p,3],['uv',bundle.t,2],['color',bundle.c,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(arr,k));
    g.setIndex(bundle.i);g.computeVertexNormals();g.computeBoundingSphere();
    const obj=new T.Mesh(g,m);obj.name=m.name;obj.receiveShadow=true;obj.castShadow=bundle!==glazing;
    output.add(obj);triangles+=bundle.i.length/3;
  }
  return {glass:glazing.m,group:output,triangles};
}
