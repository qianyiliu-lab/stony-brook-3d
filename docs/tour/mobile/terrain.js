/* The ground and the collision surface use the same seven survey grids.
 * Work in small indexed patches. Never materialise a full terrain mesh or
 * decode the 5760 x 5760 map into one image on a phone. */
phoneHD.terrain=async function(){
 'use strict';
 const hd=phoneHD,group=new T.Group();group.name='Campus • survey tiles';land.add(group);
 const base=new T.Texture(await hd.image(D.base[0]));base.colorSpace=T.SRGBColorSpace;
 base.anisotropy=4;base.needsUpdate=true;
 const surface=new T.MeshStandardMaterial({map:base,roughness:.95});
 const uniforms={},slots=Array.from({length:4},(_,i)=>{
    const uv=uniforms['patchAt'+i]={value:new T.Vector2(-9999,-9999)};
    const tex=uniforms['patch'+i]={value:base};
    return {tex,uv,id:-1}
 });
 surface.name='Campus ground';
 surface.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
     '#include <uv_vertex>\n vMapUv=vec2(.5+position.x/2880.,.5-position.z/2880.);');
   shader.fragmentShader=slots.map((_,i)=>'uniform vec2 patchAt'+i+';uniform sampler2D patch'+i+';').join('\n')+'\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 cell=vMapUv*2880.;
     vec2 core=(cell-vec2(1308.,1170.))/512.;
     vec2 dist=abs(core-.5);
     float blend=1.-smoothstep(.402,.5,max(dist.x,dist.y));
     vec2 positionInSurvey=vec2(cell.x-1308.,1682.-cell.y)/128.;
     vec2 ddx=dFdx(positionInSurvey)*vec2(1.,-1.);
     vec2 ddy=dFdy(positionInSurvey)*vec2(1.,-1.);
     vec2 area;
     ${slots.map((_,i)=>`
       area=positionInSurvey-patchAt${i};
       if(min(area.x,area.y)>=0.0&&max(area.x,area.y)<1.0){
         vec2 p=(vec2(area.x,1.-area.y)*1024.+8.)/1040.;
         vec3 hi=textureGrad(patch${i},p,ddx,ddy).rgb;
         diffuseColor.rgb=mix(diffuseColor.rgb,hi,blend*.94);
       }`).join('\n')}
     vec2 uv2=fract(cell*1.21);
     float fleck=fract(sin(dot(floor(cell*33.),vec2(12.9898,78.233)))*43758.5453);
     float edge=min(min(uv2.x,1.-uv2.x),min(uv2.y,1.-uv2.y));
     float paving=(diffuseColor.r>diffuseColor.g*.99 && diffuseColor.r>.28)?1.:0.;
     diffuseColor.rgb*=1.+(fleck-.5)*.14*(1.-smoothstep(.005,.055,fwidth(cell.x)))-paving*.22*(1.-smoothstep(.002,.013,edge))*(1.-smoothstep(.01,.09,fwidth(cell.x)));
   `)
 };
 let target=[],previous='',running=false;
 async function pump(){
    if(running)return;
    running=true;
    try{
       for(;;){
          const id=target.find(id=>!slots.some(s=>s.id===id));
          if(id===undefined)break;
          const img=await hd.image(D.plates[id][0]);
          if(!target.includes(id))continue;
          const slot=slots.find(s=>!target.includes(s.id));
          if(!slot)break;
          if(slot.tex.value!==base)slot.tex.value.dispose();
          const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.needsUpdate=true;
          slot.id=id;slot.tex.value=tex;slot.uv.value.set(id%4,Math.floor(id/4));
          await hd.pause()
       }
    }catch(e){previous='';console.warn('Aerial detail delayed',e.message)}
    finally{running=false}
 }
 function update(P){
    const u=(P.x+132)/128,v=(P.z+242)/128;
    const x=Math.floor(u-.5),z=Math.floor(v-.5);
    const key=x+','+z;if(key===previous)return;previous=key;
    const ids=[];
    for(let j=z;j<=z+1;j++)for(let i=x;i<=x+1;i++)if(i>=0&&j>=0&&i<=3&&j<=3)ids.push(4*j+i);
    const delta=i=>(i%4+.5-u)**2+(Math.floor(i/4)+.5-v)**2;
    target=ids.sort((a,b)=>delta(a)-delta(b)).slice(0,hd.compact?2:4);
    for(const slot of slots)if(slot.id>=0&&!target.includes(slot.id)){
       slot.tex.value.dispose();slot.tex.value=base;slot.uv.value.set(-9999,-9999);slot.id=-1
    }
    return pump()
 }
 let due=performance.now()+14;
 for(let l=0;l<D.layers.length;l++){
    const row=D.layers[l],[x0,z0,x1,z1,step,parent,hh]=row,ni=row.cols,nj=row.rows;
    const children=D.layers.filter(r=>r[5]===l);
    const side=Math.min(80,Math.ceil(147/step));
    const cut=(x,z)=>children.some(([a,b,c,d])=>x>=a&&x<c&&z>=b&&z<d);
    for(let iz=0;iz<nj-1;iz+=side)for(let ix=0;ix<ni-1;ix+=side){
      const w=Math.min(side,ni-1-ix),h=Math.min(side,nj-1-iz),pitch=w+1;
      const p=new Float32Array(pitch*(h+1)*3),n=new Int8Array(p.length),f=new Uint16Array(w*h*6);
      let ptr=0;
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
         const u=ix+i,v=iz+j,x=x0+u*step,z=z0+v*step,k=u+v*ni,id=i+j*pitch,b=3*id;
         p[b]=x;p[b+1]=hh[k];p[b+2]=z;
         const ax=hh[k-(u>0?1:0)]-hh[k+(u+1<ni?1:0)];
         const az=hh[k-(v>0?ni:0)]-hh[k+(v+1<nj?ni:0)];
         const q=127/Math.sqrt(ax*ax+az*az+4*step*step);
         n[b]=Math.round(ax*q);n[b+1]=Math.round(2*step*q);n[b+2]=Math.round(az*q);
         if(i<w&&j<h&&!cut(x,z)){
            f[ptr++]=id;f[ptr++]=id+pitch;f[ptr++]=id+1;
            f[ptr++]=id+1;f[ptr++]=id+pitch;f[ptr++]=id+pitch+1
         }
      }
      if(!ptr)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3,true));
      g.setIndex(new T.BufferAttribute(f.subarray(0,ptr),1));g.computeBoundingSphere();
      const o=new T.Mesh(g,surface);o.name='Survey '+l+' / '+ix+', '+iz;o.receiveShadow=true;group.add(o);
      if(performance.now()>=due){await hd.pause();due=performance.now()+14}
    }
 }
 D.land=group;D.earth=surface;
 return update
};
