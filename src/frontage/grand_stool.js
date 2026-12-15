// Tufted leather stool with stitched diamonds, round buttons and piping.
// A continuous pad. The top rolls down over the skirt, with piping
// following the rounded corners. A stitched pinch surrounds every button.
B(hide,0x231e1b,0,.466,1.392,.739,.045,.402,.019);
{
 const W=.3715,L=.2015,cols=158,rows=90,buf=R.part(hide);
 const first=buf.p.length/3;
 const near=(x,z)=>max(0,min(W-abs(x),L-abs(z)));
 function roundCorner(x,z){
   const a=.032,h=max(0,abs(x)-W+a),v=max(0,abs(z)-L+a);
   const d=hypot(h,v);
   if(h>0&&v>0&&d>.00001){
     const k=(1.-max(h,v)/d);
     x-=Math.sign(x)*h*k;z-=Math.sign(z)*v*k;
   }
   return [x,z]
 }
 function skin(x,z){
   const i=sat(Math.round(x/.124),-2,2),j=sat(Math.round(z/.107),-1,1);
   const u=x-.124*i-.00087*sin(3*i+j),v=z-.107*j+.00073*cos(i+j*1.87);
   const d=hypot(u,v),r=near(x,z);
   const a=atan2(v,u);
   let depth=.0221*exp(-d*d/.000494)+.00409*exp(-d*d/.0014);
   const l=d<.046?powFold(a,d,i,j):0;
   depth+=.00286*l*exp(-d*35.);
   let falloff=.0269*(1.-Math.sqrt(max(0,1.-Math.pow(sat(1.-r/.027),2))));
   falloff+=.00347*exp(-r*32.);
   const h=.5463-depth-falloff+.000712*sin(57.11*x+1.538*z)*cos(46.15*z)+.00055*sin(51.17*x+61.*z);
   const q=roundCorner(x,z);
   return V(...pos(q[0],h,1.392+q[1]))
 }
 function powFold(a,r,i,j){
   return Math.pow(.5+.5*cos(a*4.1+3.4+2.28*r+.51*sin(6.*a+i-.37*j)),9)
 }
 const sides=[],s=.000382;
 for(let j=0;j<=rows;j++){
   const z=L*(2*j/rows-1);
   for(let i=0;i<=cols;i++){
     const x=W*(2*i/cols-1),p=skin(x,z);
     const n=skin(x,min(L,z+s)).sub(skin(x,max(-L,z-s)))
       .cross(skin(min(W,x+s),z).sub(skin(max(-W,x-s),z))).normalize();
     const r=hypot(x-.124*Math.round(x/.124),z-.107*Math.round(z/.107));
     const strength=.903+.034*sin(216.*x+425.84*z)+.04*cos(x*1171.+z*327.)-.37*exp(-r*r/.000398);
     const index=R.pt(buf,...p.toArray(),...n.toArray(),0x2c2423,x,z,strength);
     if(i&&j)buf.i.push(index-cols-2,index-1,index-cols-1,index-1,index,index-cols-1);
     if(i===0||j===0||i===cols||j===rows){
       const f=j===0?i:i===cols?cols+j:j===rows?cols+rows+cols-i:2*cols+2*rows-j;
       const k=roundCorner(x,z);
       sides[f]={p,k}
     }
   }
 }
 for(let v=0;v<sides.length;v++){
   const A=sides[v],B=sides[(v+1)%sides.length];
   const sk=(e,y,b)=>pos(e.k[0]*b,y,1.392+e.k[1]*b);
   const P=sk(A,.488,1.0041),Q=sk(B,.488,1.0041);
   const U=sk(A,.471,.989),Z=sk(B,.471,.989);
   quad(hide,A.p.toArray(),B.p.toArray(),Q,P,0x251f1f);
   quad(hide,P,Q,Z,U,0x211b1a);
   rod(hide,0x352d27,P,Q,.00197,.00197,6)
 }
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   const x=.124*i+.00082*sin(3*i+j),z=1.392+.107*j-.00075*cos(i+j*1.87);
   line(hide,0x1d1b19,x,.518,z,x,.525,z,.00952,.00972,14);
   line(hide,0x29221e,x,.525,z,x,.527,z,.00972,.00719,14);
 }
}
for(let side of [-1,1]){
  line(piano,0x201819,.356*side,.402,1.392,.395*side,.402,1.392,.032,.032,24);
  line(brassPin,gold,.395*side,.402,1.392,.396*side,.402,1.392,.011,.012,20);
  for(let z of [1.26,1.524]){
    B(piano,ebony,.276*side,.206,z,.056,.404,.058,.007);
    B(brassPin,0xbb8844,.276*side,.011,z,.058,.015,.059,.003);
    B(felt,0x2a2723,.276*side,.0025,z,.054,.005,.055,.002)
  }
}
