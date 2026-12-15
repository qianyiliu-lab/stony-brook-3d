// Paving and expansion joints at the east entrance, following the public
// straight-on photograph and the 2024 laser intensity swath. The walking
// surface follows the same .41 m landing used for the door approaches.
function melvillePlaza(T,F,D){
 const joints=F.surface('Melville • movement joints',{roughness:.829});
 const flags=F.surface('Melville • site concrete',{roughness:.799});
 const slab=F.surface('Melville • fired pavers',{roughness:.824});
 const seams=F.surface('Melville • expansion strip',{metalness:.264,roughness:.523});
 const B=F.block.bind(F),d=F.quad.bind(F);
 let s=33491497;
 const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 const col=(h,k)=>new T.Color(h).multiplyScalar(k);
 const ground=.41;
 // Exclude both surveyed tree openings from the slab polygon. Low kerbs
 // are flush with the paving. The two trunks remain at measured locations.
 function rectangle(m,c,x1,x2,z1,z2,h,g=0,s=1){
   let a=x1+g,b=x2-g,d0=z1+g,d1=z2-g;
   if(b-a<.002||d1-d0<.002)return;
   d(m,[a,h,d0],[a,h,d1],[b,h,d1],[b,h,d0],c,s,[d0/s,a/s])
 }
 const red=(x1,x2,z1,z2,vertical=false)=>{
   let l=vertical?z2-z1:x2-x1,w=vertical?x2-x1:z2-z1,n=Math.round(l/.216),m=Math.round(w/.107);
   for(let j=0;j<m;j++)for(let i=0;i<n+(j%2);i++){
      let a=Math.max(0,(i-(j%2)*.5)*l/n),b=Math.min(l,(i+1-(j%2)*.5)*l/n);
      let u=j*w/m,v=(j+1)*w/m;
      rectangle(slab,col([0x8c6150,0x926250,0x835849,0x805748,0x94635a,0x89605a][~~(6*r())],.86+.239*r()),
       x1+(vertical?u:a),x1+(vertical?v:b),z1+(vertical?a:u),z1+(vertical?b:v),.4308+r()*.001,.0038)
   }
 };
 const stone=(a,b,c,d)=>{
   const w=b-a,l=d-c,n=Math.max(1,Math.round(w/1.429)),m=Math.max(1,Math.round(l/1.517));
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=a+w*i/n,z=c+l*j/m;
      const shade=(.944+.109*r())*(1.-.097*(r()<.096));
      const hue=[0xc2b5a1,0xbeb29f,0xbdb3a0,0xc6baa6,0xbfb4a1][~~(r()*5)];
      let k=i+j*11;
      rectangle(flags,col(hue,shade),x,x+w/n,z,z+l/m,.431+.0009*Math.sin(k),.0054,2.25);
      if(i>0&&j%2===1)rectangle(seams,0x68625c,x-.007,x+.005,z,z+l/m,.4307)
   }
 };
 const x0=-23.991,x1=-12.26,z0=-.846,z1=9.89;
 const back=(a,b,c,d)=>rectangle(joints,0x594e48,a,b,c,d,.422);
 back(x0,x1,z0,z1);
 const z=[-.846,-.207,2.429,3.06,6.139,6.782,9.25,9.89];
 // Alternating runners and stone fields. Red bands align with extended
 // column and doorway lines. The expansion gaps are visible up close.
 for(let i=0;i<7;i++){
   const a=z[i],b=z[i+1];
   if(i%2===0)red(x0,x1,a,b);
   else {
     stone(x0,-20.354,a,b);
     red(-20.354,-19.823,a,b,true);
     stone(-19.823,-13.222,a,b);
     red(-13.222,-12.684,a,b,true);
     stone(-12.684,x1,a,b)
   }
 }
 // North-south walk between the arcade and the small planting beds.
 for(let [a,b] of [[-20.84,z0],[z1,32.446]]){
    back(-24.018,-20.332,a,b);
    stone(-24.018,-20.784,a,b);
    red(-20.784,-20.332,a,b,true)
 }
 // Brick drainage runnels in the paving, slots and steel frames.
 for(let [u,v] of [[-16.285,9.544],[-21.773,-.473],[-13.717,.138]]){
   B(seams,0x4c4640,u,.436,v,.724,.011,.276);
   for(let i=-8;i<=8;i++)B(seams,0x24282b,u+i*.0389,.443,v,.019,.005,.236)
 }
 // Shadowed strip below the glazing, continuing under the soffit. The
 // door assembly already supplies its own ramp and sill.
 for(let [a,b] of [[-22.79,.158],[8.995,54.844]]){
    B(flags,0x9b9081,-25.177,.345,(a+b)*.5,2.611,.179,b-a,0,0,2.16,.73)
 }
}
