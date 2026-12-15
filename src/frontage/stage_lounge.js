// Colour, seat profiles, hard floor and weeping fig follow the public Staller
// visit photos. Position in the glazed foyer is estimated, not surveyed.
{
 const X=36.65,Z=-54.896,Y=floor0+.009;
 const chair=material('lounge • upholstery',{roughness:.855});
 const piping=material('upholstery welt',{roughness:.693});
 const bark=material('ficus bark',{roughness:.863});
 const frond=material('ficus leaf',{roughness:.478,side:T.DoubleSide});
 const ceramic=material('black ceramic',{roughness:.245});
 const soil=material('potting medium',{roughness:.89});
 const table=material('oiled walnut',{roughness:.369});
 const papier=material('programme offset stock',{roughness:.535});
 const seed=state;
 courtyardFig(R,T,{green:frond,ceramic,bark,soil},X,Y,Z,3.91,.386,27681,1.04);
 collision(X,Z,.764,.76);
 // The curves are evaluated separately for the nap, piping and cushion
 // shadows, so the profile and radiused edges remain visible from behind.
 const sp=(x,n)=>Math.sign(x)*Math.pow(abs(x),n);
 function sofa(x,z,a){
   const ct=cos(a),st=sin(a);
   const P=(u,h,v)=>[x+u*ct-v*st,Y+h,z+u*st+v*ct];
   function piece(u,h,v,w,height,d,tilt,tone,power=.384,arm=false){
     const ca=cos(tilt),sa=sin(tilt),m=R.part(chair);
     const N=28,M=16;
     const coords=(a,b)=>{
       let p=sp(cos(a),power)*sp(cos(b),power),t=sp(sin(b),power),s=sp(sin(a),power)*sp(cos(b),power);
       let U=p*w*.5,V=s*d*.5,H=t*height*.5;
       if(arm){
         // Shaped waterfall at the arm nose blends into a flat armrest.
         let k=max(0,-s-.15)/.85;
         H-=(.061*k*k+.12*k**9.)*(.5+.5*t)**2;
       }else{
         const bow=max(0,1.-p*p);
         if(tilt>.04)V+=.008*bow*(1.-t*t);
         else H-=.008*bow*max(0,1.-s*s)*max(0,t);
       }
       return [u+U,h+ca*H-sa*V,v+sa*H+ca*V]
     };
     const eps=.0017;
     for(let l=0;l<=M;l++)for(let k=0;k<=N;k++){
       let a=k*2*PI/N,b=PI*(l/M-.5);
       let B=sat(b,-PI*.5+.003,PI*.5-.003);
       let p=coords(a,b),t=V(...coords(a+eps,B)).sub(V(...coords(a-eps,B))),s=V(...coords(a,B+eps)).sub(V(...coords(a,B-eps)));
       let n=s.cross(t).normalize();
       const shade=arm?.8+.2*sat((p[1]-.215)/.45):.645+.355*sat((p[1]-h+height*.5)/height);
       let i=R.pt(m,...P(...p),ct*n.x-st*n.z,n.y,st*n.x+ct*n.z,tone,2*k*(w+d)/N,l/M*(height+min(w,d)),shade);
       if(k&&l){let j=i-1-N;m.i.push(j-1,i-1,i,j-1,i,j)}
     }
     if(!arm){
       let last=null;
       for(let i=0;i<=N;i++){
         let p=coords(2*PI*i/N,tilt>.04?.73:.18);
         p[0]+=(p[0]-u)*.005;
         if(last)rod(piping,0x602433,last,P(...p),.00227,.00227,5,false);
         last=P(...p)
       }
     }
   }
   for(let f of [-1,1])for(let s of [-1,1]){
      const px=.863*f,v=s*.297;
      rod(iron,0x292229,P(px,.009,v),P(px,.162,v),.026,.036,9);
      rod(iron,0x1b171a,P(px,0,v),P(px,.019,v),.032,.031,9)
   }
   const width=.636;
   for(let k=-1;k<=1;k++){
      const u=width*k;
      let col=choose([0x80353b,0x7a2d35,0x772b33,0x87383a]);
      piece(u,.235,.003,.586,.303,.719,0,0x59212b,.209);
      piece(u,.381+rand()*.009,-.089,.585,.155,.618,0,col,.398);
      piece(u,.65,.27,.613,.562,.203,.164+rand()*.032,col,.381);
   }
   for(let k=0;k<=3;k++)piece((k-1.5)*width,.36,-.054,.085,.569,.686,0,0x703039,.207,true);
   collision(x,z,2.01,.867,a)
 }
 sofa(X,-53.345,0);
 for(let f of [-1,1]){
   sofa(X+f*1.498,Z-.052,-f*PI*.5);
   let x=X+f*1.379,z=-53.46;
   block(table,0x492514,x,Y+.167,z,.711,.285,.749,0,.016);
   block(table,0x77462e,x,Y+.36,z,.913,.122,.944,0,.023);
   block(table,0x935735,x,Y+.428,z,.926,.04,.949,0,.011);
   collision(x,z,.947,.925);
   // A low programme stand and two stacks of folded concert flyers.
   let col=f<0?0x8e231c:0x2c4245;
   for(let j=0;j<2;j++){
     const q=x+.147*j-.085;
     block(papier,0xd8ccb7,q,Y+.567,z-.071,.154,.239,.052,0,.0023);
     block(papier,col,q,Y+.565,z-.099,.152,.231,.003);
     block(papier,0x241a19,q,Y+.609,z-.101,.152,.117,.002);
     for(let i=0;i<7;i++){
       const w=i<2?.116:.092-.019*rand();
       block(papier,0xdbaa7c,q+.5*w-.056,Y+.566-i*.011,z-.103,w,i===0?.006:.002,.001)
     }
     block(papier,0xe7dbcc,q,Y+.641,z-.103,.11,.012,.001)
   }
   for(let s of [-1,1]){
     rod(brass,0x67482e,[x+s*.17,Y+.448,z-.118],[x+s*.17,Y+.622,z-.118],.0035);
     rod(brass,0x67482e,[x+s*.17,Y+.621,z-.118],[x+s*.17,Y+.458,z+.083],.0035)
   }
   rod(brass,0x745234,[x-.17,Y+.49,z-.117],[x+.17,Y+.49,z-.117],.0035)
 }
 // A reveal in the side return, wall plate and brushed switch screws.
 block(clay,0xbda593,39.165,Y+3.963,-55.814,.312,8.0,3.221,0,.004,5);
 collision(39.165,-55.814,.337,3.26);
 block(iron,0xb6aa90,39.151,Y+1.238,-57.439,.115,.169,.024,0,.003);
 block(iron,0x594a39,39.151,Y+1.24,-57.456,.019,.054,.018,0,.003);
 for(let side of [-1,1])rod(iron,0x85765d,[39.149,Y+1.24+side*.067,-57.451],[39.149,Y+1.24+side*.067,-57.454],.005);
 views.push({name:'剧场候场区',en:'Staller window lounge',eye:[35.447,Y+1.503,-58.498],aim:[36.664,Y+1.17,-54.794],fov:53});
 state=seed;
}
