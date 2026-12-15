
  // Football, soccer and lacrosse layouts share the same turf. The 2024
  // center crest is replaced by free-standing block letters.
  const pitchW=74.36,pitchL=122.0,fieldY=.079;
  const turf=picture('Artificial turf',1792,2944,(c,w,h)=>{
    const unit=.9144,half=24.384;
    c.save();c.translate(w*.5,h*.5);c.scale(w/pitchW,h/pitchL);
    const rect=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(x-a*.5,z-b*.5,a,b)};
    const outline=(x,z,a,b,s,col)=>{c.strokeStyle=col;c.lineWidth=s;c.strokeRect(x-a*.5,z-b*.5,a,b)};
    function ring(x,z,r,s,col,a=0,b=tau){
       c.strokeStyle=col;c.lineWidth=s;c.beginPath();c.arc(x,z,r,a,b);c.stroke()
    }
    const line='#f7f4e8',scarlet='#b21b33',navy='#141c39',gold='#d9ae3e';
    rect(0,0,75,123,'#2c5939');
    for(let j=-12;j<12;j++)rect(0,(j+.5)*5*unit,half*2,5*unit+.03,j%2?'#2e603a':'#2a5936');
    for(let s of signs){
       rect(s*36.92,0,.51,122.4,'#837e70');
       rect(0,s*60.58,75,.81,'#888278');
       rect(0,s*55.42*unit,2*half+2.15,10.84*unit,scarlet);
       rect(s*(half+.486),0,.99,2*50*unit,scarlet);
       rect(s*(half+.61),0,1.23,50*unit,navy);
       rect(s*(half+1.27),0,.09,50*unit,'#f0ebd5');
       rect(s*27.46,0,4.22,.108,gold);
       c.save();c.translate(0,s*55*unit);if(s>0)c.rotate(pi);
       text(c,s>0?'STONY BROOK':'SEAWOLVES',0,.02,s>0?35.4:28.8,4.59,'#f6f4ec','#51172b',9,'900 100px Arial Black,Arial,sans-serif',3.3);
       c.restore()
    }
    for(let j=-50;j<=50;j++){
       const z=j*unit;
       if(j%5===0)rect(0,z,2*half,.105,line);
       else for(let s of signs){
         rect(s*6.396,z,.605,.096,line);rect(s*(half-.51),z,.61,.096,line)
       }
       if(j%10===0&&abs(j)<50)for(let s of signs){
          c.save();c.translate(s*17.24,z);c.rotate(-s*quarter);
          text(c,String(50-abs(j)),0,0,3.02,1.81,line,null,14,'bold 100px Arial,sans-serif');
          if(j){
             const dir=-s*Math.sign(j);c.fillStyle=line;c.beginPath();
             c.moveTo(dir*1.86,-.8);c.lineTo(dir*2.63,-.8);c.lineTo(dir*1.86,-.265);c.fill()
          }
          c.restore()
       }
    }
    outline(0,0,2*half,120*unit,.099,line);
    outline(0,0,54.86,100.58,.08,gold);
    outline(0,0,64.05,109.73,.10,navy);
    ring(0,0,9.145,.11,navy);rect(0,0,64.05,.115,navy);
    rect(0,0,.111,100.58,gold);
    for(let s of signs){
       rect(s*29.4,0,.095,45.65,line);
       rect(s*27.4,22.82,4.1,.1,line);rect(s*27.4,-22.82,4.1,.1,line);
       outline(0,s*46.63,40.23,16.46,.105,navy);
       outline(0,s*52.12,18.29,5.49,.104,navy);
       ring(0,s*43.89,9.144,.098,navy,s>0?pi+.647:.647,s>0?tau-.647:pi-.647);
       ring(0,s*36.57,2.73,.094,gold);rect(0,s*36.57,1.78,.095,gold);
       rect(0,s*42.55,1.09,.11,line);
       rect(s*17.81,0,.085,36.65,gold);
       for(let r of signs){
          const start=atan2(-s,-r);
          ring(r*32,s*54.86,.92,.09,navy,start-pi/4,start+pi/4);
          rect(r*14,s*34.26,.09,31.84,gold);
       }
    }
    c.save();c.rotate(-quarter);
    text(c,'SBU',0,0,12.31,5.93,'#152438','#c31b37',5,'900 100px Arial Black,Arial,sans-serif',16);
    text(c,'SBU',0,0,12.31,5.93,'#13203a','#e6e8e4',5,'900 100px Arial Black,Arial,sans-serif',5);
    c.restore();
    for(let s of signs){
      const x=s*37.2,g=c.createLinearGradient(x,0,x-s*2.5,0);
      g.addColorStop(0,'rgba(4,13,10,.7)');g.addColorStop(.21,'rgba(4,13,8,.18)');g.addColorStop(1,'rgba(5,12,8,0)');
      rect(x-s*1.245,0,2.5,123,g);
      const z=s*61.06,b=c.createLinearGradient(0,z,0,z-s*1.83);
      b.addColorStop(0,'rgba(4,9,7,.68)');b.addColorStop(.37,'rgba(5,19,8,.15)');b.addColorStop(1,'rgba(0,8,0,0)');
      rect(0,z-s*.92,76,1.86,b)
    }
    c.restore();
    // Broad brushing, faint roll joints and independent short-fiber response.
    const img=c.getImageData(0,0,w,h),d=img.data;
    const lines=new Float32Array(w),matte=new Float32Array(w);
    let grain=0,t=0;
    for(let i=0;i<w;i++){
       grain=.943*grain+(random()-.5)*2.06;
       lines[i]=grain+1.74*sin(i*.131)+1.4*(random()-.5)-3.*(i%89===0);
       matte[i]=1
    }
    for(let j=0;j<h;j++){
       t=.838*t+2.36*(random()-.5);
       for(let i=0;i<w;i++){
          const k=(j*w+i)*4;
          const val=(random()-.5)*27.0;
          matte[i]=.367*matte[i]+val*.873;
          const z=lines[i]+matte[i]+t;
          d[k]+=z*.88;d[k+1]+=z;d[k+2]+=z*.8
       }
    }
    c.putImageData(img,0,0)
  });
  const turfNormal=picture('Tuft normal',256,256,(c,w,h)=>{
    const img=c.createImageData(w,h),d=img.data;
    for(let i=0;i<d.length;i+=4){
       const x=(random()-.5)*.92,y=(random()-.5)*1.25;
       d[i]=127+127*x;d[i+1]=127+127*y;d[i+2]=128+127*sqrt(1-x*x-y*y);d[i+3]=255
    }
    c.putImageData(img,0,0)
  },true,false);
  turfNormal.repeat.set(34,56);
  function turfY(x,z){return fieldY-.049*max(abs(x)/37.2,abs(z)/61)**1.9}
  {
    const pitch=new T.PlaneGeometry(pitchW,pitchL,18,36);pitch.rotateX(-quarter);
    const p=pitch.attributes.position,q=pitch.attributes.uv;
    for(let j=0;j<p.count;j++){
       const z=p.getZ(j),x=p.getX(j)*min(1,(91.9-abs(z))/(pitchW*.5));
       p.setXYZ(j,x,turfY(x,z),z);q.setX(j,x/pitchW+.5)
    }
    pitch.computeVertexNormals();
    const mt=new T.MeshStandardMaterial({map:turf,normalMap:turfNormal,normalScale:new T.Vector2(.67,.72),roughness:.875});
    mt.name='LaValle • Turf';
    const o=new T.Mesh(pitch,mt);o.name=mt.name;o.receiveShadow=true;stadium.add(o)
  }
