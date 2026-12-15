/* The reconstruction sequence. Geodetic scene units are metres, north is -Z.
 * Draw two million actual laser returns, building perimeters and the two
 * measured centre-line profiles in the same camera as the fully shaded city.
 */
function surveyUnit(tall,data){
 const group=new T.Group();group.name='Reconstruction • survey';scene.add(group);
 group.visible=false;
 const pts=new Float32Array(data.las.buffer);
 const K=pts.length/3;
 const hidden=C(0x101e29),ink=C(0x091923);
 const scale=Math.min(2.25,Math.max(.36,renderer.domElement.height/1316));
 const shader=(vs,fs,opt={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,toneMapped:false,...opt});
 function buffer(pos,color=null,size=3){
   let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
   if(color)g.setAttribute('tint',new T.BufferAttribute(color,size));
   return g
 }
 const U={sweep:{value:0},opacity:{value:1},diameter:{value:1.76*scale},
      mapLight:{value:0},decks:{value:0},scanY:{value:0},extra:{value:0}};
 const kind=shader(`
    uniform float sweep,diameter,scanY;
    varying vec3 rgb;varying float alpha;
    void main(){
       vec3 p=position;
       float c=clamp((p.y+9.)/43.,0.,1.);
       vec3 level=mix(vec3(.071,.189,.231),vec3(.372,.579,.67),smoothstep(.01,.57,c));
       level=mix(level,vec3(.88,.635,.397),smoothstep(.412,.922,c));
       float k=.5+.000692*p.x-.000491*p.z;
       float delta=sweep-k+scanY*(c-.4);
       float ring=exp(-62.*abs(delta)),edge=exp(-499.*abs(delta));
       vec4 eye=modelViewMatrix*vec4(p,1.);
       float depth=clamp(-eye.z/826.,0.,1.);
       float dim=1.-.46*depth;
       rgb=(level*(.38+.62*c)+vec3(.773,.336,.066)*(ring+2.3*edge))*dim;
       alpha=1.-smoothstep(.0,.325,-delta);
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp(diameter*(1.46+ring*1.22-.272*depth),1.02,12.);
    }`,`
    varying vec3 rgb;varying float alpha;
    uniform float opacity;
    void main(){
       float a=1.-smoothstep(.23,.5,length(gl_PointCoord-.5));
       gl_FragColor=vec4(rgb,a*opacity*alpha);
    }`,{uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 let cloud=new T.Points(buffer(pts),kind);cloud.name='Long Island 2024 • samples';
 group.add(cloud);cloud.renderOrder=7;
 const paper=shader(`
   varying vec3 site;varying vec2 chart;
   void main(){
     chart=uv;site=position;
     mat4 view=modelViewMatrix;
     gl_Position=projectionMatrix*view*vec4(position,1.);
   }`,`
   varying vec3 site;varying vec2 chart;
   uniform sampler2D drawing;
   uniform float mapLight,decks;
   float grid(float s,float thick){
      vec2 cell=site.xz/s;
      vec2 z=abs(fract(cell-.5)-.5)/max(vec2(.0001),fwidth(cell));
      return 1.-smoothstep(thick,1.+thick,min(z.x,z.y));
   }
   void main(){
      vec3 m=texture2D(drawing,chart).rgb;
      float road=smoothstep(.018,.193,m.g);
      float pad=smoothstep(.01,.125,m.r);
      vec3 c=vec3(.011,.022,.033);
      c+=vec3(.047,.093,.108)*road;
      c+=vec3(.032,.066,.078)*pad;
      vec2 lt=site.xz/25.;
      float crossh=mix(.2,1.,smoothstep(.303,.488,max(abs(fract(lt-.5)-.5).x,abs(fract(lt-.5)-.5).y)));
      c+=vec3(.09,.127,.133)*(.19*grid(50.,.007)+.12*grid(10.,.0)*crossh);
      float hill=(site.y+.2)/1.5;
      float curve=abs(fract(hill-.5)-.5)/max(.00001,fwidth(hill));
      float a=(1.-smoothstep(.04,.91,curve))*smoothstep(.0002,.014,fwidth(hill))*(1.-smoothstep(.14,.53,fwidth(hill)));
      c+=vec3(.042,.047,.039)*a*(1.-decks*.7);
      c*=mix(.479,1.,mapLight);
      gl_FragColor=vec4(c,1.);
   }`,{uniforms:{...U,drawing:{value:D.surveyMaterial.map}},side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
 const plane=new T.Mesh(D.land.geometry,paper);
 plane.matrix.copy(D.land.matrix);plane.matrixAutoUpdate=false;
 group.add(plane);
 // Extrusion uses the footprint and native roof height at each building.
 // Vertical corner lines, courtyard voids and floor-to-grade cuts are real.
 const positions=[],attributes=[],frames=[],edges=[];
 for(let l of D.b){
    const rings=[l.p,...(l.holes||[])].map(r=>r.map(([x,y])=>new T.Vector2(x,y)));
    if(rings[0].length<3)continue;
    const triangles=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),flat=rings.flat();
    const seed=(((l.id*.006558)%1)+1)%1,delay=clamp(.394+.00084*l.x-.00079*l.z+.177*(seed-.5),0,.84);
    function point(v,h,type){
       const [x,z]=v;
       let A=type===3?edges:positions,B=type===3?frames:attributes;
       const H=Math.max(2.,l.h||3.);
       A.push(x,l.y,z);B.push(h*H,delay,type);
    }
    for(let t of triangles)for(let j of t)point(flat[j],1.,2);
    for(let ring of rings)for(let j=0;j<ring.length;j++){
       let a=ring[j],b=ring[(j+1)%ring.length];
       const gradient=.484+.324*(a.x-b.x)/Math.max(.01,a.distanceTo(b));
       for(let [p,q] of [[a,0],[b,0],[a,1],[a,1],[b,0],[b,1]])point(p,q,gradient);
       for(let [p,q] of [[a,0],[a,1],[a,1],[b,1]])point(p,q,3)
    }
 }
 const vertex=`
   attribute vec3 tint;
   uniform float decks,mapLight;
   varying vec3 v;varying float k;varying vec3 site;varying float lid;
   void main(){
     float t=smoothstep(tint.y*.638,tint.y*.638+.423,decks);
     vec3 p=position;
     p.y+=t*max(tint.x,.067)-.31+.224*t;
     if(tint.z==3.)p.y+=.14;
     site=p;lid=tint.z;
     mat4 view=modelViewMatrix;
     gl_Position=projectionMatrix*view*vec4(p,1.);
     float xz=.5+p.x*.00079-p.z*.000743;
     float band=abs(mapLight-.71*xz);
     vec3 side=vec3(.129,.169,.191)*tint.z;
     vec3 face=tint.z<1.?side:vec3(.469,.478,.464);
     if(tint.z==3.)face=mix(vec3(.251,.421,.487),vec3(.996,.666,.356),t);
     v=mix(vec3(.027,.11,.126),face,tint.z==3.?1.:t)+vec3(.596,.292,.137)*exp(-37.*band);
     k=mapLight;
   }`;
 const solid=new T.Mesh(buffer(new Float32Array(positions),new Float32Array(attributes)),
     shader(vertex,`varying vec3 v,site;varying float lid;
      uniform float decks;
      void main(){
        float diag=dot(site,vec3(.396,.0,.227));
        float w=clamp(fwidth(diag),.0001,12.);
        float line=(1.-smoothstep(.023,.023+w,abs(fract(diag)-.5)))*(1.-smoothstep(.33,.84,w));
        float grid=site.y*.26;
        float h=clamp(fwidth(grid),.001,.48);
        float level=(1.-smoothstep(.0,h*1.3,abs(fract(grid)-.5)));
        vec3 c=lid>1.5?v*(1.-line*.23-.068*decks):v*(1.-.34*level);
        gl_FragColor=vec4(c,1.);
      }`,
     {uniforms:U,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}));
 group.add(solid);
 const cage=new T.LineSegments(buffer(new Float32Array(edges),new Float32Array(frames)),
   shader(vertex,'varying vec3 v;varying float k;varying vec3 site;varying float lid;void main(){gl_FragColor=vec4(v,k);}',{uniforms:U,transparent:true}));
 group.add(cage);
 // A vertical section ribbon reveals exactly which part of the grade is cut.
 const cut=new T.Group();group.add(cut);
 const core=[],wall=[],index=[];
 const hgt=7.16;
 const orange=shader(`varying float fade,ss;
    attribute vec3 tint;
    uniform float extra;
    void main(){
       vec3 p=position;
       float lift=smoothstep(.17,.83,extra);
       p.y=mix(p.y,tint.z,lift*tint.y);
       fade=tint.y;
       ss=tint.x;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    `varying float fade,ss;uniform float extra;
       void main(){
         float v=(1.-smoothstep(extra-.018,extra+.038,ss));
         float top=1.-smoothstep(.031,.079,abs(fade-.944));
         float ends=step(.493,abs(ss-.5));
         float ticks=smoothstep(.87,.97,fract(18.*ss))*(1.-smoothstep(.084,.131,abs(fade-.875)));
         float peak=1.-smoothstep(.0,.025,abs(ss-extra));
         vec3 tint=vec3(1.329,.383,.087);
         gl_FragColor=vec4(tint*(.65+1.5*top+1.744*peak+.321*ticks),v*clamp(.367+.466*top+.242*ends+.367*ticks,0.,1.));
       }`,{uniforms:U,side:T.DoubleSide,transparent:true,depthWrite:false});
 for(const [i,[v,z]] of data.relief.section.entries()){
    const [x,y]=D.fromLawn(23.,v);
    for(let j=0;j<2;j++){
       core.push(x,z+.28+j*.051,y);
       wall.push(i/(data.relief.section.length-1),j,hgt);
    }
    if(i)index.push(i*2-2,i*2-1,i*2,i*2-1,i*2,i*2+1)
 }
 const ck=buffer(new Float32Array(core),new Float32Array(wall));ck.setIndex(index);
 const edge=new T.Mesh(ck,orange);cut.add(edge);
 const section=profileGeometry(data.relief,scale);group.add(section.root);
 function reset(){group.visible=false}
 function activate(q){
   group.visible=true;
   U.sweep.value=q.sweep;U.opacity.value=q.opacity;U.mapLight.value=q.mapLight;U.decks.value=q.decks;
   U.scanY.value=q.scanY||0;U.extra.value=q.rule||0;cut.visible=U.extra.value>0;
   scene.fog=null;scene.background=q.mode==='section'?ink:hidden;
   land.visible=sky.visible=blocks.visible=civic.visible=flora.visible=detail.visible=street.visible=build.visible=false;
   plane.visible=q.mode!=='section'&&q.mapLight>0;
   cloud.visible=q.opacity>.0001;
   solid.visible=cage.visible=q.mapLight>0&&q.mode!=='section';
   section.root.visible=q.mode==='section';
   if(section.root.visible)section.set(q);
 }
 return {activate,reset}
}
