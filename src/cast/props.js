// Small personal objects share materials and geometry. The printed page has no legible text.
  const propCache=new Map();
  function finish(color,roughness=.66){
    if(!propCache.has(color))propCache.set(color,new T.MeshStandardMaterial({color,roughness}));
    return propCache.get(color)
  }
  const boxGeo=new T.BoxGeometry();
  function accessory(group,geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o
  }
  function smallBox(group,mat,x,y,z,a,b,c){
    const o=accessory(group,boxGeo,mat,x,y,z);o.scale.set(a,b,c);return o
  }
  function paper(){
    if(!propCache.has('print')){
      const cv=document.createElement('canvas');cv.width=256;cv.height=384;
      const ctx=cv.getContext('2d');
      ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,256,384);
      ctx.fillStyle='#875449';ctx.fillRect(29,31,71,4);
      for(let line=0;line<35;line++){
        for(let col=29;col<220;col+=19){
          if(line%9===8&&col>131)break;
          ctx.fillStyle=(line+col)%4===1?'#968e80':'#766d63';
          ctx.fillRect(col,49+8.25*line,10+((line*7+col)%8),2.35);
        }
      }
      const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
      propCache.set('print',new T.MeshStandardMaterial({map:tex,roughness:.91,side:T.DoubleSide}))
    }
    return propCache.get('print')
  }
  function book(parent,id){
    const obj=new T.Group();obj.name='Open textbook';parent.add(obj);
    const binding=finish([0x722e31,0x293f53,0x375047,0x846343][id%4]),page=finish(0xe0d9c7);
    smallBox(obj,binding,0,-.006,0,.017,.015,.182);
    for(let s of [-1,1]){
      const leaf=new T.Group();leaf.rotation.z=s*.22;obj.add(leaf);
      smallBox(leaf,binding,.059*s,-.011,0,.119,.004,.184);
      smallBox(leaf,page,.058*s,-.0035,0,.114,.011,.179);
      const p=accessory(leaf,new T.PlaneGeometry(.113,.177,8,1),paper(),.058*s,.002,0);
      p.rotation.x=PI/2;
      const a=p.geometry.attributes.position;
      for(let v=0;v<a.count;v++)a.setZ(v,-.007*cos(a.getX(v)*PI/.113));
      p.geometry.computeVertexNormals()
    }
    return obj
  }
  function telephone(parent){
    const obj=new T.Group();obj.name='Phone';parent.add(obj);
    const sh=new T.Shape(),w=.036,h=.074,r=.008;
    sh.moveTo(-w+r,-h);sh.lineTo(w-r,-h);sh.quadraticCurveTo(w,-h,w,-h+r);
    sh.lineTo(w,h-r);sh.quadraticCurveTo(w,h,w-r,h);sh.lineTo(-w+r,h);
    sh.quadraticCurveTo(-w,h,-w,h-r);sh.lineTo(-w,-h+r);sh.quadraticCurveTo(-w,-h,-w+r,-h);
    const shell=new T.ExtrudeGeometry(sh,{depth:.005,bevelSegments:2,bevelSize:.0015,bevelThickness:.0015,curveSegments:5});
    accessory(obj,shell,finish(0x3c454a,.31),0,0,-.002);
    smallBox(obj,finish(0x1c2c3c,.17),0,0,-.004,.067,.14,.001);
    for(let n=0;n<2;n++)accessory(obj,new T.CylinderGeometry(.0057,.0057,.003,12),finish(0x1c2128,.16),-.024,.047+n*.014,.005).rotation.x=PI/2;
    return obj
  }
  function dress(P){
    if(P.read)P.book=book(P.mesh,P.id);
    if(P.phone)P.mobile=telephone(P.mesh)
  }
  function alignProps(P,j,t){
    if(P.book){
      P.book.position.copy(j[10]).lerp(j[16],.5).add(tmp.set(0,.065,.069));
      P.book.rotation.set(-.55+.022*sin(P.phase+t),0,.014*sin(.9*t+P.phase))
    }
    if(P.mobile){
      P.mobile.position.copy(j[16]).add(tmp.set(-.049,.070,.067));
      P.mobile.rotation.set(.53,-.11,-.18)
    }
  }
