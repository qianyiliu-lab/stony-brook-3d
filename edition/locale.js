// Language changes stay in this WebGL session. URL preference overrides the saved choice.
const campusLanguage=(()=>{
 const names={
 '载入进度':'Loading progress','光落庭间':'Courts of Light','载入地形与建筑数据':'Loading terrain and buildings',
 '石溪大学主校区 · 非官方三维漫游':'West Campus · Independent 3D tour',
 '画面与声音':'View and sound','切换时段 · L':'Change lighting · L','夕照':'Sunset','蓝调':'Dusk','日光':'Day',
 '原创配乐 · 光落庭间':'Original score · Courts of Light II','配乐 关':'Music off','配乐 开':'Music on','音频不可用':'No audio',
 '操作说明':'Tour controls','操作':'Help','全屏':'Full screen','关闭':'Close','探索校园':'Explore West Campus',
 '选择地点':'Choose a place','关闭地点列表':'Close places','去哪里 ⌃':'Places ⌃','上一个':'Previous view','下一个':'Next view',
 '进入步行':'Walk','切到飞行':'Fly','上岸步行':'Walk ashore','▶ 导览':'▶ Tour','Ⅱ 停止':'Ⅱ Stop',
 '校园鸟瞰图，点击可前往该区域':'Campus map. Select a location to view it from above.','来源':'Credits','显示界面':'Show controls',
 '自由探索':'Free camera','到室外 ↗':'Go outside ↗','进楼看看 ↗':'Go inside ↗','跟拍水鸟 ↗':'Follow birds ↗','回到岸上':'Pond bank',
 '室内漫游 ↗':'Interiors ↗','水景特写 ↗':'Water views ↗','校园':'Campus','室内':'Indoors','水景':'Water',
 '在「去哪里」选择室内、校园或水景。进入室内后可沿走廊和楼梯走动。选择池塘水鸟会贴近水面跟拍，拖动画面能改变跟拍角度。':'Open Places to visit a building, explore campus or follow waterbirds on Roth Pond. Indoors, walk along corridors and up the stairs.',
 '拖动旋转视线，滚轮或双指缩放。使用 WASD、箭头键或触屏方向键移动，按 Shift 加速。飞行时 Q / E 控制高度。点小地图可俯瞰校园。':'Drag to look around. Scroll or pinch to zoom. Move with WASD, the arrow keys or the touch pad. Hold Shift to speed up. Use Q and E to change altitude in flight. Tap the map for an aerial view.',
 '双击画面回到当前机位。按 H 隐藏界面，空格切换导览，F 切换步行，L 更改光线。打卡面板内可保存当前视角的明信片。':'Double-click to reset the camera. Press H to hide controls, Space for a tour, F to walk, L for lighting and M for places. Open Trail to save a postcard.',
 '室内仅覆盖部分公共空间。高程、地图和公开影像的年代不同，局部为艺术推演。请勿用于现实导航。':'Interiors cover selected public areas. Source dates vary and some details are estimated. For virtual exploration only.',
 '走近喷泉，看看水弧与落叶。':'Walk up to the fountain among the autumn leaves.',
 '从南广场步入图书馆长廊。':'Enter the library gallery from the south plaza.',
 '沿草坪阶梯走向艺术中心。':'Take the lawn steps toward the arts center.',
 '走近红色门廊，抬头看八角塔。':'Look up at the tower from the red gateway.',
 '到池边找一找加拿大雁。':'Look for Canada geese along the shore.',
 '秋日五站':'Five stops in fall','关闭打卡面板':'Close the trail',
 '选一站，向前走进目标 8 米内即可盖章。':'Pick a stop. Walk to within 8 m to earn a stamp.',
 '保存当前视角的明信片 ↗':'Save this view as a postcard ↗','明信片生成失败，请重试':'Please try saving your postcard again.',
 '五站集齐 · 在打卡面板保存纪念明信片':'All five stops visited. Save a postcard in Trail.',
 '铺设地形与道路':'Shaping the terrain and roads','搭建地标、剧院与阅览室':'Building the theater and reading rooms',
 '载入乔木与湖岸植被':'Planting the campus and pond edges','绑定人物与水鸟动作':'Animating people and waterbirds',
 '加载石材、砖墙与玻璃':'Applying stone, brick and glass','计算天光与立面反射':'Lighting the campus',
 '绘制第一帧':'Rendering the first view','进入石溪大学':'Entering West Campus','展开校园模型与材质':'Unpacking geometry and materials',
 '重新载入':'Reload','场景加载失败':'Scene could not load','文件不完整':'Incomplete file',
 '请使用新版 Chrome、Edge、Safari 或 Firefox 打开网页':'Please use a current version of Chrome, Edge, Safari or Firefox.'
 };
 const config=new URL(location.href);let pref=config.searchParams.get('lang');
 if(!pref)try{pref=localStorage.getItem('sbu-tour-language')}catch{}
 let en=!['zh','zh-CN'].includes(pref);
 const t=s=>en?names[s.replace(/\s+/g,' ').trim()]||s:s;
 const choose=(english,zh)=>en?english:zh;
 function apply(){
   document.documentElement.lang=en?'en':'zh-CN';
   document.title=choose('Courts of Light · Stony Brook 3D','光落庭间 · 石溪大学三维漫游');
 }
 function button(btn,draw){
   const paint=()=>{
     btn.textContent=choose('中文','EN');btn.lang=choose('zh-CN','en');
     btn.setAttribute('aria-label',choose('Switch to Chinese','切换到英文'));btn.title=btn.getAttribute('aria-label');
   };
   paint();
   btn.onclick=()=>{
    en=!en;apply();paint();
    try{localStorage.setItem('sbu-tour-language',en?'en':'zh')}catch{}
    const u=new URL(location.href);u.searchParams.set('lang',en?'en':'zh');
    try{history.replaceState(null,'',u.href)}catch{}
    draw();
   };
 }
 function staticLabels(root,selector){
   const setters=[];
   for(const e of root.querySelectorAll(selector)){
    for(const key of ['aria-label','title'])if(e.hasAttribute(key)){
     const value=e.getAttribute(key);setters.push(()=>e.setAttribute(key,t(value)))
    }
    for(const node of e.childNodes)if(node.nodeType===3){
     const s=node.data;if(names[s.replace(/\s+/g,' ').trim()])setters.push(()=>node.data=t(s))
    }
   }
   const draw=()=>setters.forEach(f=>f());draw();return draw
 }
 apply();
 return {t,choose,button,staticLabels,get en(){return en}};
})();

