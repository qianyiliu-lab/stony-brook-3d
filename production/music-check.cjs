// Run from the repository root. Optional LONG_MUSIC=1 waits through a real-time round.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const run=require('./browser.cjs');
const {pieces,album,recital}=require('../src/music/walk/manifest.json');
const key='sbu-west-campus-music-1';
for(const track of [...pieces,album,recital]){
  const bytes=fs.readFileSync(path.join('docs/tour/music',track.file));
  assert.equal(bytes.length,track.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),track.sha256);
}

const data=fs.readFileSync('docs/tour/recital.js','utf8');
const piano=JSON.parse(data.match(/const stallerRecital=(.+);/)[1]);
const events=Object.values(piano).flat();
assert.equal(events.length,recital.notes);
assert(events.every(([on,off])=>on>=0&&on<off&&off<=recital.seconds));
for(const {midi,start_s,finger_lift_s} of require('../src/music/act2/piano_cues.json').all_keys)
  assert(piano[midi].some(([on,off])=>on===start_s&&off===finger_lift_s));

// Exercise many more routes than the real-time test. Instrument only a private VM.
const js=fs.readFileSync('docs/tour/walk-score.js','utf8');
const routes=['roth-pond','staller','melville','sac','clouds','mall','deer','west-campus'];
function transport(storage){
  const pilot={URL,navigator:{},localStorage:storage,window:{addEventListener(){}},
    document:{currentScript:{src:'https://example.org/tour/walk-score.js'}}};
  const end=js.lastIndexOf('})();');
  assert(end>0);
  vm.runInNewContext(js.slice(0,end)+`
    window.pick=spot=>{
      lastView={place:()=>spot};
      const id=choose(); record(id); current={id,place:spot};
      return id
    };
  })();`,pilot);
  return pilot.window.pick
}
function rounds(storage,reload){
  const played=[];
  let pick=transport(storage);
  for(let i=0;i<1024;i++){
    if(reload&&i%19===0)pick=transport(storage);
    const id=pick(routes[(i*3+Math.floor(i/5))%routes.length]);
    assert(pieces.some(x=>x.file===id+'.mp3'));
    assert(!played.slice(-5).includes(id));
    played.push(id);
    if(!(played.length%8))assert.equal(new Set(played.slice(-8)).size,8)
  }
}
rounds({getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}},false);
let state='{';
rounds({getItem:()=>state,setItem:(k,v)=>{assert.equal(k,key);state=v}},true);
console.log('Verified hashes, 256 rounds, reloads and unavailable storage.');

function instrument(){
  window.media=[];window.starts=[];window.probes=[];
  const A=window.Audio;
  window.Audio=class extends A{
    constructor(...args){
      super(...args);media.push(this);
      this.addEventListener('playing',()=>{
        const other=media.filter(a=>a!==this&&!a.paused);
        starts.push({file:this.src.split('/').pop(),time:this.currentTime,
          stamp:performance.now()/1000,remaining:other.map(a=>a.duration-a.currentTime)})
      })
    }
  };
  const Context=window.AudioContext;
  window.AudioContext=class extends Context{
    createGain(){
      const fader=super.createGain(),probe=this.createAnalyser();
      fader.connect(probe);probes.push(probe);return fader
    }
  };
  window.level=()=>{
    const values=new Float32Array(2048);
    if(!probes.length)return 0;
    probes.at(-1).getFloatTimeDomainData(values);
    return Math.sqrt(values.reduce((sum,x)=>sum+x*x,0)/values.length)
  }
}
run(async({b,out,base,errors})=>{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  p.on('pageerror',e=>errors.push(e.message));
  const files=[];
  p.on('request',r=>{if(r.url().includes('.mp3'))files.push(r.url().split('/').pop())});
  await p.addInitScript(instrument);
  const go=async()=>{
    if(p.url()!=='about:blank'){
      await p.evaluate(()=>localStorage.removeItem('sbu-walk-muted'));
      await p.goto('about:blank')
    }
    files.length=0;
    await p.goto(base+'?lang=zh&v=hall1#roth-pond',{waitUntil:'load',timeout:60000});
    await p.waitForSelector('#stage.painted');
    await p.waitForFunction(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='true'||document.querySelector('#scoreNext')?.textContent.includes('再试一次'));
    const pending=await p.evaluate(()=>document.querySelector('#scoreNext').classList.contains('listen'));
    if(pending)await p.touchscreen.tap(189,330);
    await p.waitForFunction(()=>starts.length>0||document.querySelector('#scoreNext')?.textContent.includes('再试一次'))
  };
  await go();
  assert.equal(await p.evaluate(()=>media.length),1);
  assert.equal(new Set(files).size,1);
  await p.waitForSelector('#scoreNext:visible');
  assert.equal(files[0],'pond.mp3');
  await p.waitForFunction(()=>level()>.001,null,{timeout:8000});
  const sound=p.locator('#sound'),next=p.locator('#scoreNext');
  if(process.env.LONG_MUSIC){
    for(let i=1;i<=9;i++){
      await p.waitForFunction(n=>starts.length>=n,i,{timeout:118000});
      const played=await p.evaluate(()=>starts.slice());
      fs.writeFileSync(path.join(out,'round.json'),JSON.stringify({played,files,errors},null,2));
      console.log(i,played.at(-1).file,played.at(-1).remaining);
      if(i!==1)assert(played.at(-1).remaining.length===1&&played.at(-1).remaining[0]>.18);
      if(i===8)assert.equal(new Set(played.map(a=>a.file)).size,8);
      if(i===9)assert(!played.slice(3,8).some(a=>a.file===played[8].file))
    }
  }
  await sound.tap();await p.waitForTimeout(165);
  assert(await p.evaluate(()=>media.every(a=>a.paused)));
  const t=await p.evaluate(()=>starts.at(-1).file);
  await sound.tap();
  await p.waitForFunction(()=>level()>.001,null,{timeout:8000});
  assert.equal(await p.evaluate(()=>starts.at(-1).file),t);
  const box=await sound.boundingBox();
  await p.mouse.move(box.x+8,box.y+8);await p.mouse.down();
  await p.waitForTimeout(710);await p.mouse.up();
  await p.waitForFunction(t=>starts.at(-1).file!==t,t,{timeout:5000});
  assert.equal(await sound.getAttribute('aria-pressed'),'true');
  for(let i=0;i<6;i++){
    await next.tap();
    await p.waitForFunction(()=>!document.querySelector('#scoreNext').disabled);
    assert(await p.evaluate(()=>media.filter(m=>m.src).length<=2))
  }
  await p.waitForTimeout(630);
  assert.equal(await p.evaluate(()=>media.filter(a=>!a.paused).length),1);
  const played=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).history,key);
  assert.equal(new Set(played.slice(0,8)).size,8);
  await go();await p.waitForSelector('#scoreNext:visible');
  assert(!played.slice(-5).includes(files[0].split('.')[0]));
  await sound.tap();
  console.log('Audio output, pause, hold, rapid skips and return visit passed.');
  if(base.startsWith('http://127.0.0.1')){
    // A single unavailable piece should not stop the walk. Repeated errors must stop.
    await p.evaluate(k=>localStorage.removeItem(k),key);
    let blocked=1;
    await p.route('**/tour/music/*.mp3',r=>blocked>0?(blocked--,r.abort('failed')):r.continue());
    await go();
    await p.waitForFunction(()=>level()>.001,null,{timeout:12000});
    assert.equal(files[0],'pond.mp3');assert.notEqual(files[1],files[0]);
    await sound.tap();
    blocked=8;
    await go();
    await p.waitForSelector('#scoreNext:has-text("再试一次")',{timeout:8000});
    assert.equal(files.length,3);assert.equal(await sound.getAttribute('aria-pressed'),'false');
    blocked=0;await next.tap();await p.waitForFunction(()=>level()>.001,null,{timeout:8000});
    await sound.tap();await p.unroute('**/tour/music/*.mp3');
    console.log('Recovery, bounded retries and manual restart passed.')
  }
  for(const page of ['credits-zh.html','credits.html']){
    files.length=0;
    await p.goto(base+page+'?v=hall1#walk-music',{waitUntil:'domcontentloaded'});
    const player=p.locator('#walk-music audio');
    assert.equal(files.length,0);
    assert(await player.evaluate(a=>a.getBoundingClientRect().right<=innerWidth));
    const list=p.locator('.suite-cues a');
    assert.deepEqual(await list.evaluateAll(links=>links.map(a=>[a.href.split('/').pop(),+a.dataset.at])),
      pieces.map(piece=>[piece.file,piece.cue]));
    const chapter=async i=>{
      const chapter=pieces[i],single=i!==0&&base.startsWith('http://127.0.0.1');
      const expected=single?chapter:album,offset=single?0:chapter.cue;
      await list.nth(i).tap();
      await p.waitForFunction(({expected,offset})=>{
        const audio=document.querySelector('#walk-music audio');
        return audio&&!audio.paused&&!audio.seeking&&audio.currentSrc.endsWith(expected.file)&&
          Math.abs(audio.duration-expected.seconds)<.12&&audio.currentTime>offset+.25&&audio.currentTime<offset+8
      },{expected,offset},{timeout:20000});
      assert.equal(await list.nth(i).getAttribute('aria-current'),'true')
    };
    await chapter(page.includes('zh')?5:0);
    assert.equal(files[0],album.file);
    await p.screenshot({path:path.join(out,page+'.jpg'),quality:94});
    await chapter(7);
    await player.evaluate(el=>el.pause())
  }
  console.log('Both listening pages passed.');
  await p.close();
  assert.deepEqual(errors,[])
}).catch(e=>{console.error(e.stack);process.exitCode=1});
