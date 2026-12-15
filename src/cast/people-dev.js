// Campus population. Fitted, fully clothed meshes, rest joints and UVs from cast/people-data.js.
// The skinned preview and the static DCC export use exactly the same joints, weights and poses.
function addPeople(THREE,group,D){
  'use strict';
  const T=THREE,{sin,cos,hypot,atan2,PI,min,max,sqrt}=Math,TAU=2*PI;
  const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),E=(a,b,c)=>new T.Euler(a,b,c,'YXZ');
  const floorY=(x,z)=>D.floorY?.(x,z)??((D.g?.(x,z)||0)+.009);
  const mod=(x,l)=>((x%l)+l)%l,lerp=(a,b,f)=>a+(b-a)*f,clamp=x=>min(1,max(0,x));
  const library=window.SBU_CAST;
  if(!library)throw Error('Campus cast missing. Load cast/people-data.js before people.js.');
  const bake=D.bakePeople||new URLSearchParams(location.search).has('model');
  let seed=827463;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const studentGroup=new T.Group();studentGroup.name='Campus life';group.add(studentGroup);
  const people=[];
  let batch;
  function area(name){
    batch=new T.Group();batch.name=name;studentGroup.add(batch);
  }
  const loading=[];
  function loadSheet(name,uri,srgb=false){
    if(!uri)return null;
    const sheet=new T.Texture();sheet.name=name;sheet.anisotropy=4;
    sheet.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
    loading.push(new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>{sheet.image=image;sheet.needsUpdate=true;resolve()};
      image.onerror=()=>reject(Error('Could not decode '+name));
      image.src=uri
    }));
    return sheet
  }
  const atlas=loadSheet('Student wardrobe, skin, hair and eyes',library.atlas,true);
  const relief=loadSheet('Clothing folds and microrelief',library.relief);
  const rough=loadSheet('Cornea, skin, hair and cloth roughness',library.roughness);
  studentGroup.visible=false;
  const ready=Promise.all(loading).then(()=>{studentGroup.visible=true});
  const material=new T.MeshStandardMaterial({map:atlas,normalMap:relief,normalScale:new T.Vector2(.806,.806),
    roughnessMap:rough,vertexColors:true,roughness:rough?1:.74,
    metalness:0,alphaTest:.34,side:T.DoubleSide,alphaToCoverage:true});
  material.name='Campus • Tailored wardrobe and portrait atlas';
  // Material categories are packed on the high-detail vertices. The same
  // four masks control Cycles skin, cloth, hair and corneal lobes on export.
  function wearZones(tint){
    const values=new Uint8Array(tint.length*4);
    for(let i=0;i<tint.length;i++){
      const k=tint[i];
      if(!k)values[i*4]=255;
      else if([1,2,5,6,14,16,18,19,20,21,22].includes(k))values[i*4+1]=k===2?151:233;
      else if([3,11,12,13].includes(k))values[i*4+2]=k===3||k===13?255:132;
      else if(k===10)values[i*4+3]=255;
      else if(k===9||k===15||k===17)values[i*4+3]=87;
    }
    return new T.BufferAttribute(values,4,true)
  }
  if(!bake&&library.version>=2){
    material.customProgramCacheKey=()=>'SBU-portrait-skin-cloth-4';
    material.onBeforeCompile=shader=>{
      shader.vertexShader='attribute vec4 wear; varying vec4 vWear;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vWear=wear;');
      const direct='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
      const code=T.ShaderChunk.lights_physical_pars_fragment.replace(direct,`
        ${direct}
        float lightCos=dot(geometryNormal,directLight.direction);
        float eyeCos=saturate(dot(geometryNormal,geometryViewDir));
        float bend=max(0.,(lightCos+.319)/1.319)-dotNL;
        vec3 transmittance=vWear.r*vec3(.944,.506,.284)*bend;
        float glint=pow(1.-eyeCos,3.0);
        float nap=vWear.g*(.067+.263*glint)*sqrt(dotNL);
        vec3 shine=nap*mix(vec3(.319),sqrt(max(vec3(0.),material.diffuseColor)),.657);
        float strand=pow(saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir))),9.);
        shine+=vWear.b*(.089*strand+.141*glint)*sqrt(dotNL)*vec3(.803,.686,.612);
        reflectedLight.directDiffuse+=directLight.color*BRDF_Lambert(material.diffuseColor)*transmittance;
        reflectedLight.directSpecular+=directLight.color*shine*RECIPROCAL_PI;
      `);
      // Under MSAA the pixel centre can fall outside a hair, shoelace or seam
      // triangle even while a coverage sample remains inside it. Bound the
      // extrapolated dyes before radiometry, especially the square root above.
      shader.fragmentShader='varying vec4 vWear;\n'+shader.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor=clamp(diffuseColor,0.,1.);')
       .replace('#include <lights_physical_pars_fragment>',code)
       .replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          if(!gl_FrontFacing){
            // Keep the inside of a turned cuff or an underarm fold diffuse.
            reflectedLight.directSpecular*=1.-.858*vWear.g;
            reflectedLight.indirectSpecular*=1.-.785*vWear.g;
          }
          float campusEdge=pow(1.-saturate(dot(normal,geometryViewDir)),4.);
          vec3 campusSky=reflect(-geometryViewDir,normal);
          float ambientPower=min(3.2,dot(irradiance,vec3(.27,.57,.16)));
          vec3 edgeLight=vec3(.893,.887,.904)*campusEdge*(.015*vWear.g+.047*vWear.b);
          float eyeLight=pow(saturate(dot(campusSky,normalize(vec3(-.196,.105,.938)))),147.);
          float softbox=pow(saturate(dot(campusSky,normalize(vec3(-.419,.174,.891)))),338.);
          float catchLight=eyeLight*1.112+softbox*.547;
          vec3 wetEye=vec3(.86,.932,1.)*(catchLight+.013*max(campusSky.y,0.))*smoothstep(.73,.91,vWear.a);
          reflectedLight.indirectSpecular+=ambientPower*(edgeLight+wetEye);
       `);
    };
  }
  function decode(row){
    const raw=Uint8Array.fromBase64?Uint8Array.fromBase64(row.data):Uint8Array.from(atob(row.data),c=>c.charCodeAt(0));
    const n=row.nv,m=row.nt;let k=0;
    function slice(Type,length){const a=new Type(raw.buffer,k,length);k+=length*Type.BYTES_PER_ELEMENT;return a}
    const src=slice(Int16Array,n*3),uv=slice(Uint16Array,n*2),ix=slice(Uint16Array,m*3),norm=slice(Int8Array,n*3);
    const joints=slice(Uint8Array,n*4),weights=slice(Uint8Array,n*4),ao=slice(Uint8Array,n),tint=slice(Uint8Array,n);
    const unpackedAO=row.unpackedAO&&(Uint8Array.fromBase64?Uint8Array.fromBase64(row.unpackedAO):Uint8Array.from(atob(row.unpackedAO),c=>c.charCodeAt(0)));
    const position=new T.BufferAttribute(Float32Array.from(src,v=>v/14000),3);
    const normal=new T.BufferAttribute(Float32Array.from(norm,v=>v/127),3);
    const g=new T.BufferGeometry();
    g.setAttribute('position',position);g.setAttribute('normal',normal);
    g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(uv,v=>v/65535),2));
    g.setIndex(new T.BufferAttribute(ix,1));
    if(!bake){
      if(library.version>=2)g.setAttribute('wear',wearZones(tint));
      g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
    }
    const parents=[0,0,1,2,3,0,5,6,2,8,9,0,11,12,2,14,15,4,4,4,4,4,4,4,10,10,10,10,10,16,16,16,16,16];
    if(row.joints.length>=38)parents.push(5,11,8,14);
    const rest=row.joints.map(a=>V(...a)),offsets=rest.map((p,i)=>p.clone().sub(rest[parents[i]]));
    const lods=(bake?[]:row.lods||[]).map(code=>{
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(code):Uint8Array.from(atob(code),c=>c.charCodeAt(0));
      return new T.BufferAttribute(new Uint16Array(bytes.buffer),1)
    });
    // Wrist and individual distal envelopes constrain the actual fingertips over keys and paper.
    const bases=row.handBases.map(a=>Q().fromArray(a));
    // The offline fit measures the covers, page curl, and all skin-weighted pads.
    // These rigid offsets, in page space, keep thumbs on top and fingers underneath.
    const bindGrip=g=>({w:V(...g.w),q:g.q.map(a=>Q().fromArray(a))});
    const grips=row.grip?.map(bindGrip),harness=row.harness?.map(bindGrip);
    const device=row.device&&{w:V(...row.device.w),q:row.device.q.map(a=>Q().fromArray(a))};
    const hands=[10,16].map((b,side)=>{
      const group=[b];
      if(rest.length>=34)for(let i=0;i<5;i++)group.push(24+side*5+i);
      return group.map((joint,d)=>{
        const pts=[],pivot=rest[joint];
        for(let i=0;i<position.count;i++)if(joints[4*i]===joint&&weights[4*i]>210&&tint[i]===0)
          pts.push(position.getX(i)-pivot.x,position.getY(i)-pivot.y,position.getZ(i)-pivot.z);
        const axis=(d===1?V(.61,-.34,.47):V(0,0,1)).normalize().applyQuaternion(bases[side].clone().invert());
        const adduct=V(.66,-.75*(2*side-1),0).normalize().applyQuaternion(bases[side].clone().invert());
        const relaxed=[0,0,.09,-.011,-.081,-.139][d];
        return {joint,pts:new Float32Array(pts),axis,adduct,relaxed}
      })
    });
    const seated=[],soles=[[],[]];let hipBound=.139;
    for(let i=0;i<position.count;i++){
      const y=position.getY(i),bone=joints[4*i];
      if(tint[i]===2&&y>=rest[0].y-.254&&y<=rest[0].y+.061&&Math.abs(position.getX(i))<.3){
        seated.push(i);
        hipBound=max(hipBound,Math.abs(position.getX(i)))
      }
      if(tint[i]===4&&(bone===7||bone===13)){
        const p=rest[bone];soles[bone===7?0:1].push(position.getX(i)-p.x,y-p.y,position.getZ(i)-p.z)
      }
    }
    const straps=[8,14].map((arm,side)=>{
      let high=-Infinity;
      const s=side*2-1,h=rest[arm].y-.087;
      for(let i=0;i<position.count;i++)if(tint[i]===6&&Math.abs(position.getY(i)-h)<.047&&Math.abs(position.getX(i)-s*.13)<.032)
        high=max(high,position.getZ(i));
      return Number.isFinite(high)?V(s*.131,h-.036,high+.046).sub(rest[2]):null
    });
    const lapTriangles=[],palmIndices=[[],[]],needed=new Set();
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i],b=ix[i+1],c=ix[i+2];
      if(tint[a]!==2||position.getY(a)<.22)continue;
      lapTriangles.push(a,b,c);
      needed.add(a);needed.add(b);needed.add(c)
    }
    for(let i=0;i<position.count;i++)if(tint[i]===0){
      const bone=joints[4*i],hand=bone===10||bone>=24&&bone<=28?0:bone===16||bone>=29&&bone<=33?1:-1;
      if(hand>=0){
        palmIndices[hand].push(i);needed.add(i)
      }
    }
    const limbs={tri:Uint16Array.from(lapTriangles),hands:palmIndices.map(a=>Uint16Array.from(a)),vertices:Uint16Array.from(needed)};
    return {row,g,rest,offsets,ao,unpackedAO,tint,joints,weights,lods,hands,bases,grips,harness,device,parents,seated,soles,hipBound,straps,limbs};
  }
  const catalogue=library.characters.map(decode);
  // Dyed, brushed and knitted garments use neutral base fabrics. Keep separate
  // dyes for the hem, drawcords and lining so highlights read in deep shade.
  const shirts=[0xb93243,0xf0eae0,0x6f9eab,0xea945f,0xc1d3d6,0x596779,0x9aad93,0x887995,
    0xda5e55,0x7995b5,0xe7c489,0x537491,0xc7b39d,0x477a75,0xe3e2dc,0x465366,0x8799af];
  const trousers=[0x7e9cb7,0x8c7255,0x6c7174,0x4f6883,0xa2acb2,0x494f5c,0x4c5962,0x95acbf,0x384761];
  const bags=[0x3d5765,0x46625a,0xa76c53,0x803948,0x4f555b,0xb9a483];
  const chosen={0:[0xaf3543,0x535b69],1:[0xd7cbb3,0x507091],4:[0x94ae8c,0x3d5475],
    7:[0xc66d48,0x6883a6],9:[0xc7d7df,0x567596],20:[0x9ab3b7,0x5d5864],
    67:[0x98bad2,0x6588a5],68:[0xedb674,0x7992b1],69:[0xeacbbb,0x4f637b],70:[0x8eb4b3,0x475467]};
  const brows=[0x63463a,0x6d4936,0x5c4339,0x51413a,0x87694e,0x45342e,0x503631,
    0x513931,0x5c473d,0x7f5e47,0x806048,0x3e322d,0x948076];
  const hairline=[0x8c5a3e,0x896545,0x4c332a,0x453d34,0xca956c,0x49352e,0x765041,
    0x594c42,0x47312c,0x9c6b43,0x754831,0x48413e,0xb3afa0];
  function paint(model,P){
    const {tint,row}=model,i=P.id,ao=P.unpacked&&model.unpackedAO||model.ao;
    const shirt=new T.Color(chosen[i]?.[0]??shirts[(i*7+P.avatar*2+Math.floor(i/5))%shirts.length]);
    const pants=new T.Color(chosen[i]?.[1]??trousers[(i*2+P.avatar+Math.floor(i/4))%trousers.length]);
    const hair=[0xfffaf6,0xffeddd,0xdaccca,0xeee2ce][i%4];
    const swatches=[new T.Color(0xfff7f1),shirt,pants,new T.Color(hair),
      new T.Color(0xfcfbf7),new T.Color(bags[(i*5)%bags.length]),new T.Color(0x38373c),
      new T.Color(0xac835d),new T.Color(0xb0a690),new T.Color([0xd1aaa1,0x96745c,0xc7c5c2][i%3]),new T.Color(0xffffff),
      new T.Color(brows[P.avatar]),new T.Color(0x4d3730),new T.Color(hairline[P.avatar]),
      shirt.clone().multiplyScalar(.856),new T.Color(0x929493),new T.Color(0xdacfb9),new T.Color(0xc99968),
      shirt.clone().multiplyScalar(.786),shirt.clone().multiplyScalar(.627),new T.Color(0xf2efe7),pants.clone().multiplyScalar(.73),new T.Color(0x928572),new T.Color(0xdbd4cd),new T.Color(0x884441)];
    const output=new Float32Array(ao.length*3);
    for(let k=0;k<ao.length;k++){
      const c=swatches[tint[k]],l=1-(1-ao[k]/255)*(bake&&tint[k]<11?.57:1);
      output[3*k]=c.r*l;output[3*k+1]=c.g*l;output[3*k+2]=c.b*l;
    }
    return new T.BufferAttribute(output,3);
  }
// Small personal objects share materials and geometry. All titles and programme entries are original.
  const propCache=new Map();
  function finish(color,roughness=.66){
    if(!propCache.has(color))propCache.set(color,new T.MeshStandardMaterial({color,roughness}));
    return propCache.get(color)
  }
  const boxGeo=new T.BoxGeometry();
  function accessory(group,geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;group.add(o);return o
  }
  function smallBox(group,mat,x,y,z,a,b,c){
    const o=accessory(group,boxGeo,mat,x,y,z);o.scale.set(a,b,c);return o
  }
  function paper(side){
    const key='print'+side;
    if(!propCache.has(key)){
      const cv=document.createElement('canvas');cv.width=512;cv.height=792;
      const ctx=cv.getContext('2d');
      ctx.fillStyle='#f7efde';ctx.fillRect(0,0,512,792);
      if(ctx.beginPath){
        // Both pages are original. The folded section places the gutter on
        // opposite sides. Page numbers sit under the reader's outer thumb.
        const left=side>0;
        const gradient=ctx.createLinearGradient(left?512:0,0,left?0:512,0);
        for(const [t,c] of [[0,'#998772'],[.036,'#c7b89f'],[.122,'#e7deca'],[.364,'#f3ecdf'],[.732,'#f4ecdb'],[1,'#e4ddcd']])gradient.addColorStop(t,c);
        ctx.fillStyle=gradient;ctx.fillRect(0,0,512,792);
        ctx.fillStyle='#73524c';ctx.fillRect(49,54,410,1.45);ctx.font='12px Georgia';
        ctx.fillText(left?'FIELD NOTES      /      COASTAL STUDIES':'3      /      SHORELINES',49,41);
        ctx.fillStyle='#4d453e';ctx.font='bold 14px Georgia';ctx.fillText(left?'48':'49',left?49:441,748);
        ctx.font='italic 14px Georgia';ctx.fillText('The tidal edge',193,748);
        let y=left?112:97;
        ctx.font='bold 29px Georgia';
        if(left){ctx.fillStyle='#824838';ctx.fillText('A shifting boundary',48,y);y+=35}
        const chapters=left?[
         'The line between water and land changes with the hour. At high tide a narrow beach can almost disappear. At low tide, shells and pebbles mark the limits of the last tide in a fine broken line.',
         'Choose a fixed point on shore. Sketch the waterline, then record the direction of the wind. Repeat the observation later in the day. Where does your second line cross the first?',
         'In a sketchbook the shore can become a series of curves, each one shaped by small differences in slope. Look closely for the shallow hollows that hold a little water after the tide recedes.'
        ]:[
         'Stand where you can see the upper edge of the beach. Note the darker band of wet sand and the traces of dried grass near its margin. A shell can make a useful mark of scale in a drawing.',
         'The smallest ripples repeat a pattern seen at larger scales. A wave breaks, a sheet of water slides forward, the sand settles quietly, and a shallow fan of little channels begins to form.',
         'Compare the slope on either side of the point. Note where the water returns to the same height on a rock and where the moving edge spreads over a wider band of sand.'
        ];
        function paragraph(words){
          ctx.font='17px Georgia';ctx.fillStyle='#383635';let line='';
          for(const w of words.split(' ')){
            if(ctx.measureText(line+w).width>407){ctx.fillText(line,49,y);y+=21;line=''}
            line+=w+' '
          }
          ctx.fillText(line,49,y);y+=31
        }
        paragraph(chapters[0]);
        if(left)paragraph(chapters[1]);
        y+=4;ctx.save();ctx.beginPath();ctx.rect(50,y-3,407,112);ctx.clip();
        ctx.fillStyle='#d8d5c4';ctx.fillRect(48,y-3,412,113);
        for(let k=0;k<19;k++){
          ctx.strokeStyle=k%4?'#74847e':'#7c5142';ctx.lineWidth=k%4?1.07:1.92;
          ctx.beginPath();
          for(let x=45;x<465;x+=4)ctx.lineTo(x,y+6.77*k+18*sin(x*.026+k*.106)+8*cos(x*.049+k*.317+side));
          ctx.stroke()
        }
        ctx.restore();ctx.font='italic 13px Georgia';ctx.fillStyle='#755346';
        ctx.fillText(left?'Fig. 7    The waterline in an open cove.':'Fig. 8    Traces left on the upper shore.',49,y+131);y+=158;
        if(!left)paragraph(chapters[1]);paragraph(chapters[2]);
        if(y<587)paragraph(left?'Draw a short line across each curve to mark the distance from your observation point. Add a scale and the time.':'Complete the diagram with a few small arrows to show the direction of the returning water. Label a sheltered cove and the nearest headland.')
      }
      const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
      propCache.set(key,new T.MeshStandardMaterial({map:tex,roughness:.91,side:T.DoubleSide}))
    }
    return propCache.get(key)
  }
  function cover(id,side){
    // Original, unbranded field-guide jackets. Crop damage follows board edges.
    const slot=id%4,cacheKey='board'+slot+'/'+side;
    if(propCache.has(cacheKey))return propCache.get(cacheKey);
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=576;
    const c=canvas.getContext('2d'),front=side<0;
    const dye=['#884449','#354f69','#386b60','#9c653f'][slot],ink=['#fac896','#d4e9ed','#ffddab','#f2d690'][slot];
    c.fillStyle=dye;c.fillRect(0,0,384,576);
    const title=['THE ESTUARY','LATITUDES','LIFE IN TIDE POOLS','THE TIDAL EDGE'][slot];
    if(c.beginPath){
      c.fillStyle=ink;c.strokeStyle=ink;c.globalAlpha=.74;
      c.fillRect(36,42,307,2);
      c.font='bold 10px Arial';c.fillText('FIELD NOTES     /     0'+(slot+2),36,67);
      if(front){
        c.font=slot===2?'bold 27px Georgia':'bold 32px Georgia';c.globalAlpha=.975;
        c.fillText(title,36,126,302);
        c.font='italic 14px Georgia';c.fillText('An introduction',36,152);
        c.save();c.beginPath();c.rect(36,187,304,263);c.clip();
        for(let n=0;n<27;n++){
          c.beginPath();c.globalAlpha=.47+.42*cos(n*.49);
          for(let x=0;x<384;x+=3){
            const y=201+9.8*n+29*sin(x*.026+n*.036)+24*cos(x*.051+n*.179);
            c.lineTo(x,y)
          }
          c.lineWidth=n%4===0?2.62:1.14;c.stroke();
        }
        c.restore();c.font='bold 11px Arial';c.fillText('COASTAL STUDIES SERIES',36,506);
        c.fillRect(36,528,305,2)
      }else{
        c.font='bold 19px Georgia';c.fillText(title,36,114);
        const introduction=[
          ['Where does a river end and the sea begin?', 'Follow a single inlet through a season of'],
          ['How does a shoreline change as we travel?', 'Follow the coast in a series of sketches,'],
          ['What remains when the tide goes out?', 'Explore shallow pools and watch a day of'],
          ['Can you draw the edge of a moving sea?', 'Return to the same stretch of beach and']
        ][slot];
        const third=['changing currents, sandbars and mudflats.','from sheltered coves to exposed headlands.','changing light across a miniature shore.','trace the waterline at different hours.'][slot];
        c.globalAlpha=.938;c.font='15px Georgia';
        const lines=[...introduction,third,'','These field notes bring close observation',
          'and drawing together. Each chapter invites','you to measure a familiar place, record',
          'what you see and make a map of your own.'];
        for(let n=0;n<lines.length;n++)c.fillText(lines[n],36,145+n*20,306);
        c.fillRect(36,331,94,1);
        c.font='italic 14px Georgia';c.fillText('Coastal Studies',36,359);
        c.globalAlpha=1;c.fillStyle='#e8dec9';c.fillRect(219,466,119,67);
        c.fillStyle='#353735';for(let k=0;k<41;k++)c.fillRect(227+k*2.489,474,k%3===0?1.86:.986,44)
      }
      const bed=c.createLinearGradient(0,0,384,0);
      bed.addColorStop(0,'rgba(241,218,177,.33)');bed.addColorStop(.013,'rgba(95,89,71,.03)');
      bed.addColorStop(.93,'rgba(50,47,43,.003)');bed.addColorStop(.958,'rgba(18,12,12,.32)');
      bed.addColorStop(.972,'rgba(239,212,163,.09)');bed.addColorStop(1,'rgba(29,23,19,.31)');
      c.globalAlpha=1;c.fillStyle=bed;c.fillRect(0,0,384,576);
      c.fillStyle='#ddcfb9';
      for(let k=0;k<1034;k++){
        const q=k*3.1375,u=(.5+.5*sin(q*3.81))*384,v=(.5+.5*cos(q*2.06))*576;
        c.globalAlpha=(u<9||u>375||v<12||v>564)?.29:.043;
        c.fillRect(u,v,.48+2*(.5+.5*sin(q*.91)),1.77)
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshStandardMaterial({map,roughness:.583});
    propCache.set(cacheKey,mat);return mat
  }
  function pageBlock(){
    if(propCache.has('edges'))return propCache.get('edges');
    const cv=document.createElement('canvas');cv.width=128;cv.height=128;
    const c=cv.getContext('2d');
    for(let k=0;k<128;k++){
      c.fillStyle=['#c4bca7','#dbd3bc','#ebdfc6','#b4ad9f','#d1c8b1'][Math.floor(((k+14)*.61803%1)*5)];
      c.fillRect(0,k,128,1)
    }
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshStandardMaterial({map,roughness:.864,side:T.DoubleSide});
    propCache.set('edges',mat);return mat
  }
  function leaves(){
    if(propCache.has('cut'))return propCache.get('cut');
    const pos=[],uv=[],faces=[];
    function edge(x0,z0,x1,z1,count){
      for(let i=0;i<=count;i++){
        const k=pos.length/3,u=i/count,x=lerp(x0,x1,u),z=lerp(z0,z1,u),y=.002+.007*cos(x*PI/.113);
        pos.push(x,-.009,z,x,y,z);
        uv.push(u,0,u,1);
        if(i)faces.push(k-2,k,k+1,k-2,k+1,k-1)
      }
    }
    edge(-.0565,.0885,.0565,.0885,20);edge(.0565,.0885,.0565,-.0885,1);
    edge(.0565,-.0885,-.0565,-.0885,20);edge(-.0565,-.0885,-.0565,.0885,1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();
    propCache.set('cut',g);return g
  }
  function book(parent,id){
    const obj=new T.Group();obj.name='Open textbook';parent.add(obj);
    const binding=finish([0x722e31,0x293f53,0x375047,0x846343][id%4]),page=pageBlock();
    smallBox(obj,binding,0,-.006,0,.017,.015,.182);
    for(let s of [-1,1]){
      const leaf=new T.Group();leaf.rotation.z=s*.22;obj.add(leaf);
      smallBox(leaf,binding,.059*s,-.011,0,.119,.004,.184);
      accessory(leaf,leaves(),page,.058*s,0,0);
      const jacket=accessory(leaf,new T.PlaneGeometry(.1185,.1836),cover(id,s),.059*s,-.01311,0);
      jacket.rotation.x=PI/2;
      const p=accessory(leaf,new T.PlaneGeometry(.113,.177,20,1),paper(s),.058*s,.002,0);
      p.rotation.set(PI/2,PI,0);
      const a=p.geometry.attributes.position;
      for(let v=0;v<a.count;v++)a.setZ(v,.007*cos(a.getX(v)*PI/.113));
      p.geometry.computeVertexNormals()
    }
    return obj
  }
  // Small original class planner on OLED glass, shared by like cases.
  function planner(key){
    const id='schedule'+key;
    if(propCache.has(id))return propCache.get(id);
    const cv=document.createElement('canvas');cv.width=320;cv.height=672;
    const c=cv.getContext('2d'),light=key===1;
    const paper=light?'#dfede6':'#172033',ink=light?'#173448':'#d8deeb',menu=light?'#f8f9f7':'#233351';
    const accent=['#df916e','#55a190','#879bd0'][key];
    c.fillStyle=paper;c.fillRect(0,0,320,672);
    if(c.beginPath){
      c.fillStyle=ink;c.font='bold 12px Arial';c.fillText(['12:31','12:28','12:32'][key],19,21);
      for(let i=0;i<4;i++)c.fillRect(235+4*i,21-2*i-4,2.5,4+2*i);
      c.fillRect(273,14,19,8);c.fillRect(293,16,2,4);
      c.fillStyle='#13141d';c.beginPath();c.arc(160,16,9,0,TAU);c.fill();
      c.font='bold 23px Arial';c.fillStyle=ink;c.fillText(['Classes','My week','Calendar'][key],20,71);
      for(let k=0;k<7;k++){
        const dx=35+k*41;
        if(k===key+1){
          c.fillStyle=accent;c.beginPath();c.arc(dx,125,18,0,TAU);c.fill()
        }
        c.fillStyle=ink;c.font='12px Arial';c.fillText('MTWTFSS'[k],dx-4,98);
        c.font='bold 14px Arial';c.fillText(String(k+10),dx-8,131)
      }
      for(let n=0;n<10;n++){
        const dy=169+n*42;
        c.fillStyle=ink;c.font='13px Arial';c.fillText(String(n+9)+':00',16,dy+4);
        c.globalAlpha=.23;c.fillRect(56,dy,246,1);c.globalAlpha=1
      }
      const events=[['Reading group','Library'],['Field methods','Science lab'],['Studio review','Art lobby'],['Office hours','Atrium']];
      for(let n=0;n<4;n++){
        const dy=179+n*106,[first,second]=events[(key+n)%4];
        c.fillStyle=menu;c.fillRect(66,dy,234,n%2?66:82);
        c.fillStyle=n%2?accent:'#7ea8b9';c.fillRect(66,dy,6,n%2?66:82);
        c.fillStyle=ink;c.font='bold 16px Arial';c.fillText(first,87,dy+23);
        c.globalAlpha=.71;c.font='13px Arial';c.fillText(second,87,dy+42);c.globalAlpha=1
      }
      c.fillStyle='#db6e62';c.fillRect(55,317,265,2);
      c.beginPath();c.arc(56,318,4,0,TAU);c.fill();
      c.fillStyle=menu;c.fillRect(0,602,320,70);
      c.fillStyle=ink;c.font='bold 11px Arial';
      ['Today','Inbox','Profile'].forEach((label,n)=>c.fillText(label,36+105*n,634));c.fillRect(109,657,102,4)
    }
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const mat=new T.MeshStandardMaterial({map,color:0x737884,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.69,roughness:.149});
    propCache.set(id,mat);return mat
  }
  function telephone(parent,id){
    const obj=new T.Group();obj.name='Phone';parent.add(obj);
    const sh=new T.Shape(),w=.036,h=.074,r=.008;
    sh.moveTo(-w+r,-h);sh.lineTo(w-r,-h);sh.quadraticCurveTo(w,-h,w,-h+r);
    sh.lineTo(w,h-r);sh.quadraticCurveTo(w,h,w-r,h);sh.lineTo(-w+r,h);
    sh.quadraticCurveTo(-w,h,-w,h-r);sh.lineTo(-w,-h+r);sh.quadraticCurveTo(-w,-h,-w+r,-h);
    const shell=new T.ExtrudeGeometry(sh,{depth:.005,bevelSegments:2,bevelSize:.0015,bevelThickness:.0015,curveSegments:5});
    const tone=id%3,caseMat=finish([0x3d4b56,0x67574d,0x384c49][tone],.327),bezel=finish(0x121620,.222);
    accessory(obj,shell,caseMat,0,0,-.002);
    smallBox(obj,bezel,0,0,-.0038,.0673,.1404,.00075);
    const screen=accessory(obj,new T.PlaneGeometry(.0651,.1377),planner(tone),0,0,-.00449);
    screen.rotation.y=PI;screen.castShadow=false;
    smallBox(obj,caseMat,.0375,.013,0,.00073,.029,.0034);
    for(let n=0;n<2;n++){
      const y=.047+n*.014;
      const ring=accessory(obj,new T.CylinderGeometry(.00584,.00583,.0023,20),finish(0x989591,.228),-.024,y,.005);
      ring.rotation.x=PI/2;
      accessory(obj,new T.CylinderGeometry(.00516,.00516,.0013,20),bezel,-.024,y,.006).rotation.x=PI/2;
      accessory(obj,new T.CylinderGeometry(.00279,.00279,.0007,16),finish(0x2b4056,.123),-.024,y,.00658).rotation.x=PI/2
    }
    accessory(obj,new T.CylinderGeometry(.00275,.00275,.0009,12),finish(0xe5d7bb,.209),-.012,.061,.00452).rotation.x=PI/2;
    return obj
  }
  function eyewear(P){
    const m=P.model;
    if(!m.optical){
      const coords=[],tri=[];
      const rings=4;
      for(const lens of m.row.lenses){
        const n=lens.length,base=coords.length/3;
        const centre=V();for(const p of lens)centre.add(V(...p));
        centre.multiplyScalar(1/n);
        coords.push(centre.x,centre.y,centre.z+.0019);
        for(let i=0;i<n;i++)tri.push(base,base+i+1,base+(i+1)%n+1);
        for(let ring=1;ring<=rings;ring++){
          const t=ring/rings;
          for(let i=0;i<n;i++){
            const p=V(...lens[i]).lerp(centre,1-t);
            coords.push(p.x,p.y,p.z+.0019*(1-t*t));
            if(ring>1){
              const a=base+1+(ring-2)*n,b=a+i,c=a+(i+1)%n;
              tri.push(b,b+n,c+n,b,c+n,c)
            }
          }
        }
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setIndex(tri);g.computeVertexNormals();m.optical=g
    }
    if(!propCache.has('lenses')){
      const lens=new T.MeshPhysicalMaterial({color:0xa5b9c4,roughness:.079,clearcoat:.92,clearcoatRoughness:.052,
        transparent:true,opacity:.103,side:T.FrontSide,depthWrite:false,ior:1.496});
      lens.name='Campus • Optical coating';propCache.set('lenses',lens)
    }
    const pair=new T.Mesh(m.optical,propCache.get('lenses'));pair.name='Fitted spectacle lenses';
    (P.mesh.isLOD?P.mesh.levels[0].object:P.mesh).add(pair);
    P.glass=pair
  }
  function dress(P){
    if(P.model.row.lenses)eyewear(P);
    if(P.read)P.book=book(P.mesh,P.id);
    if(P.phone)P.mobile=telephone(P.mesh,P.id)
  }
  function alignProps(P,j,t){
    if(P.glass){P.glass.position.copy(j[4]);P.glass.quaternion.copy(P.rot[4])}
    if(P.book&&!P.model.grips){
      P.book.position.copy(j[10]).lerp(j[16],.5).add(tmp.set(0,.065,.069));
      P.book.rotation.set(-.55+.022*sin(P.phase+t),0,.014*sin(.9*t+P.phase))
    }
    if(P.mobile&&!P.model.device){
      P.mobile.position.copy(j[16]).add(tmp.set(-.049,.070,.067));
      P.mobile.rotation.set(.53,-.11,-.18)
    }
  }


  function indicesFor(P,level){
    const m=P.model,source=level<0?m.g.index:m.lods[level];
    if(!P.unpacked)return source;
    if(!m.noBag)m.noBag={};
    if(m.noBag[level])return m.noBag[level];
    const ix=source.array,keep=[];
    for(let j=0;j<ix.length;j+=3){
      const swatch=m.tint[ix[j]];
      if(swatch>=5&&swatch<=7)continue;
      keep.push(ix[j],ix[j+1],ix[j+2])
    }
    return m.noBag[level]=new T.BufferAttribute(Uint16Array.from(keep),1)
  }
  function modelLOD(P,actor,high){
    if(!P.model.lods.length)return false;
    const lod=new T.LOD();lod.addLevel(actor,0);
    for(let i=0;i<P.model.lods.length;i++){
      const g=new T.BufferGeometry();
      for(const key in high.attributes)g.setAttribute(key,high.attributes[key]);
      g.setIndex(indicesFor(P,i));
      const mesh=new T.SkinnedMesh(g,material);
      mesh.bindMode='detached';mesh.bind(actor.skeleton,new T.Matrix4());
      mesh.boundingSphere=actor.boundingSphere;mesh.boundingBox=actor.boundingBox;
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.name=actor.name+' / LOD '+(i+1);
      lod.addLevel(mesh,i===0?29:86,.11);
    }
    P.mesh=new T.Group();P.mesh.add(lod);
    return true
  }
  function design(P){
    const roster=[0,5,3,4,1,6,11,2,7,9,8,10,5,6,7,0,9,4,8,1,10,3,2,5,0,6,11,7,2,4,1,8,10,1,8,9,2,4,7,0,11,5];
    P.avatar=P.path.avatar??roster[P.id%roster.length];
    if(!catalogue[P.avatar])P.avatar=1;
    P.model=catalogue[P.avatar];
    const {row,g,rest,offsets}=P.model;
    const h=row.sex==='male'?1.71+.145*P.idle:1.58+.14*P.idle;
    P.scale=(P.path.height??h)/row.height;
    P.read=P.path.activity==='read'||(P.sit&&[32,35,39].includes(P.id));
    P.talk=P.path.activity==='talk'||(!P.path.activity&&!P.sit&&!P.phone&&!P.path.r&&!P.path.len&&P.id%2===0);
    P.unpacked=!!(row.bag&&P.sit&&P.path.indoors);
    const geom=new T.BufferGeometry();geom.setIndex(indicesFor(P,-1));
    for(let key in g.attributes)
      geom.setAttribute(key,bake&&['position','normal'].includes(key)?g.attributes[key].clone():g.attributes[key]);
    geom.setAttribute('color',paint(P.model,P));
    const actor=P.mesh=bake?new T.Mesh(geom,material):new T.SkinnedMesh(geom,material);
    actor.name=(P.avatar===12?'Faculty ':'Student ')+String(P.id+1).padStart(2,'0')+'  /  '+row.name;
    actor.castShadow=actor.receiveShadow=true;

    P.joints=rest.map(()=>V());P.rot=rest.map(Q);P.restMask=0;P.lapOffsets=[0,0];
    P.transforms=rest.map(()=>new T.Matrix4());
    if(!bake){
      const bones=P.transforms.map(m=>{const b=new T.Bone();b.matrixWorld=m;return b});
      const skel=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));
      actor.bindMode='detached';actor.bind(skel,new T.Matrix4());
      actor.boundingSphere=new T.Sphere(V(0,.85,.05),1.28);
      actor.boundingBox=new T.Box3(V(-.87,-.07,-.76),V(.87,2.10,.94));
    }
    if(modelLOD(P,actor,geom))P.mesh.name=actor.name;
    P.mesh.scale.setScalar(P.scale);
    P.batch.add(P.mesh);
    dress(P);
    P.axes=offsets.map(v=>v.clone().normalize());
    P.lens=offsets.map(v=>v.length());
  }
  // Travel paths in the local map. Circular sections are concentric with the OSM fountains.
  function add(path,sit=false,phone=false){
    const P={path,sit,phone,scale:.943+.156*rnd(),phase:TAU*rnd(),bend:.037+rnd()*.072,
      tilt:rnd()-.5,step:.71+.065*rnd(),speed:1.11+.34*rnd(),idle:rnd(),batch};
    P.id=people.length;people.push(P);return P;
  }
  function here(x,z,yaw,h=null,phone=false){add({x,z,yaw},false,phone)}
  function seated(x,z,yaw,h,floor){add({x,z,yaw,h,floor},true)}
  function bench(x,z,yaw){const f=floorY(x,z);seated(x,z,yaw,f+.537,f)}
  function circle(x,z,r,angle,direction,speed){
    const P=add({x,z,r,angle,direction});P.speed=speed;
  }
  function lane(x,z,X,Z,offset=0,start=.4,pace=1.26,layer=0){
    const l=hypot(X-x,Z-z),a=atan2(X-x,Z-z);
    const P=add({x:x+offset*cos(a),z:z-offset*sin(a),len:l,a,start,layer});
    P.speed=pace;
  }
  // Each flight contributes one contact per surveyed tread. Swinging feet clear
  // the nosing in either direction. Rise-dependent time eases the step cadence.
  function brookLane(low,high,v,start,pace){
    const [x,z]=D.fromBrook(low,v),[X,Z]=D.fromBrook(high,v);
    const contacts=[low-.56,low,low+.524];
    const bridge=u=>{
      const first=contacts.at(-1),n=max(1,Math.round((u-first)/.614));
      for(let i=1;i<=n;i++)contacts.push(lerp(first,u,i/n))
    };
    for(const [index,n] of D.siteSurvey.brookStairs){
      const a=D.siteSurvey.brook[index][0],b=D.siteSurvey.brook[index+1][0];
      if(a<low+.5||b>high-.5)continue;
      bridge(a-.276);
      for(let i=0;i<n;i++)contacts.push(a+(b-a)*(i+.5)/n);
      contacts.push(b+.314)
    }
    bridge(high-.524);contacts.push(high,high+.56);
    const points=contacts.map(u=>({s:u-low,y:D.brookWalk(u)+.004}));
    let delay=0;
    for(let j=1;j<points.length;j++){
      const p=points[j],q=points[j-1];
      p.center=(p.s+q.s)*.5;p.h=(p.y+q.y)*.5;
      delay+=Math.abs(p.y-q.y)*.944;p.time=p.center+delay
    }
    const P=add({x,z,len:high-low,a:atan2(X-x,Z-z),start,layer:1,points,duration:high-low+delay});
    P.speed=pace
  }
  function brookPose(f,d,dir){
    const b=f.points;
    let i=1;while(i<b.length-3&&b[i+1].time<d)i++;
    const on=b[i],next=b[i+1],k=clamp((d-on.time)/(next.time-on.time));
    const pos=lerp(on.center,next.center,k),ground=lerp(on.h,next.h,k);
    const phase=dir>0?k:1-k;
    const a=b[i-dir],c=b[i+dir];
    const q=clamp((phase-.117)/.883),e=.5-.5*cos(q*PI);
    const stepY=c.y-a.y,high=max(a.y,c.y);
    const up=clamp(q/.316),down=clamp((q-.62)/.38);
    const heel=stepY>0?lerp(a.y,high,up*up*(3-2*up)):lerp(high,c.y,down*down*(3-2*down));
    const lift=(.099+.14*Math.abs(stepY))*sin(q*PI)**1.25;
    const shift=dir<0?-.061:0;
    const pitch=dir<0?-.169*sin(PI*q):lerp(.031,-.018,q)+.288*sin(q*TAU-.06)*sin(q*PI);
    return {pos,ground,move:(i+phase)*.5,stance:i%2,
      support:{z:dir*(on.s-pos)+shift,heel:on.y,lift:0,pitch:0},
      swing:{z:dir*(lerp(a.s,c.s,e)-pos)+shift,heel,lift,pitch}}
  }
  if(!D.castPreview){
  // The Academic Mall and the fountain. The east rim is kept clear of the film dolly.
  area('Academic Mall');
  circle(117.88,41.98,9.28,2.92,1,1.16);
  circle(117.88,41.98,10.27,2.89,1,1.2838);
  circle(117.88,41.98,11.51,1.61,-1,1.31);
  circle(117.88,41.98,11.51,4.9,-1,1.31);
  here(112.43,38.54,-1.99,.096);here(111.41,38.07,1.3,.096);
  const rim=.43;
  add({x:117.88+4.85*sin(rim),z:41.98+4.85*cos(rim),yaw:rim-.19,h:.33,floor:-.235},true,true);
  lane(42,28.6,103,38.28,1.32,.226,1.21,1);
  lane(42,28.6,103,38.28,.32,.221,1.21,1);
  lane(43,28.8,100,37.8,2.5,1.55,1.36,1);
  lane(42,28.6,103,38.28,-2.88,.64,1.17,1);
  brookLane(45.14,90.17,-3.50,.35,1.16);
  brookLane(45.82,89.84,2.82,1.17,1.17);
  here(101.8,34.42,.21,.096);
  // Tree-lined library walk, front terrace, SAC and west approach.
  area('Melville and SAC');
  lane(-20,2.84,34.7,11.4,.19,.38,1.21);
  lane(-20,2.84,34.7,11.4,-.89,.39,1.21);
  lane(41.3,12.69,104.5,23.46,-1.36,.08,1.32);
  lane(41.3,12.69,104.5,23.46,1.71,1.75,1.37);
  lane(69.95,-39.9,61.94,9.3,.2,1.16,1.22);
  lane(69.95,-39.9,61.94,9.3,-.86,.47,1.22);
  here(5.82,12.5,1.27);here(6.81,12.78,-1.9);here(6.48,13.77,-2.81,null,true);
  lane(-85.9,16.56,22.4,32.29,.59,.24,1.18);
  lane(-85.9,16.56,22.4,32.29,-.54,.24,1.18);
  lane(-85.9,16.56,22.4,32.29,1.89,.78,1.34);
  lane(-85.9,16.56,22.4,32.29,-3.02,1.2,1.34);
  here(-28.76,31.3,-.54);here(-29.25,32.34,2.64);
  lane(-78.5,-28.1,-50.6,-8.9,0,.51,1.31);
  lane(-40.72,-90,-46.12,-54.2,0,.72,1.25);
  lane(-35,-85,-44.96,-21.6,0,.25,1.22);
  bench(68,17.1,-.157);
  bench(81.43,19.21,-.32);bench(82.46,19.36,.03);
  // Seated pairs follow the local axis and exact step heights of the Staller terrace model.
  area('Staller Steps');
  const st=atan2(.16,.987);
  for(let [u,j,turn] of [[13.68,0,-.32],[14.51,0,.41],[33,1,-.16],[21.57,2,-.23],[22.52,2,.12],[31.47,4,.16]]){
    const s=D.stallerSeat?.(j,u);
    if(s)seated(s.x-.077*sin(s.yaw),s.z-.077*cos(s.yaw),s.yaw+turn,s.h,s.floor);
    else seated(93+cos(st)*u+sin(st)*j*7,-46+sin(st)*u-cos(st)*j*7,-st+turn,.127+.417*(j+1),j===0?.01:.098+.417*j);
  }
  // South lawn walk. Keep the entire turn on the diagonal-wall apron.
  if(D.fromLawn)lane(...D.fromLawn(13.6,28.7),...D.fromLawn(39.5,28.7),0,.48,1.28);
  else lane(101.947,-15.527,127.528,-11.479,0,.48,1.28);
  lane(120.12,5.68,128.96,-10.17,0,1.33,1.17);
  here(110.5,-22.25,.57);here(111.09,-21.07,-2.66);
  // Wang Center approach. Promenade paving is at a different level than the plaza.
  area('Wang Center');
  lane(270.86,-56.46,271.97,-62.3,.71,.55,1.04,2);
  here(268.41,-58.91,.5,-6.35);here(268.88,-57.98,-2.74,-6.35);
  lane(268.23,-49.8,211.88,-58.56,.32,.65,1.22);
  lane(268.23,-49.8,211.88,-58.56,-.67,.64,1.22);
  circle(223.40,-34.66,7.72,.18,1,1.22);
  circle(223.40,-34.66,6.68,3.02,-1,1.15);
  lane(233.3,-30.67,258.63,-20.82,0,.81,1.27);
  lane(213.95,-30.12,198.11,-21.59,0,.5,1.16);
  lane(210.22,-15.57,263.45,-7.11,.13,1.65,1.32);
  area('Campus paths');
  for(const [x,z,X,Z] of [
    [-199.09,-325.12,-88.31,-307.42],[-516.5,-532.64,-570.27,-421.4],[425.86,187.65,400.18,89.89],
    [270.64,285.43,197.93,263.5],[192.12,405.27,264.31,413.69],[208.69,322.94,278.81,332.89],
    [104.06,-268.09,93.43,-199.02],[-220.4,-162.06,-285.83,-172.26],[243.33,-240.77,212.03,-296.91],
    [83.09,333.54,21.76,321.5],[-186.89,477.43,-236.42,452.49],[7.93,-172.96,.23,-120.96]
  ])lane(x,z,X,Z,0,rnd()*2,1.09+rnd()*.35);


  }
// A picnic cloth is draped over samples of the same surveyed surface as the guests.
function blanket(u0,v0){
    // The cloth, paper and powder coat have independent microstructure.
    let kernel=41983;
    const rand=()=>((kernel=Math.imul(kernel,1664525)+1013904223>>>0)/4294967296);
    function texture(w,h,paint,name,srgb=true){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d');
      if(ctx.createImageData&&ctx.beginPath)paint(ctx,w,h);
      const tex=new T.CanvasTexture(c);tex.name=name;tex.anisotropy=8;
      if(srgb)tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
    }
    const tex=texture(768,768,(pen,w,h)=>{
      pen.fillStyle='#d8cbb5';pen.fillRect(0,0,w,h);
      for(let dir=0;dir<2;dir++){
        pen.save();if(dir)pen.transform(0,1,1,0,0,0);
        for(let x=0;x<w;x+=192){
          pen.fillStyle='rgba(107,47,39,.34)';pen.fillRect(x,0,72,h);
          pen.fillStyle='rgba(68,64,62,.58)';pen.fillRect(x+77,0,5,h);
          pen.fillStyle='rgba(160,114,81,.48)';pen.fillRect(x+112,0,11,h);
          pen.fillStyle='rgba(242,239,217,.46)';pen.fillRect(x+18,0,3,h);
          pen.fillStyle='rgba(83,68,55,.4)';pen.fillRect(x+128,0,1,h);
        }
        for(let x=0;x<w;x+=3){
          pen.fillStyle='rgba(35,29,26,'+(.04+.10*rand())+')';pen.fillRect(x,0,1,h);
          pen.fillStyle='rgba(250,232,198,'+(.06+.18*rand())+')';pen.fillRect(x+1,0,1,h)
        }
        pen.restore()
      }
    },'Woven wool • check');
    const weave=texture(384,384,(pen,w,h)=>{
      const tile=pen.createImageData(w,h),a=tile.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const k=(x+y*w)*4,b=((x>>2)+(y>>2))%2;
        a[k]=128+(b?33:8)*sin(x*PI*.5);
        a[k+1]=128+(b?8:33)*sin(y*PI*.5);
        a[k+2]=249;a[k+3]=255
      }
      pen.putImageData(tile,0,0)
    },'Woven wool • relief',false);
    tex.repeat.set(2.5,1.8);weave.repeat.set(4.5,3.25);
    const mat=new T.MeshStandardMaterial({map:tex,normalMap:weave,normalScale:new T.Vector2(.55,.55),vertexColors:true,roughness:.946,side:T.DoubleSide});
    mat.name='Campus • Woven check blanket';
    const pos=[],uv=[],indices=[],n=160,m=116,colors=[];
    const [x,z]=D.fromLawn(u0+.78,v0-.44),base=floorY(x,z)+.0115;
    // Height samples are relative to the local survey. The offline drape is
    // constrained by the actual shoe, hip, notebook and bottle surfaces.
    const clothRelief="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";
    const reliefSample=atob(clothRelief);
    const bakedBlanket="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FhcYGRoaGRcWFhYWFhUVFRQTExISEhEQEA8QEA8QEBAPEBAPDw4NCwwMDAsLCgoKCgsLDAsKCw8UFxkaGAECAwQHCAgIBwcHCAkJCgoJCQkKCwwMDQ4ODg8ODg4ODxAQEBESExQUFRYXGRkYGBgZGRkZGRkYGBgXFhYWFRUWFBQUExIREA8PEBITExMSEBAODg4PEBESEhAQEBERERESExQVFhcYGBcWFRQVFRUUFBQUExMTExISEREQDxAPDw8PDg0ODg4ODgwMCwwMCwsKCwoMDQ4ODg0LCg4SExMQAgIDBQYIBwcHCAkKCgoKCgoJCgoLDAwMDQ0NDQ0ODg4PDxAQERITExQVFhYXFhYXFxcXFxcYGBcXFxYWFRQUExMTExIRERAPDg4PEBEREhEPDw8PDw8QEREQDw8PDxERERITFBQUFRYUFBMTExMTExMTExMTEhMSExMREREQEA8PDg0NDQwMDQ0NDAwLCwsKCwoLCw0ODxAREA4KCQoMDAgCAwQFBgcHBwkKCwsKCgoKCgoKCwsLDAsLCwsMDQ0ODg4PEBAREhMTExQUFBUUFRUVFhYWFhYXFxcXFhYVExMSEhIREBAPDw8ODg0ODw8QDw8PDw8PDxAQDw4ODg4PEREREhITExMTExIREREREhISEhESEhITExITEhISEREQDw4NDQwMDAsLDAwMDAwMDAsLCwsMDQ4QERISEA0JBwcHBgQDBAUGBwkKCgoKCgoJCgoLCwwLCwsKCQkJCwwMDQ0NDg8QEBEREhIREhISExITExQVFRUVFRYWFhYWFRQTEhEREBAQDw8PDg0NDQ0NDQ4ODxAQEBAQEA4NDQ4NDg8QERISERIREhEQDw8PDxAQEBAQEBEREREREhMTExMREQ8ODQ0NDAwLCwoLCwwMDAwMDAwMDA0ODxAREhISEAwIBgUFBAQFBQcJCgwLCgkKCgoLCwsLCgsKCQkICQkKDA0MDQ0NDw8QERAQEBAQEBEQERESExQVFRUVFRUVFRQUExIREBAQEBAPDg4ODQ0MCwwMDQ0PEBEREhIPDQwNDQ0NDg8QERAQEBAQEA8ODg4ODw8PDw8PEA8QEBARExMTEhEQDg0NDAwLDAwLCgoJCgsLCwwMDA0NDQ4PEBAREhIQDQkGBQUFBQUGCQsMDAsLCgoKCwoKCgkJCAgICAgJCgoLDAwNDQ4ODg4PDw8PDg4PEA8QERESEhMTFBMTEhISEhISEA8PDw8PDw8ODg0NDAwMDAsMDA4QExMTEQ4MDA0NDQ4PDw8PDw8PDw8ODg4NDQ4ODg8ODg4ODg8PEBESExISEA8ODQwLCwwMDAwLCQkJCQoKCwsMDA0ODxAQEBEQEA8NCwgGBwUFBggLDAwMCwsLCwoKCgkIBwcHBwcICQkKCgsLDA0NDQ0NDQ0NDQ0NDg4PDg8QEBERERERERAQEBAQERAPDw4ODg8ODg4NDA0MDQwMDQ0NDxETExIPDQ0NDQ0NDQ4ODg4NDQ4ODg0NDQ0NDQ0ODg4NDQ0NDg8QERMTEhEPDQwMDAwKCwwMCwoKCgoJCQgJCgoLDQ0PEBAREhAQDwwLCggJBQYHCQsMDAsLCwsLCgkIBwcHBwcICAgJCQkKCwwMDAwMDQwNDQwMDAwMDQ0NDg8PDxAQDw8ODg0ODg8ODw4ODg4ODg4ODQwMDAwMDAwNDw8QERIRDw0NDQ0NDQ8ODg0MDAwMDQ0NDAwMDQwNDQ0NDQ0NDQ0ODxEREhIQDw0MDAwLCwsLCwsKCwsKCgkIBwcICAkKCw4PEBEREA8ODAsKCgkFBggKCwwLCwoKCgoJBwcGBwgJCQoKCQkICQoLDAwMDAwMDAwMCwsLCwwMDAwNDQ0NDQ0NDQ0MDQ0NDg4ODg0ODg0NDQ0NDAwLDAwMDg8QEA8ODQ0NDQ4ODg4ODw4NDAsLCwwMDAwLCwsMDQ0NDQ0MDAwMDQ4PEBAQDw0MDAwMDAwMDAwLCwsLCwsKCgkHBwYHBwgICgwNDg8PDw0MCwoJBwYHCAoLCgkJCgsKCQcGBgcJCgsMDQwLCgkJCgoKCwsLCwsMCwsLCwsLDAwLDAwMDAwMDA0MDAwNDA0ODQ0NDg4ODg0MDAwLCwsMDQ0PEBAPDQ0NDg8REA8ODg8PDQwLCwsLDAsLCwsKCwsLDAwNDAsMDAwNDg8ODg0LCwsNDg4ODQ0MDAwLCwwMCwsJCQgHBgYGBgYHCAoLCwwMDAwKCgkGBgcICQkJCQkJCgkIBwYHCQwNDQ4QEA8NDAoJCgkKCgoLCwsMCwsLCwsMCwsLCwwLCwsLDAwMDAwMDQ4ODw8PDw4ODQ0MDAwMDAwODxAPDw0PEhQWFhUTEQ8PDg0MDAsLCwsLDAsKCgoKCwsMDAwLCwsLDA0ODgwLCgoMDhAQERAODg8ODQ0MDAwLCgkICAgICAgHBgcHBwgICQoKCgkIBgUGBwcICAgICAkJCAYGBwkLDQ4PERIUExEQDQsKCgoKCgsLDAwMCwwMCwwMCwsMCwwLCwwMDA0NDQ0ODxAQEBAQDw0NDAsMDA0NDQ4PDw4PEhgcICAfGxgVExEODQwLCgsLDAwLCwsKCgoLCwsKCgoKCwsMDQ0LCgkLDhASEhISERAREQ8ODg0MDQwKCQkICAkICQkICAgHBwcICQkJCAYEBAYHBwgICAcICAkHBgYICQsNDxESFBYVFRMQDgwLCwwLDAwMDQ0MDQwNDAwMDAwMDAwMDAwNDQ0ODg4QEBEREA8ODQ0MDAwNDQ4PEBAPDxMYHiMlJCMfHBgWExAODAoKCwsMDAsKCgkKCgoLCgoKCgoKDAwMCwkJCw8SFBUUFBQVFBMSEBAQDw4NDAsKCQgJCQoKCgoJCQkJCAgJCQgHBQMDBwcHCAcHCAgIBwYGBggKDQ8RFBYYGRkZFhMRDw4ODg4ODw4ODw8ODg4NDQ0MDQ0NDQ0ODg4ODg4ODhAQEBAQDw4ODg0NDQ4OERMTEhETFx0jKCssKicjIBsXEw8MCwoLCwwMCwoKCQkJCgoKCgkKCgoLCwoICAkNEhUXGRkYGBcWFRQTEhMSERAODAsKCQoLCwwMDAsKCgoKCQkJCAcEAwIICAcGBwYGBwcGBQUGCAsOERQXGhweHx0bGBcVExISEhEREREREA8PDw4PDg4ODg4ODw8PDw4ODg4ODg8PDg8ODQ4NDQ0NDhATFRYWFxkdIyguMTEwLSklIBwXEQ0LCwsMDAwKCQoJCQkJCQkJCQoKCgoIBwYHChAXHBwdHRsaGhgXFhUUFBQSERAODQwKDA4ODg8PDg4NDAsKCQgIBgQDAgkIBwYHBgUGBgYFBQYICw8SFRgaHB4fHRwaGRcWFBQUExISEhIREA8PDw4PDw4ODg4PDw8PDg0MDQ0NDg4ODg4NDQ0NDQ4PERQWFxgaHSImKi0wMTAtKiUgHRcRDQsLCwsMCwoICQkJCQkJCQkKCgoKCAcGBQgNFRseHh4dGxoaGBcWFRUVExISEA4MDAsNDxAQEREPDw4NCgkHCAcGBAMC"; // Generated by cast/bake-blanket.py
    const mask=atob(bakedBlanket);
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const a=i/n-.5,b=j/m-.5;
      const sx=2*a,sy=2*b,ex=sx**12,ey=sy**10;
      const u=u0+2.18*a+.010*sin(b*16+a*4)+.0061*ex*cos(41*b-8*a)-.024*ex*sx*(.6+.4*cos(27*b+5*a));
      const v=v0+1.57*b+.012*sin(a*23+b*7)+.0078*ey*sin(31*a+7*b)-.019*ey*sy*(.5+.5*sin(19*a-9*b));
      const [X,Z]=D.fromLawn(u,v);
      const k=j*(n+1)+i,contact=mask.length===(n+1)*(m+1)?mask.charCodeAt(k)/255:0;
      const height=reliefSample.length===mask.length?reliefSample.charCodeAt(k)*.00025:.011;
      pos.push(X,floorY(X,Z)+height,Z);uv.push(a+.5,b+.5);
      const shade=contact*(bake?.115:1);
      const stripe=min(j,i,m-j,n-i)===1?.822:1;
      colors.push((1-.95*shade)*stripe,(1-.978*shade)*stripe,(1-shade)*stripe);
      if(i<n&&j<m)indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geom.setIndex(indices);geom.computeVertexNormals();
    const cloth=new T.Mesh(geom,mat);cloth.name='Afternoon on Staller Lawn';cloth.receiveShadow=cloth.castShadow=true;
    batch.add(cloth);
    // Bound ends and uneven short yarn pairs, following the deformed selvedge.
    const yarn=[],fiber=[],weft=[];
    // Keep geometric seeding independent of whether a headless test draws textures.
    kernel=18553;
    // Bind all four edges with a rounded turn-under. The long side has
    // loose three-ply tassels whose tips fall onto the grass independently.
    const ca=cos(.157),sa=sin(.157);
    function yarnVertex(X,Y,Z,c,gain){
      yarn.push(X,Y,Z);fiber.push(c.r*gain,c.g*gain,c.b*gain)
    }
    function join(a,b,c,d){weft.push(a,b,c,a,c,d)}
    const turn=[[-.006,.0004],[-.001,.0016],[.0017,.0003],[.0031,-.002],[.0013,-.0053],[-.004,-.0061]];
    for(let axis=0;axis<2;axis++)for(let s of [-1,1]){
      const step=axis===0?(n+1)*3:3,origin=axis===0?s>0?n*3:0:s>0?m*(n+1)*3:0;
      const dx=axis===0?ca:-sa,dz=axis===0?sa:ca;
      for(let j=0;j<=(axis===0?m:n);j++){
        const ix=origin+j*step;
        const X=pos[ix],Y=pos[ix+1],Z=pos[ix+2];
        const p=new T.Color(j%12===0?0xc59677:0xa16f55);
        const base=yarn.length/3;
        for(let h=0;h<turn.length;h++){
          const [bias,rise]=turn[h];
          yarnVertex(X+dx*s*bias,Y+rise,Z+dz*s*bias,p,[.88,1.14,.83,.655,.475,.395][h]);
          if(h&&j)join(base+h-1,base+h-1-turn.length,base+h-turn.length,base+h)
        }
      }
    }
    for(let s of [-1,1])for(let j=0;j<m;j++){
      const ix=(j*(n+1)+(s>0?n:0))*3,step=(n+1)*3;
      const c=(j+2)%16<6?0xa47761:(j+2)%16===7?0x786654:0xd7c7ae;
      const drape=.039+.022*rand()+.007*sin(.61*j),kick=.006*sin(j*.7)+.009*(rand()-.5);
      for(let k=0;k<3;k++){
        const q=(k+.43*rand())/3,l=drape+.014*(rand()-.5),offset=kick+.015*(rand()-.5);
        const X=lerp(pos[ix],pos[ix+step],q),Y=lerp(pos[ix+1],pos[ix+step+1],q),Z=lerp(pos[ix+2],pos[ix+step+2],q);
        const p=new T.Color(c).multiplyScalar(.747+.31*rand());
        const phase=rand()*6.28,angle=.2+.5*rand(),top=floorY(X,Z);
        const fx=X+ca*s*l-sa*offset,fz=Z+sa*s*l+ca*offset;
        const land=floorY(fx,fz);
        for(let h=0;h<=6;h++){
          const t=h/6,g=t*t*(3-2*t),reach=l*t;
          const curl=offset*t+.0027*sin(2.23*h+phase)*sin(t*PI);
          const x=X+ca*s*reach-sa*curl,z=Z+sa*s*reach+ca*curl;
          const y=max(lerp(top,land,t)+.0017,lerp(Y,land+.002,g)-.0031*sin(t*PI)+.0016*sin(phase+3.1*h));
          const b=yarn.length/3,r=.00196*(1-.69*t*t),twist=angle*sin(h*1.764+phase);
          for(const side of [-1,1]){
            const lateral=side*r*cos(twist);
            yarnVertex(x-sa*lateral,y+side*r*sin(twist),z+ca*lateral,p,.68+.187*t+.14*cos(h*2.32+phase))
          }
          if(h)join(b-2,b-1,b+1,b)
        }
      }
    }
    const ends=new T.BufferGeometry();
    ends.setAttribute('position',new T.Float32BufferAttribute(yarn,3));ends.setAttribute('color',new T.Float32BufferAttribute(fiber,3));
    ends.setIndex(weft);ends.computeVertexNormals();
    const edge=new T.Mesh(ends,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}));
    edge.name='Wool fringe';edge.receiveShadow=edge.castShadow=true;batch.add(edge);
    const kit=new T.Group();kit.name='Field notes and insulated flask';batch.add(kit);
    kit.position.set(x,base-.0008,z);kit.rotation.y=-.35;
    function panel(w,d,t,r,y,material,name){
      const g=new T.Shape(),x=w*.5,z=d*.5;
      g.moveTo(-x+r,-z);g.lineTo(x-r,-z);g.quadraticCurveTo(x,-z,x,-z+r);g.lineTo(x,z-r);
      g.quadraticCurveTo(x,z,x-r,z);g.lineTo(-x+r,z);g.quadraticCurveTo(-x,z,-x,z-r);
      g.lineTo(-x,-z+r);g.quadraticCurveTo(-x,-z,-x+r,-z);
      const geo=new T.ExtrudeGeometry(g,{depth:t,bevelSegments:2,bevelSize:.00067,bevelThickness:.00053,curveSegments:5});
      geo.rotateX(-PI/2);
      const obj=accessory(kit,geo,material,0,y,0);obj.name=name;
      return obj
    }
    function finishSurface(mat,name){const m=new T.MeshStandardMaterial(mat);m.name=name;return m}
    const cover=texture(384,512,(g,w,h)=>{
      // Dyed hide, lighter worn corners, rubbed spine and a stamped foil title.
      g.fillStyle='#673f2d';g.fillRect(0,0,w,h);
      for(let k=0;k<45500;k++){
        const a=rand()*w,b=rand()*h,edge=min(a,b,w-a,h-b);
        g.fillStyle=edge<6?'rgba(208,165,115,.36)':rand()<.47?'rgba(33,14,10,.21)':'rgba(239,174,127,.19)';
        g.fillRect(a,b,1+rand()*2,1.23)
      }
      g.fillStyle='rgba(34,17,12,.32)';g.fillRect(18,0,5,h);
      g.strokeStyle='#987358';g.lineWidth=2;g.strokeRect(33,16,335,478);
      for(let j=18;j<h;j+=11){g.fillStyle='#ae8963';g.fillRect(13,j,2.3,7.3)}
      g.fillStyle='#d4b080';g.textAlign='center';g.font='500 31px Georgia,serif';g.fillText('FIELD NOTES',176,171,236);
      g.fillRect(95,188,167,2);g.font='500 15px Arial';g.fillText('LONG ISLAND',176,214);
      for(let k=0;k<39;k++){
        g.fillStyle='rgba(219,171,133,.21)';g.fillRect(rand()*w,rand()*h,3+rand()*18,1.2)
      }
    },'Worn leather notebook');
    const leather=finishSurface({color:0x754939,roughness:.656},'Field book • edge');
    panel(.172,.226,.003,.008,.0007,leather,'Back cover');
    panel(.164,.218,.020,.004,.004,finish(0xd9cbb2),'Text block');
    panel(.172,.226,.003,.008,.024,leather,'Front cover');
    const label=accessory(kit,new T.PlaneGeometry(.167,.221),finishSurface({map:cover,roughness:.679},'Field book • foil'),0,.02769,0);
    label.rotation.x=-PI/2;label.name='Worn leather and title';
    smallBox(kit,leather,-.084,.0135,0,.005,.024,.211);
    for(let k=0;k<8;k++){
      const c=finish(k%2===0?0xbda98b:0xd4c2a2);
      smallBox(kit,c,.0823,.0048+.00246*k,0,.0005,.00046,.211);
      smallBox(kit,c,0,.0048+.00246*k,.10945,.152,.00043,.0003)
    }
    const elastic=finish(0x34403e);
    smallBox(kit,elastic,.057,.0288,0,.009,.0015,.228);
    for(const sg of [-1,1])smallBox(kit,elastic,.057,.0147,sg*.11379,.009,.028,.0016);
    smallBox(kit,finish(0xcd8756),.085,.012,-.021,.019,.0008,.018);
    smallBox(kit,finish(0x885146),-.044,.009,.117,.01,.0011,.036).rotation.y=-.133;
    const enamel=texture(640,512,(g,w,h)=>{
      g.fillStyle='#386168';g.fillRect(0,0,w,h);
      for(let k=0;k<34000;k++){
        g.fillStyle=rand()<.5?'rgba(216,234,232,.11)':'rgba(26,37,40,.16)';
        g.fillRect(rand()*w,rand()*h,1.8,1.6)
      }
      g.strokeStyle='#b6c2b9';g.lineWidth=2;
      for(let k=0;k<210;k++){
        const x=rand()*w,y=rand()>.34?h-14-rand()**3*27:45+rand()*59;
        g.fillStyle=rand()>.36?'#82918a':'#a8b2ac';g.fillRect(x,y,.7+rand()*8,.96+rand()*1.9)
      }
      for(let k=0;k<27;k++){
        g.globalAlpha=.22+.52*rand();g.beginPath();const x=rand()*w,y=rand()*(h-140)+86;
        g.moveTo(x,y);g.lineTo(x+3*rand()+1,y+1+rand()*9);g.stroke()
      }
      g.globalAlpha=.68;
      for(let x of [160,480]){
        g.beginPath();g.arc(x,171,38,0,TAU);g.stroke();
        g.beginPath();g.moveTo(x-28,184);g.lineTo(x-5,155);g.lineTo(x+19,184);g.lineTo(x-28,184);g.stroke();
        g.fillStyle='#ccdad4';g.font='500 13px Arial';g.textAlign='center';g.fillText('FIELDWORK',x,233)
      }
    },'Scuffed powdercoat');
    const wall=new T.LatheGeometry([[0,0],[.032,0],[.036,.002],[.037,.006],[.037,.163],[.0367,.172],[.035,.177],[.027,.19],[.025,.195],[.025,.202],[0,.202]].map(p=>new T.Vector2(...p)),48);
    for(let i=0;i<wall.attributes.uv.count;i++)wall.attributes.uv.setY(i,wall.attributes.position.getY(i)/.202);
    const flask=accessory(kit,wall,finishSurface({map:enamel,roughness:.456,metalness:.23},'Weathered powdercoat'),.036,.0006,.192);
    flask.name='Insulated flask';
    const steel=finishSurface({color:0xa6a298,metalness:.84,roughness:.291},'Brushed collar');
    function disk(r,h,y,m){return accessory(kit,new T.CylinderGeometry(r,r,h,42),m,.036,y,.192)}
    disk(.0373,.004,.0056,steel);disk(.0258,.007,.199,steel);
    const lid=finishSurface({color:0x292f31,roughness:.478},'Grip');
    const grip=new T.CylinderGeometry(.027,.027,.022,96,1,true);
    for(let i=0;i<grip.attributes.position.count;i++){
      const v=grip.attributes.position,s=i%97%3?1:.967;
      v.setX(i,v.getX(i)*s);v.setZ(i,v.getZ(i)*s)
    }
    grip.computeVertexNormals();
    accessory(kit,grip,lid,.036,.214,.192);disk(.026,.004,.224,lid);disk(.021,.001,.226,steel);
    const loop=accessory(kit,new T.TorusGeometry(.0126,.0028,6,32),lid,.036,.228,.192);
    loop.rotation.y=.68;loop.scale.y=.77;
  }
  function lawnGuests(){
    area('South lawn • Study break');
    blanket(13.60,10.30);
    for(const [u,v,yaw,avatar,grass,activity,pad] of [
      [13.02,10.53,2.28,9,'cross','read',.0115],
      [14.13,10.56,-2.57,2,'relax','talk',.0115],
      [27.43,16.83,.88,6,'cross','talk',.004],
      [28.63,16.91,-.99,3,'relax','listen',.004]
    ]){
      const [x,z]=D.fromLawn(u,v),floor=floorY(x,z)+pad;
      add({x,z,yaw:yaw-.157,h:floor,floor,avatar,grass,activity},true,activity==='phone')
    }
  }
  function pondGuests(){
    area('Roth Pond • Shore benches');
    const guests=[];
    for(let i=0;i<D.shoreSeats.length&&guests.length<8;i+=2){
      const s=D.shoreSeats[i],{x,z,floor,seatY}=s;
      if(![x,z,floor,seatY].every(Number.isFinite)||guests.some(p=>hypot(p.x-x,p.z-z)<2.1))continue;
      const yaw=s.facing?atan2(s.facing[0],s.facing[1]):s.yaw;
      const avatar=[10,3,9,6,2,5,0,1][guests.length];
      const activity=['read','phone','sit'][guests.length%3];
      add({x,z,yaw,h:seatY,floor,avatar,activity},true,activity==='phone');
      guests.push(s)
    }
  }

  if(!D.castPreview&&D.fromLawn)lawnGuests();
  if(!D.castPreview&&D.shoreSeats?.length)pondGuests();
  if(D.interiorPeople?.length){
    area(D.castPreview?'Wardrobe fitting':'Public interiors');
    for(let item of D.interiorPeople){
      const p=add({...item,h:item.seat,indoors:true},item.seat!=null,item.activity==='phone');
      // Indoors, keep an actor and their contact patches on the room's draw distance.
      // Interior coordinates are world-space, so they cannot inherit a room transform.
      if(!bake&&!D.castPreview)p.host=D.rooms?.registry?.get(item.room)??D.rooms?.at?.(item.x,item.z,item.floor)?.room;
      if(item.activity==='walk'){
        p.path.a=item.yaw;p.path.len=20;p.path.start=.5;p.speed=item.speed??1.22;
        p.path.x-=10*sin(item.yaw);p.path.z-=10*cos(item.yaw)
      }
    }
  }
  // The two Rec Center visitors come last to preserve the indoor casting
  // sequence and all pre-existing motion identifiers.
  if(!D.castPreview&&D.fromLawn){
    area('Recreation Center • entrance conversation');
    const yaw=atan2(-.707,-.976);
    add({x:-80.215,z:-217.626,yaw,avatar:3,height:1.795,activity:'talk',partner:1});
    add({x:-80.922,z:-218.602,yaw:yaw+PI,avatar:4,height:1.701,activity:'listen',partner:-1})
  }
  for(const P of people)design(P);
  if(D.castPreview)D.dressActor=dress;
  const ao=new T.BufferGeometry(),shades=[],index=[],sectors=12;
  const verts=new T.BufferAttribute(new Float32Array(people.length*3*sectors*3*3),3);
  for(let i=0;i<people.length*3;i++)for(let j=0;j<3;j++){
    for(let k=0;k<sectors;k++){
      const alpha=(i%3===0?.19:.41)*[1,.46,0][j];
      shades.push(.019,.012,.009,alpha);
      if(j>0){
        const a=(i*3+j-1)*sectors+k,b=a+sectors;
        const c=a-k+(k+1)%sectors;
        index.push(a,c,b,c,c+sectors,b);
      }
    }
  }
  ao.setAttribute('position',verts.setUsage(T.DynamicDrawUsage));
  ao.setAttribute('color',new T.Float32BufferAttribute(shades,4));
  ao.setIndex(index);
  const shadeMesh=new T.Mesh(ao,new T.MeshBasicMaterial({vertexColors:true,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  shadeMesh.name='Walking • soft contact';shadeMesh.frustumCulled=false;
  studentGroup.add(shadeMesh);
  function shade(id,x,y,z,yaw,w,d,opacity=1){
    const dx=cos(yaw),dz=sin(yaw),col=ao.attributes.color;
    for(let j=0;j<3;j++)for(let k=0;k<sectors;k++){
      const u=TAU*k/sectors,r=j===0?0:j===1?.47:1;
      const xx=w*r*cos(u),zz=d*r*sin(u),i=(id*3+j)*sectors+k;
      verts.setXYZ(i,x+xx*dx+zz*dz,y+.024,z-xx*dz+zz*dx);
      if(id%3)col.setW(i,.41*[1,.46,0][j]*opacity);
    }
  }

  function bakePose(P){
    const {joints,weights,g}=P.model,a=g.attributes,b=P.mesh.geometry.attributes;
    const pos=a.position.array,nrm=a.normal.array,d=b.position.array,e=b.normal.array;
    for(let i=0,k=0;i<pos.length;i+=3,k+=4){
      let x=0,y=0,z=0,u=0,v=0,w=0;
      const px=pos[i],py=pos[i+1],pz=pos[i+2],nx=nrm[i],ny=nrm[i+1],nz=nrm[i+2];
      for(let j=k;j<k+4&&weights[j];j++){
        const m=P.transforms[joints[j]].elements,l=weights[j]/255;
        x+=l*(m[0]*px+m[4]*py+m[8]*pz+m[12]);y+=l*(m[1]*px+m[5]*py+m[9]*pz+m[13]);z+=l*(m[2]*px+m[6]*py+m[10]*pz+m[14]);
        u+=l*(m[0]*nx+m[4]*ny+m[8]*nz);v+=l*(m[1]*nx+m[5]*ny+m[9]*nz);w+=l*(m[2]*nx+m[6]*ny+m[10]*nz)
      }
      d[i]=x;d[i+1]=y;d[i+2]=z;
      const l=1/(hypot(u,v,w)||1);e[i]=u*l;e[i+1]=v*l;e[i+2]=w*l;
    }
    b.position.needsUpdate=b.normal.needsUpdate=true;
  }
  const delta=V(),tmp=V(),up=V(0,1,0),one=V(1,1,1),roll=Q(),hip=V(),target=V(),pole=V();
  const offsets=[V(),V()];
  // Once per seated person measure finger clearance over the already posed
  // trousers. A small horizontal grid bins the hand, so the query covers the
  // complete skinned surface without testing every triangle against every pad.
  function lapRest(P){
    const m=P.model,{limbs,joints,weights}=m;
    const a=m.g.attributes.position.array,d=m.workspace??=new Float32Array(a.length);
    for(const index of limbs.vertices){
      const n=index*3,x=a[n],y=a[n+1],z=a[n+2];
      let X=0,Y=0,Z=0;
      for(let i=4*index;i<4*index+4&&weights[i];i++){
        const c=P.transforms[joints[i]].elements,w=weights[i]/255;
        X+=w*(c[0]*x+c[4]*y+c[8]*z+c[12]);
        Y+=w*(c[1]*x+c[5]*y+c[9]*z+c[13]);
        Z+=w*(c[2]*x+c[6]*y+c[10]*z+c[14])
      }
      d[n]=X;d[n+1]=Y;d[n+2]=Z
    }
    const t=limbs.tri,scale=48,key=(u,v)=>u*128+v;
    for(let side=0;side<2;side++)if(P.restMask&(1<<side)){
      const grid=new Map();
      let X=Infinity,Y=Infinity,Z=Infinity,U=-Infinity,V=-Infinity,W=-Infinity;
      for(const i of limbs.hands[side]){
        const k=3*i,x=d[k],y=d[k+1],z=d[k+2];
        X=min(X,x);Y=min(Y,y);Z=min(Z,z);U=max(U,x);V=max(V,y);W=max(W,z);
        const id=key(Math.floor(x*scale),Math.floor(z*scale));
        let cell=grid.get(id);
        if(!cell)grid.set(id,cell=[]);
        cell.push(k)
      }
      let gap=Infinity;
      for(let i=0;i<t.length;i+=3){
        const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3;
        const x=d[a],u=d[b],p=d[c],x0=min(x,u,p),x1=max(x,u,p);
        if(x0>U||x1<X)continue;
        const z=d[a+2],w=d[b+2],r=d[c+2],z0=min(z,w,r),z1=max(z,w,r);
        if(z0>W||z1<Z)continue;
        const y=d[a+1],v=d[b+1],q=d[c+1];
        if(max(y,v,q)<Y-.046||min(y,v,q)>V+.045)continue;
        const det=(u-x)*(r-z)-(p-x)*(w-z);
        if(Math.abs(det)<1.e-10)continue;
        for(let l=Math.floor(x0*scale);l<=Math.floor(x1*scale);l++)
          for(let h=Math.floor(z0*scale);h<=Math.floor(z1*scale);h++){
            const cell=grid.get(key(l,h));
            if(!cell)continue;
            for(const k of cell){
              const dx=d[k]-x,dz=d[k+2]-z;
              const A=((r-z)*dx-(p-x)*dz)/det,B=((u-x)*dz-(w-z)*dx)/det;
              if(A<0||B<0||A+B>1)continue;
              const dy=d[k+1]-(y+A*(v-y)+B*(q-y));
              if(dy>-.061)gap=min(gap,dy)
            }
          }
      }
      P.lapOffsets[side]=gap<.043?max(-.025,min(.052,.0027-gap)):0;
    }
  }
  function seatGap(P){
    const {g,seated,weights,joints}=P.model,a=g.attributes.position.array;
    let minY=Infinity;
    for(const index of seated){
      const n=index*3,x=a[n],y=a[n+1],z=a[n+2];
      let h=0,forward=0;
      for(let i=4*index;i<4*index+4&&weights[i];i++){
        const u=P.transforms[joints[i]].elements,b=weights[i]/255;
        h+=b*(u[1]*x+u[5]*y+u[9]*z+u[13]);
        forward+=b*(u[2]*x+u[6]*y+u[10]*z+u[14])
      }
      if(forward<.13)minY=min(minY,h);
    }
    return minY
  }
  // Shoe/leg envelopes measured on both sides of a crossed sitting pose.
  const crossedLegs=[0.94249,0.11623,0.04326,0.40836,0.07089,-0.08991,1.52485,0.17415,1.05666,0.00578,0.13];
  function pose(P,t,pass=0){
    const f=P.path,k=P.scale,pace=P.speed;
    let x=f.x,z=f.z,yaw=f.yaw,walking=0,travel=0,steps=null;
    if(f.len){
      const l=f.duration??f.len;
      const d=mod(t*pace+f.start*l,l*2),d0=Math.min(d,2*l-d);
      // Short deceleration and pivot at path ends, continuous at both turnarounds.
      const r=.66,turn=Math.min(d0,l-d0),u=Math.min(turn/r,1),s=d0<l*.5?1:-1;
      const weighted=d0+s*.5*r*(1-u)*(1-u);
      if(f.points)steps=brookPose(f,weighted,d<l?1:-1);
      const pos=steps?.pos??weighted;
      walking=u;travel=t*pace;
      yaw=f.a+(d<l?1:-1)*(1-u)*s*PI*.5+(d<l?0:PI);
      x+=sin(f.a)*pos;z+=cos(f.a)*pos;
    }else if(f.r){
      const a=f.angle+t*pace/f.r*f.direction;
      x+=cos(a)*f.r;z+=sin(a)*f.r;yaw=-a+(f.direction<0?PI:0);
      walking=1;travel=t*pace;
    }

    const actualGround=f.floor??floorY(x,z),ground=steps?.ground??actualGround;
    P.x=x;P.z=z;
    const {model,joints:j,rot:q,lens:len,axes,mesh}=P,{rest,row}=model;
    mesh.position.set(x,ground,z);mesh.rotation.y=yaw;
    const sit=P.sit,cross=f.grass==='cross',relax=f.grass==='relax';
    const fit=f.hinge||crossedLegs;
    const move=steps?.move??(travel/(1.70*P.step*k)+P.phase/TAU),phase=TAU*move;
    const typing=sit&&f.activity==='type',pages=sit&&f.activity==='study',meal=sit&&f.activity==='meal';
    const desk=typing||pages||meal,focus=typing||pages;
    const breathe=.006*sin(t*1.83+P.phase),look=.126*sin(.71*t+P.phase)+.08*sin(.39*t+P.phase);
    const held=P.book&&model.grips;
    const listening=cross&&P.read?.5+.5*Math.tanh(3.23*cos((t-2.45)*TAU/5)):0;
    const standing=sit?0:1-walking,sideBias=(P.id%2===1?1:-1),settle=sin(.618*t+P.phase);
    const sway=walking*.023*sin(phase-.41)+.028*P.tilt*(1-walking)+standing*(sideBias*.023+.010*settle);
    const gait=walking*cos(phase-.21),twist=.092*gait;
    const lean=relax?.115:focus?(pages?.269:.211)+.01*sin(t*.82+P.phase):meal?.19:sit?(P.read?.24:.134+.11*(.5+P.tilt)):P.bend*.58+.035*row.bag;
    q[0].setFromEuler(E(sit?.16:0,twist+standing*.06*sideBias,.027*walking*sin(phase)+.016*P.tilt+standing*.029*settle));
    q[1].setFromEuler(E(lean*.67,twist*.12,.013*P.tilt));
    q[2].setFromEuler(E(lean+breathe,(f.grass?(relax?(P.avatar===2?.147:-.094):P.read?-.048*listening:.072):0)-twist+.05*look+standing*(P.talk?.118:.048)*settle,.02*P.tilt-.009*walking*sin(phase)-standing*.018*sideBias));
    q[3].setFromEuler(E(lean+(P.read?.21-.274*listening:P.phone?.20:focus?.17:-.026),look*.35,.032*P.tilt));
    const attending=f.grass?(P.read?-.694*listening:relax?(P.avatar===2?.762:-.568):.539):0;
    const gaze=f.grass?attending*.819:P.talk?.102*sin(1.57*t+P.phase):0;
    if(f.grass)q[3].premultiply(roll.setFromAxisAngle(up,gaze*.37));
    const answer=f.partner===-1?.53+.47*cos((t-1.64)*TAU/5):0;
    const nod=(P.talk||f.activity==='listen')?.05*sin(t*3.13+P.phase)+answer*.052*sin((t-.32)*TAU/1.16):0;
    q[4].setFromEuler(E((P.read?.546-.503*listening:P.phone?.43:pages?.514:typing?.302:meal?.154+.129*sin(.975*t+P.phase):.024)+breathe+nod+.022*sin(t*1.7+P.phase)+(f.partner?.096*f.partner:0),
      gaze+look*(P.read||P.phone||focus?.22:f.grass?.37:f.partner?.413:1)-twist*.31,.054*P.tilt));
    let hipY=rest[0].y-.003,seatY=sit?(f.h-ground)/k:0;
    shade(P.id*3,x,actualGround,z,yaw,.33*k,.39*k);
    for(let side=0;side<2;side++){
      const s=side*2-1,i=5+side*6;
      const step=steps?(steps.stance===side?steps.support:steps.swing):null;
      const cycle=mod(move+side*.5,1),stance=.565,u=clamp((cycle-stance)/(1-stance));
      const stride=1.70*P.step,start=.465*stride*stance;
      const foot=cycle<stance?start-stride*cycle:start-stance*stride*(.5+.5*cos(PI*u))-.069*sin(TAU*u);
      const pitch=step?step.pitch*walking:cross?-fit[9]:relax?(s>0?-.28:-.37):(row.sex==='female'?-.109:-.017)+(sit?.115:0)+walking*(cycle<stance?
        -.168*max(0,1-cycle/.10)+.39*max(0,(cycle-.45)/.115):.39*cos(u*PI)+.12*sin(u*PI)+.222*u);
      const lift=step?step.lift*walking/k:walking*.107*Math.pow(sin(PI*u),1.38)*(1.31-.58*u);
      const sample=max(0,min(21.999,(pitch+.45)*20)),bin=sample|0;
      const ankleZ=step?lerp(.055*s,step.z/k,walking):cross?(len[i+1]*fit[0]+fit[1]*s):relax?(len[i+1]+len[i+2])*(s>0?.683:.967):sit?len[i+1]+.047+.079*s*P.tilt+.035*cos(P.id+s):lerp(s*sideBias*(.051+.038*P.idle),foot,walking);
      const ankleX=cross?-fit[2]*s:relax?.176*s:(sit?.135:lerp(.121,.066,walking))*s;
      const a=ankleX*k,b=ankleZ*k,fx=x+a*cos(yaw)+b*sin(yaw),fz=z-a*sin(yaw)+b*cos(yaw);
      // Probe the actual contact surface and estimate its longitudinal slope.
      const fixed=f.floor!=null,probe=.078*k;
      const surface=step?step.heel:fixed?ground:floorY(fx,fz);
      const front=fixed?ground:floorY(fx+probe*sin(yaw),fz+probe*cos(yaw));
      const back=fixed?ground:floorY(fx-probe*sin(yaw),fz-probe*cos(yaw));
      const incline=step?0:max(-.29,min(.29,atan2(front-back,2*probe)));
      const heel=lerp(row.sole[bin],row.sole[bin+1],sample-bin);
      const ankleY=heel/cos(incline)+lift+(surface-ground)/k;
      const ankle=j[i+2].set(ankleX,ankleY,ankleZ);
      const o=offsets[side].copy(model.offsets[i]).applyQuaternion(q[0]);
      if(!sit){
        const dx=sway+o.x-ankleX,dz=o.z-ankleZ,d=len[i+1]+len[i+2]-.0028;
        hipY=min(hipY,ankleY-o.y+sqrt(max(.1,d*d-dx*dx-dz*dz)));
      }
      q[i+2].setFromEuler(E(pitch-incline,cross?-(fit[6]+fit[7]*s)*s:relax?.26*s:(.09+standing*(.044+.11*P.idle))*s,cross?-fit[8]*s:0));
      if(sit){
        // On a higher seat, let the toes reach down before hanging a short leg.
        // Forcing both heels onto the ground drives the knees into the cushion.
        const reach=ankleZ-len[i+1],shin=len[i+2];
        const desired=cross||relax?0:seatY+.039-sqrt(max(.055,shin*shin-reach*reach));
        if(desired>heel)q[i+2].setFromEuler(E(pitch+min(.646,(desired-heel)*5.79),.12*s,.015*s));
        const contact=tmp.copy(up).applyQuaternion(roll.copy(q[i+2]).invert()),pts=model.soles[side];
        let low=0;
        for(let r=0;r<pts.length;r+=3)low=min(low,pts[r]*contact.x+pts[r+1]*contact.y+pts[r+2]*contact.z);
        ankle.y=max(desired-.006,-low+(surface-ground)/k+.001)
      }
      shade(P.id*3+1+side,fx+.053*k*sin(yaw),step?floorY(fx,fz):surface,fz+.053*k*cos(yaw),yaw+.09*s,.113*k,.197*k,max(0,1-6*lift-(sit?min(.85,max(0,ankle.y-.09)*5):0)));
    }
    if(sit)hipY=seatY+.104+(P.seatAdjust||0);
    j[0].set(sway,hipY-.003*walking*sin(phase*2),0);
    for(let i=1;i<=4;i++)j[i].copy(model.offsets[i]).applyQuaternion(q[i-1]).add(j[i-1]);
    if(j.length>=24){
      // The left/right upper lids, lower lids and eyeballs pivot on their anatomical centres.
      // The reference closure is based on MakeHuman face-poseunits (33 and 16 degrees).
      const tick=mod(t+.867*P.phase+.271*P.id,3.01+2.37*P.idle);
      const pulse=v=>v<0||v>.213?0:v<.069?.5-.5*cos(v/.069*PI):.5+.5*cos((v-.069)/.144*PI);
      const blink=f.blink??max(pulse(tick),P.id%5===1?.77*pulse(tick-.297):0);
      const glance=.031*sin(t*1.19+P.phase)+.045*Math.tanh(4*sin(t*1.82+P.phase));
      const down=focus?(typing?.13:.209):P.read?.184-.139*listening:P.phone?.12:meal?.055:f.grass?.042:.009;
      const scan=down+.026*Math.tanh(5*sin(t*1.463+P.phase));
      const jaw=P.talk?.006+.067*(.54+.46*sin(2.17*t+P.phase))*Math.abs(sin(9.54*t+P.phase)+.16*sin(t*14.1)):.001;
      for(let n=17;n<24;n++){
        j[n].copy(model.offsets[n]).applyQuaternion(q[4]).add(j[4]);
        const x=n<19?.592*blink+((row.sex==='male'?.019:.032)+.441*scan)*(1-blink):n<21?-.235*blink+.243*scan*(1-blink):n<23?scan:jaw;
        const y=n>=21&&n<23?glance+attending*.217+(n===21?1:-1)*(focus||P.read?.058:.013):0;
        q[n].copy(q[4]).multiply(roll.setFromEuler(E(x,y,0)))
      }
    }
    if(held){
      // The reader moves one book. The wrist and finger chains follow both covers.
      const b=P.book,a=t+P.phase,r=len[9]+len[10];
      b.position.set(.007*cos(a*.953)-.014*listening,(cross?.159:.105)+.009*sin(a*1.273)-.042*listening,
                     r*.884+.006*cos(a*1.112)-.012*listening).add(j[2]);
      b.rotation.set(-.612+.017*sin(a)+.109*listening,-.03*cos(a*.75)-.084*listening,.022*sin(.9*t+P.phase),'YXZ')
    }
    if(P.mobile&&model.device){
      // One phone frame drives the five finger chains and both arm segments.
      const b=P.mobile,a=t+P.phase,r=len[15]+len[16];
      b.position.set(.028+.013*sin(a*.87),.169+.012*sin(a*1.03),r*(P.sit?.684:.604)+.019*cos(a*.82)).add(j[2]);
      b.rotation.set(.541+.031*sin(a),-.117+.061*cos(a*.84),-.162+.035*cos(a*.77),'XYZ')
    }
    for(let side=0;side<2;side++){
      const s=side*2-1,i=5+side*6;
      j[i].copy(offsets[side]).add(j[0]);
      const dir=delta.copy(j[i+2]).sub(j[i]),d=dir.length(),l1=len[i+1],l2=len[i+2];
      dir.normalize();
      const a=(l1*l1-l2*l2+d*d)/(2*d),h=sqrt(max(.00002,l1*l1-a*a));
      if(cross)pole.set(s,fit[3]+fit[4]*s,fit[5]);
      else if(relax)pole.set(s*.27,1,.14);
      else pole.set(s*(sit?.11:.076),0,1);
      pole.addScaledVector(dir,-dir.dot(pole)).normalize();
      j[i+1].copy(j[i]).addScaledVector(dir,a).addScaledVector(pole,h);
      q[i].setFromUnitVectors(axes[i+1],tmp.copy(j[i+1]).sub(j[i]).normalize());
      q[i+1].setFromUnitVectors(axes[i+2],tmp.copy(j[i+2]).sub(j[i+1]).normalize());
      if(cross||relax){
        // Orient both sides of the knee around one anatomical hinge. Pointing
        // each leg segment separately twists the seam through the kneecap.
        const a=delta.copy(j[i+1]).sub(j[i]).normalize();
        const b=tmp.copy(j[i+2]).sub(j[i+1]).normalize();
        const hinge=pole.crossVectors(a,b).normalize();
        for(let n=i;n<=i+1;n++){
          const axis=n===i?a:b;
          const lateral=hip.set(1,0,0).applyQuaternion(q[n]);
          lateral.addScaledVector(axis,-axis.dot(lateral)).normalize();
          const angle=atan2(target.crossVectors(lateral,hinge).dot(axis),lateral.dot(hinge));
          const twist=angle*(n===i?(cross?fit[10]:.59):.86);
          q[n].premultiply(roll.setFromAxisAngle(axis,twist))
        }
      }
      const phone=P.phone&&s===1,talk=P.talk&&(f.grass?s<0:s===((P.avatar+P.id)%3===1?1:-1));
      const strap=!sit&&!P.talk&&!P.phone&&!f.len&&!f.r&&row.bag&&row.outfit!=='M05'&&s===sideBias&&model.straps[side];
      const inflect=sin(t*(1.22+.71*P.idle)+P.phase);
      const arm=i+3;
      const flex=P.read?.30:phone?.21:talk?.15+.148*inflect:sit?.145+.1*cos(P.id*1.17+s):.374*gait*s-.16+.026*sin(t*1.49+P.phase)+standing*(.109*s*sideBias+.028*settle);
      const reach=P.read?1.64:phone?2.29:talk&&f.grass?1.66+.262*inflect+.076*sin(t*3.1+P.phase):talk?(sit?1.618:1.23+.36*P.tilt)+.285*inflect+.077*sin(t*3.31+P.phase):sit?1.20:flex+.403+.066*walking;
      const shoulder=j[arm].copy(model.offsets[arm]).applyQuaternion(q[2]).add(j[2]);
      const elbow=j[arm+1],wrist=j[arm+2];
      const abduction=lerp(.274,.221,walking)+(row.outfit==='M05'?.068:0);
      elbow.set(s*abduction,-cos(flex),sin(flex)).setLength(len[arm+1]).add(shoulder);
      const spread=max(.063,min(.295,(model.hipBound+.056+(sway-elbow.x)*s)/len[arm+2]));
      const sideways=s*(P.read?-.51:phone?-.59:sit?-.32:talk?-.31:spread);
      wrist.set(sideways,-cos(reach),sin(reach)).setLength(len[arm+2]).add(elbow);
      const lap=sit&&!desk&&!P.read&&!phone&&!talk;
      const handTime=t+P.phase,scroll=.5+.5*sin(handTime*1.012);
      const typingNow=.5+.5*Math.tanh(2.7*sin(t*1.16+P.phase+s*.44));
      const tap=typing?.0028*(1+typingNow*sin(t*13.47+P.phase+s)):pages?.0018*sin(t*3.06+P.phase):0;
      const palm=strap?-.786*s:P.read?-.61*s:phone?-.22*s:desk?1.31*s:lap?1.113*s:talk?(-.91+.36*inflect+.097*sin(t*2.143+P.phase))*s:.07*s;
      const pitch=strap?-3.021:desk?-1.579+tap*4:lap?-1.56:-reach+.068;
      const sideYaw=desk?(typing?-.258:pages?(s<0?-.53:-.23):-.17)*s:P.read?-.21*s:phone?-.45*s:lap?(relax&&s>0?-.16:-.11*s):talk?(-.12+.086*inflect)*s:-.047*s;
      q[arm+2].setFromEuler(E(pitch,sideYaw,.032*s));
      const axis=(desk||strap)?tmp.set(0,-1,0).applyQuaternion(q[arm+2]):tmp.set(0,0,1);
      q[arm+2].premultiply(roll.setFromAxisAngle(axis,palm));
      if(lap&&!f.grass)q[arm+2].multiply(roll.setFromAxisAngle(tmp.set(0,0,1),.217*s));
      q[arm+2].multiply(model.bases[side]);
      const fingers=model.hands[side];
      for(let d=1;d<fingers.length;d++){
        const {joint,axis}=fingers[d],ht=t*9.1+P.phase*7+s*1.8+d*2.261;
        const press=typingNow*Math.pow(max(0,sin(ht+.54*sin(ht*.37))),2);
        const move=d===1?(phone?.27+.16*sin(handTime*3.17):typing?-.024+.039*press:P.read?.119:.018):
          typing?-.121+.036*d+.142*press+.015*sin(ht*.57):
          pages?(d===2?-.209+.026*sin(handTime*2):-.089+.024*d):
          strap?.412+.029*d:phone?.31+.031*d:talk?-.274+.041*d+.163*sin(handTime*1.9+.29*d):
          P.read?.098+.037*d:lap?-.074+.014*d:.023+.018*sin(handTime*1.24+d*.24);
        j[joint].copy(model.offsets[joint]).applyQuaternion(q[arm+2]);
        q[joint].copy(q[arm+2]).multiply(roll.setFromAxisAngle(axis,-s*move));
        if(!held&&!phone&&d>=2)q[joint].multiply(roll.setFromAxisAngle(fingers[d].adduct,fingers[d].relaxed*(desk?.4:talk?.38:1)))
      }
      const carry=strap&&model.harness?.[side],gripping=!!held||(phone&&model.device)||carry;
      if(gripping){
        const grip=carry||(held?model.grips[side]:model.device),item=held?P.book:P.mobile,orientation=carry?q[2]:item.quaternion;
        wrist.copy(grip.w).applyQuaternion(orientation).add(carry?j[2]:item.position);
        q[arm+2].copy(orientation).multiply(grip.q[0]);
        for(let d=1;d<fingers.length;d++){
          const n=fingers[d].joint;
          j[n].copy(model.offsets[n]).applyQuaternion(q[arm+2]);
          q[n].copy(orientation).multiply(grip.q[d]);
        }
      }else if(desk){
        // The prop is part of the room. The wrist is constrained in desk space in metres.
        const surface=(f.desk??(ground+(meal?.754:.779)))-ground;
        const wx=typing?.112+.013*sin(handTime*3.09+s):pages?(s<0?.119+.057*scroll:.176):.214;
        const wz=typing?.287+.017*sin(handTime*3.18+s):pages?(s<0?.296+.112*scroll:.327):.356+.021*sin(handTime*1.54+s);
        let support=0;
        for(let d=0;d<fingers.length;d++){
          const {joint,pts}=fingers[d],offset=d?j[joint].y:0;
          const contact=tmp.copy(up).applyQuaternion(roll.copy(q[joint]).invert());
          for(let r=0;r<pts.length;r+=3)support=min(support,offset+pts[r]*contact.x+pts[r+1]*contact.y+pts[r+2]*contact.z)
        }
        const gap=f.clearance??(typing?.0218:pages?(s<0?.015:.014):.005);
        wrist.set(s*wx/k,(surface+gap+tap)/k-support,wz/k)
      }else if(lap){
        if(relax)wrist.copy(j[i+1]).add(tmp.set(s*(s<0?.026:.021),s<0?.150:P.avatar===2?.119:.125,s<0?-.082:-.068));
        else{
          // Palm heights calibrated against the clothed thigh and finger silhouettes.
          const h=[.128,.154,.139,.143,.131,.161,.126,.162,.124,.156,.13,.151,.154][P.avatar]??.154;
          wrist.copy(j[i]).lerp(j[i+1],.619+.048*s*P.tilt).add(tmp.set(s*.028,cross?.158:h+.009*P.tilt,0))
        }
      }
      if(lap){
        P.restMask|=1<<side;
        wrist.y+=P.lapOffsets[side]
      }
      if(strap&&!carry)wrist.copy(strap).applyQuaternion(q[2]).add(j[2]);
      if(lap||desk||strap||gripping){
        const reachDir=delta.copy(wrist).sub(shoulder),arm1=len[arm+1],arm2=len[arm+2];
        const d=min(reachDir.length(),arm1+arm2-.014),a=(arm1*arm1-arm2*arm2+d*d)/(2*d);
        reachDir.normalize();wrist.copy(shoulder).addScaledVector(reachDir,d);
        if(strap)pole.set(s*.176,-1,.091);
        else if(held)pole.set(s*(cross?1.89:.452),-1,-.62);
        else if(gripping)pole.set(s*.427,-1,-.584);
        else pole.set(s*.88,-.55,-.70);
        pole.addScaledVector(reachDir,-reachDir.dot(pole)).normalize();
        elbow.copy(shoulder).addScaledVector(reachDir,a).addScaledVector(pole,sqrt(max(.00001,arm1*arm1-a*a)));
      }
      for(let d=1;d<fingers.length;d++)j[fingers[d].joint].add(wrist);
      q[arm].setFromUnitVectors(axes[arm+1],tmp.copy(elbow).sub(shoulder).normalize());
      q[arm+1].setFromUnitVectors(axes[arm+2],tmp.copy(wrist).sub(elbow).normalize());
      if(carry){
        // A wrist flexes, but the forearm supplies most pronation. Resolve
        // the twist around the elbow-to-wrist axis without moving the grip.
        const rel=roll.copy(q[arm+1]).invert().multiply(q[arm+2]),axis=axes[arm+2];
        const spin=rel.x*axis.x+rel.y*axis.y+rel.z*axis.z;
        const twist=2*atan2(rel.w<0?-spin:spin,Math.abs(rel.w));
        q[arm+1].multiply(roll.setFromAxisAngle(axis,twist*.709));
        q[arm].multiply(roll.setFromAxisAngle(axes[arm+1],twist*.173));
      }

    }
    if(j.length>=38){
      // A single interpolated helper at the outside of each joint keeps the
      // sleeve and the kneecap from pinching flat during deep flexion.
      for(let k=0;k<4;k++){
        const h=34+k,n=model.parents[h];
        j[h].copy(j[n+1]);q[h].copy(q[n]).slerp(q[n+1],.5);
      }
    }
    for(let i=0;i<j.length;i++){
      delta.copy(rest[i]).applyQuaternion(q[i]).negate().add(j[i]);
      P.transforms[i].compose(delta,q[i],one);
    }
    if(sit&&!P.contactFit){
      // The same hip height does not fit trousers, denim and lounge upholstery.
      // Solve the clothed buttock envelope once, preserving foot and wrist constraints.
      const residual=seatY-seatGap(P)-(f.indoors?.004:.0015)/k,prev=P.seatAdjust||0;
      const next=max(cross?-.071:-.033,min(.089,prev+residual*.93));
      if(pass<4&&Number.isFinite(residual)&&Math.abs(next-prev)>.0007){
        P.seatAdjust=next;
        return pose(P,t,pass+1)
      }
      P.contactFit=true;
      if(P.restMask){
        lapRest(P);
        return pose(P,t,pass+1)
      }
    }
    alignProps(P,j,t);
    if(bake)bakePose(P);
  }
  function update(t,night){
    for(const p of people){
      if(p.host){
        if(!p.host.root.visible){
          if(p.mesh.visible)verts.array.fill(0,p.id*27*sectors,(p.id+1)*27*sectors);
          p.mesh.visible=false;
          continue
        }
        p.mesh.visible=true;
      }
      pose(p,t)
    }
    verts.needsUpdate=ao.attributes.color.needsUpdate=true;
  }
  update(0,0);
  return {update,ready,count:people.length,group:studentGroup,actors:people};
}
