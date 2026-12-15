
  // Dubin Family Indoor Training Center. A robust fit to the top returns
  // yields two planar flanks tangent to a shallow quadratic barrel. The
  // membrane projects well outside the dark lower walls.
  const hall=frame(31.504,-242.778,.23328022);
  const canopyFit=u=>{
     const t=abs(u),k=9.85514;
     return 26.7372-.455732*(t*t-max(0,t-k)**2)/(2*k)
  };
  {
    const {B,R,P,panel}=hall;
    const edge=32.674,wall=27.557,end=48.082;
    const skin=[-edge,-wall,-19.45,-13.78,-10.24,-9,-7.5,-6,-4.5,-3,-1.5,0,1.5,3,4.5,6,7.5,9,10.24,13.78,19.45,wall,edge];
    const hallColor=0x373f49,lettering=legend('STONY BROOK',608,94,null,'#832838',6);
    const annexName=legend('DUBIN FAMILY INDOOR TRAINING CENTER',762,62,'#273441','#eaece8',4);
    const offWhite=0xeaece7;
    const tarp=picture('Tensioned membrane',512,256,(c,w,h)=>{
       c.fillStyle='#f2f2ef';c.fillRect(0,0,w,h);
       c.globalAlpha=.185;c.drawImage(aggregate.image,0,0,w,h);c.globalAlpha=1;
       const grad=c.createLinearGradient(0,0,0,h);
       grad.addColorStop(0,'rgba(67,83,94,.26)');grad.addColorStop(.035,'rgba(78,82,85,.061)');
       grad.addColorStop(.29,'rgba(104,108,111,.012)');grad.addColorStop(.68,'rgba(253,252,252,.018)');
       grad.addColorStop(.989,'rgba(120,126,129,.178)');grad.addColorStop(1,'rgba(252,252,252,.097)');
       c.fillStyle=grad;c.fillRect(0,0,w,h);c.fillStyle='#f7f8f6';c.fillRect(0,0,w,1.159)
    },true);
    const fabric=material('Fabric membrane',{map:tarp,roughness:.79});
    for(let j=0;j<18;j++){
       const l=-end+j*2*end/18,r=l+2*end/18,m=.94+.047*random();
       for(let k=0;k<skin.length-1;k++){
          const a=skin[k],b=skin[k+1],y=canopyFit(a),Y=canopyFit(b);
          quad(fabric,0xffffff,P(a,y,r),P(b,Y,r),P(b,Y,l),P(a,y,l),[a/9.44,0,b/9.44,1],m);
          if(abs(a)>=wall&&abs(b)>=wall){
             quad(steel,offWhite,P(a,y-.096,l),P(b,Y-.096,l),P(b,Y-.096,r),P(a,y-.096,r),null,.53)
          }
       }
    }
    for(let s of signs){
       const x=s*wall,z=s*end,H=canopyFit(wall),e=canopyFit(edge);
       for(let k=1;k<skin.length-2;k++){
          const a=skin[k],b=skin[k+1],y=canopyFit(a),Y=canopyFit(b);
          const q=[P(a,12.089,z),P(b,12.089,z),P(b,Y,z),P(a,y,z)];
          quad(fabric,offWhite,...(s>0?q:q.reverse()),[a/7.22,0,b/7.22,1],.979);
          R(a,y,z,b,Y,z,.107,white,steel,5)
       }
       B(0,8.913,z-s*.109,2*wall,6.373,.207,hallColor,steel);
       B(0,12.083,z,2*wall,.142,.223,0x777f88,steel);
       B(0,7.532,z,2*wall,.65,.348,0x8e918e,stone);
       B(x-s*.064,(H+12.062)*.5,0,.146,H-12.06,end*2,0xdee0dc,steel);
       B(x-s*.077,8.891,0,.167,6.42,end*2,hallColor,steel);
       B(x,7.52,0,.331,.617,end*2,0x848889,stone);
       B(x,12.077,0,.216,.16,end*2,0x7a828b,steel);
       R(s*edge,e,-end,s*edge,e,end,.161,white,steel,6);
       for(let i=0;i<=18;i++){
          const v=-end+i*end/9;
          R(x,H-.277,v,s*edge,e-.092,v,.146,0xc4c8c8,steel);
          R(x,H-2.466,v,s*(edge-.167),e-.136,v,.133,0x969d9d,steel);
          B(x+s*.059,9.773,v,.163,4.515,.083,0x68737a,steel,TOP|SIDES|BACK)
       }
       for(let x of [-22.569,-18.927,18.927,22.569]){
          B(x,8.787,z+s*.071,1.158,2.779,.261,ink,steel);
          B(x,8.823,z+s*.224,1.078,2.654,.061,0x707881,steel);
          B(x,9.462,z+s*.269,.827,.805,.046,0x233744,darkGlass);
          B(x,8.663,z+s*.321,.971,.089,.083,silver,steel);
          B(x,10.38,z+s*.352,1.549,.082,.94,0x929a9e,steel)
       }
       panel(lettering,0,22.826,z+s*.048,11.08,2.11,s);
       // Counter-flashing and gutter fasteners span the two end walls.
       for(let x=-24;x<=24;x+=3){
          const h=canopyFit(x)-12.043;
          B(x,12.042+h*.5,z+s*.019,.027,h,.048,0xbfc7c8,steel,FRONT|BACK)
       }
    }
    // One-storey east service wing, separate flat roof and low covered entry.
    B(33.654,9.424,0,12.297,4.869,41.332,0x505b63,steel);
    B(33.665,11.755,0,12.69,.274,41.713,0xdedfdc,steel);
    B(39.91,11.911,0,.171,.284,41.568,0xb5bcbc,steel);
    for(let s of signs){
       B(33.713,11.961,s*20.722,12.682,.188,.174,0xb2baba,steel);
    }
    for(let v of [-16.294,-9.061,10.036,16.568]){
       B(39.863,9.191,v,.113,3.106,4.987,0x223741,darkGlass);
       for(let i=0;i<=4;i++)B(39.947,9.13,v-2.428+i*1.213,.076,3.262,.081,smoke,steel)
    }
    B(40.07,9.101,.438,.592,3.273,8.736,0x242f38,darkGlass);
    B(40.121,10.969,.423,4.51,.223,11.556,0xd4dadc,steel);
    for(let v of [-4.279,5.043])B(41.949,9.214,v,.163,3.321,.152,silver,steel);
    for(let i=0;i<9;i++)B(40.426,9.066,-3.741+i*1.029,.101,3.442,.116,silver,steel);
    hall.child(42.4,.391,-quarter).panel(annexName,0,10.823,0,11.156,.442,1);
    for(let s of signs){
       const x=30.217,z=s*31.28;
       B(x,8.671,z,3.347,2.538,6.821,0xb2bab8,steel);
       B(x,9.99,z,3.438,.12,6.96,0xd3d9d6,steel);
       B(x+1.716,8.591,z,.109,1.716,6.063,0x6d7476,steel);
       for(let k=0;k<8;k++)B(x+1.79,7.812+k*.22,z,.089,.034,6.062,0xbec3c2,steel);
       for(let d of signs)R(x,10.039,z+d*1.615,x,10.122,z+d*1.615,2.367,smoke,steel,12,2.239,true)
    }
    const coords=([x,z])=>{const p=P(x,0,z);return [p.x,p.z]};
    drape(rect2(27.554,-43.97,33.891,43.96).map(coords),0xb8b6af,.048,6,walk);
    drape(rect2(39.578,-21.495,44.088,21.11).map(coords),0xd4d4ca,.044,6,walk);
  }
