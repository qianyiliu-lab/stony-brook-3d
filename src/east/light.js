// Match a geometric visibility bake to this set of surfaces before use.
// Upper platforms have their own UV islands so the bottom of a tower casts
// a proper contact shadow on the level at which its columns actually meet.
function EastLight(groups,roofs,islands,layout,T){
  'use strict';
  if(typeof EastExposure==='undefined')return;
  const e=EastExposure;
  if(layout.length!==e.lengths.length||layout.some((p,k)=>p[1]!==e.lengths[k])||islands.length!==e.rects.length){
     console.warn('Refresh East Campus ambient with python east/occlusion.py.');
     return
  }
  function decode(s,n){
    const b=atob(s),out=new Uint8Array(n);
    let i=0,k=0;
    while(i<b.length){
      const value=b.charCodeAt(i++);
      if(value<128)out[k++]=value;
      else {
        const x=b.charCodeAt(i++),stop=k+value-126;
        out.fill(x,k,stop);k=stop;
      }
    }
    if(k!==n)throw Error('Corrupt East Campus sky visibility');
    return out
  }
  const cv=document.createElement('canvas');cv.width=e.w;cv.height=e.h;
  const g=cv.getContext('2d'),img=g.createImageData(e.w,e.h),a=img.data;
  const atlas=decode(e.ao,e.w*e.h);
  let seed=38422561;
  for(let i=0;i<atlas.length;i++){
     // A mill-finish variation at e.scale texels/m; attenuation is in linear light.
     const d=1-atlas[i]/127;
     const x=i%e.w,z=Math.floor(i/e.w);
     seed=(Math.imul(69069,seed)+1)>>>0;
     const s=.897+.052*(seed/2147483648.-1.)+.012*Math.sin(x*.346+Math.cos(z*.284))-.015*Math.cos(z*.083)
        -((x%26===0||z%11===1)?.054:0.);
     const k=255*(1.055*Math.pow(Math.max(.068,d*s),1./2.4)-.055);
     a[i*4]=k;a[i*4+1]=k;a[i*4+2]=k;a[i*4+3]=255;
  }
  g.putImageData(img,0,0);
  const tex=new T.CanvasTexture(cv);tex.name='Health Sciences • podium and roof contact';
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  roofs.mat.map=tex;
  const rot=Math.atan2(23.77,144.42),c=Math.cos(rot),s=Math.sin(rot);
  for(let k=0;k<islands.length;k++){
      const [i,j]=islands[k],[x,z,u0,v0]=e.rects[k];
      for(let v=i;v<j;v++){
         const dx=roofs.pts[3*v]-484.01,dz=roofs.pts[3*v+2]-446.26;
         roofs.tex[v*2]=(x+(c*dx+s*dz-u0)*e.scale)/e.w;
         roofs.tex[v*2+1]=1.-(z+(c*dz-s*dx-v0)*e.scale)/e.h;
      }
  }
  const colors=decode(e.verts,layout.reduce((s,p)=>s+p[1],0));
  let k=0;
  for(const b of groups)for(let i=0;i<b.clr.length;i+=3){
     const f=1-colors[k++]/127;
     b.clr[i]*=f;b.clr[i+1]*=f;b.clr[i+2]*=f;
  }
}
