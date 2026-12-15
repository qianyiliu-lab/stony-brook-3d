function melvilleReading(A,C){
 const {T,D,root,f,PI,tau,co,si,walls,lights,range,next,use,rgba,B,Q:drawQuad,rod,wall,local,label,roomLight,place,round,turned,chair,sideTable,workstation,table,plant,material,white,matt,oxide,carpet,oak,walnut,chrome,brass,upholstered,soft,resin,glass,paper,cloth,terrazzo,bulb,skylight,chromeBlue,screen,brick,tile}=A;
 const {floor,ceiling,restrict,guard,panel,lamp,pod,base:H,mezz:M}=C;
 const Q=(m,clr,a,b,c,d,...rest)=>drawQuad(m,a,b,c,d,clr,...rest);
 const nx=-53.418,nz=-35.266,ri=2.28,ro=4.06,rs=(ri+ro)*.5,nt=28;
 const mx=-82.135,mz=-44.74;
 const up=M-H,crr=-88.22,ash=0xdfdbce;
 const navy=0x3f454e,cream=0xd9d6cd,red=0xb2322c,concrete=0xd5d0be,clay=0x624730;
 const bookLinen=material('bindery',{roughness:.636});
 const libraryPalette=[0x385058,0x57332f,0x97783c,0x65766b,0x6c6358,0xc9b081,0x383e34,0x7a3231,0x202c44,0x393e52,0x543e30,0x987857];
 let spineSerial=0;
 function shelf(x,h,z,a,width,rows,e=1){
   const p=local(x,z,a),depth=.316;
   B(walnut,0x745537,...p(0,h+.155+rows*.151,-.151),width,.31+rows*.302,.026,a);
   for(let i=0;i<e+1;i++)B(oak,0xad906b,...p(width*(i/e-.5),h+.126+rows*.151,0),.046,.25+rows*.302,.327,a);
   for(let i=0;i<rows+1;i++){
      let Y=h+.184+.302*i;
      B(oak,0xc8a279,...p(0,Y,0),width,.029,depth,a);
      if(i===rows)continue;
      for(let k=0;k<e;k++){
        let q=-width*.5+k*width/e+.042,end=q+(width/e-.111)*range(.782,1);
        let main=use(libraryPalette);
        while(q+.045<end){
          let w=range(.022,.063),d=range(.155,.22),g=range(.178,.271),c=next()<.281?main:use(libraryPalette);
          B(bookLinen,c,...p(q+w/2,Y+.015+g*.5,.014),w-.002,g,d,a);
          B(paper,0xe1d6bc,...p(q+w/2,Y+.0151+g,.01),w-.009,.002,d-.017,a);
          const code=Math.floor(32*next()),deck=next();
          A.deskArt.spine(p,q+w*.5,Y+.015,d*.5+.0151,w-.0026,g,(code+spineSerial++)%32);
          q+=w
        }
      }
   }
   wall(x,z,width,.332,a,h,h+.26+rows*.302)
 }
 function column(x,z){
   B(white,0xe6e3db,x,4.516,z,.522,8.25,.534,0,.016,1,.78);
   B(matt,0x393836,x,.594,z,.537,.224,.548);
   B(matt,0x544e44,x,M+.056,z,.54,.112,.55);
   B(matt,0xaaa69c,x,8.248,z,.563,.054,.571);
   if((Math.round(-x)+Math.round(-z))%3===1){
     // Small room notices, paper inside a clear snap frame.
     const L=local(x,z,0);
     B(chrome,0x9e9991,...L(0,H+1.512,.269),.241,.319,.017,0,.006);
     B(paper,0xeae8df,...L(0,H+1.512,.279),.224,.299,.003);
     B(oxide,0x9a3540,...L(0,H+1.617,.281),.201,.034,.002);
     for(let j=0;j<7;j++){
       const w=.083+grain(j,Math.floor(x),17)*.105;
       B(matt,j===1?0x426d6b:0x84807b,...L(-.094+w*.5,H+1.573-j*.022,.281),w,j===1?.013:.005,.002)
     }
   }
   wall(x,z,.542,.553,0,.41,8.78)
 }
 function doorRays(x,z,y,angle,n){
    const L=local(x,z,angle);
    for(let i=0;i<n;i++){
      const d=(i-(n-1)*.5)*1.408;
      B(matt,0x232b2a,...L(d,y+.067,0),.267,.134,.732,angle,.021);
      B(glass,0xb3c2b4,...L(d,y+.802,0),.118,1.51,.682,angle,.018);
      B(chrome,0xa2a096,...L(d,y+1.482,0),.138,.111,.694,angle,.024);
      B(skylight,0xb3cf95,...L(d,y+1.496,.346),.074,.034,.018,angle);
      wall(...[L(d,0,0)[0],L(d,0,0)[2]],.17,.719,angle,y,y+1.526)
    }
 }
 // Ground level continues into the North Reading Room. The open void and
 // curved stair are registered to the north bay on the public floor plan.
 floor(terrazzo,0xd7cfbe,-91.68,-54.79,-37.18,-25.393,H,1.249);
 floor(carpet,navy,mx,mz,-49.18,nz,H+.006,1.138);
 const {grain,sat,marbling}=A.finishWork;
 // A charcoal field in alternating carpet-tile pile directions, edged in
 // warm grey. Keep the height submitted to both occupancy and AO exactly.
 for(let i=0;i<6*23;i++)next();
 const pad=(a,b,w,d,y,tint,turn=0)=>{
   const uv=[a/1.227,b/1.227],points=[[a,y,b],[a,y,b+d],[a+w,y,b+d],[a+w,y,b]];
   if(turn)points.push(points.shift());
   Q(carpet,tint,...points,1.227,uv)
 };
 for(let row=0;row<16;row++)for(let j=0;j<54;j++){
   const w=(-49.18-mx)/54,d=(nz-mz)/16,y=H+.012;
   const a=mx+w*j,b=mz+d*row;
   const border=row===0||row===15||j===0||j===53;
   const inlay=row===1||row===14||j===1||j===52;
   const r=(j+row)&1;
   const c=border?0x3d3f45:inlay?0x88837c:r?0x4b4f5b:0x454651;
   const noise=.922+.157*grain(j,row,41);
   const wear=.973+.059*marbling(j/54,row/16,12,4,29);
   pad(a,b,w,d,y,rgba(c,noise*wear),r)
 }
 restrict(-91.987,-54.89,-91.603,-25.396,H,8.713);
 restrict(-37.376,-54.79,-36.972,-25.301,H,8.81);
 restrict(-91.71,-25.771,-48.531,-25.389,H,8.83);
 restrict(-40.107,-25.689,-37.131,-25.354,H,8.818);
 // A real aperture, shared with relief/wings.js. Daylight crosses the
 // deep north reveal. It should remain possible to see trees from the chairs.
 {
   let post=-91.771;
   const ivory=0xdedcd4,sill=0xd8d5c6;
   const strip=(a,b,lo,hi)=>B(white,ivory,(a+b)/2,(lo+hi)/2,-54.914,b-a,hi-lo,.608);
   for(let j=0;j<7;j++){
     const X=-88.03+7.618*j,left=X-3.158,right=X+3.158;
     strip(post,left,H,8.716);
     strip(left,right,H,1.175);strip(left,right,3.489,5.557);strip(left,right,7.871,8.716);
     for(let y of [1.175,5.557]){
       for(let s of [-1,1]){
         B(white,ivory,X+3.164*s,y+1.157,-55.064,.094,2.326,.974);
         B(white,sill,X,y+1.157+1.157*s,-54.974,6.422,.075,1.316,0,.006);
       }
       // Blind heads, nylon controls, convector enclosures and air slots.
       B(matt,0xd4d0c6,X,y+2.278,-54.76,6.337,.128,.205);
       B(matt,0x928d86,X,y-.329,-54.525,6.059,.522,.266);
       for(let i=0;i<7;i++)B(white,0xbcbab4,X,y-.493+i*.048,-54.393,6.037,.024,.044);
       for(let i of [-1,0,1]){
         const x=X+i*2.092;
         const high=[.321,.041,.114,.059,.681,.121,.053,.203,.251][(4*j+3*i+6+(y<3?3:1))%9];
         B(white,0xc8c3b5,x,y+2.245-high*.5,-55.093,2.072,high,.025);
         B(chrome,0x969792,x,y+2.233-high,-55.089,2.081,.033,.041)
       }
     }
     post=right
   }
   strip(post,-37.02,H,8.716)
 }
 wall(-64.485,-54.662,54.12,.467,0,H,9);
 panel(-47.824,-25.61,0,1.501,H,3.055);
 panel(-40.764,-25.61,0,1.51,H,3.055);
 doorRays(-44.282,-26.274,H,0,4);
 const northBoundary=-49.08;
 // Upper level with an open rectangular well. Book collections are readable
 // as bindery, title foils and off-white labels, with no fictitious titles.
 for(let [x1,z1,x2,z2] of [[-91.68,-54.79,-37.19,mz],[-91.68,mz,mx,nz],[northBoundary,mz,-37.19,nz],[-91.68,nz,-37.19,-25.382]]){
   floor(carpet,0x968f81,x1,z1,x2,z2,M,1.159);
   ceiling(x1,z1,x2,z2,M-.449,4.521);
 }
 ceiling(-91.691,-54.763,-37.184,-25.392,8.271,5.09);
 function parapet(u,z,a,d){
   guard(u,z,a,d,1.017);
   B(white,0xdbd9d1,u,M-.275,z,d,.527,.183,a);
   B(matt,0x535660,u,M+.374,z,d,.014,.134,a)
 }
 parapet((mx+northBoundary)*.5,mz,0,northBoundary-mx);
 parapet(mx,(nz+mz)/2,PI/2,nz-mz);
 parapet(northBoundary,(nz+mz)/2,PI/2,nz-mz);
 parapet((mx+nx-ro)*.5,nz,0,nx-ro-mx);
 parapet((nx-ri+northBoundary)*.5,nz,0,northBoundary-nx+ri);
 // Half-bowl sconces, shield band and shaded lower shell. The softly
 // glowing face sits on a slim ledge proud of the plaster upstand.
 for(let i=0;i<5;i++)for(let v of [mz,nz]){
   const x=mx+.62+i*5.83,side=v===mz?1:-1;
   if(x>nx-ro-.388&&v===nz)continue;
   const angle=side>0?0:PI,L=local(x,v+side*.062,angle),Y=M+.389;
   const shell=(mat,col,profile)=>{
     const p=f.part(mat),n=14;
     for(let j=0;j<profile.length;j++){
       const [r,h]=profile[j],A=profile[Math.max(0,j-1)],C=profile[Math.min(j+1,profile.length-1)];
       const dx=C[1]-A[1],dy=A[0]-C[0],q=1/Math.hypot(dx,dy);
       for(let k=0;k<=n;k++){
         const t=PI*k/n,ct=co(t),st=si(t);
         const id=f.pt(p,...L(r*ct,Y+h,r*st),side*ct*dx*q,dy*q,side*st*dx*q,col,k/n,h);
         if(j&&k)p.i.push(id-n-2,id-1,id,id-n-2,id,id-n-1)
       }
     }
   };
   B(brass,0xa68a5c,...L(0,Y-.055,.001),.295,.092,.023,angle,.008);
   shell(bulb,0xfff1d3,[[.012,-.163],[.071,-.144],[.113,-.111],[.137,-.071],[.148,-.031],[.154,-.005]]);
   shell(brass,0xbba075,[[.152,-.019],[.159,-.009],[.159,.001],[.154,.006]]);
   shell(brass,0x8c795c,[[.012,-.171],[.051,-.161],[.071,-.145],[.072,-.139]]);
 }
 // A quiet grey inscription on the west parapet. No photograph is sampled.
 {
   const title=A.texture(1024,(ctx,n)=>{
     ctx.fillStyle='#ffffff';ctx.font='500 35px "Segoe UI",sans-serif';
     ctx.textAlign='center';ctx.textBaseline='middle';
     ctx.fillText('STONY BROOK FOUNDATION KNOWLEDGE COMMONS',n*.5,n*.5,1004)
   },'Knowledge Commons lettering');
   const ink=material('Anodised letterforms',{map:title,alphaTest:.429,roughness:.439,metalness:.13});
   const L=local(mx+.0584,(nz+mz)*.5,-PI*.5),y=M+.684,w=3.541;
   Q(ink,0x817d72,L(-w,y-.151,0),L(w,y-.151,0),L(w,y+.151,0),L(-w,y+.151,0));
   f.part(ink).t.splice(0,8,0,.479,1,.479,1,.521,0,.521)
 }
 for(let z of [-51.268,-44.871,-35.19,-29.364]){
   for(let j=0;j<7;j++){
     let x=-87.19+7.62*j;
     if(z===-35.19&&x>nx-ro-1.0&&x<nx+ro+.614)continue;
     column(x,z)
   }
 }
 melvilleNorthStair(A,{nx,nz,ri,ro,nt,H,up});
 plant(nx,H,nz-.572,2.494,.476);plant(nx-.93,H,nz-.521,1.43,.29);
 B(resin,0xf0ede6,-42.521,1.334,-30.333,6.771,.931,1.139,0,.107,1,.75);
 B(oak,0xdca875,-42.521,1.41,-30.333,6.864,.601,1.211,0,.044);
 B(oxide,red,-42.521,.731,-30.333,6.617,.5,1.104,0,.023);
 B(resin,0xf3f3e9,-42.521,1.829,-30.333,6.871,.068,1.28,0,.025);
 // Red floor inset, warm oak edge, grey modesty panel and transaction
 // shelf from the public entrance view of the reading room help desk.
 Q(carpet,0xb4373b,[-46.076,H+.0016,-31.025],[-46.076,H+.0016,-28.039],
     [-38.974,H+.0016,-28.039],[-38.974,H+.0016,-31.025],1.142);
 B(matt,0x393834,-42.521,H+.087,-29.763,6.697,.173,.041);
 B(resin,0xaca8a4,-42.521,1.013,-29.741,6.75,.781,.067,0,.009);
 B(oak,0xce9147,-42.521,1.617,-29.751,6.829,.379,.086,0,.009);
 B(walnut,0x5e412d,-42.521,1.762,-29.677,6.811,.029,.021);
 for(let j=0;j<7;j++)B(matt,0x817d76,-45.53+1.002*j,1.064,-29.705,.007,.655,.004);
 for(let sign of [-1,1]){
   B(oak,0xc78c49,-42.521+sign*3.336,1.123,-30.338,.166,1.261,1.201,0,.011);
   B(matt,0x4e4539,-42.521+sign*3.336,.521,-30.337,.159,.082,1.212)
 }
 for(let j=0;j<4;j++){
   const x=-45.59+2.04*j;
   B(oak,0xb78557,x,1.166,-30.946,.513,1.116,.026);
   for(let k=0;k<3;k++){
     const y=.772+k*.352;
     B(matt,0x6c5b46,x,y-.175,-30.962,.499,.011,.007);
     B(chrome,0xb2a288,x,y+.085,-30.978,.169,.017,.041)
   }
 }
 for(let j=0;j<2;j++){
   const x=-43.519+j*2.199;
   B(chrome,0x8e918f,x,1.887,-29.899,.252,.019,.149,0,.005);
   B(paper,0xf1efe7,x,2.046,-29.872,.221,.308,.016);
   A.deskArt.exhibit(x,2.046,-29.862,0,.207,.292,5-j,false)
 }
 wall(-42.521,-30.333,6.873,1.28,0,H,1.871);
 for(let u of [-44.63,-42.443,-40.36])workstation(u,1.867,-30.288,PI,2);
 label('ASK US',-42.521,1.391,-29.699,1.227,.311,0,'#923530');
 label('NORTH READING ROOM',-39.408,3.179,-25.804,3.298,.452,PI);
 for(let i=0;i<5;i++){
   const x=-77.866+i*4.932;
   table(x,H+.012,-42.221,0,2,false,i===1?[3,null,8]:i===3?[5,null,null,10]:[]);
   if(i%2===0){
     chair(x,H+.012,-38.492,.378,0xb02e2c,1,i===0?2:null);
     chair(x-.806,H+.012,-37.158,PI-.795,0x453e40,1);
     sideTable(x+.219,H+.012,-37.451,.483)
   }else{
     table(x,H+.012,-38.146,0,2,false,i===1?[0]:[])
   }
 }
 for(let z of [-48.173,-31.534])for(let i=0;i<4;i++){
   let x=-84.515+i*7.628;
   if(z===-31.534&&i===0)continue;
   table(x,H,z,0,3,true,i===1?[7,null,null,null,9]:[]);
   table(x,M,z,0,3,false,i===3?[6,1]:[]);
 }
 for(let i=0;i<4;i++){
   let x=-40.396-i*5.85;
   if(i<2)table(x,H,-39.237,PI/2,2,false,i===1?[1,8]:[]);
   table(x,M,-48.539,0,2,false,i===1?[3]:[])
 }
 for(let i=0;i<5;i++){
   let x=-85.829+i*7.606;
   shelf(x,M,-52.78,0,4.967,4,5)
 }
 panel(-84.551,-39.916,PI/2,8.861,H,3.962);
 panel(-87.937,-35.522,0,6.792,H,3.962);
 label('LEARNING LAB',-84.487,3.386,-40.463,2.731,.523,-PI/2);
 for(let j=0;j<2;j++)table(-88.1,H,-38.385-3.5*j,0,3,true);
 pod(-82.191,-26.533,PI);pod(-90.43,-28.09,-PI/2);
 place(12,-43.341,H,-31.54,-.081,'talk',null);
 plant(-48.576,H,-27.153,1.786,.382);
 for(let [u,v] of [[-61.421,-38.982],[-75.193,-40.51],[-51.935,-39.936],[-87.432,-44.586]]){
   roomLight('north void',u,7.865,v,152,15.14,0xfff7e8)
 }
 for(let X of [-46.03,-71.301])for(let Z of [-30.18,-48.93]){
   roomLight('reading task',X,4.108,Z,67,11.641,0xfff5de)
 }
 // Central Reading Room. Seating clusters, the service bar, computer commons,
 // a seminar alcove and a browsable periodicals shelf at the west end.
 // Tonal broadloom zones and a lighter tiled seminar apron share the
 // same walk elevation. Rotation changes the pile at each quarter turn.
 {
   const x1=crr,x2=-48.607,z1=1.241,z2=22.31,cols=65,rows=35;
   const w=(x2-x1)/cols,d=(z2-z1)/rows;
   B(matt,0x837d75,(x1+x2)*.5,H-.143,(z1+z2)*.5,x2-x1,.269,z2-z1,0,0,1,.72);
   for(let row=0;row<rows;row++)for(let j=0;j<cols;j++){
     const x=x1+j*w,z=z1+row*d;
     const seminar=x> -82.79&&x< -71.51&&z>14.781;
     const edge=j===1||j===63||row===1||row===33;
     const tone=seminar?0x777679:edge?0x84817a:z>13?0x97928a:0xa59f95;
     const turn=(j+row)&1;
     const noise=.932+(turn?.018:.076)+.098*(grain(j,row,62)-.5);
     pad(x,z,w,d,H,rgba(tone,noise),turn)
   }
 }
 ceiling(crr,1.202,-48.741,22.308,3.825,4.217);
 restrict(crr-.28,1.062,-48.69,1.392,H,4.042);
 restrict(crr-.26,22.164,-48.69,22.491,H,4.042);
 restrict(crr-.25,1.18,crr+.033,22.33,H,4.042);
 for(let [a,b] of [[1.288,3.165],[7.707,22.349]])restrict(-49.288,a,-48.762,b,H,4.051,white,0xe3ddd0);
 B(white,ash,-49.223,3.545,5.454,.403,.879,4.642);
 for(let i=0;i<4;i++){
   const z=3.376+1.382*i;
   B(chrome,0x81898d,-49.671,1.145,z,.631,1.308,.116,0,.046);
   B(matt,0x343635,-49.671,1.734,z,.632,.182,.123,0,.033);
   wall(-49.671,z,.637,.121,0,H,1.827)
 }
 label('LIBRARY COMMONS',-49.438,3.448,5.428,3.452,.536,PI/2);
 for(let x of [-54.051,-61.692,-69.312,-76.917,-84.529]){
   for(let z of [9.221,16.837]){
     B(white,0xe9e4db,x,2.162,z,.592,3.41,.592,0,.019,1,.769);
     B(matt,0x3a3a37,x,.596,z,.609,.227,.609);
     wall(x,z,.606,.609,0,H,4.02)
   }
 }
 for(let i=0;i<3;i++){
   const u=-66.25+i*5.96;
   table(u,H,5.665,0,3,true,i===1?[3,9,null,null,4]:[]);
   table(u,H,12.427,0,3,false,i===2?[10,null,6]:[]);
   table(u,H,18.976,0,3,false,i===0?[11,null,null,1,2]:[]);
 }
 for(let x of [-83.739,-78.536,-73.765]){
   table(x,H,7.898,0,2,false,x===-73.765?[6]:[]);
   if(x!==-83.739)table(x,H,12.362,0,2,false,x===-78.536?[5]:[])
 }
 for(let j=0;j<3;j++){
   const z=11.961+j*3.538;
   shelf(crr+.331,H,z,-PI/2,3.376,5,4)
 }
 // Original prints follow the Archives wall and the North student exhibition area.
 for(let i=0;i<5;i++){
   const x=-73.307-i*2.54;
   for(let j=0;j<7;j++)next();
   A.deskArt.exhibit(x,2.265,1.394,0,.879,1.15,i)
 }
 for(let i=0;i<3;i++){
   A.deskArt.exhibit(-61.88+i*1.86,2.207,1.396,0,.885,1.152,i+1);
   A.deskArt.exhibit(-63.51+i*1.98,2.189,-25.773,PI,.935,1.218,5+i);
   A.deskArt.exhibit(-77.018+i*1.607,M+1.77,-25.773,PI,.792,1.034,7-i)
 }
 for(let i=0;i<4;i++)A.deskArt.exhibit(-68.016+i*2.126,2.181,22.161,PI,.938,1.212,(i+1)%5);
 A.deskArt.wallTrack(-60.02,1.392,0,3.806,3,1.86);
 A.deskArt.wallTrack(-78.387,1.392,0,3.806,5,2.54);
 A.deskArt.wallTrack(-64.827,22.164,PI,3.806,4,2.126);
 A.deskArt.wallTrack(-61.53,-25.773,PI,4.412,3,1.98);
 for(let [x,z,a,w] of [[-68.52,1.392,0,39.2],[-68.52,22.163,PI,39.2],[-88.186,11.693,-PI/2,20.63],[-49.29,14.913,PI/2,14.34],[-49.29,2.271,PI/2,1.70]]){
   A.deskArt.baseboard(x,z,a,w,H)
 }
 for(let y of [H,M])for(let [x,z,a,w] of [[-70.056,-25.772,PI,42.891],[-91.602,-40.276,-PI/2,28.96],[-37.377,-40.276,PI/2,28.96]]){
   A.deskArt.baseboard(x,z,a,w,y)
 }
 // Original campus reading plates. The contour drawing and typography
 // are generated in the room; no photographed display is used as a decal.
 const content=A.texture(1024,(ctx,n)=>{
   ctx.fillStyle='#8e2438';ctx.fillRect(0,0,n,n);
   if(!ctx.beginPath)return;
   for(let i=0;i<17;i++){
     ctx.beginPath();
     for(let j=0;j<=80;j++){
       const t=j/80,x=655+17*i+103*si(t*7+i*.17)+31*si(t*16+i*.21);
       if(j===0)ctx.moveTo(x,190+t*635);else ctx.lineTo(x,190+t*635)
     }
     ctx.strokeStyle=i%5?'rgba(246,177,126,.65)':'#ffe2aa';
     ctx.lineWidth=i%5?1.48:2.29;ctx.stroke()
   }
   ctx.fillStyle='#fff8ec';ctx.textAlign='left';ctx.textBaseline='middle';
   ctx.font='600 25px "Segoe UI",sans-serif';ctx.fillText('STONY BROOK    /    LIBRARIES',58,312,487);
   ctx.fillRect(62,361,49,4);
   ctx.font='600 86px Georgia,serif';ctx.fillText('Long Island',58,465,512);
   ctx.fillText('shorelines',58,555,451);
   ctx.font='400 26px "Segoe UI",sans-serif';ctx.fillText('FROM THE ARCHIVES',63,663,514);
   ctx.fillStyle='#e4bc92';ctx.fillRect(63,716,132,3)
 },'Shoreline reading screens');
 const display=material('Exhibition monitors',{map:content,emissiveMap:content,emissive:0xfff6ea,
     emissiveIntensity:.484,roughness:.251});
 function bulletin(x,z,y,a,w){
   const L=local(x,z,a),s=w*.5,h=s*.5625;
   B(matt,0x22262a,...L(0,y,.068),w+.062,h*2+.069,.062,a,.01);
   B(matt,0x42454a,...L(0,y,.029),w*.383,h*.539,.054,a);
   Q(display,0xf0ede6,L(-s,y-h,.101),L(s,y-h,.101),L(s,y+h,.101),L(-s,y+h,.101));
   f.part(display).t.splice(-8,8,0,.21875,1,.21875,1,.78125,0,.78125);
   B(chrome,0x858b8d,...L(0,y-h-.015,.101),.059,.005,.002,a);
   B(skylight,0xb8cf99,...L(s-.026,y-h-.016,.101),.005,.003,.002,a)
 }
 bulletin(-88.186,6.32,2.598,-PI/2,1.997);
 bulletin(-37.377,-46.822,2.696,PI/2,1.792);
 for(let j=0;j<3;j++){
   A.deskArt.exhibit(-37.382,2.211,-39.917+j*1.616,PI/2,.735,1.012,(3+j)%8)
 }
 for(let j=0;j<2;j++)A.deskArt.exhibit(-88.178,2.275,9.071+j*1.291,-PI/2,.792,1.085,4+j);
 // Analogue clock in the commons, painted minute indices on porcelain.
 {
   const x=-88.186,z=3.772,y=2.823,L=local(x,z,-PI/2),P=(u,v,d)=>L(u,y+v,d);
   rod(matt,0x353739,P(0,0,0),P(0,0,.083),.222,.221,41);
   rod(white,0xecebdd,P(0,0,.081),P(0,0,.088),.201,.201,42);
   for(let j=0;j<60;j++){
     const t=j*tau/60,l=j%5?.18:.163;
     rod(matt,0x3c4043,P(si(t)*l,co(t)*l,.09),P(si(t)*.191,co(t)*.191,.09),j%5?.0017:.003,.0022,4,false)
   }
   for(const [t,l,r] of [[1.69,.116,.005],[1.781,.173,.0035],[4.135,.192,.002]]){
      rod(matt,r<.003?0x9a343a:0x272829,P(-si(t)*.023,-co(t)*.023,.094),P(si(t)*l,co(t)*l,.094),r,r*.614,6)
   }
   rod(brass,0xc5ac78,P(0,0,.09),P(0,0,.106),.011,.009,10)
 }
 panel(-71.636,17.747,PI/2,5.857,H,3.783);
 panel(-77.221,14.806,0,11.294,H,3.783);
 label('SEMINAR ROOM',-71.526,3.106,17.714,2.376,.446,-PI/2);
 for(let j=0;j<3;j++)table(-74.316-3.683*j,H,18.375,PI/2,3,false,j===1?[1,7]:[]);
 for(let j=0;j<4;j++){
   const z=10.39+j*2.527;
   chair(-51.141,H,z,.88,j%2===1?0x635a51:0xb02928,1,j===1?5:null);
   sideTable(-51.541,H,z+.728,.32);
 }
 plant(-50.15,H,20.63,1.897,.388);
 plant(-50.606,H,2.322,1.57,.392);
 for(let u of [-55.566,-64.469,-78.914])for(let z of [6.48,16.701])roomLight('commons task',u,3.637,z,48,11.1,0xf8f1df);
 // The photograph of the upper-level void shows a deep square waffle
 // ceiling inside the field of recessed luminous panels. Its 0.92 m
 // openings read even at the far end of the room.
 {
   const w=32.004,d=9.426,a=(mx+northBoundary)/2,z=(mz+nz)/2;
   B(white,0xc2c1b9,a,8.288,z,w+.028,.067,d+.052);
   for(let j=0;j<=35;j++){
     const x=a+w*(j/35-.5);
     B(white,0xd7d7cc,x,8.119,z,.116,.302,d,0,.008);
     B(white,0xeae9e3,x,7.963,z,.123,.019,d+.006)
   }
   for(let j=0;j<=10;j++){
     const v=z+d*(j/10-.5);
     B(white,0xd9d8cd,a,8.123,v,w,.293,.115,0,.007);
     B(white,0xebe9e1,a,7.971,v,w+.004,.023,.125)
   }
   for(let i=0;i<7;i++)for(let j=0;j<2;j++){
     const x=a+w*((i+.5)/7-.5),v=z+d*(j?.249:-.249);
     B(matt,0xa8a79d,x,8.184,v,.731,.122,.728);
     B(skylight,0xf5f4e9,x,8.116,v,.662,.044,.672);
     for(let k of [-.149,.149])B(white,0xd2d1c9,x+k,8.083,v,.019,.033,.677);
   }
 }
 // More reading stations and individual laptop places. Appended so the
 // existing occupied positions retain their table and prop coordinates.
 for(let i=0;i<5;i++){
   const u=-84.67+7.61*i;
   table(u,H,-52.366,0,i%2?2:3,false);
   if(i!==0){
     const p=u-3.55;
     table(p,H,-48.34,0,2,false);
     table(p,M,-48.21,0,2,false)
   }
 }
 for(let u of [-40.61,-46.35,-52.48]){
    table(u,H,-47.691,0,2,u> -48);
    table(u,H,-52.29,0,2,false)
 }
 // L-shaped strip of upper-level study desks between the columns.
 for(let u of [-43.717,-51.173]){
   table(u,M,-52.146,0,2,false);
   if(u> -50)table(u,M,-42.881,PI/2,3,true)
 }
 for(let p of [[-90.62,-52.72,H],[-38.36,-49.81,H],[-90.51,-51.1,M],[-38.488,-52.008,M],[-84.03,-27.23,M]]){
   const [x,z,y]=p;plant(x,y,z,1.871,.305)
 }
 // Small exhibition of original abstract prints along the upper corridor.
 for(let i=0;i<8;i++){
    const u=-80.625+i*2.33;
    B(matt,0x302e2a,u,6.536,-25.805,1.106,1.376,.076,0,.011);
    B(paper,0xe8e3d5,u,6.537,-25.851,1.066,1.318,.021);
    for(let j=0;j<4;j++)B(paper,[0x6e6a51,0x8b433c,0x4f676a,0xb19563,0x365055,0x6c6169][(i*2+j+((i*7+j)%5))%6],
      u+.194*(j-1.5),6.53-.17*Math.sin(i+4*j),-25.865,.199,.571+.114*((i*3+j)%4),.007);
    B(resin,0xe1d6c3,u-.782,5.991,-25.792,.224,.135,.029)
 }
 // Radius-based stair query uses the very same arc and tread count as the mesh.
 const at=(u,v,y)=>{
    if(u>crr&&u<=-48.608&&v>=1.216&&v<22.263)return H;
    if(u<-37.203&&u>-91.704&&v>-54.76&&v<=-25.381){
      let x=u-nx,z=nz-v,r=Math.hypot(x,z),a=Math.atan2(z,x);
      if(z>=0&&r>=ri-.028&&r<=ro+.028){
        return H+up*Math.min(nt,1+Math.floor(nt*a/PI))/nt
      }
      if(y>H+2.18&&!(u>mx&&u<northBoundary&&v>mz&&v<nz))return M;
      return H
    }
    return null
 };
 const views=[
   {name:'北阅览室 · 弧形梯',en:'North Reading Room',eye:[-48.471,H+1.659,-32.03],aim:[nx,2.69,-37.377],fov:55},
   {name:'北阅览室 · 服务台',en:'Library Commons',eye:[-45.986,H+1.67,-27.139],aim:[-43.16,2.113,-30.913],fov:45},
   {name:'北阅览室 · 自习桌',en:'Study tables',eye:[-64.496,H+1.574,-40.411],aim:[-68.288,1.754,-42.324],fov:45},
   {name:'北阅览室 · 回廊',en:'Above the reading room',eye:[-48.556,M+1.647,-37.011],aim:[-58.518,4.134,-39.891],fov:47},
   {name:'中央阅览室',en:'Central Reading Room',eye:[-52.216,H+1.681,7.718],aim:[-67.69,1.84,6.645],fov:52},
   {name:'二层书架',en:'Mezzanine · Books',eye:[-66.517,M+1.677,-52.066],aim:[-81.764,M+1.188,-52.13],fov:58}];
 return {at,views,northStair:{nx,nz,ri,ro,rs,nt}};
}

// North Reading Room. The imported walking radii and every 156 mm riser
// stay registered to the public route. Appearance comes from analytic sweeps
// independent of the collision boxes, including normals at every point.
function melvilleNorthStair(A,{nx,nz,ri,ro,nt,H,up}){
 const {T,f,PI,tau,si,co,material,rod,Q,wall,white,matt,chrome,rgba,finishWork}=A;
 const {grain,sat,ease,marbling,relief,conduit,curve}=finishWork;
 const rise=up/PI,step=PI/nt,N=nt*8;
 const at=(a,r,h)=>[nx+r*co(a),h,nz-r*si(a)];
 // Small regularly spaced raised discs, a lightly abraded top and dull,
 // darker creases. One repeat spans 432 mm (16 by 16 studs).
 const rubber=relief('Crimson embossed treads',512,.432,(u,v,i,j)=>{
   const x=u*16,y=v*16,cx=x%1-.5,cy=y%1-.5,d=Math.sqrt(cx*cx+cy*cy);
   const t=ease(sat((.453-d)*13)),g=grain(i,j,508)-.5;
   const dust=marbling(u,v,7,5,41)-.5,chafe=marbling(u,v,57,112,42)-.5;
   const scuff=Math.max(0,marbling(u,v+.061*si(tau*u),101,8,43)-.79)*4;
   const W=g*8+chafe*5+dust*10+t*7-3+scuff*13;
   return [172+W,39+W*.89,34+W*.83,.454-.103*t+g*.138+dust*.139+scuff*.155,
       (.973+grain(x,y,79)*.081)*t+g*.038+chafe*.016]
 });
 const risers=material('Oxide red risers',{roughness:.398});
 const grip=material('Ribbed stair nosing',{roughness:.352,metalness:.092});
 const enamel=relief('Bent steel apron',512,1.42,(u,v,i,j)=>{
   const x=u*4,groove=Math.min(x%1,1-x%1);
   const seam=ease(sat((.009-groove)*152)),grit=grain(i,j,54)-.5;
   const patina=marbling(u,v,23,6,126)-.5,spot=marbling(u,v,211,173,60);
   const dirt=Math.max(0,.5-Math.abs(v-.692))*marbling(u,v,63,9,82);
   const W=grit*3+patina*5+(grain(x,27)-.5)*5-seam*36-dirt*13-Math.max(0,.125-spot)*82;
   return [235+W,232+W,226+W,.394+.088*patina+.06*grit+.26*seam,
        .256*patina+.058*grit-.91*seam]
 });
 // Tangential quarter-sawn grain, ray flecks and sparse butt joints on
 // laminated amber oak. V follows the perimeter, U follows the helix.
 const rail=relief('Waxed quarter-sawn oak',512,[2.127,.448],(u,v,i,j)=>{
   const g=grain(i,j,93)-.5,h=marbling(u,v,6,11,27);
   const q=v+.019*h+.004*si(tau*(u*3+v*4))+.003*marbling(u,v,7,24,44);
   const rings=si(tau*q*32+.24*si(tau*q*128))*.5+.5;
   const long=marbling(u,q,16,151,41),fleck=marbling(u,q,67,249,52);
   const line=ease(sat((rings-.78)*5)),split=sat((.0027-Math.abs(u-.562))*533);
   const ray=Math.max(0,.239-fleck)*5;
   const w=23*(h-.5)+23*(long-.5)+8*g-12*line-14*ray-55*split;
   return [199+.89*w,133+w,51+w*.79,.232+g*.036+.08*line+.085*split+.075*(h-.5),
       -.019*line+.013*g-.021*ray-.294*split]
 },{metalness:.037});
 const brushed=material('Brushed tubular rail',{roughness:.204,metalness:.807});
 finishWork.interiorLight(rubber,'tread');finishWork.interiorLight(rail,'rail');
 finishWork.interiorLight(brushed,'steel');
 // Profile order is counterclockwise in the radius-height plane.
 // Vertex normals account for pitch AND distance to the centre, so
 // the underside and top shoulders stay smooth on both stringers.
 function profile(w,lo,hi,rad,n=3){
   const p=[];
   for(let k=0;k<4;k++){
     const x=(k===1||k===2?1:-1)*(w*.5-rad),y=k<2?lo+rad:hi-rad;
     for(let j=0;j<=n;j++){
       const t=PI*.5*(k-2+j/n);
       p.push([x+rad*co(t),y+rad*si(t),co(t),si(t)])
     }
   }
   p.push(p[0]);return p
 }
 function sweep(mat,col,radius,P,uvMode=0){
   const b=f.part(mat),n=P.length,tail=uvMode===2||mat===brushed?.078:0;
   for(let i=0;i<=N+(tail?1:0);i++){
     const t=PI*Math.min(i,N)/N,c=co(t),s=si(t),y=H+rise*t,over=i>N?tail:0;
     let v=0;
     for(let j=0;j<n;j++){
       const [dr,h,A,B]=P[j],r=radius+dr,C=-B*(i>N?0:rise)/r;
       const l=1/Math.sqrt(1+C*C);
       if(j)v+=Math.hypot(dr-P[j-1][0],h-P[j-1][1]);
       let uv=uvMode===1?[(radius*t+.837)/1.42,(h+y)/1.42]:
         uvMode===2?[(Math.hypot(radius,rise)*t+.45+over)/2.127,v/.448]:[t*radius,v];
       const k=f.pt(b,nx+r*c,y+h,nz-r*s+over,(A*c-C*s)*l,B*l,(-A*s-C*c)*l,col,...uv);
       if(i&&j)b.i.push(k-n-1,k-1,k,k-n-1,k,k-n)
     }
   }
   for(const end of [0,1]){
     const t=end*PI,y=H+rise*t,base=b.p.length/3;
     for(let j=0;j<n-1;j++){
       const [dr,h]=P[j],r=radius+dr;
       f.pt(b,nx+r*co(t),h+y,nz+tail*end,0,0,1,col,.135+dr*.43,.43+h*1.88,.914);
       if(j>1){if(end)b.i.push(base,base+j,base+j-1);else b.i.push(base,base+j-1,base+j)}
     }
   }
 }
 for(const r of [ri,ro]){
   const side=r===ri?1:-1,R=r+side*.132;
   sweep(enamel,0xffffff,r,profile(.124,-.226,.998,.005,2),1);
   sweep(matt,0x34302c,r,profile(.125,-.228,-.192,.002,1));
   sweep(brushed,0xa49b88,r,profile(.137,.991,1.006,.003,2));
   sweep(rail,0xffffff,r,profile(.156,1.002,1.072,.015,4),2);
   // Stainless inner grip with closed, returned ends. End bends follow the
   // tangent and terminate inside the steel, leaving no open tube caps.
   const offset=.92;
   const bend=end=>{
     const dir=end?-1:1,angle=end?PI:0,height=H+rise*angle+offset;
     const q=(along,radial,progress=along)=>at(angle+dir*along/R,r+side*radial,height+dir*progress*rise/R);
     return curve(q(.017,.048,.061),q(.017,.104,.061),q(.05,.132,.05),q(.124,.132),12)
   };
   const track=bend(false);
   for(let j=1;j<N;j++){
     const a=.124/R+(PI-.248/R)*j/N;
     track.push(at(a,R,H+rise*a+offset))
   }
   track.push(...bend(true).reverse());
   conduit(brushed,0xc8c7c1,track,.0197,16,false);
   for(let k=0;k<7;k++){
     const t=(.087+.826*k/6)*PI,y=H+t*rise+offset;
     const p=(u,v)=>at(t,r+side*u,y+v);
     rod(brushed,0xa2a097,p(.060,-.077),p(.068,-.077),.039,.038,13);
     conduit(brushed,0xb9b7ad,curve(p(.067,-.077),p(.126,-.077),p(.132,-.069),p(.132,-.014),6),.009,8,false);
     for(const h of [-.099,-.055])rod(chrome,0xdadbd6,p(.068,h),p(.071,h),.0044,.004,6);
     rod(brushed,0xb6b4a9,p(.132,-.028),p(.132,-.012),.016,.018,8)
   }
 }
 function soffit(){
   const b=f.part(white);
   for(let i=0;i<=N;i++)for(let j=0;j<=3;j++){
     const a=PI*i/N,r=ri+(ro-ri)*j/3,k=rise/r,l=1/Math.hypot(k,1);
     const q=f.pt(b,...at(a,r,H+rise*a-.209),-k*si(a)*l,-l,-k*co(a)*l,0xd6d3cb,a*r,r);
     if(i&&j)b.i.push(q-5,q-1,q,q-5,q,q-4)
   }
 }
 soffit();
 for(let i=0;i<nt;i++){
   const a=PI*i/nt,b=PI*(i+1)/nt,y=H+up*(i+1)/nt,old=y-up/nt;
   const A=ri+.059,Z=ro-.059,mid=(a+b)*.5;
   const toe=.0111,part=f.part(rubber),shade=.953+.077*grain(i,45);
   const radii=[A,A+.022,A+.139,A+.326,(A+Z)/2,Z-.297,Z-.153,Z-.02,Z];
   for(let j=0;j<=7;j++)for(let k=0;k<radii.length;k++){
     const r=radii[k],t=a+toe/r+(b-a-toe/r)*j/7,[u,_,v]=at(t,r,y);
     const z=(k===0||k===8?.62:k===1||k===7?.891:k===4?1.039:1)*(j===7?.797:1);
     const q=f.pt(part,u,y,v,0,1,0,0xfffcfa,(u+.137)/.432,-v/.432,z*shade);
     const n=radii.length;if(j&&k)part.i.push(q-n-1,q-n,q,q-n-1,q,q-1)
   }
   Q(risers,at(a,A,old-.004),at(a,Z,old-.004),at(a,Z,y-toe),at(a,A,y-toe),0xa72522,
      .577,[.212,.08],[.683,.683,1,1]);
   const nose=f.part(risers);
   for(let j=0;j<=5;j++)for(let k=0;k<2;k++){
     const t=j*PI/10,r=k?Z:A,w=(1-co(t))*toe;
     const q=f.pt(nose,...at(a+w/r,r,y-toe+si(t)*toe),si(a)*co(t),si(t),co(a)*co(t),
       0xc2342d,r,t);
     if(j&&k)nose.i.push(q-3,q-2,q,q-3,q,q-1)
   }
   const strip=(m,c,p,q,h)=>Q(m,at(a+p/A,A,y+h),at(a+p/Z,Z,y+h),at(a+q/Z,Z,y+h),at(a+q/A,A,y+h),c);
   strip(grip,0x292629,.0106,.0517,.0011);
   for(let j=0;j<5;j++)strip(grip,j%2?0x393538:0x343133,.014+j*.0075,.0174+j*.0075,.0018);
   strip(brushed,0xaba399,.0517,.0546,.0012);
   for(const r of [ri,ro]){
     const [u,_,v]=at(mid,r,0);
     wall(u,v,.142,2*r*si((b-a)/2)+.014,-mid,old-.263,y+1.106)
   }
 }
}
