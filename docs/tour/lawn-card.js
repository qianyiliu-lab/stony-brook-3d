// Generate a full-size keepsake locally, only when the visitor asks for it.
// Vendored MIT QR Code Generator 2.0.4 by Kazuhiko Arase.
import qrcode from './vendor/qrcode.js';

function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function code(text){
 const grid=qrcode(0,'Q');grid.addData(text,'Byte');grid.make();
 const side=grid.getModuleCount();
 return step=>{
   const dim=(side+8)*step,c=surface(dim,dim),ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,dim,dim);ctx.fillStyle='#12263a';
   for(let y=0;y<side;y++)for(let x=0;x<side;x++)
     if(grid.isDark(y,x))ctx.fillRect((4+x)*step,(4+y)*step,step,step);
   return c
 }
}
const encode=(c,type)=>new Promise((ok,no)=>c.toBlob(blob=>blob?ok(blob):no(Error('Image unavailable')),type,.97));
export async function makeCard(photo,href,zh,time){
 const tr=(a,b)=>zh?b:a,stamp=code(href);
 const portrait=photo.height>=photo.width;
 const w=photo.width,h=photo.height,foot=portrait?480:476;
 const card=surface(w,h+foot),ctx=card.getContext('2d',{alpha:false});
 const ink='#162e40',paper='#fbf8ef',gold='#ffdfab',amber='#994322';
 const font='Arial, "Microsoft YaHei", sans-serif';
 const serif='Georgia, "Songti SC", SimSun, serif';
 function text(t,x,y,size,f=font,color=ink,weight='400',max=w-140){
   ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+f;
   ctx.fillText(t,x,y,max)
 }
 function line(x1,y1,x2,y2,width,color){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
   ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
 }
 ctx.drawImage(photo,0,0);
 const shade=ctx.createLinearGradient(0,0,0,350);
 shade.addColorStop(0,'rgba(4,22,46,.61)');shade.addColorStop(.53,'rgba(4,22,46,.18)');shade.addColorStop(1,'rgba(4,22,46,0)');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,350);
 // The nested arches share their geometry with the viewer wordmark.
 ctx.strokeStyle=gold;ctx.lineJoin='round';ctx.lineWidth=3;
 for(let j=0;j<4;j++){
   ctx.beginPath();ctx.moveTo(74+10*j,124);ctx.lineTo(74+10*j,70+10*j);
   ctx.lineTo(134-10*j,70+10*j);ctx.lineTo(134-10*j,124);ctx.stroke()
 }
 line(66,124,142,124,3,gold);text('Courts of Light',170,115,59,serif,paper);
 ctx.textAlign='right';
 const phase=tr({day:'DAYLIGHT',warm:'GOLDEN HOUR',dusk:'BLUE HOUR'}[time],{day:'日光',warm:'夕照',dusk:'蓝调时刻'}[time]);
 text(phase+'    /    360°',w-74,107,31,font,paper,'600');
 ctx.textAlign='left';
 ctx.fillStyle=paper;ctx.fillRect(0,h,w,foot);
 let mark=stamp(8);
 if(mark.width>foot-34)mark=stamp(7);
 const x=w-mark.width-42,y=h+Math.round((foot-mark.width)/2);
 ctx.drawImage(mark,x,y);
 const room=x-114;
 text('STONY BROOK UNIVERSITY    /    NEW YORK',72,h+91,30,font,amber,'600',room);
 text(tr('On the library lawn','图书馆旁，坐一会儿'),68,h+228,zh?98:107,serif,ink,'400',room);
 text(tr('Scan to look around and watch the sunset.','扫码回到这个视角，拖动屏幕看云。'),73,h+308,zh?39:38,font,ink,'400',room);
 line(74,h+356,x-46,h+356,2,'#c5c3b6');
 text('3D   /   Qianyi Liu       ·       © OpenStreetMap contributors    /    NYS ITS    /    USGS',73,h+416,24,font,'#526371','400',room);
 const [picture,qr]=await Promise.all([encode(card,'image/jpeg'),encode(stamp(22),'image/png')]);
 return {picture,qr}
}
