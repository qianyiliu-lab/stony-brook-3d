// Behind the arcade. Plane coordinates give the ground-floor bays their
// actual depth, even in a reflection seen from an oblique angle. The
// reading-room thresholds are left completely open for walking.
function melvilleArcade(F,P,x,w,z,side,j){
 const {B,p,pane}=P;
 const {T,L,clay,clinker,common,interior,metal,silver,light,raw}=F;
 const wall=.134,paving=0x978775;
 let near=side&&Math.abs(x)<9,red=near&&x<0,blue=side&&x>9&&x<18.4,bay=!!(red||blue);
 B(x,.388,z+.667,w+.047,.142,1.474,paving,interior);
 if(near&&!red){
   B(x,1.993,z-.078,w+.018,3.181,.274,raw(clinker,.886),clay);
   for(let v of [1.718,1.765,1.812])B(x-.268,v,z+.082,.426,.015,.009,0xcad2cd,silver);
   return
 }
 const half=w/2;
 const back=z-(bay?.196:3.827);
 B(x,1.987,back,w+.046,3.164,.141,bay?0xd3d3cf:j%2?0x625144:0x796950,interior);
 B(x,.337,(z+back)*.5,w+.059,.248,z-back+.14,0x8a7e69,interior);
 B(x,3.594,(z+back)*.5,w+.059,.103,z-back+.174,0x504a44,interior);
 for(let f of [-1,1])B(x+f*(half+.049),1.994,(z+back)*.5,.108,3.101,z-back+.095,0x574f4b,interior);
 if(bay){
   const film=mat('Melville • translucent gallery print '+j,0xffffff,{vertexColors:true,roughness:.72});
   const q=new Surface();
   const line=(left,right,hl,hr,tl,tr,col,d)=>{
     q.quad(p(x+w*left,hl,z-d),p(x+w*right,hr,z-d),p(x+w*right,tr,z-d),p(x+w*left,tl,z-d),1,1,col);
   };
   const large=red?0x8d162a:0xb0bbc4;
   line(-.503,.503,.44,.44,2.833,2.833,0xd5d8db,.097);
   line(-.502,.502,red?1.669:.744,red?2.310:1.34,2.442,2.442,large,.073);
   if(blue)line(-.501,.503,x>15?.831:.452,x>15?1.21:.845,x>15?1.109:.723,x>15?1.482:1.109,0x667583,.061);
   if(red){
     line(-.31,.057,.513,.578,1.343,1.475,0x3a5571,.059);
     line(-.225,-.042,.693,1.202,1.246,1.382,0x54a87a,.044);
     line(-.369,.192,1.378,1.632,1.433,1.687,0xf1ede4,.049)
   }
   mesh(L,'Melville • gallery film '+j,q.geom(),film);
   B(x,1.469,z-.085,w,.047,.078,0x363331,metal);
   return
 }
 const ink=[0x493e39,0x655348,0x3e4e50,0x867358,0x434750,0xa98569,0x78564a];
 // Work surfaces and display shelves, seen through recessed glazing.
 if((j%4)!==2){
    B(x,1.152,z-1.784,w*.774,.097,.867,0x978064,interior);
    for(let f of [-1,1]){
       B(x+f*w*.319,.808,z-1.784,.079,.624,.721,0x463b2e,metal);
       B(x+f*.708,1.459,z-1.414,.04,.51,.061,0x3a3131,metal);
       B(x+f*.708,1.662,z-1.729,.774,.473,.092,0x2a2828,metal);
       B(x+f*.708,1.655,z-1.675,.714,.419,.027,0x494948,interior);
       B(x+f*.708,1.632,z-2.438,.532,.546,.072,ink[j%7],interior)
    }
 }else{
    for(let i=0;i<4;i++){
      let Y=.602+.451*i;
      B(x,Y,z-1.227,w*.921,.048,.441,0xab8b67,interior);
      for(let k=0;k<22;k++){
        let X=x+w*(k-10.5)*.041,h=.208+.089*Math.cos(2.507*k+i*.942);
        B(X,Y+.022+h/2,z-1.257,w*.039,h,.264,ink[(k+3*i)%7],interior);
      }
    }
 }
 for(let f of [-1,1]){
   B(x+f*w*.205,3.418,z-2.368,.961,.081,.446,0x504741,metal);
   B(x+f*w*.205,3.366,z-2.368,.879,.045,.337,0xa8906a,light);
 }
}
