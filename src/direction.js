// The walk through campus, rendered from the measured scene at each timecode.
const titleCN='STSong',roman='Baskerville Old Face',ui='Microsoft YaHei',white='#fff9ea',gold='#efc688';
function exposureFrame(t){
 const x=t%5,u=x/5,y=D.siteSurvey.pond;
 let mode=5,shadow=180,center=[118,39],sun=.85,aperture=1.6,focus,eye,at,lens;
 function take(a,b,e,f,c,d,v,l,s,target,ap=1.6,fd=0){
 let k=sat((t-a)/(b-a));k=k*.71+.29*smooth(k);
 eye=lerp3(e,f,k);at=lerp3(c,d,k);lens=v;sun=l;shadow=s;center=target;aperture=ap;focus=fd||hypot(...eye.map((q,i)=>q-at[i]))
 }
 if(t<2.5){
 take(0,2.5,[124.4,1.16,35.6],[123,1.55,34.5],[118.3,1.22,40.2],[118.1,1.59,40.3],23,1.18,68,[118,40],17,7.8);
 }else if(t<5)take(2.5,5,[215,104,171],[185,94,167],[63,3,-25],[69,4,-28],42,.9,310,[51,-30],.55)
 else if(t<25){
 let z=sat((t-5)/20),k=smooth(sat(z/.65)),n=sat((t-10)/15);
 let phi=1.48*smooth(n)-.91,theta=mix(1.491,.48,k),dist=265+721*Math.pow(1-z,3)+37*(1-z);
 at=[36+13*cos(z*pi),6*k,-33];eye=[at[0]-dist*sin(phi)*cos(theta),dist*sin(theta),at[2]+dist*cos(phi)*cos(theta)];
 lens=44-z*6;shadow=432;center=[30,-20];sun=.49;mode=t<10?1:t<15?2:t<20?3:4;focus=dist;aperture=mode<3?0:.45;
 }else if(t<27.5)take(25,27.5,[312,24,-50],[299,22,-48],[277,17,-94],[277,16.9,-93],38,.51,110,[277,-90],3)
 else if(t<30)take(27.5,30,[276,1.17,-20],[272,-1.55,-29],[274,.16,-76],[274,-.31,-76],31,.48,98,[274,-77],2.1)
 else if(t<32.5)take(30,32.5,[150,4.41,17.4],[140,2.81,24.51],[118,1.8,40],[118,2.3,40],32,.68,105,[128,30],2.9)
 else if(t<35)take(32.5,35,[96,5.51,-18],[102,4.4,-21],[126,5,-76],[124,5,-75],31,.72,154,[109,-50],1.6)
 else if(t<40){take(35,40,[161,74,139],[103,58,123],[70,3,-33],[56,3,-30],41,.14+1.55*smooth(u),270,[50,-44],.74)}
 else if(t<42.5)take(40,42.5,[279.3,6,-16],[272.1,4,-18],[277,8,-94],[277,8,-93],43,1.67,145,[275,-80],2.55)
 else if(t<45)take(42.5,45,[150,2,16],[146,2.25,19],[118,2.2,40],[118,2.1,40],38,1.76,133,[120,40],4.3)
 else if(t<50)take(45,50,[-44,109,-238],[-131,76,-248],[-108,-8,-408],[-110,-9,-414],33,.71,290,[-110,-418],.59)
 else if(t<52.5)take(50,52.5,[-85,y+1.92,353.1],[-83.6,y+1.55,351.5],[-71.5,y+1.16,341.7],[-71,y+1.11,342.5],33,.74,104,[-69,340],2.6)
 else if(t<55)take(52.5,55,[131,2.62,44.5],[129,2.25,40.5],[118,2.1,40],[118,1.72,40],39,.85,108,[118,40],3.3)
 else take(55,60,[211,106,187],[312,169,251],[46,7,-27],[46,1,-43],43,.9,460,[54,-17],.42);
 if(portrait){lens*=t>=25&&t<30?1.42:1.38;if(t>=45&&t<50)lens=61;if(t>=27.5&&t<30){at[1]+=1.91;lens=49;}if(t<2.5)lens=41}
 if(lightState!==sun){scene.fog=normalFog;light(sun)}
 pose(eye,at,lens,shadow);shadows(...center,shadow);sky.position.copy(camera.position);
 lm.update(t,night);people?.update(t,night);air?.update(t,night);branches?.update(t);updateOptics?.(t);
 D.pond.material.map.offset.y=t*.017;post.uniforms.nf.value.set(camera.near,camera.far);
 post.uniforms.time.value=t;post.uniforms.dusk.value=night;post.uniforms.focus.value.set(focus,aperture*H/1080);
 function drawStage(which,progress){
 stage(which,progress);if(mode>=4)renderer.shadowMap.needsUpdate=true;
 renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(fx,camfx);
 ctx.drawImage(canvas3,0,0,W,H)
 }
 let blend=[10,15,20].find(v=>Math.abs(t-v)<.88);
 if(blend){
  let i=blend/5-1,step=smooth((t-blend+.88)/1.76),arrive=i+1;
  drawStage(i,1);
  if(blend===20){
   ctx.save();let top=W*(step*1.4-.18),bottom=top-.16*W;
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(top,0);ctx.lineTo(bottom,H);ctx.lineTo(0,H);ctx.closePath();ctx.clip();drawStage(4,0);ctx.restore();
   ctx.save();ctx.shadowColor='#fff2c3';ctx.shadowBlur=18;ctx.lineWidth=2*W/1920;ctx.strokeStyle='rgba(255,241,213,.84)';ctx.beginPath();ctx.moveTo(top,0);ctx.lineTo(bottom,H);ctx.stroke();ctx.restore()
  }else{
   ctx.globalAlpha=step;
   drawStage(arrive,sat((t-blend+.25)/5));ctx.globalAlpha=1
  }
 }else drawStage(mode,mode===3?u+.05:u);
 if(t>=5&&t<10){
 // Trace building footprints in the camera projection. All line work follows the source polygons.
 let k=(t-5)/5;ctx.save();ctx.globalAlpha=smooth(k*4)*(1.-smooth((k-.76)/.24));ctx.lineWidth=1.64*W/1920;
 for(let b of D.b){
  let d=hypot(b.x-37,b.z+22);if(d>500)continue;
  let amount=sat((k-.00088*d)*3.4);if(amount<=0)continue;
  ctx.strokeStyle=d<178?'#ffe2a9':'#9ed8dc';ctx.beginPath();
  for(let i=0;i<=Math.floor(amount*b.p.length);i++){
   let [x,z]=b.p[i%b.p.length],q=V(x,g(x,z)+.21,z).project(camera);
   ctx.lineTo((q.x*.5+.5)*W,(.5-q.y*.5)*H)
  }ctx.stroke()
 }
 ctx.restore()
 }
}
function titles(t){
 const c=ctx,v=portrait,scale=v?1:W/1920,width=W/scale,height=H/scale,bar=v?0:70;
 c.save();c.scale(scale,scale);
 function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function txt(str,x,y,size,font=ui,align='left',color=white,weight=400,space=0){
  c.textAlign=align;c.font=weight+' '+size+'px "'+font+'",serif';c.letterSpacing=space+'px';c.fillStyle=color;c.fillText(str,x,y);c.letterSpacing='0px'
 }
 function fade(a,b,d=.49){return smooth((t-a)/d)*smooth((b-t)/d)}
 let gr=c.createLinearGradient(0,height-bar,0,height*.59);gr.addColorStop(0,'rgba(4,12,18,.68)');gr.addColorStop(1,'rgba(4,12,18,0)');
 let left=v?77:131,bottom=height-(v?353:159);
 if(t<5){
 let f=fade(.52,4.92,.71);
 box(0,0,width,height,'rgba(5,12,17,'+(f*(t<2.5?.46:.30))+')');
 let y=height*(v?.47:.5),x=width/2;
 c.globalAlpha=f;
 c.shadowBlur=18;c.shadowColor='#0813157a';
 txt('C O U R T S    O F    L I G H T',x,y-93,26,roman,'center',white,400,2);
 txt('光 落 庭 间',x+4,y+48,v?113:124,titleCN,'center',white,500,6+7*smooth(t/5));
 c.shadowBlur=0;c.globalAlpha=f*smooth((t-1.13)/.58);
 txt('石溪大学主校区   /   三维重建',x,y+145,30,ui,'center',white,400,4)
 }else if(t<40){
 let entries=[
 [5.28,9.52,'01','Cartography','沿地图描出校园','建筑轮廓与道路  ·  OpenStreetMap'],
 [10.18,14.54,'02','Point cloud','让高度显现','从激光雷达回波中抽取 200 万个三维点'],
 [15.14,19.21,'03','Volume','从轮廓到体量','用屋顶与地面的高差估算楼高'],
 [20.7,24.58,'04','Facade','为楼群添上细节','按实景照片重建窗带、屋檐与立柱'],
 [25.15,29.66,'05','Structure','八角塔与红门廊','王嘉廉中心  ·  七层环带，五十六面金属板'],
 [30.13,32.46,'06','Motion','让水流动起来','水弧与飞沫  ·  学术广场'],
 [35.22,39.77,'07','Light','午后，直至薄暮','太阳的角度、光色与渐亮的窗灯']];
 for(let [a,b,n,eng,main,sub] of entries){
 if(t<a||t>b)continue;
 let alpha=fade(a,b,.47),y=bottom+(1-smooth((t-a)/.74))*15;
 c.globalAlpha=alpha;box(0,0,width,height,gr);
 c.shadowBlur=14;c.shadowColor='#0007';
 txt(n,x0(),y-85,31,roman,'left',gold,400,3);
 box(x0()+60,y-96,59*smooth((t-a)/.84),1.45,gold);
 txt(eng.toUpperCase(),x0()+142,y-86,22,roman,'left',white,400,4.1);
 txt(main,x0(),y-9,v?61:57,titleCN,'left',white,500,2);
 txt(sub,x0()+2,y+45,v?31:26,ui,'left',white,400,1);
 }
 }else if(t<55){
 let spots=[[40,42.45,'Charles B. Wang Center'],[42.55,44.99,'Academic Mall'],[45.4,49.75,'LaValle Stadium'],[50.09,52.44,'Roth Pond']];
 for(let [a,b,name] of spots)if(t>a&&t<b){
 c.globalAlpha=fade(a,b,.47)*.97;c.shadowBlur=13;c.shadowColor='#000';txt(name,left,bottom,v?36:32,roman,'left',white,400,1)
 }
 }else{
 let alpha=fade(55.09,59.83,.59),mid=height*(v?.45:.456);
 box(0,0,width,height,'rgba(4,13,22,'+alpha*.52+')');
 c.globalAlpha=alpha;txt('STONY BROOK',width/2,mid,v?88:111,roman,'center',white,400,v?8:17);
 txt('U N I V E R S I T Y',width/2,mid+69,30,roman,'center',gold,400,4.7);
 txt('光 落 庭 间    /    独立三维重建作品',width/2,mid+166,29,ui,'center',white,400,3);
 txt('BLENDER   /   CYCLES    +    THREE.JS',width/2,mid+224,v?22:20,'Arial','center','#d5d9d8',400,3.5);
 let y=height-(v?345:214);
 txt('原创配乐《光落庭间》  ·  AI 辅助创作    /    场景含推定细节',width/2,y,v?25:22,ui,'center',white);
 txt('© OpenStreetMap contributors   ·   openstreetmap.org/copyright',width/2,y+46,23,'Arial','center','#f5efeb');
 txt('NYS ITS Geospatial Services   /   USGS    ·    Long Island 2024',width/2,y+83,23,'Arial','center','#f5efeb');
 }
 function x0(){return left}
 c.shadowBlur=0;c.globalAlpha=1;
 if(t<.4||t>59.41)box(0,0,width,height,'rgba(5,11,15,'+(t<.4?1-smooth(t/.38):smooth((t-59.41)/.54))+')');
 if(bar){box(0,0,width,bar,'#060b0f');box(0,height-bar,width,bar,'#060b0f')}
 c.restore()
}
function frame(t){
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 exposureFrame(t);titles(t)
}
