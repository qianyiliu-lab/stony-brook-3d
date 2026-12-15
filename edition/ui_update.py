"""Generate the bilingual controls from the frozen v2.0 tour."""
from pathlib import Path
import re
def update(site):
 def load(name):return (site/name).read_text(encoding='utf8')
 def save(name,s):(site/name).write_text(s,encoding='utf8')
 s=load('ui.js')
 def sub(a,b):
  nonlocal s
  assert a in s,a
  s=s.replace(a,b)
 sub('function startUI(){','function startUI(){\n const {choose,t}=campusLanguage;')
 sub('    <button id="help"', '    <button id="locale"></button><button id="help"')
 sub("let title=x.name,subtitle=x.en;", "let title=choose(x.en,x.name),subtitle=choose('',x.en);")
 sub("title=zones[zone][1];subtitle='Indoor walk'", "title=choose(items[zones[zone][0]].en,zones[zone][1]);subtitle=choose('','Indoor walk')")
 sub("title='自由探索';subtitle='Free camera'","title=t('自由探索');subtitle=choose('','Free camera')")
 sub("if(button.textContent)$('place').appendChild(button);","if(button.textContent){button.textContent=t(button.textContent);$('place').appendChild(button)}")
 sub("track?'上岸步行':walk?'切到飞行':'进入步行'","t(track?'上岸步行':walk?'切到飞行':'进入步行')")
 sub("['夕照','蓝调','日光'][play]","t(['夕照','蓝调','日光'][play])")
 sub("zones[zone][1]+'   /   示意',17,31","choose(items[zones[zone][0]].en+'   /   Sketch',zones[zone][1]+'   /   示意'),17,31,407")
 for phrase in ["配乐 开","配乐 关","音频不可用","▶ 导览","Ⅱ 停止"]:
  sub("textContent='"+phrase+"'","textContent=t('"+phrase+"')")
 sub(" pickGroup('out');direct();",""" const paintStatic=campusLanguage.staticLabels($('hud'),'aside h1,aside small,nav,nav button,#helpbox *,#picker,#picker button.close,.kinds button,.bottom button,#map,footer a,#restore');
 function changeLocale(){
   paintStatic();
   for(const el of all('.loc')){
     const v=items[+el.dataset.id];
     el.querySelector('span').firstChild.data=choose(v.en,v.name);
   }
   for(const el of all('.subgroup')){
     const z=zones[el.dataset.section];el.textContent=choose(items[z[0]].en,z[1]);
   }
   $('sound').textContent=t(song.paused?'配乐 关':'配乐 开');
   $('light').textContent=t(['夕照','蓝调','日光'][play]);
   $('tour').textContent=t(tour?'Ⅱ 停止':'▶ 导览');
   document.querySelector('footer a:last-child').href=choose('credits.html','credits-zh.html');
   checkTrail.language();mapZone='';setPlace()
 }
 pickGroup('out');direct();campusLanguage.button($('locale'),changeLocale);changeLocale();""")
 # Prevent the Space shortcut from swallowing a keyboard activation on the language button.
 sub("if(e.ctrlKey||e.metaKey||e.altKey)return;","if(e.ctrlKey||e.metaKey||e.altKey||e.key===' '&&e.target.id==='locale')return;")
 save('ui.js',s)
 s=load('trail.js')
 sub('const checkpoints=[',"""const {choose,t}=campusLanguage,name=i=>views[i][campusLanguage.en?1:0];
 const checkpoints=[""")
 sub("button.textContent='打卡 '","button.textContent=choose('Trail ','打卡 ')")
 sub("views[el.dataset.stop][0]+(ok?' 已打卡':' 未打卡')","name(el.dataset.stop)+choose(ok?', visited':', unvisited',ok?' 已打卡':' 未打卡')")
 sub("return function(walk,idx){","function check(walk,idx){")
 sub("notify('明信片生成失败，请重试')","notify(t('明信片生成失败，请重试'))")
 sub("views[idx][0]+'  ·  距打卡区 '+Math.max(0,Math.ceil(hypot(dx,dz)-radius))+' 米'","name(idx)+'  ·  '+choose('','距打卡区 ')+Math.max(0,Math.ceil(hypot(dx,dz)-radius))+choose(' m to go',' 米')")
 sub("'五站集齐 · 在打卡面板保存纪念明信片':'已抵达 '+views[id][0]", "t('五站集齐 · 在打卡面板保存纪念明信片'):choose('Reached ','已抵达 ')+name(id)")
 sub("const title=done.size===total?'Autumn trail complete':done.size+' of '+total;","const title=choose(done.size===total?'Autumn trail complete':done.size+' of '+total,done.size===total?'秋日五站 · 全部完成':'秋日五站 · '+done.size+' / '+total);")
 s=s.rstrip()[:-1]+"""
 const paint=campusLanguage.staticLabels($('hud'),'#journey,#journey h3,#journey p,#journey small,#postcard,#journey button.close');
 check.language=()=>{
  paint();progress();previous='';tag.hidden=true;
  for(const el of panel.querySelectorAll('[data-stop]'))el.querySelector('span').firstChild.data=name(el.dataset.stop);
 };
 return check
}
"""
 save('trail.js',s)
 s=load('light.js')
 sub("el.textContent=s;document.querySelector", "el.textContent=campusLanguage.t(s);el.dataset.step=s;document.querySelector")
 save('light.js',s)

