// Printed matter, reading props and computer hardware for both reading rooms.
// The exhibition graphics, study material and screen mockups are original set dressing.
function melvilleDeskDetails(A){
 const {T,root,f,PI,co,si,local,texture,material,B,Q,rod,round,turned,matt,resin,white,paper,cloth,chrome,brass}=A;
 const ink='#222c37',red='#a02c3e',chalk='#f7f3e9',teal='#007769',sand='#efcb7c',sea='#25536d';
 const palettes=[
    ['#e6d8bb','#994235','#182f3e','#cf9957'],
    ['#172a40','#dad7ce','#df6f42','#748fa6'],
    ['#304c44','#eddcb9','#d9926e','#78a8a0'],
    ['#e4e2db','#272933','#b32b34','#85869b'],
    ['#eae5cf','#374963','#aa4839','#82b2ac'],
    ['#93473c','#faeaca','#212a31','#c58a56'],
    ['#274056','#e4f0ec','#e5c179','#6fa1b0'],
    ['#e4d9ca','#5e333a','#264566','#b66746']
 ];
 // This generator has its own seed so changing the artwork cannot move a chair.
 let rng=613967,serial=0;
 const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/4294967296);
 function pen(g){
   const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   const text=(txt,x,y,sz,c=ink,w=1000,weight=400,font='"Segoe UI",Arial,sans-serif')=>{
     g.fillStyle=c;g.font=weight+' '+sz+'px '+font;g.textAlign='left';g.textBaseline='alphabetic';g.fillText(txt,x,y,w)
   };
   const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()};
   const path=(pts,c,w=1,closed=false)=>{
     g.beginPath();for(let i=0;i<pts.length;i++)g[i?'lineTo':'moveTo'](...pts[i]);
     if(closed){g.closePath();g.fillStyle=c;g.fill()}
     else{g.lineWidth=w;g.strokeStyle=c;g.stroke()}
   };
   const chart=(x,y,w,h,variant,dark=false)=>{
     const fg=dark?'#91a3bf':'#8e9ba8',grid=dark?'#3e4a5b':'#e1e4e7';
     for(let j=0;j<=4;j++){
       rect(x,y+h*j/4,w,1.5,grid);text(String(4-j),x-17,y+h*j/4+5,12,fg)
     }
     for(let i=0;i<6;i++){
       const q=x+(w-15)*i/5;
       text(['Jan','Mar','May','Jul','Sep','Nov'][i],q,y+h+19,12,fg);
       rect(q,y,1,h,grid)
     }
     for(let i=0;i<2;i++){
       let pts=[];
       for(let k=0;k<=122;k++){
         const t=k/122;
         const z=.5+.149*si(t*8+variant+i*.57)+.092*co(t*23+i*.52)+.073*(random()-.5)+(i-.5)*.24;
         pts.push([x+w*t,y+h*z])
       }
       path(pts,(dark?['#80cfb9','#e8bd76']:[teal,red])[i],Math.max(w/165,1.8))
     }
   };
   const lines=(x,y,w,h,count,c)=>{
     for(let i=0;i<count;i++){
       const max=x+w*(i%5===4?.63:.985);let a=x;
       while(a+4<max){
         let ww=Math.min(max-a,w*(.028+.119*random()));
         rect(a,y+h*i,ww,h*.37,c);a+=ww+h*.32
       }
     }
   };
   return {rect,text,path,circle,chart,lines}
 }
 function atlas(title,cols,rows,draw,n=2048){
   const w=n/cols,h=n/rows;
   return texture(n,g=>{
     // Navigation tests provide a minimal 2D stub. Geometry is identical there.
     if(!g.save||!g.beginPath)return;
     const p=pen(g);
     for(let i=0;i<cols*rows;i++){
       g.save();g.translate(w*(i%cols),h*Math.floor(i/cols));
       g.beginPath();g.rect(0,0,w,h);g.clip();draw(i,g,p);g.restore()
     }
   },title)
 }
 function display(i,g,{rect,text,path,circle,chart,lines}){
   const dark=i===2||i===7;
   rect(0,0,1024,512,dark?'#172432':'#e4e7eb');
   rect(0,0,1024,25,dark?'#243144':'#2a313b');
   const title=['Research   /   Sources','Field notebook   /   Working draft','Notebook   /   Shoreline','Data   /   Observations','Field notebook   /   Methods','Course reader   /   Visual studies','Presentation   /   Landscape','Research   /   Visual analysis'][i];
   for(let j=0;j<3;j++)circle(19+j*14,13,4.35,['#d37066','#e6b35d','#74b293'][j]);
   text(title,76,18,14,'#d3d9e2',525,500);text('STUDY   /   '+String(i+1).padStart(2,'0'),903,18,12,'#d3d9e2');
   if(i===0){
     rect(0,25,1024,487,'#f9f9f7');rect(0,25,1024,73,'#852836');
     text('University Libraries',29,70,29,'white',318,600,'Georgia,serif');
     text('Discover     •     Databases     •     Journal finder     •     Research help',493,68,15,'#fdf0e4',487);
     rect(0,98,1024,71,'#e6ded1');rect(121,111,754,43,'#fff');
     text('Long Island Sound    /    coastal systems',136,138,19,ink,550);rect(762,111,115,43,red);text('Search',789,138,18,'white');
     text('Refine results',36,212,19,ink,184,600);
     for(let k=0;k<5;k++){
       rect(38,237+38*k,13,13,'#ced5d9');text(['Peer reviewed','Full text','Books','Articles','Maps'][k],62,249+38*k,16,sea)
     }
     ['Salt marshes of the North Shore','Mapping the Sound','Water, sediment and time','A coastal field notebook'].forEach((s,j)=>{
       const y=190+j*81;rect(264,y,42,59,[sea,red,teal,ink][j]);rect(269,y+10,29,2,chalk);
       text(s,326,y+15,21,sea,603,600);lines(326,y+27,478,10,2,'#889196');text('Available online',326,y+60,14,teal);
       rect(254,y+69,720,1.6,'#dededc')
     })
   }else if(i===2||i===7){
     rect(0,24,193,488,'#213145');text('WORKSPACE',21,57,16,'#c5cfdb',159,600);
     ['Field notes','Samples','Shoreline','Methods','Reports','Figures'].forEach((s,k)=>{if(k===2)rect(0,134,193,29,'#385574');text(s,34,84+34*k,16,'#c0d2e7')});
     text('Seasonal transects',233,84,33,'#ecf3ef',710,500);
     text('Surface profile    /    mean and uncertainty',235,115,18,'#99b8d2');
     if(i===2){
       const code=['t = np.linspace(0, 1, 120)','surface = np.interp(t, samples.x, samples.z)','limit = np.percentile(surface, 95)','plot(t, surface, color="sea")'];
       code.forEach((s,k)=>{text(String(k+1),235,161+k*21,15,'#668396');text(s,271,161+k*21,16,k===3?'#eed493':'#87d4c2',670,400,'Consolas,monospace')})
     }
     chart(267,i===2?257:162,658,i===2?161:242,i,true);
     rect(235,465,17,3,'#80cfb9');text('East shore',264,474,16,'#adbecb');rect(389,465,17,3,'#e8bd76');text('West shore',418,474,16,'#adbecb')
   }else if(i===3){
     rect(0,25,1024,70,'#e9edec');rect(0,25,1024,31,'#2a6757');text('File       Edit      Format       Insert       Data       View       Analysis',19,45,14,'#fff');
     text('Mean       12.0      /      Dataset 03',31,80,14,ink);
     rect(0,95,1024,417,'#fff');
     for(let j=0;j<16;j++)rect(0,95+j*27,1024,1,'#c3cbd0');
     for(let k=0;k<10;k++){
       rect(20+106*k,95,1,420,'#c3cbd0');text(String.fromCharCode(65+k),68+106*k,115,14,ink);
       for(let j=0;j<13;j++){
         if(j===0)rect(21+106*k,123,105,25,'#d6e9dd');
         text(j===0?['Site','Length','Depth','Mean','Slope','Range','Area','Delta','Total','Notes'][k]:k?(random()*67.92).toFixed(2):'SB–'+String(j).padStart(2,'0'),28+106*k,141+27*j,14,ink,93)
       }
     }
     rect(489,170,494,296,'#d8dbde');rect(489,167,491,295,'#fff');
     text('Transect summary',529,201,19,ink,410,600);chart(542,224,403,192,5)
   }else{
     rect(0,25,1024,44,'#fff');text('Document    •    Layout    •    Review    •    Export',24,53,15,ink);
     rect(0,69,174,443,'#d0d7dd');
     for(let k=0;k<4;k++){
       rect(28,88+k*117,116,101,k===0?'#ab4151':'#aebbc8');rect(31,91+k*117,110,95,'white');
       rect(39,101+k*117,59,4,ink);lines(40,113+k*117,92,6,10,'#9dabae')
     }
     rect(215,91,783,474,'#aeb7bd');rect(212,88,781,474,'#fff');
     if(i===6){
       rect(212,88,781,461,'#244b53');circle(820,233,92,sand);
       for(let k=0;k<5;k++){
         const p=[[212,532]];
         for(let x=212;x<1006;x+=7)p.push([x,316+42*k+35*si(.012*x+k)+19*co(.024*x+1.26*k)]);
         p.push([1000,532]);path(p,['#5b8d8e','#497677','#bd8056','#b6553a','#263844'][k],1,true)
       }
       text('The living edge',265,186,56,chalk,440,600,'Georgia,serif');text('Observing a changing shoreline',266,223,22,'#fff')
     }else{
       text(['','The geometry of a coastline','','','Light beneath the canopy','Reading the landscape'][i],255,154,37,ink,680,600,'Georgia,serif');
       text('FIELD OBSERVATIONS   /   NOTES AND DIAGRAMS',257,187,14,red,491,600);rect(255,204,692,2,'#cbd0d3');
       lines(256,228,295,14,20,'#737a80');
       if(i===5){
         rect(581,224,354,168,'#a8baa9');circle(835,289,40,'#f7dda8');
         for(let k=0;k<14;k++)path([[581,312+6*k],[651,267+5*k],[752,342+4*k],[848,296+5*k],[935,331+4*k]],sea,2)
       }else chart(613,246,294,121,i);
       text('Fig. 1    •    Seasonal profile',583,413,13,red);lines(582,435,358,13,5,'#777e84')
     }
   }
 }
 const monitors=atlas('Student displays',2,4,display);
 const lcd=material('LCD workstations',{map:monitors,emissiveMap:monitors,emissive:0xdfefff,emissiveIntensity:.441,roughness:.286});
 function printed(m,P,R,S,U,cell,cols,rows,pad=.003,color=0xffffff){
   Q(m,P,R,S,U,color);
   const b=f.part(m),u=(cell%cols)/cols,v=1-Math.floor(cell/cols)/rows;
   b.t.splice(b.t.length-8,8,u+pad,v-1/rows+pad,u+1/cols-pad,v-1/rows+pad,u+1/cols-pad,v-pad,u+pad,v-pad)
 }

 function sheet(i,g,{rect,text,path,circle,chart,lines}){
   const [bg,fg,accent,minor]=palettes[i%8],bottom=684;
   if(i>=8){
     rect(0,0,512,bottom,'#f9f6eb');rect(38,40,436,1.4,'#858478');
     text(i<10?'The shore and its setting':'Measuring the canopy',40,30,13,ink,360,400,'Georgia,serif');text('0'+(i+8),439,30,12,red);
     if(i%2===0){
       text(i===8?'Surface currents':'A forest profile',42,96,41,ink,405,500,'Georgia,serif');
       text(i===8?'4.1     /     Variations across an estuary':'6.2     /     Seasonal change',44,126,17,red);
       lines(43,156,427,13,11,'#6a645b');chart(78,330,373,146,i);text('Figure     /     Annual comparison',44,521,14,sea);
       lines(43,544,427,13,8,'#6a645b')
     }else{
       lines(42,76,208,12,26,'#6a645b');lines(264,76,206,12,48,'#6a645b');
       rect(42,410,200,159,'#94b1ab');
       for(let j=0;j<12;j++){
         const points=[];for(let k=0;k<=36;k++)points.push([48+k*5.2,469+6.2*j+22*co(k*.193+j*.11)+14*si(k*.217+j*.04)]);
         path(points,sea,1.5)
       }
       text('Field profile  /  02',44,593,14,sea);lines(44,612,204,12,4,'#6a645b')
     }
     return
   }
   rect(0,0,512,bottom,bg);
   const title=['On the Sound','Under one sky','In the stacks','Built forms','Passing time','Late October','Tidal field','By the bay'][i];
   const sub=['Long Island   /   Shorelines','Celestial charts','A library in motion','Campus architecture','Oral histories','Student work   /   Color','Student work   /   Line','Student work   /   Space'][i];
   const imprint=i<5?'UNIVERSITY ARCHIVES':'STUDENT EXHIBITION';
   text(imprint,35,53,15,fg,325,700);rect(35,71,439,2,fg);
   text('0'+(i+1),428,54,23,fg,44,500);text(title,32,148,58,fg,453,500,'Georgia,serif');
   text(sub,36,181,19,fg,442,500);rect(35,608,439,2,fg);
   text('STONY BROOK    /    UNIVERSITY LIBRARIES',36,646,15,fg,444,600);
   g.save();g.beginPath();g.rect(35,217,439,365);g.clip();
   if(i===0||i===7){
     rect(34,216,444,370,minor);circle(334,334,74,bg);
     for(let j=0;j<7;j++){
       const pts=[[24,592]];
       for(let x=26;x<492;x+=6)pts.push([x,363+j*34+44*si(x*.013+j*.76)+18*co(x*.023+j*.19)]);
       pts.push([493,593]);path(pts,[fg,accent,bg,minor,fg,accent,fg][j],1,true)
     }
   }else if(i===1){
     const X=257,Y=412;
     for(let j=0;j<210;j++)circle(38+431*random(),220+358*random(),.55+1.7*random(),fg);
     for(let r=44;r<207;r+=29){
       g.beginPath();g.arc(X,Y,r,0,PI*2);g.strokeStyle=minor;g.lineWidth=.9;g.stroke()
     }
     for(let j=0;j<8;j++){const a=j*PI/8;path([[X-220*co(a),Y-220*si(a)],[X+220*co(a),Y+220*si(a)]],minor,.68)}
     circle(X,Y,46,accent);circle(X-17,Y-11,42,bg);
     path([[82,462],[140,358],[231,313],[311,360],[382,331],[438,380]],fg,2.6);
     for(let [x,y] of [[82,462],[140,358],[231,313],[311,360],[382,331],[438,380]])circle(x,y,5,fg)
   }else if(i===2){
     for(let j=0;j<3;j++){
       let k=40;
       while(k<435){
         const w=8+19*random(),h=56+48*random(),c=[fg,minor,accent][(random()*3)|0],y=333+j*118;
         rect(k,y-h,w,h,c);rect(k+2,y-h+12,w-4,2,bg);rect(k+2,y-14,w-4,6,bg);k+=w+4
       }
       rect(35,335+j*118,438,3,fg)
     }
   }else if(i===3){
     circle(386,302,77,accent);rect(35,356,437,222,fg);
     for(let j=0;j<11;j++){
       let x=39+j*42;
       path([[x,359],[x+20,343],[x+41,359],[x+41,568],[x+33,562],[x+33,379],[x+22,374],[x+11,379],[x+11,562],[x,569]],bg,1,true);
       for(let k=0;k<5;k++)rect(x+12,401+k*36,20,1.6,minor)
     }
     rect(83,274,215,59,fg);rect(83,340,216,14,minor);
     for(let j=0;j<8;j++)rect(90+j*26,284,16,39,bg)
   }else if(i===4){
     for(let j=0;j<115;j++){
       let h=18+141*Math.abs(si(.135*j)*co(.045*j))*(.24+.76*random());
       rect(35+j*3.9,397-h,2.83,h*2,[accent,fg,minor][Math.floor(j/39)])
     }
     rect(35,396,438,1,fg)
   }else if(i===5){
     circle(240,386,159,minor);
     for(let j=0;j<13;j++){
       const x=30+j*36;
       path([[246,581],[x,304+64*co(j*.9)]],fg,2.5);
       for(let k=0;k<5;k++){
         const u=x+random()*35-15,v=280+111*co(j*.85)+44*random();
         path([[u-24,v],[u-6,v-17],[u+33,v-8],[u-4,v+12]],k%2?fg:accent,1,true)
       }
     }
   }else{
     for(let j=0;j<37;j++){
       const pts=[];
       for(let x=20;x<495;x+=3)pts.push([x,238+9*j+32*si(x*.026+j*.33)+38*co(x*.012+j*.04)]);
       path(pts,j%5===0?accent:j%3===1?minor:fg,j%5===0?3.3:1.53)
     }
   }
   g.restore()
 }
 const prints=atlas('Archives, student exhibition and open books',4,3,sheet);
 const stock=material('matte press sheets',{map:prints,roughness:.865});
 function exhibit(x,y,z,a,w,h,i,framed=true){
   const L=local(x,z,a);
   if(framed){
     B(matt,0x453c33,...L(0,y,.024),w+.194,h+.2,.052,a,.008);
     B(paper,0xebe4d3,...L(0,y,.055),w+.165,h+.173,.014,a);
   }
   const d=framed?.065:0;
   printed(stock,L(-w*.5,y-h*.5,d),L(w*.5,y-h*.5,d),L(w*.5,y+h*.5,d),L(-w*.5,y+h*.5,d),i,4,3);
   if(framed){
     B(paper,0xf0ebdf,...L(w*.5-.021,y-h*.5-.191,.013),.239,.098,.021,a);
     for(let k=0;k<3;k++)B(matt,0x504a3e,...L(w*.5-.033-(k===2?.024:0),y-h*.5-.173-.017*k,.024),k===2?.131:.179,k===0?.010:.004,.002,a)
   }
 }

 const rows=[
   ['Esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','Del','Home','End'],
   ['~','1','2','3','4','5','6','7','8','9','0','-','=','Back','PgUp'],
   ['Tab','Q','W','E','R','T','Y','U','I','O','P','[',']','|','PgDn'],
   ['Caps','A','S','D','F','G','H','J','K','L',';',"'","Enter"],
   ['Shift','Z','X','C','V','B','N','M',',','.','/','Shift','↑'],
   ['Ctrl','Fn','Alt',' ','Alt','Ctrl','←','↓','→']
 ];
 const shelfColors=['#444947','#5c4038','#926e4c','#727b68','#475762','#76605e','#be9e6a','#3a3741','#542d31','#233452','#474e59','#8b483e'];
 const titles=['GEOGRAPHY','ECOLOGY','ISLANDS','JOURNAL','MODERN ART','REVIEW','LANDSCAPE','VOLUME','LETTERS','THE SOUND','RESEARCH','ANNUAL'];
 function legends(g){
   if(!g.save||!g.beginPath)return;
   const {rect,text}=pen(g);rect(0,0,1536,768,'#303237');
   for(let j=0;j<rows.length;j++)rows[j].forEach((s,i)=>{
     g.save();g.translate(i*96,j*128);rect(0,0,96,128,(i+j)%4===1?'#343639':'#303236');
     g.font='500 '+(s.length===1?43:26)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f2f0e5';
     g.fillText(s,48,63,74);
     if(s==='J'||s==='F')rect(33,102,29,4,'#8e928e');g.restore()
   });
   for(let k=0;k<32;k++){
     const c=shelfColors[k%shelfColors.length],foil=k%3===0?'#edcd8d':'#e3d6b0';
     g.save();g.translate(96*(k%16),768+384*Math.floor(k/16));
     rect(0,0,96,384,c);
     rect(5,0,3,384,'rgba(255,235,191,.17)');rect(87,0,5,384,'rgba(0,0,0,.2)');
     if(k%4!==2)for(let n of [21,27,258])rect(9,n,77,2,foil);
     g.save();g.translate(40,47);g.rotate(PI*.5);
     text(titles[(k*5+1)%titles.length],0,0,22,foil,192,600,'Georgia,serif');g.restore();
     text(String(1+(k*7)%28).padStart(2,'0'),31,284,19,foil,48,600,'Georgia,serif');
     if(k%9!==5){
       rect(6,296,84,67,'#dfdbc3');rect(7,343,82,6,k%2?'#9a3b36':'#577168');
       text(['NA','HH','PN','QE','PF','DS'][k%6]+' '+(180+k*23),13,318,16,ink,69,500,'Consolas,monospace');
       text('.'+String.fromCharCode(65+k%26)+(322+k),13,337,16,ink,69,500,'Consolas,monospace')
     }
     g.restore()
   }
 }
 const lettering=texture(1536,legends,'Shelf marks and key legends');
 const register=material('cloth spine and foil',{map:lettering,roughness:.708});
 function spine(L,u,y,z,w,h,i){
   const x1=u-w*.5,x2=u+w*.5;
   printed(register,L(x1,y,z),L(x2,y,z),L(x2,y+h,z),L(x1,y+h,z),32+(i%32),16,4,.0013)
 }
 const keyMat=material('ABS keycaps',{map:lettering,roughness:.545});
 const instances=[];
 function keyset(){
   if(!instances.length)return;
   const arr={p:[],n:[],c:[],i:[],t:[]};
   const unit=(s,j)=>j===0?1:s===' '?6.15:s==='Shift'?2.33:s==='Enter'?2.1:s==='Caps'?1.81:s==='Tab'?1.45:s==='Back'?1.76:s.length>1?1.23:1;
   rows.forEach((keys,j)=>{
     const pitch=.348/keys.reduce((q,k)=>q+unit(k,j),0),dz=.0186,d=.00828;
     let edge=-.174;
     keys.forEach((s,i)=>{
       const w=pitch*unit(s,j)/2-.0013,x=edge+w+.0013,z=dz*(j-2.5);edge+=2*(w+.0013);
       const q=.00139,vertices=[[-w+q,d],[w-q,d],[w,d-q],[w,-d+q],[w-q,-d],[-w+q,-d],[-w,-d+q],[-w,d-q]];
       const center=f.pt(arr,x,.005,z,0,1,0,0xffffff,(i+.5)/16,1-(j+.5)/12);
       for(let l=0;l<=1;l++)for(let v=0;v<8;v++){
         const [dx,dz]=vertices[v],u=dx/w,t=dz/d;
         let nx=Math.sign(dx)*(Math.abs(dx)===w?1:.416),nz=Math.sign(dz)*(Math.abs(dz)===d?1:.416),ny=l?.25:1.61;
         const b=Math.hypot(nx,ny,nz);
         f.pt(arr,x+dx+l*u*.00062,l?0:.005,z+dz+l*t*.00062,nx/b,ny/b,nz/b,l?0x747579:0xe2e4e1,(i+.5+.455*u)/16,1-(j+.5+.455*t)/12)
       }
       for(let v=0;v<8;v++){
         const p=center+1+v,r=center+1+(v+1)%8;
         arr.i.push(center,p,r,p,p+8,r+8,p,r+8,r)
       }
     })
   });
   const geo=new T.BufferGeometry();
   for(let [name,field,k] of [['position','p',3],['normal','n',3],['color','c',3],['uv','t',2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr[field],k));
   geo.setIndex(arr.i);
   const obj=new T.InstancedMesh(geo,keyMat,instances.length);
   obj.name='Melville • sculpted keycaps';obj.userData.skipContact=true;obj.castShadow=false;obj.receiveShadow=true;
   instances.forEach((m,i)=>obj.setMatrixAt(i,m));obj.computeBoundingSphere();root.add(obj)
 }
 function mouse(L,y,a){
   const [x,,z]=L(.258,0,.182),small=local(x,z,a+.083);
   const low=0x292c31;
   B(matt,low,...small(0,y+.009,0),.062,.017,.101,a+.083,.0085);
   B(resin,0x4a5055,...small(0,y+.018,.008),.059,.025,.083,a+.083,.012);
   for(let s of [-1,1])B(matt,0x45494e,...small(.015*s,y+.019,-.022),.028,.018,.054,a+.083,.007);
   B(matt,low,...small(0,y+.027,-.028),.006,.008,.019,a+.083,.003)
 }
 function cord(L,points,r=.00225){
   for(let i=1;i<points.length;i++)rod(matt,0x282a2c,L(...points[i-1]),L(...points[i]),r,r,5,false)
 }
 function flask(x,y,z,c,i){
   const metal=i%3===1,cap=i%4===0?0xddd6c8:0x272c31;
   if(metal){
     turned(chrome,c,x,y,z,[[0,.031],[.005,.035],[.155,.035],[.164,.032],[.178,.021],[.196,.021]],12);
     round(chrome,0xa09b92,x,y+.185,z,.023,.008,12);round(matt,cap,x,y+.193,z,.024,.022,12)
   }else{
     const h=i%2?.157:.134;
     round(paper,0xe5dbc8,x,y,z,.033,h,16,.045);
     round(cloth,c,x,y+.049,z,.039,.063,16,.044);
     round(matt,cap,x,y+h-.005,z,.048,.011,18);
     round(matt,cap,x,y+h+.006,z,.045,.008,18,.042);
     round(resin,0xaba69e,x,y+h+.014,z,.034,.001,14);B(matt,0x161719,x,y+h+.015,z+.034,.017,.002,.005)
   }
 }

 function power(L,y,d,a){
   B(matt,0x585852,...L(d,y+.002,0),.306,.008,.085,a,.003);
   B(resin,0x303332,...L(d,y+.005,0),.292,.005,.071,a);
   for(let s of [-1,1]){
     for(let k=0;k<2;k++){
       const p=s*(.088+k*.037);
       B(matt,0x707572,...L(d+p,y+.009,0),.032,.006,.044,a);
       for(let t of [-1,1])B(matt,0x242827,...L(d+p+.006*t,y+.0124,-.006),.003,.001,.012,a);
       B(matt,0x242827,...L(d+p,y+.0124,.009),.005,.001,.006,a)
     }
     B(chrome,0x999792,...L(d+s*.056,y+.009,0),.019,.006,.041,a);
     for(let side of [-1,1])B(matt,0x1b2529,...L(d+s*.056,y+.0124,side*.009),.014,.001,.005,a)
   }
 }
 function document(L,y,a,turn){
   const col=[0x964037,0x284553,0x49695e,0xa77833][turn%4],w=.158,d=.218;
   B(cloth,col,...L(0,y+.001,0),2*w+.016,.002,d+.009,a);
   B(cloth,0x46353a,...L(0,y+.006,0),.011,.009,d+.007,a);
   for(let s of [-1,1]){
     const page=8+((turn>>1)%2)*2+(s>0?1:0);
     B(paper,0xe6dfd1,...L(s*.082,y+.005,0),w,.006,d,a);
     for(let k=0;k<4;k++)B(paper,k%2===0?0xd0c4a9:0xeae4d1,...L(s*.082,y+.0029+.00137*k,.1095),w-.002,.0008,.0008,a);
     const arc=t=>.0086+.0049*Math.exp(-Math.pow((t-.17)*3.8,2))-.0017*Math.exp(-t*14);
     for(let k=0;k<8;k++){
       const t0=k/8,t1=(k+1)/8,beg=s===1?t0:t1,end=s===1?t1:t0;
       const left=L(s*(.003+beg*w),y+arc(beg),d*.5),right=L(s*(.003+end*w),y+arc(end),d*.5);
       Q(stock,left,right,L(s*(.003+end*w),y+arc(end),-d*.5),L(s*(.003+beg*w),y+arc(beg),-d*.5),0xffffff);
       const u0=(page%4)*.25+.003,t=1-(page/4|0)/3-.003,part=f.part(stock);
       const u=u0+(s>0?k:7-k)/8*.244,v=u+.244/8;
       part.t.splice(part.t.length-8,8,u,t-.327,v,t-.327,v,t,u,t)
     }
   }
   B(paper,0xd29261,...L(-.165,y+.0067,-.064),.036,.0015,.016,a);
   B(paper,0xb1b868,...L(.165,y+.0067,.072),.033,.0015,.019,a);
   const P=t=>L(.219-.041*t,y+.0062,-.071+.132*t);
   rod(matt,0x19374d,P(0),P(1),.0056,.0054,8);
   rod(chrome,0x989384,P(.01),P(-.115),.0056,.001,8);
   rod(chrome,0xb0aaa0,P(.73),P(.78),.0058,.0058,8);
   rod(chrome,0xb0aaa0,P(1),P(1.048),.0044,.0044,8)
 }
 function station(x,y,z,a,kind,pick,shade,jitter){
   const L=local(x,z,a),turn=serial++;
   if(kind===3){document(L,y,a,turn);return}
   if(kind===0){
     const w=jitter,d=w*1.38,angle=a+.089*si(turn*8.3),P=local(x,z,angle);
     B(cloth,shade,...P(0,y+.002,0),w+.006,.004,d+.006,angle);
     B(paper,0xe8dfcc,...P(.002,y+.017,0),w,.027,d,angle);
     B(cloth,shade,...P(0,y+.032,0),w+.006,.004,d+.006,angle);
     B(cloth,shade,...P(-w/2,y+.016,0),.007,.033,d+.005,angle);
     printed(stock,P(-w*.498,y+.0346,d*.5),P(w*.498,y+.0346,d*.5),P(w*.498,y+.0346,-d*.5),P(-w*.498,y+.0346,-d*.5),turn%8,4,3);
     return
   }
   const pc=kind===2;
   const W=pc?.528:.356,H=pc?.301:.226,base=pc?.15:.013,depth=pc?.019:.009;
   let tilt=pc?.069:.191,Y=y+base+H*.5,Z=pc?-.075:-.115-H*.5*si(tilt);
   const P=(X,h,d)=>L(X,Y+co(tilt)*h+si(tilt)*d,Z-si(tilt)*h+co(tilt)*d);
   if(pc){
     B(chrome,pick,...L(0,y+.006,-.058),.279,.011,.183,a,.005);
     B(chrome,0x898b85,...L(0,y+.146,-.122),.066,.27,.036,a,.007);
     B(matt,0x37393a,...L(0,y+.255,-.112),.114,.107,.044,a,.004);
     round(matt,0x383837,...L(.066,y+.0009,-.197),.018,.002,12);
     B(matt,0x212427,...L(.01,y+.0083,.193),.365,.0164,.123,a,.005);
     mouse(L,y,a);
     cord(L,[[.04,y+.012,.134],[.063,y+.005,.097],[.116,y+.003,.083],[.156,y+.0025,.068],[.176,y+.0025,.041],[.179,y+.0025,-.071],[.172,y+.0025,-.121],[.153,y+.0025,-.153],[.113,y+.0025,-.175],[.072,y+.0035,-.194]]);
     cord(L,[[.028,y+.21,-.128],[.042,y+.109,-.148],[.043,y+.031,-.154],[.047,y+.012,-.16],[.059,y+.005,-.178],[.063,y+.0035,-.195]])
   }else{
     B(chrome,pick,...L(0,y+.008,0),.357,.015,.25,a,.006);
     B(matt,0x292a2c,...L(0,y+.016,-.014),.315,.0025,.126,a);
     B(matt,0x63676b,...L(0,y+.0155,.085),.121,.001,.062,a);
     B(resin,0x999b9e,...L(0,y+.0163,.085),.117,.001,.058,a);
     for(let s of [-1,1]){
       rod(chrome,0x6d6d70,L(s*.088,y+.016,-.116),L(s*.148,y+.016,-.116),.006,.006,9);
       for(let k=0;k<7;k++)B(matt,0x3a3c3e,...L(.165*s,y+.0159,-.066+.013*k),.003,.001,.009,a)
     }
   }
   const p=L(pc?.01:0,y+(pc?.01655:.01729),pc?.193:-.014);
   const tr=new T.Matrix4().makeRotationY(-a).scale(new T.Vector3(pc?1:.879,pc?.96:.735,pc?1:.978));
   tr.setPosition(...p);instances.push(tr);
   const half=W*.5,dh=H*.5,dd=depth*.5,frame=pc?0x282d30:pick;
   Q(matt,P(-half,-dh,dd),P(half,-dh,dd),P(half,dh,dd),P(-half,dh,dd),pc?frame:0x212326);
   Q(matt,P(half,-dh,-dd),P(-half,-dh,-dd),P(-half,dh,-dd),P(half,dh,-dd),frame);
   Q(chrome,P(-half,dh,dd),P(half,dh,dd),P(half,dh,-dd),P(-half,dh,-dd),frame);
   Q(matt,P(-half,-dh,-dd),P(half,-dh,-dd),P(half,-dh,dd),P(-half,-dh,dd),frame);
   for(let s of [-1,1])Q(matt,P(s*half,-dh,s*dd),P(s*half,-dh,-s*dd),P(s*half,dh,-s*dd),P(s*half,dh,s*dd),frame);
   const u=half-(pc?.008:.007),v=dh-(pc?.011:.009),d=dd+.00091;
   // Desktops and personal computers share the same printed study references.
   const id=kind===1?(turn*3+2)%8:(turn*5+1)%8;
   printed(lcd,P(-u,-v,d),P(u,-v,d),P(u,v,d),P(-u,v,d),id,2,4,.0019);
   const webcam=P(0,dh-.0045,dd+.001);
   rod(resin,0x394354,webcam,P(0,dh-.0045,dd+.0019),.00194,.00194,9,true);
   if(pc)Q(resin,P(u-.018,-dh+.003,d),P(u-.008,-dh+.003,d),P(u-.008,-dh+.005,d),P(u-.018,-dh+.005,d),0x9cceae)
 }
// A low reading bar gives each shared table a warm line of task light.
 const opal=material('opal lamps / task',{emissive:0xffdfb1,emissiveIntensity:3.3,roughness:.375});
 const beam=texture(128,g=>{
   if(!g.createRadialGradient)return;
   const v=g.createRadialGradient(64,64,0,64,64,64);
   v.addColorStop(0,'rgba(253,201,131,.45)');v.addColorStop(.42,'rgba(248,183,112,.24)');v.addColorStop(1,'rgba(238,170,104,0)');
   g.fillStyle=v;g.fillRect(0,0,128,128)
 },'Task pool');
 const warm=material('Light pools / reading lamps',{map:beam,emissiveMap:beam,emissive:0xffbd7d,emissiveIntensity:1,transparent:true,depthWrite:false,opacity:.657,roughness:.72});
 function readingLamp(L,y,a,x,w){
   const length=Math.min(w-.41,1.169),side=.5*length-.067;
   for(const s of [-1,1]){
     const t=x+side*s;
     round(chrome,0x827a68,...L(t,y,0),.044,.013,12);
     round(brass,0xa28354,...L(t,y+.012,0),.012,.408,10);
     round(chrome,0x756c5b,...L(t,y+.398,0),.023,.044,10)
   }
   B(matt,0x46504f,...L(x,y+.458,0),length,.064,.102,a,.019);
   B(brass,0xa38558,...L(x,y+.441,0),length+.006,.011,.108,a,.004);
   for(let k=-1;k<=1;k+=2)B(opal,0xf8f6e7,...L(x,y+.422,k*.024),length-.076,.019,.042,a,.006);
   for(let s of [-1,1]){
     const h=y+.0017,z=s*.203;
     printed(warm,L(x-.79,h,z+.345),L(x+.79,h,z+.345),L(x+.79,h,z-.345),L(x-.79,h,z-.345),0,1,1)
   }
 }
 function baseboard(x,z,a,w,h){
    const L=local(x,z,a);
    B(matt,0x605e59,...L(0,h+.064,.018),w,.128,.031,a,.008);
    B(chrome,0x898984,...L(0,h+.131,.026),w,.009,.017,a);
    if(w<4)return;
    const n=Math.ceil(w/6);
    for(let k=0;k<n;k++){
      const t=w*((k+.5)/n-.5);
      B(resin,0xcac8c0,...L(t,h+.337,.012),.132,.121,.016,a,.005);
      for(let s of [-1,1]){
        const u=t+s*.029;
        B(white,0xe7e4dd,...L(u,h+.337,.022),.041,.082,.008,a);
        for(let v of [-1,1]){
           for(let j of [-1,1])B(matt,0x423e39,...L(u+.006*j,h+.342+.019*v,.0268),.004,.008,.001,a);
           B(matt,0x423e39,...L(u,h+.328+.019*v,.0268),.005,.005,.001,a)
        }
      }
    }
 }
 function wallTrack(x,z,a,y,n,gap){
   const L=local(x,z,a),span=gap*(n-1)+.708;
   B(matt,0x434242,...L(0,y-.054,.785),span,.047,.049,a,.008);
   for(let i=0;i<n;i++){
     const u=gap*(i-(n-1)/2);
     B(matt,0x372e29,...L(u,y-.123,.785),.034,.118,.036,a,.008);
     rod(matt,0x474747,L(u,y-.115,.816),L(u,y-.276,.723),.061,.061,14,true);
     rod(opal,0xfff1da,L(u,y-.275,.724),L(u,y-.28,.721),.052,.052,14,true)
   }
 }
 return {station,flask,exhibit,spine,power,readingLamp,baseboard,wallTrack,finish:keyset};
}
