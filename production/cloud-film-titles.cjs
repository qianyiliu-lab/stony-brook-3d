// Render the sky film's two transparent title cards with a matching QR.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const run=require(path.resolve('production/browser.cjs'));
run(async({b,out})=>{
 const p=await b.newPage({viewport:{width:1440,height:2560},deviceScaleFactor:1});
 const mark=await sharp('docs/between-classes/share/QR-Lawn-ZH.png').resize(424,424,{kernel:'nearest'}).png().toBuffer();
 const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><style>
 html,body{margin:0;overflow:hidden;width:1440px;height:2560px;font-family:Arial,"Microsoft YaHei",sans-serif;color:#fffaf0;letter-spacing:.01em;text-rendering:geometricPrecision}
 .frame{position:absolute;inset:0}
 .card{position:absolute}
 .intro{background:linear-gradient(7deg,#0a1724da,#0814227a 21%,#08142200 49%)}
 .intro .card{left:148px;bottom:513px;text-shadow:1px 4px 19px #0b1228a3}
 .hero{font:normal 151px/1.25 SimSun,serif;letter-spacing:.093em}
 .tag{font:bold 28px/1.2 Arial;letter-spacing:.156em;white-space:pre;display:flex;align-items:center;gap:26px;color:#ffe5b6;margin:0 0 37px 9px}
 .tag:before{content:"";display:block;width:76px;height:3px;background:#ffd7a0}
 .end{background:linear-gradient(180deg,#0519346b,rgba(11,23,53,.17) 42%,transparent 61%,transparent 85%,rgba(4,21,30,.64))}
 .end .card{text-align:center;top:297px;width:100%;text-shadow:1px 2px 16px #0a173760}
 .name{display:flex;justify-content:center;align-items:center;gap:24px;font:italic 66px/1.35 Georgia,serif;color:#ffe5b6;letter-spacing:0}
 h1{font:normal 101px/1.4 SimSun,serif;letter-spacing:.038em;margin:39px 0 64px}
 .code{width:424px;height:424px;display:block;margin:auto;border-radius:19px;box-shadow:0px 12px 41px #06163344}
 .tip{font:normal 43px/1.4 "Microsoft YaHei",sans-serif;margin-top:32px;letter-spacing:.073em}
 .credit{position:absolute;bottom:115px;left:0;width:100%;text-align:center;font:normal 26px/1.65 Arial,"Microsoft YaHei",sans-serif;white-space:pre;color:#fffaf0de;letter-spacing:.047em;text-shadow:1px 2px 6px #07132d}
 .author{font-size:28px;color:#fffaf0;letter-spacing:.095em}
 </style><body>
 <section class="frame intro"><div class="card"><div class="tag">STONY BROOK    /    NEW YORK</div><div class="hero">云过石溪</div></div></section>
 <section class="frame end" hidden><div class="card">
   <div class="name"><svg width="73" height="63" viewBox="0 0 76 66" fill="none" stroke="currentColor" stroke-width="3"><path d="M0 61H76 M8 61V7H68V61 M18 61V17H58V61 M28 61V27H48V61 M38 61V37" /></svg>Courts of Light</div>
   <h1>图书馆旁，坐一会儿</h1>
   <img class="code" alt="" src="data:image/png;base64,${mark.toString('base64')}">
   <div class="tip">扫码看云　·　360° 漫游</div>
 </div><div class="credit"><span class="author">3D   /   Qianyi Liu       ·       非官方校园漫游       ·       AI 辅助原创配乐</span><br>© OpenStreetMap contributors     /     NYS ITS     /     USGS 2024</div></section>
 </body></html>`;
 await p.setContent(html);
 for(const name of ['intro','end']){
   await p.evaluate(async name=>{
     document.querySelectorAll('.frame').forEach(x=>x.hidden=!x.classList.contains(name));
     await Promise.all([document.fonts.ready,document.querySelector('.code').decode()])
   },name);
   const img=await p.screenshot({omitBackground:true,path:path.join(out,name+'.png')});
   for(let i of name==='intro'?[10,44]:[385,477]){
     const base=path.join(process.argv[3]||out,('000'+i).slice(-4)+'.jpg');
     if(!fs.existsSync(base))continue;
     const photo=await sharp(base).composite([{input:img,left:0,top:0}]).png().toBuffer();
     await sharp(photo).resize(540).jpeg({quality:86}).toFile(path.join(out,'proof-'+i+'.jpg'))
   }
 }
 await p.close()
}).catch(e=>{console.error(e);process.exitCode=1})
