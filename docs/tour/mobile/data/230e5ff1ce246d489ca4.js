window.swimmerPaths=function(){
 const loader=new T.TextureLoader(),V=T.Vector3,pi=Math.PI,tau=pi*2;
 const limit=t=>Math.max(0,Math.min(1,t)),smooth=(a,b,t)=>{t=limit((t-a)/(b-a));return t*t*(3.-2.*t)};
 const tracks=[
  ['drake',-77.65,337.4,4.85,2.6,55,.413,.27,.98],
  ['hen',-77.65,337.4,4.85,2.6,55,.324,.27,.934],
  ['hen',-84.2,330.65,3.8,2.73,63,.162,-.31,.91],
  ['drake',-71.2,330.8,4.56,2.17,66,.722,.21,1.05],
  ['goose',-71.25,345.63,6.39,3.27,72,.568,-.16,1.02],
  ['goose',-71.25,345.63,6.39,3.27,72,.671,-.16,.96],
  ['goose',-71.25,345.63,6.39,3.27,72,.463,-.16,.89],
  ['hen',-64,390.75,5.76,2.95,64,.24,.31,.931],
  ['drake',-64,390.75,5.76,2.95,64,.327,.31,1.06],
  ['goose',-61.88,401.3,8.16,4.25,78,.41,-.17,.985],
  ['goose',-61.88,401.3,8.16,4.25,78,.51,-.17,.902]
 ];
 const entries=[];
 for(let i=0;i<tracks.length;i++){
   let [kind,cx,cz,rx,rz,period,shift,spin,size]=tracks[i];
   const co=Math.cos(spin),si=Math.sin(spin),big=kind==='goose';
   function xy(t){
     const b=t*tau/period+shift*tau;
     const a=b+.143*Math.sin(2*b+spin)+.063*Math.cos(3*b+cx*.58)+.015*Math.sin(t*1.04+i);
     const u=rx*Math.sin(a)+.18*Math.sin(3*a),v=rz*Math.cos(a)+.24*Math.cos(2*a);
     return [cx+co*u-si*v,cz+si*u+co*v]
   }
   // Sampling the tangent avoids a discontinuity where each route closes.
   function poseAt(t){
     const [x,z]=xy(t),a=xy(t-.071),b=xy(t+.071);
     const dx=(b[0]-a[0])/.142,dz=(b[1]-a[1])/.142;
     const speed=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
     const phase=t*(2.1+i*.076)+i*4.62;
     const interval=16.35+i*.79;
     const rest=(t+i*5.87+6.32+interval*110)%interval;
     const drink=smooth(.37,1.19,rest)*smooth(2.77,1.79,rest);
     const tilt=drink*(big?.207:.167)+.030*Math.sin(phase)+.014*Math.sin(phase*2.42);
     const yn=D.siteSurvey.pond+.008*Math.sin(x*3.72+z*1.49+t*3.65)+.0039*Math.cos(phase*1.29)-drink*.005;
     const swivel=(1.-drink)*(.45*Math.sin(phase*.53)+.55*Math.sin(t*.49+i*.397));
     const paddle=.5+.5*Math.sin(phase*1.76+.2*Math.sin(t*2.61));
     return {x,y:yn,z,dx,dz,speed,yaw,pitch:tilt,roll:.037*Math.sin(phase*.78)+.026*(paddle-.5),
       morph:[Math.max(0,-swivel),Math.max(0,swivel),drink,paddle,1.-paddle,.5+.5*Math.sin(phase*.86)],drink};
   }
entries.push({poseAt,kind,size,big});} return {entries,tracks}};