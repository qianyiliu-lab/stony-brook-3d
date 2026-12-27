const path=require('node:path');
module.exports=async function filmCards(b,out,vertical){
  const w=vertical?1080:1920,h=vertical?1920:1080;
  const p=await b.newPage({viewport:{width:w,height:h}});
  for(const end of [false,true]){
    const title=end?(vertical?'光落庭间':'Courts of Light'):(vertical?'两节课之间':'Between Classes');
    const tag=end?'A   3 D   W A L K     B Y     Q I A N Y I    L I U':'S T O N Y   B R O O K      /      W E S T   C A M P U S';
    const credit='© OpenStreetMap contributors · NYS ITS / USGS 2024';
    const edition=vertical?'CN':'EN';
    const html=`<!doctype html><html lang="${vertical?'zh':'en'}"><style>
    body {margin:0;overflow:hidden;height:100vh;width:100vw;color:#fffbf0;text-rendering:geometricPrecision;-webkit-font-smoothing:antialiased;}
    .fade{position:absolute;inset:0;${end?'background:linear-gradient(4deg,#06171ad0,rgba(6,21,26,.46) 37%,rgba(11,21,22,.18) 78%,#041a210c)':'background:linear-gradient(12deg,#07161bd6,rgba(5,20,23,.21) 33%,transparent 57%)'}}
    .box{position:absolute;left:${vertical?'8.3%':'6.1%'};bottom:${end?(vertical?'19%':'14%'):(vertical?'15.5%':'10.9%')};text-shadow:0 2px 20px #0004}
    .top{display:flex;align-items:center;gap:21px;font:600 ${vertical?'23px':'21px'}/1.2 Arial,sans-serif;color:#ffe6bd;letter-spacing:${vertical?'.046em':'.043em'};white-space:pre;}
    .top:before{content:'';width:${vertical?65:75}px;height:2px;background:#f9d696}
    .title{font:${vertical?'500 93px/1.14 SimSun,serif':'italic 112px/1.04 Georgia,serif'};padding-top:${vertical?'34px':'21px'};letter-spacing:${vertical?'.075em':'-.034em'}}
    .credits{position:absolute;bottom:4.3%;left:${vertical?'8.3%':'6.1%'};font:400 ${vertical?'22px':'18px'} Arial,'Microsoft YaHei',sans-serif;color:#f3f3ecdb;letter-spacing:.023em;line-height:1.65}
    </style><body><div class="fade"></div><div class="box"><div class="top">${tag}</div><div class="title">${title}</div></div>
    ${end?'<div class="credits">'+(vertical?'非官方校园漫游 · AI 辅助原创配乐<br>':'An independent campus study   ·   Original AI-assisted score   /   ')+credit+'</div>':''}</body></html>`;
    await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:path.join(out,(end?'last-':'first-')+edition+'.png'),omitBackground:true})
  }
  await p.close();
};
