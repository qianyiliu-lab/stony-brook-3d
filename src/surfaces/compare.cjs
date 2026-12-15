// Run from the project root with Playwright and a local Chrome installation.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--allow-file-access-from-files']});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{
      if(m.type()==='error')errors.push(m.text().slice(-900));
      console.log(m.text().slice(0,490));
    });
    await p.goto(pathToFileURL(path.resolve('index.html')).href+'?render');
    await p.waitForFunction(()=>window.ready,null,{timeout:90000});
    if(!await p.evaluate(()=>typeof SBU_SURFACES!=='undefined'))await p.addScriptTag({path:'surfaces-data.js'});
    if(!await p.evaluate(()=>typeof upgradeSurfaces==='function'))await p.addScriptTag({path:'surfaces.js'});
    console.log(await p.evaluate(async()=>{const s=await upgradeSurfaces(THREE,land,civic,D);return s.changed}));
    const views={
      fountain:[[125.8,1.36,39.9],[118.5,.44,40.64],.39,58],
      paving:[[121.85,.82,36.75],[121.11,.41,37.21],.19,49],
      promenade:[[149,1.62,15],[129,.05,29],.68,52],
      greens:[[117,1.39,1],[120,-.32,10],.39,61],
      aerial:[[202,83,139],[71,1,-33],.65,42],
      steps:[[120,1.2,-39],[126,1.5,-72],.36,50],
      path:[[143,1.19,45],[146,-.48,38],.45,59]
    };
    for(const [name,view] of Object.entries(views)){
      const outputs=await p.evaluate(([eye,aim,key,fov])=>{
        light(key);pose(eye,aim,fov,eye[1]>40?280:63);
        const cmp=document.createElement('canvas');cmp.width=1440;cmp.height=900;
        const ctx=cmp.getContext('2d');
        const frames=[];
        for(let i=0;i<=1;i++){
          D.surfaceSuite.intensity.value=i;
          draw(32.21);frames.push(renderer.domElement.toDataURL('image/jpeg',.949));
          ctx.drawImage(renderer.domElement,i*720,0,720,900,i*720,0,720,900);
        }
        ctx.fillStyle='rgba(0,0,0,.66)';ctx.fillRect(719,0,2,900);
        ctx.font='bold 18px Arial';ctx.fillStyle='#fff';ctx.shadowBlur=3;ctx.shadowColor='#000';
        ctx.fillText('BEFORE',34,41);ctx.fillText('PBR',753,41);
        frames.push(cmp.toDataURL('image/jpeg',.934));
        return frames;
      },view);
      if(errors.length)throw Error(errors.join('\n'));
      for(const [i,label] of ['before','pbr','compare'].entries())
        fs.writeFileSync('surfaces/'+name+'-'+label+'.jpg',Buffer.from(outputs[i].split(',')[1],'base64'));
    }
    console.log('Comparisons complete');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
