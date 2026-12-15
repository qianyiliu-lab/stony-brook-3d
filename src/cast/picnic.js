// A picnic cloth is draped over samples of the same surveyed surface as the guests.
  function blanket(u0,v0){
    const cv=document.createElement('canvas');cv.width=cv.height=512;
    const pen=cv.getContext('2d');
    pen.fillStyle='#d6c9b3';pen.fillRect(0,0,512,512);
    for(let dir=0;dir<2;dir++){
      pen.save();if(dir)pen.transform(0,1,1,0,0,0);
      for(let x=0;x<512;x+=128){
        pen.fillStyle='rgba(107,47,39,.32)';pen.fillRect(x,0,48,512);
        pen.fillStyle='rgba(68,64,62,.55)';pen.fillRect(x+51,0,4,512);
        pen.fillStyle='rgba(160,114,81,.48)';pen.fillRect(x+75,0,7,512);
        pen.fillStyle='rgba(242,239,217,.46)';pen.fillRect(x+12,0,2,512)
      }
      pen.fillStyle='rgba(42,35,29,.15)';
      for(let x=0;x<512;x+=4)pen.fillRect(x,0,1,512);
      pen.restore()
    }
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2.5,1.8);
    const mat=new T.MeshStandardMaterial({map:tex,roughness:.93,side:T.DoubleSide});
    mat.name='Campus • Woven check blanket';
    const pos=[],uv=[],indices=[],n=48,m=34;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const a=i/n-.5,b=j/m-.5;
      const edge=Math.max(Math.abs(a)*2,Math.abs(b)*2);
      const u=u0+2.18*a+.014*sin(b*16+a*4),v=v0+1.57*b+.016*sin(a*23+b*7);
      const [x,z]=D.fromLawn(u,v);
      const fold=.006*sin(26*a+5*b)*sin(21*b)+.011*edge**9*(1+sin(47*a-32*b));
      pos.push(x,floorY(x,z)+.016+fold,z);uv.push(a+.5,b+.5);
      if(i<n&&j<m){
        const k=j*(n+1)+i;
        indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(indices);geom.computeVertexNormals();
    const cloth=new T.Mesh(geom,mat);cloth.name='Afternoon on Staller Lawn';cloth.receiveShadow=true;
    batch.add(cloth);
    const kit=new T.Group();kit.name='Field notes and insulated flask';batch.add(kit);
    const [x,z]=D.fromLawn(u0+.78,v0-.44);
    kit.position.set(x,floorY(x,z)+.03,z);kit.rotation.y=-.35;
    smallBox(kit,finish(0x654236),0,.005,0,.172,.009,.226);
    smallBox(kit,finish(0xd6cbb6),0,.017,0,.161,.017,.218);
    smallBox(kit,finish(0x654236),0,.029,0,.172,.006,.226);
    smallBox(kit,finish(0x3d4442),.03,.034,0,.006,.007,.225);
    accessory(kit,new T.CylinderGeometry(.036,.037,.183,24),finish(0x456b70),.036,.088,.192);
    accessory(kit,new T.CylinderGeometry(.025,.036,.036,24),finish(0x4a676b),.036,.195,.192);
    accessory(kit,new T.CylinderGeometry(.026,.025,.019,24),finish(0x373f40,.31),.036,.22,.192);
  }
  function lawnGuests(){
    area('South lawn • Study break');
    blanket(13.60,10.30);
    for(const [u,v,yaw,avatar,grass,activity,pad] of [
      [13.02,10.53,2.28,9,'cross','read',.021],
      [14.13,10.56,-2.57,2,'relax','talk',.021],
      [27.43,16.83,.46,6,'cross','talk',.004],
      [28.63,16.91,-.87,3,'relax','phone',.004]
    ]){
      const [x,z]=D.fromLawn(u,v),floor=floorY(x,z)+pad;
      add({x,z,yaw:yaw-.157,h:floor,floor,avatar,grass,activity},true,activity==='phone')
    }
  }
  function pondGuests(){
    area('Roth Pond • Shore benches');
    const guests=[];
    for(let i=0;i<D.shoreSeats.length&&guests.length<8;i+=2){
      const s=D.shoreSeats[i],{x,z,floor,seatY}=s;
      if(![x,z,floor,seatY].every(Number.isFinite)||guests.some(p=>hypot(p.x-x,p.z-z)<2.1))continue;
      const yaw=s.facing?atan2(s.facing[0],s.facing[1]):s.yaw;
      const avatar=[10,3,9,6,2,5,0,1][guests.length];
      const activity=['read','phone','sit'][guests.length%3];
      add({x,z,yaw,h:seatY,floor,avatar,activity},true,activity==='phone');
      guests.push(s)
    }
  }
