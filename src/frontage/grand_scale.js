// Freehand overstrung scale. 88 notes in 8 single, 12 double and 68 triple courses.
// Copper bass strings ride a separate bridge above the treble. Pins, steel wire,
// treble duplex sections, hitch pins, agraffes and bridge caps are modelled in metres.
const wires=material('steel strings',{metalness:.829,roughness:.199});
const brassPin=material('tuning pins',{metalness:.74,roughness:.268});
const lyreGold=material('satin cast plate',{metalness:.647,roughness:.281});
const copper=0xcc7942,wire=0xd4d1ca;
const lerpP=(a,b,t)=>a+(b-a)*t;
function crown(i){
  const bass=i<20,t=bass?i/19:(i-20)/67;
  const a=bass?-.652+.256*t:-.318+.978*t;
  const b=bass?-.453+.38*t:lerpP(-.661,.568,t);
  const z=bass?-1.537+.248*t:-1.271+1.185*Math.pow(t,1.652)+.059*t;
  const y=bass?.954:.929;
  return [a,b,z,y];
}
const dampers=[],lifterFinish=material('damper heads',{roughness:.306,metalness:.104});
let totalWires=0;
for(let k=0;k<88;k++){
  const [x,xx,end,y]=crown(k);
  const m=k<8?1:k<20?2:3;
  const tone=k<20?copper:wire;
  const diam=(k<20?.001226-.000024*k:.000558-.0000012*k);
  const near=.36,anchor=.412;
  if(k!==19&&k!==87){
    const [u,v,z]=crown(k+1);
    line(wood,0x6f341f,xx,y-.016,end,v,y-.016,z,.018,.018,8);
    line(felt,0x8a1526,xx,y-.009,end-.034,v,y-.009,z-.034,.008,.008,6);
    line(lyreGold,0xcb8f33,xx,.897,end-.082,v,.897,z-.082,.016,.016,8);
  }
  for(let j=0;j<m;j++){
    totalWires++;
    const dx=(j-(m-1)*.5)*(k<20?.0059:.00341),s=x+dx,a=xx+dx;
    const h=anchor+.014*(k%2)+j*.029,tail=end-.071-.006*j;
    const pinX=s+.018*(h-near);
    line(brassPin,0x777578,pinX,.885,h,pinX,y+.022,h,.00379,.00351,8);
    line(brassPin,0xb5ae98,pinX,y+.019,h,pinX,y+.03,h,.00385,.0037,4);
    for(let i=0;i<3;i++)line(wires,tone,pinX,y-.0035+.0013*i,h,pinX,y-.00226+.0013*i,h,.00477,.0049,9);
    line(wires,wire,pinX,y-.002,h,s,y,near,.000591,.000534,5);
    line(wires,tone,s,y,near,a,y,end,diam,diam*.972,5);
    line(wires,wire,a,y,end,a-.003,.914,tail,.000511,.000536,5);
    line(brassPin,0xbdb7a8,a-.003,.891,tail,a-.003,.925,tail,.00258,.00258,6);
    line(brassPin,0x594844,a+.0009,y-.023,end-.004,a+.0009,y+.006,end,.00119,.00133,5);
  }
  B(lyreGold,0xeeae58,x,y-.003,.362,.0126,.014,.013,.0027);
  if(k<66){
    let z=.216+.03*k/66,v=(near-z)/(near-end),a=x+(xx-x)*v;
    // Each damper head follows an oblique course. The two individual
    // felt shoes with a wine-coloured backing sit just above the strings.
    const f=new Fabric(T,root),m=lifterFinish;
    const w=k<20?.01196:.01239;
    const d=k<20?.082-.00023*k:.075-.000174*(k-21);
    const col=k%6===0?0x211d1d:k%4===0?0x201c1b:0x19181a;
    f.block(m,col,0,.01286,0,w,.01138,d,0,.00115);
    f.block(m,0x4b2527,0,.006752,0,w*.91,.00165,d*.948,0,.00032);
    for(let side of [-1,1]){
      let l=k<8?.329:k<20?.276:.244;
      let mark=(side<0?.24:.228)*d*side;
      f.block(m,k<20?0x865544:0x91504b,0,.00534,mark,w*.889,.00179,d*l,0,.00049);
      f.block(m,k<20?0xddcbb8:0xcbad96,0,.00248,mark,w*.853,.00481,d*.977*l,0,.00056);
    }
    let p=.00523;
    f.rod(m,0x827671,[p,-.034,-.004],[p,.0082,-.004],.00073,.00075,9);
    f.rod(m,0xdabb8a,[p,.0065,-.004],[p,.0077,-.004],.00116,.00116,9);
    if(k%12===3)f.block(m,0xbf9a62,.0009,.018614,-.016,.00122,.000217,.00427,0,.000069);
    const [obj]=f.flush();
    obj.position.set(...pos(a,y,z));
    obj.rotation.order='YXZ';obj.rotation.y=-angle+atan2(xx-x,end-near)-PI;
    obj.name='Staller • damper '+String(k+21).padStart(3,'0');
    obj.userData={midi:k+21,skipContact:true,lift:.0052};
    dampers[k+21]={obj,zero:obj.position.y,previous:0};
  }
}
if(totalWires!==236)throw Error('Piano string count');
for(let [x,u,z] of [[-.701,-.594,-1.487],[-.365,-.54,-1.048],[.024,-.283,-1.107],[.395,.192,-.754],[.699,.647,-.27]]){
  line(lyreGold,gold,x,.993,.509,u,.993,z,.018,.016,12);
  line(lyreGold,0xf6c579,x,1.009,.505,u,1.006,z,.0039,.0031,7);
  for(const v of [0,.192,.521,.953]){
    let a=lerpP(x,u,v),b=lerpP(.501,z,v);
    line(brassPin,0xa67331,a,.985,b,a,1.012,b,.008,.007,10);
    line(brassPin,0xeac484,a,1.012,b,a,1.017,b,.005,.005,6)
  }
}
B(lyreGold,0xc88b3b,0,.909,.544,1.413,.041,.059,.008);
B(felt,0x791724,0,.929,.529,1.342,.007,.022);
for(let x of [-.682,-.36,-.04,.26,.666]){
  line(lyreGold,0xc78a38,x,.888,.498,x,.989,.498,.017,.016,9)
}
for(let j=0;j<3;j++){
  let z=-1.218+.738*j;
  B(lyreGold,0xe3ae64,-.756,.976,z,.036,.011,.154,.003);
  line(brassPin,0xeab970,-.769,.985,z-.074,-.769,.985,z+.074,.008,.008,10)
}
