'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),local=location.protocol==='file:';
let zh=params.get('lang')?params.get('lang')==='zh':local||navigator.language.startsWith('zh');
const keys=['wide','tall','skyFilm'],slugs=['wide','tall','sky'];
let choice=slugs.indexOf(params.get('film'));
if(choice<0)choice=Number(matchMedia('(max-width: 660px)').matches);
const root=local?'https://qianyiliu-lab.github.io/stony-brook-3d/':'../';
const urls=local?['SBU-Between-Classes-EN.mp4','SBU-Between-Classes-vertical-ZH.mp4','SBU-Sky-over-Melville-ZH.mp4']:['../tour/clips/between-classes-en.mp4?v=grove3','../tour/clips/between-classes-zh.mp4?v=grove3','../tour/clips/sky-over-melville-zh.mp4?v=melody1'];
const musicFile=local?'SBU-Sky-over-Melville-Music.mp3':'../tour/clips/sky-over-melville.mp3?v=melody1';
const strings={
 title:['Between Classes','两节课之间'],
 lead:['What would you notice if you stayed by the pond a little longer?','下节课还早，去湖边坐一会儿吧。'],
 sun:['Daylight','日光'],gold:['Golden hour','夕照'],dusk:['Blue hour','蓝调'],
 film:['Film','短片'],walk:['Campus walk ↗','逛校园 ↗'],
 early:['Earlier','之前'],late:['Now','现在'],
 hint:['Drag the line or use the arrow keys to compare the same camera angle.','左右拖动或按方向键，对比同一机位的两次渲染。'],
 find:['Find the deer ↗','去看鹿 ↗'],
 wild:['Four pairs of white-tailed deer pick new patches of grass when the HD walk loads. Step closer and one may look up. Press G to visit another pair.','每次打开高清步行，四对小鹿都会重新选一片草地。走近点，看看哪只先抬头。按 G 或点「去看鹿」，可以去找下一对。'],
 grass:['On the library lawn ↗','坐在图书馆旁 ↗'],
 book:['The grass drops away towards Staller. Settle in, open the notebook and turn a page. Use the on-screen buttons or press J for the notebook and R to stand.','草坪顺着坡度延伸到斯托勒艺术中心。坐下后点开手记，翻几页再走。键盘按 J 打开手记，按 R 起身。'],
 wide:['Landscape · EN','英文横版'],tall:['Portrait · 中文','中文竖版'],skyFilm:['Sky · 中文','云过石溪'],
 cloudTitle:['Sky over Melville','云过石溪'],filmLawn:['Lawn in 360° ↗','去草坪看云 ↗'],
 score:['Music only · Original AI-assisted score','纯音乐短片 · AI 辅助原创配乐'],open:['Open MP4 ↗','打开视频 ↗'],
 listen:['Soundtrack','只听配乐'],closeMusic:['Hide player','收起配乐'],
 musicCredit:['AI-assisted original score','AI 辅助原创配乐'],mp3:['Download MP3','下载 MP3'],
 poster:['Download poster','下载海报'],code:['QR code','单独下载二维码'],
 sources:['Sources & credits ↗','资料与署名 ↗'],
 credit:['An independent 3D study of Stony Brook University’s West Campus. People and wildlife are simulated.','石溪大学西校区的个人三维重建作品。人物与动物的活动均为模拟。'],
 slider:['Compare earlier and current renders','比较新旧画面'],play:['Play short film','播放短片']
};
if(local){
 strings.poster=['View poster','打开海报'];strings.code=['View QR code','打开二维码'];
 for(const id of ['poster','code']){
   const link=$(id);link.removeAttribute('download');link.target='_blank';link.rel='noopener'
 }
}
const scenes=[
 {id:'shore5',share:'shore',target:'geese',short:['Pond','湖岸'],title:['A pause at Roth Pond','湖边来了几只加拿大鹅'],
 copy:['Two geese pick their way along the water’s edge. Three more leave small wakes as they swim past. From the west bench, tap the water to send a ripple across the reflections.','西岸草丛里有两只，水里还有三只。坐到长椅上，能看见它们身后的水纹。试试点一下水面，看涟漪怎么穿过倒影。'],
 cta:['Follow the geese ↗','跟拍加拿大鹅 ↗']},
 {id:'head36',share:'reading',target:'reading-break',short:['Readers','共读'],title:['Room for two readers','凑近看同一本书'],
 copy:['As she leans in to read, her gaze follows the same line as her friend’s. Look closely at the frames of her glasses and the folds in the red hoodie.','穿红色卫衣的同学侧过头，和身边的同学读到同一行。凑近些，还能看到镜片上的光和手肘处挤出的褶皱。'],
 cta:['Visit the readers ↗','去草阶旁 ↗']},
 {id:'lawn13',share:'blanket',target:'sit-picnic',short:['Picnic','野餐'],title:['An afternoon on the lawn','午后的野餐毯'],
 copy:['The plaid blanket dips under the weight of a knee. A hand rests on a raised leg, while the edge of the cloth follows the slope.','一只手搭在膝上，鞋底压着毯子。格纹跟着草地的坡度起伏，坐下的地方有细微的凹陷。'],
 cta:['Sit on the grass ↗','坐到草地上 ↗']},
 {id:'approach3',share:'joinery',target:'sit-east',short:['Details','细节'],title:['The grain of the bench','长椅的木纹'],
 copy:['Watch how light catches the edges of the slats, the metal brackets and the bolt heads. Small pockets of shadow anchor the feet to the lawn.','迎光的一面能看见木条边缘、金属支架和螺栓。椅脚下有一圈浅浅的阴影。'],
 cta:['Try another bench ↗','去另一张长椅 ↗']},
 {id:'walk5',share:'path',target:'sit-pond',short:['Path','小径'],title:['On the way back','从小径回望湖面'],
 copy:['A few steps back, the grass, scattered leaves and shoreline come into the same frame. Press R by a free bench to sit, then press it again to carry on.','退回小径，草叶、落叶和水边的鹅就都入了画。在空长椅旁按 R 坐下，再按一次就能继续散步。'],
 cta:['Return to the water ↗','回到湖边 ↗']},
 {id:'above',share:'sky',target:'clouds',short:['Sky','天空'],title:['A little sky between classes','坐下来，看看云'],
 copy:['Pick a time, then watch the light change over the library. The 360° view keeps the lawn still while the clouds drift. Open HD walk to get up and explore.','选一个时段，去图书馆旁看云。轻量全景里，草坪上的人和鹿定格在这一刻，云在头顶慢慢飘。想起身走走，可以进入高清步行。'],
 cta:['HD walk ↗','高清步行 ↗']}
];
const initial=location.hash.slice(1).split('-');
let index=Math.max(0,scenes.findIndex(v=>v.share===initial[0])),ticket=0;
let sun=['day','dusk'].includes(initial[1])?initial[1]:'warm';
const shareKey=s=>s.share==='sky'&&sun!=='warm'?'sky-'+sun:s.share;
const t=pair=>pair[+zh];
function target(id){
 const lang=zh?'zh':'en';
 const mode=id==='clouds'&&sun!=='warm'?'&light='+sun:'';
 return root+(id==='home'?'?lang='+lang+'&v=lawn2':'hd.html?walk=1&lang='+lang+'&v=swift1'+mode+'#'+id)
}
function anchor(key){
 if(!local)history.replaceState(null,'','?lang='+(zh?'zh':'en')+'&v=melody1'+(key==='film'?'&film='+slugs[choice]:'')+'#'+key)
}
function slide(){
 const value=+$('blade').value;
 $('plate').style.setProperty('--part',value+'%');
 $('labelA').hidden=value<18;$('labelB').hidden=value>82;
 const left=Math.round(value);
 $('blade').setAttribute('aria-valuetext',t([left+'% earlier, '+(100-left)+'% now','之前 '+left+'%，现在 '+(100-left)+'%']))
}
function caption(){
 const s=scenes[index];
 const tag=zh?'ZH':'EN',sky=s.share==='sky';
 $('poster').href='share/'+(sky?'Sky-':'Between-Classes-')+tag+'.png';
 $('code').href='share/'+(sky?'QR-Sky-':'QR-')+tag+'.png';
 $('poster').textContent=sky?t(local?['View sky poster','打开日落海报']:['Sky poster','下载日落海报']):t(strings.poster);
 $('code').textContent=sky?t(local?['View sky QR','打开看云二维码']:['Sky QR code','看云二维码']):t(strings.code);
 $('count').textContent='0'+(index+1)+' / '+String(scenes.length).padStart(2,'0');
 $('skyLight').hidden=s.share!=='sky';
 $('skyLight').setAttribute('aria-label',t(['Time of day','光照时段']));
 for(const b of $('skyLight').children)b.setAttribute('aria-pressed',String(b.dataset.sun===sun));
 document.querySelector('.intro p').textContent=s.share==='sky'?
   t(['How does the sky change over West Campus?','从白天到傍晚，看看西校区上空的云。']):t(strings.lead);
 $('scene').textContent=t(s.title);$('detail').textContent=t(s.copy);
 $('now').alt=t(s.title);$('then').alt=t(strings.early)+' · '+t(s.short);
 $('panorama').hidden=!sky;
 $('panorama').href=root+'sky.html?lang='+(zh?'zh':'en')+'&v=lawn2'+(sun==='warm'?'':'&light='+sun);
 $('panorama').textContent=t(['Clouds in 360° ↗','轻量看云 · 360° ↗']);
 $('enter').textContent=t(s.cta);$('enter').href=target(s.target);
 [...$('tabs').children].forEach((b,i)=>{
   b.textContent=t(scenes[i].short);b.setAttribute('aria-pressed',String(i===index))
 })
}
async function select(i,share=true,light=sun){
 const current=++ticket,s=scenes[i];
 const stem=s.id+(s.share==='sky'&&light!=='warm'?'-'+light:'');
 const images=['a','b'].map(k=>{const img=new Image();img.fetchPriority='high';img.src='plates/'+stem+k+'.webp'+(k==='b'?'?v=lawn2':'');return img});
 $('plate').setAttribute('aria-busy','true');
 try{await Promise.all(images.map(img=>img.decode()))}
 catch{if(current===ticket)$('tip').textContent=t(['Couldn’t load the view. Select it again to retry.','画面加载失败，请再点一次。']);return}
 finally{if(current===ticket)$('plate').removeAttribute('aria-busy')}
 if(current!==ticket)return;
 $('then').src=images[0].src;$('now').src=images[1].src;index=i;sun=light;
 $('tip').textContent=t(strings.hint);
 if(share)anchor(shareKey(s));
 caption()
}
for(const b of $('skyLight').children)b.onclick=()=>select(index,true,b.dataset.sun);
scenes.forEach((s,i)=>{
 const button=document.createElement('button');
 button.type='button';button.onclick=()=>select(i);$('tabs').append(button)
});
$('blade').oninput=slide;
$('blade').onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 $('blade').value=+$('blade').value+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?10:2);slide()
};
const music=$('music'),film=$('player');
$('mp3').href=musicFile;
if(local){$('mp3').target='_blank';$('mp3').rel='noopener';$('mp3').removeAttribute('download')}
function musicPanel(open){
 $('soundtrack').hidden=!open;
 $('listen').setAttribute('aria-expanded',String(open));
 $('listen').textContent=t(open?strings.closeMusic:strings.listen);
 if(!open)music.pause()
}
$('listen').onclick=()=>{
 if(!$('soundtrack').hidden)return musicPanel(false);
 film.pause();
 musicPanel(true);
 $('soundtrack').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 if(!music.hasAttribute('src'))music.src=musicFile;
 music.play().catch(()=>{}) // Native controls and the direct link remain available.
};
music.onplay=()=>{if(!music.paused)film.pause()};
film.onplay=()=>{if(!film.paused)music.pause()};
function filmLabel(){
 const sky=choice===2,title=t(sky?strings.cloudTitle:strings.title);
 $('show').textContent=title;
 $('runtime').textContent=sky?'00:20':'00:30';
 $('player').setAttribute('aria-label',title);
 $('play').setAttribute('aria-label',t(strings.play)+' · '+title);
 $('filmScore').hidden=sky;
 $('listen').hidden=!sky;
 music.setAttribute('aria-label',t(strings.cloudTitle)+' · '+t(strings.musicCredit));
 musicPanel(sky&&!$('soundtrack').hidden);
 $('filmLawn').hidden=!sky;
 $('filmLawn').href=root+'sky.html?lang='+(zh?'zh':'en')+'&v=lawn2#s=2042,322,880,830,63'
}
function format(i,share=false){
 musicPanel(false);
 choice=i;
 const player=$('player');
 player.pause();player.removeAttribute('src');player.load();
 player.hidden=true;$('play').hidden=false;
 $('film').classList.toggle('tall',choice!==0);
 keys.forEach((id,j)=>$(id).setAttribute('aria-pressed',String(j===choice)));
 $('still').src=choice===2?'plates/window-sky.webp?v=lawn2':'plates/'+(choice===1?'vertical':'movie')+'.webp?v=grove3';
 $('movie').href=urls[choice];filmLabel();
 if(share)anchor('film')
}
keys.forEach((id,i)=>$(id).onclick=()=>{if(i!==choice)format(i,true)});
$('play').onclick=()=>{
 const player=$('player');player.src=$('movie').href;
 $('play').hidden=true;player.hidden=false;
 player.play().catch(()=>{});player.focus({preventScroll:true})
};
function language(){
 document.documentElement.lang=zh?'zh-Hans':'en';document.title=t(strings.title)+' · Courts of Light';
 $('language').textContent=zh?'EN':'中文';
 document.querySelectorAll('[data-i]').forEach(node=>node.textContent=t(strings[node.dataset.i]));
 document.querySelectorAll('[data-go]').forEach(a=>a.href=target(a.dataset.go));
 $('sources').href=root+(zh?'credits-zh.html':'credits.html');
 $('blade').setAttribute('aria-label',t(strings.slider));
 filmLabel();caption();slide()
}
$('language').onclick=()=>{zh=!zh;language();anchor(location.hash==='#film'?'film':shareKey(scenes[index]))};
format(choice);language();select(index,false);
