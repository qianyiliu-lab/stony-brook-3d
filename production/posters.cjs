// Run after codes.py, passing the studio proof as the first argument.
const {chromium}=require('playwright'),fs=require('node:fs');
const embed=(f,type='png')=>'data:image/'+type+';base64,'+fs.readFileSync(f).toString('base64');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:900,height:1200},deviceScaleFactor:2});
 for(const center of [true,false]){
 const id=center?'center':'campus',path='docs/qr/'+id;
 const photo=center?embed(process.argv[2]):embed('Release/gallery/evening.jpg','jpeg');
 await p.setContent(`<!doctype html><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{background:#f8f3e9;color:#14293c;margin:0;font:18px Arial,"Microsoft YaHei",sans-serif}
 header,footer{display:flex;align-items:center;justify-content:space-between}
 header{height:83px;margin:0 48px;border-bottom:1.5px solid #b9b5aa;font-weight:bold;letter-spacing:3px;font-size:14px}
 header i{font:italic 27px Georgia;letter-spacing:0}
 header b{background:#952138;display:inline-block;width:14px;height:14px;margin-right:12px;border-radius:50%}
 h1{font:64px/.99 Georgia;margin:27px 45px 14px;letter-spacing:-2px}
 aside{margin:0 49px 25px;font:600 19px Arial,"Microsoft YaHei";color:#902034;letter-spacing:1px}
 figure{height:486px;margin:0;position:relative}
 .hero{width:100%;height:100%;object-fit:cover}
 figcaption{position:absolute;left:44px;bottom:0;color:white;background:#862138;padding:13px 21px;font-size:14px;font-weight:bold;letter-spacing:2px}
 article{display:flex;align-items:center;padding:0 42px 0 49px;height:326px;justify-content:space-between}
 h2{font:41px/1.12 Georgia;letter-spacing:-1px;margin:0 0 16px}
 p{font-size:21px;line-height:1.4;margin:0 0 13px}
 strong{font:600 18px "Microsoft YaHei";color:#902034}
 .qr{width:255px;border-radius:10px}
 footer{background:#132638;color:#fcf7ef;height:70px;width:100%;position:absolute;bottom:0;padding:0 45px;font-size:14px}
 </style><header><span><b></b> STONY BROOK &nbsp; / &nbsp; NEW YORK</span> <i>Courts of Light</i></header>
 <h1>${center?'International<br>Student Center':'Stony Brook<br>West Campus'}</h1>
 <aside>${center?'国际学生中心　 /　 Melville Library, First Floor':'石溪大学西校区　 /　 Interactive campus tour'}</aside>
 <figure><img class="hero" src="${photo}"><figcaption>${center?'MELVILLE LIBRARY &nbsp; / &nbsp; S-1450':'WEST CAMPUS &nbsp; / &nbsp; 46 VIEWS'}</figcaption></figure>
 <article><div><h2>${center?'Where’s home for you?':'Back on campus.'}</h2><p>${center?'Scan to walk inside, pin your hometown<br>and save a postcard.':'Scan to explore the paths, visit Roth Pond<br>and save your favorite view.'}</p>
 <strong>${center?'扫码进门，在地图上标记家乡，收藏纪念明信片。':'扫码漫游校园，去罗斯池塘走走，留一张明信片。'}</strong></div>
 <img class="qr" src="${embed(path+'.png')}"></article>
 <footer><span>Independent 3D project by Qianyi Liu &nbsp; · &nbsp; Unofficial</span><span>© OpenStreetMap contributors &nbsp; / &nbsp; NYS ITS · USGS</span></footer>`);
 await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready});
 await p.screenshot({path:path+'-poster.png'});
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
