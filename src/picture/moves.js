/*
 * Camera moves in metres, positive Z points south. The centre of the 16:9
 * gate and the centre of the 9:16 gate are independently framed.
 */
function pictureMoves(tall,files){
 const sat=q=>Math.min(1,Math.max(0,q)),smooth=t=>sat(t)**2*(3.-2.*sat(t));
 const kf=(a,b,t)=>a.map((n,i)=>mix(n,b[i],t));
 const shots={};
 function track(name,frames,p,q,a,b,fov,sun,map,opts={}){
    shots[name]={frames,at:j=>{
       const t=j/(frames-1),u=mix(t,smooth(t),opts.dolly??.26),
             visit=tall&&opts.vertical?opts.vertical:{};
       const lens=tall?fov[1]:fov[0],L=Array.isArray(lens)?mix(...lens,u):lens;
       const lightVal=Array.isArray(sun)?mix(...sun,smooth(t)):sun;
       const eye=kf(visit.p||p,visit.q||q,u),at=kf(visit.a||a,visit.b||b,u);
       const out={mode:'campus',eye,at,sun:lightVal,map,fov:L,
          time:(opts.cue||0)+j*(opts.rate||1)/24,stop:opts.stop||4.67,samples:opts.samples||8,
          gain:Array.isArray(opts.gain)?mix(...opts.gain,smooth(t)):opts.gain};
       for(let prop of ['subject','near','solar','skyDir','shutter','vignette','noise','radius','haze','hazeTint','bounce','ao','sunScale','bank'])
           if(opts[prop]!==undefined)out[prop]=opts[prop];
       if(typeof opts.focus==='function')out.subject=opts.focus(t,eye,at);
       if(opts.adjust)opts.adjust(out,u,t);
       return out;
    }};
 }
 const yard=[84,-21,279],core=[94,-8,173],tower=[277,-92,116];
 track('aperture',78,[216,96,201],[193.818,89.945,181.53],[53.429,2.661,-27.205],[58.113,2.305,-28.813],
      [38.033,56.765],1.034,yard,{gain:.032,haze:.000987,bounce:.921,cue:8.32,stop:3.21});
 track('north',72,[-155,120,-135],[-130.384,114.413,-161.78],[-22.007,57.874,-53.24],[-25.163,59.386,-64.251],
      [34.63,52.998],.691,[0,-28,279],{haze:.00102,gain:-.061,cue:4.12});
 track('roll',90,[163.42,52,85.209],[184.561,46.42,56.773],[98.571,4.525,-43.106],[94.242,4.07,-46.953],
      [43.93,57.487],.478,core,{haze:.00117,gain:-.073,cue:10.51,stop:4.52});
 track('spire',60,[320.03,27.153,-44.269],[294.114,23.312,-43.07],[277.559,19.24,-94.72],[276.615,17.624,-94.358],
      [43.64,57.713],.358,tower,{cue:7.319,gain:.036,haze:.001134});
 track('arch',60,[279.731,.316,-29.737],[276.952,-1.507,-32.014],[277.716,1.475,-70.12],[277.51,.546,-77.56],
      [33.672,54.312],.403,tower,{cue:12.5,stop:3.702,gain:.038,skyDir:[.491,.481,.73],near:.161});
 track('bridge',52,[135.192,4.4,16.031],[141.733,3.053,21.444],[118.406,1.374,42.772],[118.881,1.891,41.673],
      [29.46,43.71],.694,[123,40,76],{cue:2,stop:3.94,shutter:106,samples:18,gain:.042,skyDir:[.469,.377,.89]});
 track('heart',60,[124.511,1.438,43.461],[124.296,1.497,45.14],[118.13,1.157,42.32],[117.789,1.636,41.654],
      [31.061,45.37],.79,[118,41,53],{cue:4.291,stop:3.881,shutter:76,samples:28,skyDir:[.358,.291,.819]});
 // Two low water passes, based on the approved Cycles contact sheets.
 track('spray',42,[114.58,.812,40.2],[115.12,.456,39.933],[117.987,.516,41.963],[117.963,.584,41.917],
     [35.583,47.929],.869,[118,41,32],{cue:4.04,stop:2.71,shutter:82,gain:.072,skyDir:[.358,.291,.819],near:.068,samples:5});
 track('falls',60,[170.677,-1.38,2.4986],[171.377,-1.509,2.632],[170.171,-1.617,4.079],[170.189,-1.61,4.02],
     [33.97,47.911],.829,[170,4,34],{cue:5.277,stop:2.312,shutter:92,gain:.045,near:.054,samples:5});
 track('hall',60,[129.33,1.69,-6.95],[119.118,1.62,-4.476],[74.53,4.485,-38.467],[70.249,4.968,-35.917],
      [32.488,46.87],.613,[62,-27,108],{cue:3.34,skyDir:[.5,.391,.747],sunScale:1.079});
 track('meadow',60,[113.028,8.66,-45.832],[109.853,7.683,-47.121],[125.03,-.583,-80.619],[123.585,-.875,-82.513],
      [39.42,52.37],.681,[98,-68,87],{cue:1.19,skyDir:[.7,.374,.611],gain:.046});
 track('south',60,[127,-2.59,-84],[124.112,-2.161,-79.951],[112,-.86,-27],[109.841,-.667,-29.773],
      [38.93,51.44],.719,[112,-54,107],{cue:3.375,skyDir:[.71,.483,.657],gain:.05});
 track('athletic',60,[-47.405,85.746,-250.237],[-127.158,58.913,-268.793],[-102.351,-8.071,-407.554],[-110.81,-8.553,-411.004],
      [33.6,57.36],.703,[-107,-405,193],{cue:7.034,gain:.058,bounce:.91,haze:.00138});
 track('stoops',60,[114.624,14.33,-12.48],[119.3,13.729,-26.18],[124.7,2.62,-82.53],[120.721,1.708,-78.44],
      [32.09,48.82],.854,[112,-61,123],{cue:.341,gain:.01,skyDir:[.45,.341,.783]});
 track('orbit',120,[154.349,74.02,140.94],[73.36,51.42,122.612],[66.024,4.118,-26.586],[48.01,6.781,-46.971],
      [42.189,58.821],[.112,1.823],yard,{cue:20.23,gain:[-.09,.107],haze:.000992,shutter:186,samples:10});
 track('iris',60,[290.339,7.235,-19.361],[269.682,3.449,-22.31],[277,8.575,-94.754],[277,7.91,-92.732],
      [42.31,56.021],[1.748,1.836],tower,{cue:11.775,gain:.09});
 track('dawn',120,[198.331,97.71,151.862],[290.582,163.549,237.196],[63.416,4.12,-34.588],[51.72,2.115,-48.338],
      [39.712,55.921],[1.467,1.891],[54,-18,470],{cue:29.819,gain:.013,haze:.000936});
 // The last metres of the approach look under Melville's sign, through
 // the open entrance and into the interior seen in the next shot.
 function local(x,z,r){
   const u=Math.cos(r),v=Math.sin(r);return ([i,j,k])=>[x+u*i-v*k,j,z+v*i+u*k]
 }
 const library=local(93,-46,.157),admins=local(224,34.3,.157),students=local(-30,51,.159);
 function inside(name,n,origin,a,b,c,d,angles,light,bounds,opt){
   track(name,n,...[a,b,c,d].map(origin),angles,light,bounds,opt)
 }
 inside('threshold',48,library,[-13.836,1.881,5.91],[-20.676,1.674,4.636],
   [-25.493,3.228,4.577],[-29.913,1.966,4.63],[31.811,48.143],.614,[67,-46,59],
    {cue:2.717,gain:.192,near:.075,stop:5.641,samples:14,shutter:157,skyDir:[.898,.296,.349],vertical:{p:library([-11.086,1.842,5.132]),q:library([-21.748,1.762,4.606]),b:library([-31.486,1.883,4.609])}});
 inside('doors',48,library,[-18.113,2.046,4.95],[-25.364,1.799,4.642],
   [-24.642,3.195,4.527],[-36.163,1.934,4.553],[46.621,59.383],.641,[67,-46,48],
    {cue:2.717,gain:.106,near:.065,stop:4.307,samples:12,shutter:152});
 inside('offices',60,admins,[-17.913,1.547,4.415],[-17.896,1.074,5.481],
   [-13.823,2.196,8.094],[-13.082,2.367,8.692],[44.626,58.473],.469,[218,39,61],
    {cue:2.717,gain:.02,near:.088,stop:3.73,samples:12,vertical:{p:admins([-18.734,1.41,4.196]),q:admins([-18.398,1.552,5.376]),a:admins([-15.18,2.167,8.138]),b:admins([-15.59,2.246,8.019])}});
 inside('admissions',60,admins,[27.614,-1.735,-31.379],[26.595,-1.161,-29.82],
   [22.817,-1.943,-21.643],[22.594,-1.856,-21.333],[43.671,58.811],.557,[247,19,63],
    {cue:9.52,gain:.075,near:.086,stop:4.031,samples:10});
 inside('lobbyY',60,students,[-70.99,1.228,23.654],[-70.849,1.663,21.705],
   [-58.156,1.832,4.105],[-59.15,1.871,3.618],[47.267,64.482],.43,[-91,52,68],
    {cue:4.851,gain:.067,near:.072,stop:4.041,samples:10});
 inside('tables',60,students,[-14.09,2.13,-4.09],[-11.161,1.5,-5.571],
   [1.,2.54,-9.66],[.983,2.106,-9.741],[44.273,58.47],.747,[-37,54,58],
    {cue:1.757,gain:.067,near:.085,stop:4.041,samples:10});
 inside('counter',60,students,[-32.163,2.12,5.621],[-32.881,1.91,4.421],
   [-42.44,2.29,-1.41],[-42.137,2.352,-2.031],[44.32,57.617],.612,[-81,50,57],
    {cue:6.872,gain:.087,near:.077,stop:3.87,samples:10});
 function rider(n){
    return function(o,t){
      const q=D.flock.entries[n].poseAt(o.time),a=q.yaw,x=cos(a),z=sin(a);
      const pt=([u,h,v])=>[q.x+u*x+v*z,q.y+h,q.z-u*z+v*x];
      o.eye=pt(o.eye);o.at=pt(o.at);
    }
 }
 track('skimming',60,[-4.16,.616,2.438],[-7.246,2.946,4.371],[0,.086,-.512],[.456,.046,-.737],
      [23.81,37.619],.542,[-76,339,48],{cue:13.584,stop:3.841,near:.052,gain:.111,samples:14,vertical:{a:[0.,.119,-.438],b:[.059,.066,-.482]},adjust:rider(0)});
 track('wakeWide',60,[3.951,2.442,2.156],[4.773,5.301,1.68],[0.,.095,-.506],[.047,.076,-.861],
      [29.21,38.535],.467,[-75,342,53],{cue:19.661,stop:4.182,near:.108,gain:.035,samples:14,adjust:rider(0)});
 track('northwind',60,[3.884,.687,1.841],[4.476,.529,-.002],[.061,.196,.132],[.025,.175,.041],
      [22.411,33.133],.64,[-73,344,52],{cue:14.365,stop:4.767,near:.092,gain:.03,samples:14,adjust:rider(4)});
 track('southquad',60,[-132.247,65.281,461.318],[-111.726,53.324,429.667],
      [-66.125,-2.34,332.225],[-65.324,-3.831,321.461],[36.128,52.617],.755,[-74,311,265],
      {cue:2.372,stop:4.62,gain:.041,haze:.001051,samples:9});
 track('southwalk',60,[115.821,72.547,221.061],[91.234,63.018,191.706],
      [47.522,6.824,77.433],[32.735,7.792,58.742],[36.65,47.2],1.29,[43,99,211],
      {cue:2.421,stop:3.61,gain:.007,haze:.000792,samples:9});
 let lab;
 const sbu=[58.113,2.305,-28.813];
 function aerial(j){
    // Match the last plate of the sunlit orbit exactly. The next shot
    // changes medium but keeps the optical centre and direction.
    const a=j/119,b=.406*a+.594*smooth(a),t=smooth(a);
    const at=kf(sbu,[28.21,1.9,-74.3],b),basis=[135.705,87.64,210.343];
    const d=mix(hypot(...basis),tall?746.:691.8,b);
    const elevation=mix(Math.atan2(basis[1],hypot(basis[0],basis[2])),1.4789,t);
    const az=mix(Math.atan2(basis[0],basis[2]),-.1934,b);
    const eye=kf(at,[sin(az)*cos(elevation),sin(elevation),cos(az)*cos(elevation)].map((v,i)=>at[i]+v*d),1.);
    return {eye,at,fov:mix(tall?56.765:38.033,tall?55.41:43.087,t),sun:.436,map:yard,time:j/24,
       scene:'technical',mode:'traces',opacity:mix(.67,.9,t),sweep:mix(.329,1.139,b),mapLight:smooth((a-.743)*3.892),
       decks:0,scanY:.116*(1.-b),noise:.0065,gain:.041,vignette:.218,shutter:152,radius:0,samples:j<27?12:6,
       heliograph:j<27?mix(-.243,1.392,smooth((j+4.)/32.)):undefined};
 }
 shots.returns={frames:120,at:aerial};
 function atlas(j){
    const o=aerial(119),k=j/119,t=.28*k+.72*smooth(k);
    const d=hypot(...o.eye.map((v,i)=>v-o.at[i]));
    const a=mix(-.1934,.776,t),e=mix(1.4789,.6497,smooth(k)),R=mix(d,tall?195.89:176.761,t);
    const p=kf(o.at,[90.56,3.691,-54.14],t);
    o.at=p;o.eye=[p[0]+R*sin(a)*cos(e),p[1]+R*sin(e),p[2]+R*cos(a)*cos(e)];
    o.mapLight=1;o.opacity=.9*(1.-smooth(k*4.));
    o.fov=mix(o.fov,tall?53.146:36.781,t);
    o.rule=smooth((k-.664)/.31);o.mode='datum';o.decks=smooth((k-.112)/.782);o.samples=7;
    return o
 }
 shots.survey={frames:120,at:atlas};
 shots.relief={frames:60,at:j=>{
    const t=j/59,u=.46*t+.54*smooth(t);
    const pos=tall?[[54.91,21.7,3.36],[52.9,9.424,-28.1],[0,-1.97,.71],[0,-2.369,-26.21]]:
       [[67.818,23.44,7.421],[63.72,8.613,-16.21],[0,-2.41,-8.659],[0,-2.551,-10.773]];
    return {eye:kf(pos[0],pos[1],u),at:kf(pos[2],pos[3],u),
       fov:tall?55.27:37.452,mode:'section',scene:'technical',time:15.+j/24,map:yard,sun:.45,
       mapLight:0,sweep:0,decks:0,opacity:0,gainProfile:1.,profile:mix(-.13,1.16,smooth((t-.061)*1.179)),radius:0,shutter:154,
       samples:8,gain:.096,vignette:.428};
 }};
 function init(){if(files.las)lab=surveyUnit(tall,files);}
 function activate(q,last){
   if(q.scene==='technical'){lab.activate(q);return}
   if(q.mode==='campus'&&last===q.mode)return;
   if(lab)lab.reset();
   scene.background=null;
   land.visible=sky.visible=blocks.visible=civic.visible=flora.visible=detail.visible=street.visible=true;
   build.visible=false;
 }
 return {init,activate,inventory:()=>Object.fromEntries(Object.entries(shots).map(([k,v])=>[k,v.frames])),
       move:(a,f)=>shots[a].at(f)}
}
