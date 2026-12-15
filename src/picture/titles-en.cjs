/* Render small transparent literature and scale bars only. No images of the
 * campus are used by this program. All motion is timed by picture/lettering.py.
 * Call with NODE_PATH for the same Playwright install as capture.cjs.
 */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const editions=[
 ['opening',46,119,'hero','COURTS OF LIGHT','STONY BROOK UNIVERSITY','West Campus   /   A 3D Reconstruction'],
 ['points',145,228,'measure','2 million LiDAR points','01     NEW YORK  /  LiDAR','2024 aerial survey'],
 ['masses',251,341,'measure','From footprints to buildings','02     BUILDING HEIGHTS','164 groups of building outlines'],
 ['slope',356,468,'earth','The lawn by the library','03     STALLER STEPS','Local fit using 11,340 ground points'],
 ['meadow',483,549,'node','Growing grass by the blade','04     GEOMETRY NODES'],
 ['shell',602,657,'node','Building the façade','05     MELVILLE LIBRARY'],
 ['material',661,725,'node','Brickwork in side light','06     MATERIALS'],
 ['stage',960,1002,'node','Theater in clay','07     STALLER CENTER'],
 ['render',1005,1079,'node','Path tracing','08     BLENDER  /  CYCLES','Render shown at increased speed'],
 ['feathers',1564,1606,'node','Feathers and posture','09     MALLARD'],
 ['ripples',1609,1672,'node','Tracing the wake','10     WATER  /  MOTION'],
 ['end',2007,2081,'close','COURTS OF LIGHT','STONY BROOK UNIVERSITY','A project by Qianyi Liu'],
 ['titles',2083,2158,'credit','GIS   ·   LiDAR   ·   Blender   ·   WebGL','INDEPENDENT 3D RECONSTRUCTION','AI-assisted development and score'],
];
function draw({cue,vertical}){
 const [id,start,end,style,ch,us,aux]=cue;
 const unused='"Noto Serif SC","Microsoft YaHei",serif',unused2='"Noto Sans SC","Microsoft YaHei",sans-serif';
 const serif='"Baskerville Old Face","Bodoni MT","Georgia",serif';
 const body=serif,mono='"Consolas",monospace',chinese='"Segoe UI",sans-serif',sans='"Segoe UI",sans-serif';
 const lead=vertical&&style==='hero';
 const white=lead?'#172532':'#fff9eb',ivory=lead?'#192738':'#f3ede3',
       warm=lead?'#92542a':'#ffd5a5',cold='#a9ebf1',faint='#dfe3e6';
 const [fullw,fullh]=vertical?[1080,1920]:[3840,2160];
 const hero=style==='hero'||style==='close',mid=style==='measure',stat=style==='earth',bottom=style==='credit';
 const w=vertical?1080:hero?2464:bottom?2016:1864,
      h=vertical?hero?482:bottom?360:stat?385:272:hero?714:bottom?529:stat?525:399;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const g=cv.getContext('2d',{alpha:true}),records=[];
 g.fontKerning='normal';g.textAlign='left';g.textBaseline='middle';
 g.shadowColor=lead?'rgba(255,247,230,.41)':'rgba(4,12,17,.82)';g.shadowBlur=vertical?8:14;g.shadowOffsetY=vertical?1.8:2.7;
 const font=(size,f,weight='400')=>weight+' '+size+'px '+f;
 const use=(text,x,y,size,f,color,spacing=0,weight='400',anchor='left')=>{
    g.font=font(size,f,weight);g.fillStyle=color;
    g.letterSpacing=spacing+'px';g.textAlign=anchor;
    const dx=g.measureText(text),l=x-dx.actualBoundingBoxLeft,r=x+dx.actualBoundingBoxRight,
       top=y-dx.actualBoundingBoxAscent,bottom=y+dx.actualBoundingBoxDescent;
    if((l<10||r>w-10)&&size>25)return use(text,x,y,Math.floor(size*.95),f,color,spacing*.97,weight,anchor);
    if(l<6||r>w-6||top<6||bottom>h-6)throw Error('Letter crop '+[vertical,id,text,l,r,top,bottom,w,h]);
    g.fillText(text,x,y);records.push([text,size,l,r,top,bottom]);
    return dx.width;
 };
 const line=(a,b,x,y,thick=3,color=warm)=>{
    g.save();g.strokeStyle=color;g.lineWidth=thick;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();g.restore()
 };
 const centre=(t,y,s,face,c,sw=0,wt='400')=>use(t,w/2+sw*.5,y,s,face,c,sw,wt,'center');
 const num=n=>Math.round(n*(vertical?.634:1));
 // A tiny cross-section signature. The rhythm is that of the actual
 // Staller grass steps and two paved landings, not a university seal.
 function section(x,y,r){
   g.lineJoin='round';
   for(let j=0;j<3;j++){
     const l=x+(j-1.5)*r,top=y+r*.33*(1-j);
     line(l,top,l+r,top,r*.083,j===2?ivory:warm);
     if(j!==2)line(l+r,top,l+r,top-r*.33,r*.076,ivory)
   }
 }
 let x0=vertical?0:204,y0=0,dim=0.,rise=0;
 if(hero){
    x0=(fullw-w)/2;
    y0=vertical?(style==='hero'?139:639):(style==='hero'?1036:779);
    section(w/2,num(82),num(39));
    centre(us,num(164),num(49),sans,white,num(8));
    centre(ch,num(367),vertical?86:207,body,white,vertical?4:9);
    centre(aux,num(568),num(58),chinese,ivory,num(3),'400');
    dim=lead?-.413:vertical?.337:.377;rise=num(23)
 }else if(bottom){
    x0=(fullw-w)/2;y0=vertical?862:912;
    centre(us,num(58),num(42),sans,warm,num(5));
    centre(ch,num(177),num(74),body,white,num(2));
    centre(aux,num(303),num(56),chinese,ivory,num(2),'400');
    centre('NYS GIS     /     © OpenStreetMap contributors',num(418),num(48),sans,ivory,num(1));
    dim=.351;rise=num(16)
 }else{
    const l=vertical?78:48,sy=num(67);
    y0=vertical?(stat?1128:1238):(stat?1428:1535);
    if(mid)y0=vertical?1235:1490;
    if(style==='node')y0=vertical?1267:1511;
    // Preserve the editor and its status bar. Only a gentle depth gradient
    // across the image separates the fine engraved lines from the plate.
    line(l,sy,l+num(104),sy,num(4),warm);
    use(us,l+num(146),sy,num(43),mono,warm,num(3),'400');
    if(stat){
      use(ch,l,num(175),num(91),body,white,num(2));
      use(aux,l,num(270),num(52),chinese,ivory,num(2),'400');
      const start=l+use('Median absolute error',l,num(392),num(47),chinese,faint,num(1))+num(48);
      const width=use('1.28 m',start,num(392),num(75),serif,warm);
      let p=start+width+num(42);
      const step=num(103),d=num(15);
      line(p,num(392),p+step,num(392),num(3),ivory);
      line(p+step,num(392),p+step-d,num(392)-d*.728,num(3),ivory);
      line(p+step,num(392),p+step-d,num(392)+d*.728,num(3),ivory);
      use('0.04 m',p+step+num(40),num(392),num(75),serif,cold)
    }else{
      use(ch,l,num(189),num(mid?103:96),body,white,num(2));
      if(aux)use(aux,l,num(304),num(56),chinese,ivory,num(2),'400')
    }
    dim=mid?.321:stat?.369:.426;rise=num(18)
 }
 return {id,start,end,style,x:x0,y:y0,w,h,fullw,fullh,dim,rise,records,data:cv.toDataURL('image/png').split(',')[1]}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-extensions']});
 try{
  const p=await b.newPage({viewport:{width:896,height:504}});
  const fontList=await p.evaluate(async()=>{
     const fam=['Baskerville Old Face','Consolas'];
     await document.fonts.ready;
     let data=[];
     for(let name of fam){
        let ff=new FontFace('OnPage'+data.length,'local("'+name+'")');
        try{await ff.load();data.push([name,ff.status])}catch{data.push([name,'fallback'])}
     }
     return data;
  });
  console.log('Families',fontList);
  if(fontList.some(k=>k[1]!=='loaded'))throw Error('Check required typefaces');
  for(let vertical of [false,true]){
   const root=path.join('picture','titles-en',vertical?'portrait':'landscape');
   fs.mkdirSync(root,{recursive:true});
   const cues=[];
   for(let cue of editions){
    const {data,...rec}=await p.evaluate(draw,{cue,vertical});
    fs.writeFileSync(path.join(root,rec.id+'.png'),Buffer.from(data,'base64'));
    cues.push(rec)
   }
   fs.writeFileSync(path.join(root,'timing.json'),JSON.stringify({fontList,cues},null,1));
   console.log(root,cues.length)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
