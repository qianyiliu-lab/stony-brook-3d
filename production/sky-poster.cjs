// Four original camera views for the English and Chinese time-lapse posters.
// Use the same output directory as sky-codes.py.
const path=require('path'),fs=require('fs'),run=require('./browser.cjs');
run(async({b,base,out,errors})=>{
 const w=1800,h=1690;
 const p=await b.newPage({viewport:{width:w,height:h}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,191))});
 await p.goto(base+'hd.html?render&lang=en&baked&wild=16874023');
 await p.waitForFunction(()=>window.ready,null,{timeout:155000});
 await p.evaluate(require('./sampling-pass.cjs'),{w,h});
 const seats=await p.evaluate(()=>campusSeats.list.map(s=>campusSeats.locationOf(D,s)));
 const shots=[
   [[128,34,-74],2.23,.139,65,1.67,6.3],
   [1,-.104,.4,81,.12,7.42],[1,1.949,.363,76,.83,10.8],
   [[147,37,18],.68,.074,64,1.72,6.3]
 ];
 const cards=[];
 for(const [loc,yaw,angle,field,power,time] of shots){
    const eye=Array.isArray(loc)?loc:seats[loc].eye;
    const data=await p.evaluate(({eye,yaw,angle,field,power,time})=>{
       const [x,y,z]=eye;light(power);
       pose(eye,[x-Math.sin(yaw)*16,y+16*Math.tan(angle),z-Math.cos(yaw)*16],field);
       shadows(x-5,z+2,y>10?242:62);
       camera.near=.069;camera.updateProjectionMatrix();
       draw(time);captureFace(time);
       return canvas3.toDataURL('image/jpeg',.993).split(',')[1]
    },{eye,yaw,angle,field,power,time});
    cards.push('data:image/jpeg;base64,'+data)
 }
 await p.close();if(errors.length)throw Error(errors.join(','));
 await print(b,cards,out);
}).catch(e=>{console.error(e);process.exitCode=1})
async function print(b,cards,out){
 const p=await b.newPage({viewport:{width:1800,height:2400}});
 for(const lang of ['zh','en']){
   const tag=lang.toUpperCase(),zh=lang==='zh',t=(a,b)=>zh?b:a;
   const qr='data:image/png;base64,'+fs.readFileSync(path.join(out,'QR-Sky-'+tag+'.png')).toString('base64');
   const strip=cards.slice(1).map((src,i)=>'<figure><img src="'+src+'"><figcaption>'+
     t(['Daylight','Golden hour','Blue hour'][i],['日光','夕照','蓝调'][i])+'</figcaption></figure>').join('');
   const page=`<!doctype html><html lang="${zh?'zh-Hans':'en'}"><meta charset="utf-8">
    <style>
     *{box-sizing:border-box}
     body{background:#faf7ef;color:#182d40;margin:0;font:36px/1.44 Arial,'Microsoft YaHei',sans-serif}
     header{width:1800px;height:1690px;padding:62px 96px 0;color:#fff9f0;
       background:linear-gradient(#11243c96,#0d1d3748 27%,transparent 48%),url('${cards[0]}')}
     .row,section,footer{display:flex;align-items:center;justify-content:space-between}
     .row{border-bottom:2px solid #fff5df88;padding-bottom:30px}
     .logo{font:47px Georgia,serif;letter-spacing:-1px;display:flex;align-items:center;gap:26px}
     svg{width:67px;height:62px;color:#ffdda2}
     .mark{font:600 28px Arial;letter-spacing:5.6px}
     h1{margin:86px 0 39px;font:${zh?'400 177px/1.07 SimSun':'italic 155px/1.09 Georgia'},serif;letter-spacing:${zh?'8px':'-5px'};text-shadow:0 2px 27px #11244716}
     .where{font:32px/1.3 Arial,'Microsoft YaHei',sans-serif;letter-spacing:${zh?'4px':'1.1px'};display:flex;align-items:center;gap:26px}
     .where:before{content:'';width:84px;height:3px;background:#ffdb9b}
     section{margin:0 96px;height:587px}
     .gallery{display:flex;gap:18px}
     figure{margin:0}
     figure img{width:341px;height:199px;object-fit:cover;display:block}
     figcaption{font:${zh?'500 26px/1.4 "Microsoft YaHei"':'italic 29px/1.25 Georgia'};margin-top:13px;color:#885333;letter-spacing:${zh?'3px':'.3px'}}
     h2{margin:41px 0 15px;font:${zh?'400 61px/1.2 SimSun':'60px/1.17 Georgia'},serif;letter-spacing:${zh?'2px':'-1px'}}
     p{margin:0;color:#405361;font-size:${zh?36:35}px;line-height:1.52}
     .code{width:472px;height:472px;image-rendering:pixelated}
     footer{border-top:2px solid #b4b9b6;margin:0 96px;height:107px;color:#43535e;font-size:27px}
    </style>
    <body><header>
     <div class="row"><div class="logo"><svg viewBox="0 0 48 44" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 38h46M6 38V6h36v32M12 38V12h24v26M18 38V18h12v20M24 38V24"/></svg>Courts of Light</div>
       <div class="mark">STONY BROOK &nbsp; / &nbsp; WEST CAMPUS</div></div>
     <h1>${t('Sunset at Stony Brook','石溪的日落')}</h1>
     <div class="where">${t('Melville Library &nbsp; / &nbsp; A walk in 3D','梅尔维尔图书馆 &nbsp; / &nbsp; 三维校园漫游')}</div>
    </header>
    <section><div>
     <div class="gallery">${strip}</div>
     <h2>${t('Take a seat on the lawn.','在图书馆旁的草坪坐一会儿。')}</h2>
     <p>${t('Scan and select Watch the clouds. Tap Time-lapse<br>to see the sun dip behind the trees.','扫码后点「去草坪看云」，再点「暮色延时」，<br>就能看着太阳落到树梢后面。')}</p>
    </div><img class="code" src="${qr}"></section>
    <footer><span>Qianyi Liu &nbsp; · &nbsp; ${t('Independent 3D reconstruction','个人三维重建作品')}</span><span>© OpenStreetMap contributors &nbsp; / &nbsp; NYS ITS · USGS 2024</span></footer>
    </body></html>`;
   await p.setContent(page);
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images).map(i=>i.decode()))});
   const box=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,document.querySelector('h1').getBoundingClientRect().height,document.querySelector('.code').getBoundingClientRect().width]);
   console.log(tag,box);
   if(box[0]>1800||box[1]>2400||box[2]>210||box[3]!==472)throw Error('Check the poster layout and font metrics');
   await p.screenshot({path:path.join(out,'Sky-'+tag+'.png')})
 }
 await p.close()
}
