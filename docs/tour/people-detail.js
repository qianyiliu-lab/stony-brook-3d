// Garment detail for the existing animated campus cast. Preserve the original UVs.
// A rest-space point stays on the same thread as a limb bends. The per-avatar
// mask is shared by all instances, including the two indexed LODs.
function enrichPeople(T,D,scene,people){
  if(!people?.actors?.length||people.group.userData.tailoring)return;
  const footing=fitCampusFooting(T,D,scene,people);
  const fitted=fitRestingHands(T,people);
  for(const actor of people.actors)if(actor.sit&&actor.restMask&&
    (actor.path.grass||actor.batch.name==='Roth Pond • Shore benches'))shadeRestingPalms(T,actor);
  const expression=campusExpression(T,people),motion=new Map();
  const portraits=new Map(),masks=new Map(),materials=new Set();
  for(const P of people.actors){
    const {model:m}=P;
    if(!m?.tint||!m.g.attributes.wear)continue;
    // Alternate plain and embroidered finishes without allocating a per-actor map.
    const trimmed=(P.id*5+P.avatar*6)%9<5;
    const local=(P.avatar===2||P.avatar===1)&&(P.id%3===0||P.id===7);
    const key=3*P.avatar+(local?2:Number(trimmed));
    if(!masks.has(key)){
      if(!portraits.has(P.avatar)){
        portraits.set(P.avatar,campusFaceMask(m,P.avatar));
        motion.set(P.avatar,expression.weights(m,P.avatar))
      }
      const zone=portraits.get(P.avatar).slice();
      const eye=m.row.joints[17],lift=eye[1];
      const hips=m.row.joints[0][1];
      // Sweaters, hoodies and polos have different collar heights. Avoid
      // printing over the lapels or stitching on a jacket or dress shirt.
      const knit=[0,8].includes(P.avatar), hoodie=[1,2].includes(P.avatar),polo=[4,5,11].includes(P.avatar);
      const cut=local?122:trimmed?(hoodie?255:knit?170:polo?85:0):0;
      for(let i=0;i<m.tint.length;i++){
        const part=m.tint[i];if(!part||part===3||part===13)continue;
        if(part===1){
          zone[i*4+1]=cut;
          zone[i*4+2]=Math.round(255*Math.min(1,(lift-hips)/.84))
        }
        zone[i*4+3]=Math.round(255*hips/1.2)
      }
      masks.set(key,new T.BufferAttribute(zone,4))
    }
    P.mesh.traverse(o=>{
      if(!o.isSkinnedMesh||o.geometry.attributes.position!==m.g.attributes.position)return;
      o.geometry.setAttribute('tailoring',masks.get(key));
      o.geometry.setAttribute('expression',motion.get(P.avatar));
      materials.add(o.material)
    })
  }
  const letters=campusLettering(T);
  for(const mat of materials){
    const decorate=mat.onBeforeCompile,version=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>version+'-portrait-7';
    mat.onBeforeCompile=function(s,r){
      decorate.call(this,s,r);s.uniforms.sewnType={value:letters};
      s.vertexShader='attribute vec4 tailoring; varying vec4 clothPt; varying vec3 complexion;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        if((tailoring.x==3.||tailoring.x==13.)&&uv.x>.89){
          vec3 origin=vec3(0.,tailoring.y/255.+1.25,tailoring.z/255.-.10);
          vec3 scalp=position-origin;
          scalp.y=max(scalp.y,-.018);
          vec3 facing=dot(objectNormal,scalp)<0.?-objectNormal:objectNormal;
          objectNormal=normalize(mix(facing,normalize(scalp),.37));
        }
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        clothPt=vec4(position,tailoring.x);
        complexion=vec3(tailoring.yz/255.,tailoring.w*1.2/255.);
      `);
      s.fragmentShader=`
        uniform sampler2D sewnType;
        varying vec4 clothPt;
        varying vec3 complexion;
        vec3 faceRandom(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
          q+=dot(q,q.yzx+31.32);
          return fract((q.xxy+q.yzz)*q.zyx);
        }
        float textileLine(float x,float w,float dx){
          return 1.-smoothstep(max(0.,w-dx),w+dx,abs(x));
        }
        float textileWave(float phase,float freq){
          return sin(6.2831853*phase)*(1.-smoothstep(.22,.49,freq));
        }
      `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float family=floor(clothPt.w+.5);
        vec3 dress=clothPt.xyz;
        vec3 span=fwidth(dress);
        float cover=max(.00005,max(span.x,max(span.y,span.z)));
        float proximity=1.-smoothstep(.014,.045,cover);
        float hip=complexion.z;
        float h=dress.y-hip;
        float torso=abs(dress.x);

        float gain=1.,silhouette=1.;
        if(family==0.){
           // Taper small strays into the skin directly under the hairline.
           // At a distance, preserve only the soft contact darkening.
           if(hip>.74&&torso<.113){
             float root=(hip-.60235)/.59765;
             float sweep=dress.x-.23*clamp(50.*dress.x,-1.,1.)*dress.z+.0033*sin(58.*dress.y+41.*dress.x)+.00091*sin(242.*dress.x+175.*dress.y)+.00035*sin(683.*dress.x+177.*dress.y);
             float tuft=textileWave(sweep*271.+.32*sin(512.*sweep),cover*372.);
             float lock=.055*sin(sweep*823.)+.079*sin(sweep*372.)+.042*sin(dress.x*171.+dress.y*79.);
             float contact=smoothstep(.24,.9,root+.51*lock);
             root+=lock-.049;
             float wisp=textileWave(sweep*712.+.17*tuft,cover*786.);
             float line=smoothstep(.75-.64*root,1.2,.7*wisp+.47*tuft+.3*root);
             float pigment=smoothstep(.414,.908,root+.092*line);
             diffuseColor.rgb*=1.-.147*contact;
             diffuseColor.rgb*=mix(vec3(1.),vec3(.514,.391,.328),pigment*(.52+.36*line));
             diffuseColor.rgb*=1.-.268*line*smoothstep(.379,.81,root);
           }
           float lips=max(0.,1.-hip/0.60235);
           float poreLevel=1.-smoothstep(.00043,.00139,cover);
           float pores=0.;
           if(poreLevel>.001){
             // Fine mottling in rest space. Band-limit before it becomes
             // sub-pixel so it stays in place even as the head rotates.
             vec2 p=mat2(.78,.625,-.625,.78)*(dress.xy+vec2(.69,-.35)*dress.z)*1000.;
             vec2 cell=floor(p*.218),q=fract(p*.218);
             vec3 r=faceRandom(cell);
             float d=length(q-.24-.52*r.xy);
             float speck=1.-smoothstep(.022,.078+.118*r.z,d);
             // Soft, uneven pigment variation is strongest across the cheeks.
             pores=(faceRandom(floor(p*2.77)).x-.5)*poreLevel;
             diffuseColor.rgb*=1.-(.134+.218*r.z)*speck*complexion.x*step(.637,r.z)*poreLevel*(torso<.25?1.:.12);
           }
           vec3 warm=vec3(1.051,.957,.937);
           if(torso<.25)diffuseColor.rgb*=mix(vec3(1.),warm,complexion.x)*mix(vec3(1.),vec3(.43,.36,.357),complexion.y);
           diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.907,.898),lips)*(1.+.067*pores);
           // Favour the smooth skinned normal, retain the pores and lip relief.
           normal=normalize(mix(nonPerturbedNormal,normal,.26+.12*lips));
           roughnessFactor=clamp(.62+.29*(roughnessFactor-.62)+.069*pores-.132*lips,.36,.81);
           if(torso>.25){
             // Longitudinal coordinate and knuckle mask in bind space. Keep
             // broad flush at walking distance, not individual crease lines.
             float f=clamp(complexion.x,0.,1.);
             float finger=clamp(complexion.y,0.,1.);
             float knuckle=exp(-290.*(f-.605)*(f-.605))+.67*exp(-510.*(f-.322)*(f-.322));
             float warmth=clamp(finger*(.37+.39*knuckle+.61*smoothstep(.74,.96,f)),0.,1.);
             diffuseColor.rgb*=mix(vec3(1.),vec3(1.034,.866,.819),warmth);
             if(finger>.01&&poreLevel>.001){
               float phase=f+.013*sin(293.*dress.x+527.*dress.z)+.0032*sin(1373.*dress.y);
               float width=min(.017,cover*13.5);
               float fold=textileLine(phase-.612,.008,width)+.53*textileLine(phase-.643,.006,width)
                 +.59*textileLine(phase-.576,.005,width)+.51*textileLine(phase-.332,.007,width);
               float grain=faceRandom(floor((dress.xy+dress.z*vec2(-.35,.74))*1250.)).x;
               diffuseColor.rgb*=1.+finger*poreLevel*((grain-.5)*.066-.144*fold*(.67+.44*grain));
             }
             float palm=saturate((hip-.60235)*4.83);
             float lift=smoothstep(.066,.445,dot(diffuseColor.rgb,vec3(.41,.49,.10)));
             diffuseColor.rgb*=mix(vec3(1.),vec3(.526,.409,.365),palm*lift);
             roughnessFactor+=.071*palm-.09*finger;
             silhouette=1.-.36*palm;
           }
        }else if(family==10.){
           // Both eyes occupy the same 256 px tile. Their pupil centres and
           // limbus radii are measured in atlas space, so the detail follows
           // the eyeball independently of a blink or gaze change.
           vec2 texel=mod(vMapUv*vec2(5120.,4096.),256.);
           vec2 pupil=(texel-(dress.x>0.?vec2(76.1,74.4):vec2(181.,178.3)))/26.;
           float r=length(pupil);
           float fibreLevel=1.-smoothstep(.00039,.00135,cover);
           float iris=smoothstep(.33,.49,r)*(1.-smoothstep(.84,1.01,r));
           float sclera=smoothstep(1.02,1.25,r);
           float low=saturate(.5-.64*pupil.y);
           float sector=atan(pupil.y,pupil.x+.000001);
           float fibre=(.22*sin(sector*49.+sin(17.*r+7.*sector))+.13*sin(sector*77.+sin(11.*r)))*fibreLevel;
           vec3 pigment=diffuseColor.rgb;
           float lightEye=smoothstep(.087,.244,dot(pigment,vec3(.27,.62,.11)));
           pigment*=1.+iris*(.127+.48*low+fibre-.79*lightEye);
           pigment+=vec3(.021,.016,.009)*iris*(.25+low)*(.7+fibre);
           // Thin limbal edge, warm inner ring and scleral tint at the
           // corners. Fade the fine structures as the image recedes.
           float ring=1.-smoothstep(.018,.143+cover*230.,abs(r-.946));
           float ruff=1.-smoothstep(.032,.148,abs(r-.507-.039*sin(19.*sector)));
           pigment*=1.-.281*ring*fibreLevel;
           pigment+=vec3(.023,.011,.003)*ruff*iris*fibreLevel;
           float edge=smoothstep(1.18,2.12,r);
           pigment*=mix(vec3(1.),vec3(1.178,1.146,1.116)-edge*vec3(.385,.511,.517),sclera);
           pigment*=mix(1.09,.612,smoothstep(-.13,.86,pupil.y));
           diffuseColor.rgb=pigment;
           roughnessFactor=.184+.104*sclera;
        }else if(family==11.||family==12.){
           roughnessFactor=.81;
           // Pull the fine dark hairs slightly toward the surrounding skin.
           // A black sample covering a fraction of a pixel reads as wire.
           float brightness=smoothstep(.026,.161,diffuseColor.r);
           if(family==11.){
             diffuseColor.rgb*=1.069;
             diffuseColor.rgb+=vec3(.009,.0048,.0027)*(.58+brightness);
             normal=normalize(mix(normal,nonPerturbedNormal,.58));
             silhouette=.331;
           }else diffuseColor.rgb=.947*diffuseColor.rgb+vec3(.0048,.0021,.0013);
        }else if(family==1.||family==2.||family==5.||family==14.){
           float isJacket=family==1.?1.:0.;
           float isJean=family==2.?1.:0.;
           float wave=textileWave((dress.x+dress.z*.67+isJean*dress.y)*269.,cover*329.);
           float pick=textileWave(dress.y*312.,cover*312.);
           float tweed=textileWave((dress.y+.32*dress.z)*81.,cover*96.);
           // Twill slants across denim, while a rib is vertical on knit cuffs.
           // Filter each frequency by its screen footprint to prevent crawling.
           float weft=textileWave((dress.x-.45*dress.y+.66*dress.z)*132.,cover*174.);
           float twist=textileWave(dress.y*103.+.176*sin(121.*dress.x),cover*163.);
           float weave=wave*pick+weft*twist;
           gain+=(.12*wave+.082*pick+.048*tweed+.12*weave+.067*weft)*proximity;
           if(family==14.){
              float rib=textileWave((dress.x+.49*dress.z)*188.,cover*231.);
              gain+=(.142*rib-.026)*proximity;
           }
           roughnessFactor=clamp(roughnessFactor+.017*wave+.037*pick+.041,.5,.97);
           if(isJacket>.5&&complexion.x>.1){
             float chest=complexion.y*.84;
             float dy=max(.0001,span.y*.62);
             float top=chest*.582;
             if(complexion.x>.5&&complexion.x<.82){
               float axis=h-top+.056*dress.z;
               float edging=textileLine(axis,.012,dy)+.62*textileLine(axis+.023,.002,dy)+.62*textileLine(axis-.023,.002,dy);
               vec3 accent=mix(diffuseColor.rgb,vec3(.59,.49,.38),.59);
               diffuseColor.rgb=mix(diffuseColor.rgb,accent,clamp(edging*proximity*.36,0.,.5));
             }
             // Small stitched sunrise emblem custom drawn for this tour.
             // The shoulder straps and a raised arm can occlude it normally.
             if(complexion.x>.461&&complexion.x<.5){
               vec2 xy=vec2(dress.x,(h-chest*.553)+.071*(dress.z-.112))/vec2(.282,.106)+.5;
               vec2 sampleAt=clamp(xy,vec2(.002),vec2(.998));
               vec4 mark=texture2D(sewnType,sampleAt);
               float thread=textileWave(276.*dress.x-28.*dress.y,cover*310.);
               float face=smoothstep(.046,.084,dress.z)*proximity;
               vec3 pigment=mix(vec3(.084,.026,.033),vec3(.868,.776,.62),mark.g);
               diffuseColor.rgb=mix(diffuseColor.rgb,pigment*(.79+.13*tweed+.16*thread),mark.a*face);
               roughnessFactor=mix(roughnessFactor,.721,mark.a*face);
             }else if(complexion.x>.82||complexion.x<.48){
               vec2 chestPoint=vec2(dress.x-.061,h-top);
               float pixelWidth=clamp(max(span.x,span.y)*.71,.00045,.009);
               float rad=length(chestPoint);
               float insigniaCoverage=1.-smoothstep(.028-pixelWidth,.028+pixelWidth,rad);
               float border=textileLine(rad-.024,.00175,pixelWidth);
               float arc=1.-smoothstep(.010-pixelWidth,.010+pixelWidth,length(chestPoint-vec2(-.003,.002)));
               float waves=textileLine(chestPoint.y+.008+.0025*sin(chestPoint.x*124.),.0018,pixelWidth)
                       +textileLine(chestPoint.y+.014+.002*sin(chestPoint.x*124.),.001,pixelWidth);
               vec3 trim=mix(vec3(.036,.077,.113),vec3(.77,.514,.19),arc*smoothstep(-.002,.001,chestPoint.y));
               trim=mix(trim,vec3(.767,.67,.51),saturate(max(border,waves)));
               float zone=insigniaCoverage*proximity*smoothstep(.028,.057,dress.z);
               diffuseColor.rgb=mix(diffuseColor.rgb,trim*(.91+.13*tweed),zone);
               roughnessFactor=mix(roughnessFactor,.772,zone);
             }
           }
        }else if(family==4.){
           float edge=dress.y-.029;
           float dy=max(.0001,span.y*.65);
           float sole=1.-smoothstep(-dy,dy,edge);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.472,.441),.64*sole);
           gain-=.28*textileLine(edge-.003,.0018,dy)*proximity;
           roughnessFactor=mix(roughnessFactor,.82,sole);
        }else if(family==3.||family==13.){
           // Curve the comb direction over the existing crown charts, with
           // shorter waviness over the coils. Fade the finest fibres first.
           float amount=vMapUv.x>.89?0.:family==3.?1.:.5;
           float uvX=vMapUv.x*10.;
           float uvY=vMapUv.y*8.;
           float broad=sin(uvX*37.+4.*uvY);
           float tight=amount>.8?1.:0.;
           float drift=.016*sin(uvY*5.+2.*uvX)+.0048*sin(uvY*11.+broad)
             +.0013*sin(uvY*27.+broad*2.)+.0029*tight*sin(uvX*108.+uvY*78.);
           float comb=uvX+drift;
           float combSpan=fwidth(comb)*.824;
           float strand=textileWave(comb*281.+.24*sin(334.*comb),combSpan*326.);
           float glint=textileWave(comb*134.+.7*sin(172.*comb),combSpan*177.);
           float locks=textileWave(comb*68.+.2*sin(236.*comb+5.*uvY),combSpan*76.);
           float lustre=.449*strand+.317*glint+.19*locks;
           // Continue the comb flow through the wide alpha guides. The
           // hair atlas alone can leave a uniform highlight across a whole
           // lock. Band-limit both the fibre colour and the specular width.
           float longHair=step(.6,complexion.z);
           float tone=complexion.z/1.2-longHair*(128./255.);
           float along=mix(dress.y,dress.x,longHair);
           float across=mix(dress.x+.152*dress.z+.315*along,.846*dress.z+.53*dress.y+.108*along,longHair);
           float flow=across+.0017*sin(84.*along+32.*across)+.0012*sin(137.*along+1.13*sin(84.*across))+.00036*sin(256.*along+182.*across);
           float slope=fwidth(flow);
           float thread=textileWave(581.*flow+.21*sin(1896.*flow),787.*slope);
           float tuft=textileWave(244.*flow+.16*sin(908.*flow),351.*slope);
           float lock=textileWave(90.*flow+.19*sin(214.*flow),118.*slope);
           float grain=(.369*thread+.208*tuft+.086*lock)*mix(1.,.21,longHair);
           silhouette=clamp(.499+.509*grain+.438*lustre,.198,.921);
           if(amount>.1){
             gain+=.66*lustre+.26*grain;
             normal=normalize(mix(nonPerturbedNormal,normal,.47));
             roughnessFactor=clamp(.689+.088*lustre+.056*broad,.44,.84);
           }else{
             vec3 pigment=vec3(1.,.553,.328)*tone;
             diffuseColor.rgb=mix(diffuseColor.rgb,pigment*.57,.22);
             normal=normalize(nonPerturbedNormal*faceDirection);
             gain+=.34*lustre+.82*grain-.09;
             roughnessFactor=.756+.091*strand;
           }
        }
        diffuseColor.rgb*=gain;
      `).replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          reflectedLight.directSpecular*=silhouette;
          reflectedLight.indirectSpecular*=silhouette;
          // Warm through-light at the skin silhouette and a grazing fibre sheen.
          float rim=1.-saturate(dot(normal,geometryViewDir));
          float fresnel=rim*rim;
          vec3 fill=reflectedLight.indirectDiffuse;
          // A broad secondary sky reflection on the cornea, tone-scaled
          // with the local incident light even inside the reading rooms.
          if(family==10.){
             vec3 ray=reflect(-geometryViewDir,normal);
             float streak=pow(saturate(dot(ray,normalize(vec3(-.303,-.039,.937)))),67.);
             float sky=pow(saturate(dot(ray,normalize(vec3(.42,-.103,1.)))),124.);
             float lum=dot(reflectedLight.directDiffuse+fill,vec3(.28,.56,.16));
             reflectedLight.indirectSpecular+=min(.268,.084+.29*lum)*(streak+.325*sky)*vec3(.775,.87,1.);
          }
          reflectedLight.indirectDiffuse+=fill*(.063+.088*fresnel)*vWear.r*vec3(1.12,.939,.766);
          reflectedLight.indirectSpecular+=fill*(.26*vWear.b+.09*vWear.g)*fresnel;
      `).replace('eyeLight*1.112+softbox*.547','eyeLight*.966+softbox*.162')
        .replace('(.015*vWear.g+.047*vWear.b)','(.015*vWear.g+.023*vWear.b)');
      expression.apply(s);
    };
    mat.needsUpdate=true
  }
  campusReading(T,people);
  people.group.userData.tailoring={fitted,footing,portraitTriangles:campusGroom(T,people,expression),contacts:addSeatContact(T,D,people),watches:fitCampusWatches(T,D,people),prototypes:new Set(people.actors.map(a=>a.avatar)).size,finishes:masks.size,materials:materials.size};
  return people.group.userData.tailoring
}
// Facial movements are applied in rest space before skinning. The same
// profile and clock drive the eyebrows in both the head and the fine groom.
// Distant silhouettes keep the normal skeletal animation.
function campusExpression(T,people){
  const clock={value:0},advance=people.update;
  people.update=(t,light)=>{clock.value=t;advance(t,light)};
  function weights(m,avatar,g=m.g){
    const {joints}=m.row,eye=joints[21],side=Math.abs(eye[0]);
    const pos=g.attributes.position,field=new Uint8Array(4*pos.count);
    let mouth=eye[1]-.069,lipZ=eye[2]+.004;
    if(g===m.g){
      const norm=g.attributes.normal;
      for(let i=0;i<pos.count;i++){
        if(m.tint[i]||m.joints[i*4]!==23||Math.abs(pos.getX(i))>.002||pos.getZ(i)<=lipZ||
           pos.getY(i)>=eye[1]-.04||norm.getY(i)<=.53)continue;
        mouth=pos.getY(i)+.0009;lipZ=pos.getZ(i)
      }
    }
    const sq=x=>x*x,sat=x=>Math.min(1,Math.max(0,x));
    for(let i=0;i<pos.count;i++){
      if(g===m.g&&m.tint[i]!==0&&m.tint[i]!==11)continue;
      const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);
      const h=y-eye[1];
      if(x>.091||h<-.113||h>.051||z<eye[2]-.018)continue;
      const j=4*i,fade=sat((z-eye[2]+.018)/.019);
      const arch=Math.exp(-sq((x-side)/.031)-sq((h-.017)/.013));
      field[j]=Math.round(255*arch*sat((h-.003)/.009)*fade);
      if(g===m.g&&!m.tint[i]){
        const peak=mouth+.0027*sq(x/.022);
        const corners=Math.exp(-sq((x-.022)/.0113)-sq((y-peak)/.0121));
        const cheek=Math.exp(-sq((x-side-.008)/.023)-sq((h+.03)/.018));
        field[j+1]=Math.round(255*corners*sat((z-lipZ+.029)/.016));
        field[j+2]=Math.round(255*cheek*sat((-h-.009)/.009)*fade)
      }
      if(field[j]+field[j+1]+field[j+2])field[j+3]=1+avatar*19
    }
    return new T.BufferAttribute(field,4,true)
  }
  function apply(shader){
    shader.uniforms.campusTime=clock;
    shader.vertexShader='attribute vec4 expression; uniform float campusTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       if(expression.w>.0){
         vec3 centre=modelMatrix[3].xyz;
         float amount=1.-smoothstep(4.25,7.22,distance(centre,cameraPosition));
         if(amount>.0){
           float t=campusTime+expression.w*21.737+dot(centre.xz,vec2(.156,.191));
           float side=sign(position.x);
           float lift=smoothstep(.378,.938,.59*sin(t*1.273)+.35*sin(t*2.071+.83)+.203*cos(t*4.126));
           float smile=smoothstep(.301,.842,.682*sin(t*.824+.412)+.334*cos(t*1.732)+.127*sin(t*.379));
           float brow=expression.x*(lift*(.00188+side*.00026)-smile*.00025);
           float pull=expression.y*smile*(1.-side*.083);
           float cheek=expression.z*smile;
           transformed+=amount*vec3(side*(.00117*pull+.00049*cheek),
             brow+.00212*pull+.00126*cheek,-.00089*pull+.00082*cheek);
         }
       }
    `)
  }
  return {apply,weights}
}
// Converge both eyes on a moving line of print. Preserve the authored
// look-away intervals and blink, including the neighbour's brief glance.
function campusReading(T,people){
  const readers=people.actors.filter(p=>p.book&&p.sit&&p.rot?.length>=24&&p.mesh);
  if(!readers.length)return;
  const pair=people.actors[36];
  const vec=()=>new T.Vector3(),world=vec(),line=vec(),target=vec(),ray=vec(),offset=vec();
  const rot=new T.Quaternion(),inv=rot.clone(),prior=rot.clone(),unit=new T.Vector3(1,1,1);
  const angles=new T.Euler(0,0,0,'YXZ'),tau=2*Math.PI;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const step=(x,a,b)=>{const s=clamp((x-a)/(b-a),0,1);return s*s*(3-2*s)};
  function direct(p,amount){
    if(amount<.0001)return;
    const {rot:q,joints:j,model:{rest,offsets},transforms:m}=p;
    const write=i=>m[i].compose(offset.copy(rest[i]).applyQuaternion(q[i]).negate().add(j[i]),q[i],unit);
    p.mesh.worldToLocal(target.copy(line));
    prior.copy(q[4]).invert();
    ray.copy(target).sub(offset.copy(j[21]).lerp(j[22],.5)).normalize().applyQuaternion(prior);
    const pitch=-Math.asin(clamp(ray.y,-1,1)),yaw=Math.atan2(ray.x,ray.z);
    // The eyes handle the quick horizontal fixations. The head contributes
    // to larger, sustained downward movements and side glances.
    // The neighbour reads from further to the side. Let the chin turn
    // towards the page instead of holding the eye at the frame edge.
    const beside=p===pair;
    q[4].multiply(rot.setFromEuler(angles.set(
      amount*(beside?clamp((pitch-.032)*.9,-.044,.357):clamp((pitch-.235)*.71,-.044,.213)),
      amount*(beside?clamp(yaw*.714,-.31,.318):clamp(yaw*.32,-.134,.141)),0)));
    inv.copy(q[4]).invert();write(4);
    p.mesh.worldToLocal(target.copy(world));
    if(p.glass)p.glass.quaternion.copy(q[4]);
    for(let k=17;k<=23;k++)j[k].copy(offsets[k]).applyQuaternion(q[4]).add(j[4]);
    q[23].premultiply(rot.multiplyQuaternions(q[4],prior));write(23);
    for(let side=0;side<2;side++){
      const n=21+side;
      ray.copy(target).sub(j[n]).normalize().applyQuaternion(inv);
      const old=angles.setFromQuaternion(rot.multiplyQuaternions(prior,q[n])).x;
      const down=clamp(-Math.asin(clamp(ray.y,-1,1)),-.23,.433);
      const across=clamp(Math.atan2(ray.x,ray.z),-.425,.425);
      q[n].premultiply(prior).slerp(rot.setFromEuler(angles.set(down,across,0)),amount).premultiply(q[4]);write(n);
      for(const k of [17+side,19+side]){
        const upper=k<19;
        const start=angles.setFromQuaternion(rot.multiplyQuaternions(prior,q[k])).x;
        const open=upper?1-step(start,.205,.514):step(start,-.207,-.03);
        q[k].copy(q[4]).multiply(rot.setFromEuler(angles.set(start+(down-old)*(upper?.455:.231)*amount*open+(beside&&upper?.085*amount*open:0),0,0)));
        write(k)
      }
    }
  }
  const animate=people.update;
  people.update=(t,night)=>{
    animate(t,night);
    for(const p of readers){
      if(p.host&&!p.mesh.visible)continue;
      const time=t*.71+p.id*.731,u=time-Math.floor(time),row=Math.floor(time)%7;
      const run=4*u,index=Math.floor(run);
      const gaze=(index+step(run-index,.83,1))*.25;
      const side=Math.floor(time/7)%2?1:-1;
      const across=row===6?step(u,.81,1):0,reset=step(u,.86,1);
      const x=.057*side*(1-2*across)+.069*(gaze*(1-reset)-.5);
      const z=.043-.014*(row+reset-7*across);
      // Match the bent paper inside the tilted cover, including the small
      // camber at the centre of the sheet. The head tracks a line slowly,
      // while the eyes advance between words and return to the next line.
      const sx=Math.sign(x),d=Math.abs(x),rise=.002+.007*Math.cos((d-.058)*Math.PI/.113);
      world.set(sx*(d*Math.cos(.22)-rise*Math.sin(.22)),rise*Math.cos(.22)+d*Math.sin(.22),z);
      const shift=row===6?step(u,.56,1):0;
      line.set(.057*side*(1-2*shift),.021,.043-.014*(row+u-7*shift));
      p.book.localToWorld(world);p.book.localToWorld(line);
      const look=p.path.grass==='cross'?.5+.5*Math.tanh(3.23*Math.cos((t-2.45)*tau/5)):0;
      direct(p,1-step(look,.04,.66));
      if(p.id===35&&pair?.sit&&pair.avatar===2&&!pair.path.indoors){
        direct(pair,step(Math.cos((t+.117-6.3)*tau/10.7),.28,.75))
      }
    }
  }
}

// A 36 mm analogue watch for short sleeves. Intersect the clothed character's
// bare forearm in bind pose at both edges of the strap. Only one opaque mesh
// is added per watch, attached to the highest-detail level of its owner.
function fitCampusWatches(T,D,people){
  const faces=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z),tau=2*Math.PI;
  const enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.21,roughness:.4,side:T.DoubleSide});
  enamel.name='Campus • woven band, steel bezel and dial';
  function make(model){
    const {rest,g,tint}=model,dir=rest[15].clone().sub(rest[16]).normalize();
    const centre=rest[16].clone().addScaledVector(dir,.040);
    const X=dir.clone().cross(V(1,.55,.06)).normalize(),Z=X.clone().cross(dir).normalize();
    const basis=new T.Matrix4().makeBasis(X,dir,Z).setPosition(centre);
    const local=basis.clone().invert(),points=[],a=g.attributes.position;
    for(let i=0;i<a.count;i++)if(tint[i]===0){
      const v=V().fromBufferAttribute(a,i).applyMatrix4(local);
      if(v.lengthSq()<.083*.083)points[i]=v
    }
    const I=g.index.array,sections=[[],[],[]];
    for(let i=0;i<I.length;i+=3){
      const p=points[I[i]],q=points[I[i+1]],r=points[I[i+2]];
      if(!p||!q||!r)continue;
      function edge(u,v){
        for(let s=0;s<3;s++){
          const y=.010*(s-1);
          if((u.y<=y)!==(v.y<=y))sections[s].push(u.clone().lerp(v,(y-u.y)/(v.y-u.y)))
        }
      }
      edge(p,q);edge(q,r);edge(r,p)
    }
    if(sections.some(set=>set.length<8))return null;
    // Use radial samples of the actual mesh rather than a generic wrist diameter.
    const rings=sections.map(set=>{
      const mid=new T.Box3().setFromPoints(set).getCenter(V());
      return set.map(v=>({angle:Math.atan2(v.z-mid.z,v.x-mid.x),v})).sort((a,b)=>a.angle-b.angle)
    });
    const coords=[],colors=[],tri=[];
    function vertex(v,color){
      v.applyMatrix4(basis);coords.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b)
    }
    function add(part,x,y,z,col,rot=0){
      part.rotateZ(rot);part.translate(x,y,z);
      const start=coords.length/3,p=part.attributes.position,c=new T.Color(col);
      for(let i=0;i<p.count;i++)vertex(V().fromBufferAttribute(p,i),c);
      for(const n of part.index.array)tri.push(start+n)
    }
    const step=40;
    for(let layer=0;layer<3;layer++){
      const ring=rings[layer],mid=new T.Box3().setFromPoints(sections[layer]).getCenter(V());
      for(let k=0;k<step;k++){
        const ang=k/step*tau-Math.PI;
        let i=ring.findIndex(t=>t.angle>ang);if(i<0)i=0;
        const low=ring[(i+ring.length-1)%ring.length],high=ring[i];
        const t=(ang-low.angle+tau)%tau/Math.max(1e-7,(high.angle-low.angle+tau)%tau);
        const v=low.v.clone().lerp(high.v,t);
        const outward=v.clone().sub(mid).normalize();
        vertex(v.addScaledVector(outward,.0024),new T.Color(layer===1?0x263441:0x17252b));
        if(layer>0){
          const prev=(layer-1)*step+k,next=(layer-1)*step+(k+1)%step;
          tri.push(prev,prev+step,next,next,prev+step,next+step)
        }
      }
    }
    const z=Math.max(...sections[1].map(p=>p.z)),x=new T.Box3().setFromPoints(sections[1]).getCenter(V()).x;
    const disc=(rad,h,off,col)=>add(new T.CylinderGeometry(rad,rad,h,32).rotateX(Math.PI/2),x,0,z+off,col);
    disc(.018,.008,.003,0x788891);disc(.0167,.0008,.0074,0xb7bfc3);disc(.0158,.0008,.008,0x132c40);
    const hand=(r,d,w,l,height,c)=>add(new T.BoxGeometry(w,l,.00042),x-Math.sin(r)*d,Math.cos(r)*d,z+height,c,r);
    for(let i=0;i<12;i++)hand(i*tau/12,.01344,.001,i%3?.0018:.0032,.00865,0xeee9d1);
    hand(.99,.0039,.00164,.0096,.0092,0xe4e1d6);hand(-1.18,.00545,.00117,.0134,.00968,0xf9f4eb);
    hand(-2.56,.0049,.00055,.015,.0102,0xe57d45);
    add(new T.CylinderGeometry(.0021,.0021,.0026,10).rotateZ(Math.PI/2),x+.0185,0,z+.0037,0xadbac0);
    const out=new T.BufferGeometry();out.setIndex(tri);
    out.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    out.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    out.computeVertexNormals();out.computeBoundingSphere();
    return out
  }
  let count=0;
  for(const P of people.actors){
    if(![4,5,11].includes(P.avatar)||(!D.castPreview&&P.id%4===1)||!P.transforms?.[15])continue;
    const parent=P.mesh.children.find(o=>o.isLOD)?.levels[0].object||P.mesh;
    if(!parent.isSkinnedMesh)continue;
    if(!faces.has(P.avatar))faces.set(P.avatar,make(P.model));
    const geo=faces.get(P.avatar);if(!geo)continue;
    const watch=new T.Mesh(geo,enamel);
    watch.name='Campus • fitted wristwatch';
    // The animation solver mutates each bind-to-pose matrix in place.
    watch.matrixAutoUpdate=false;watch.matrix=P.transforms[15];
    watch.receiveShadow=true;parent.add(watch);count++
  }
  return count
}
// Store the distance from actual forehead and temple vertices to the nearest
// hair roots. The unused hip channel on skin carries this field in bind pose.
function campusHairEdge(model){
  const {tint,g,row}=model,xyz=g.attributes.position.array;
  const edge=new Uint8Array(tint.length),eye=row.joints[17];
  const radius=.024,bins=Array.from({length:13},()=>[]);
  for(let i=0;i<tint.length;i++)if(tint[i]===13||tint[i]===3){
    const j=i*3,y=xyz[j+1]-eye[1];
    if(y<-.008||y>.096||xyz[j+2]<eye[2]-.066)continue;
    const k=6+Math.floor(xyz[j]/radius);
    if(k>0&&k<12)for(let b=k-1;b<=k+1;b++)bins[b].push(j)
  }
  for(let i=0;i<tint.length;i++)if(!tint[i]){
    const j=i*3,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
    if(Math.abs(x)>.099||y<eye[1]-.01||y>eye[1]+.098||z<eye[2]-.062)continue;
    let d=radius*radius;
    for(const k of bins[6+Math.floor(x/radius)]){
      const dy=y-xyz[k+1];if(dy*dy>=d)continue;
      const dx=x-xyz[k],dz=z-xyz[k+2];
      d=Math.min(d,dx*dx+dy*dy+dz*dz)
    }
    edge[i]=Math.round(255*(1-Math.sqrt(d)/radius))
  }
  return edge
}

// Fit fixed sitting poses to their local support rather than the height
// directly beneath the pelvis. Ankle and knee angles still come from the
// live pose solver. Walking, stairs in motion and office seats are untouched.
function fitCampusFooting(T,D,scene,people){
 const contacts=people.group.getObjectByName('Walking • soft contact');
 if(!D.groundAt||!D.toLawn||!contacts?.geometry?.attributes?.color)return 0;
 const {position,color}=contacts.geometry.attributes;
 const V=()=>new T.Vector3(),v=V(),ray=new T.Raycaster(V(),new T.Vector3(0,-1,0),0,.53);
 const path=scene.getObjectByName('Roth • asphalt footpath');
 path?.updateWorldMatrix(true,false);
 const rows=[],fixed=[],N=12;
 if(position.count!==people.actors.length*9*N||color.itemSize!==4)return 0;
 const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
 const sample=(a,side,list,visit)=>{
   const joint=side?13:7,q=a.rot[joint],ankle=a.joints[joint];
   let gap=Infinity;
   for(let i=0;i<list.length;i+=3){
     v.fromArray(list,i).applyQuaternion(q).add(ankle).applyMatrix4(a.mesh.matrix);
     if(v.y>a.path.floor+.113)continue;
     gap=Math.min(gap,visit(v))
   }
   return gap
 };
 for(const a of people.actors){
   const f=a.path;
   if(!a.sit||f.indoors||!Number.isFinite(f.floor)||!Number.isFinite(f.h)||!a.model.soles)continue;
   const shore=a.batch.name==='Roth Pond • Shore benches';
   if(!f.grass&&!shore&&a.batch.name!=='Staller Steps'&&a.batch.name!=='Melville and SAC')continue;
   a.mesh.updateMatrix();
   const [u,w]=D.toLawn(f.x,f.z);
   const picnic=f.grass&&Math.abs(u-13.6)<1.09&&Math.abs(w-10.30)<.785;
   const surfaces=[0,1].map(side=>{
     // Under a heel the checked throw settles to the same compressed
     // thickness as in fitPicnicCloth. The asphalt is a separate mesh.
     const offset=picnic?.0088:0;
     if(shore&&path){
       v.copy(a.joints[side?13:7]).applyMatrix4(a.mesh.matrix);
       ray.ray.origin.set(v.x,f.floor+.17,v.z);
       const hit=ray.intersectObject(path,false)[0];
       if(hit?.face){
         const n=hit.face.normal.clone().transformDirection(path.matrixWorld),h=hit.point;
         if(Math.abs(n.y)>.94)return (x,z)=>Math.max(D.groundAt(x,z),h.y-((x-h.x)*n.x+(z-h.z)*n.z)/n.y)
       }
     }
     return (x,z)=>D.groundAt(x,z)+offset
   });
   const soles=a.model.soles;
   const gaps=surfaces.map((surface,s)=>sample(a,s,soles[s],p=>p.y-surface(p.x,p.z)));
   if(!gaps.every(d=>Number.isFinite(d)&&Math.abs(d)<.118))continue;
   // Move the reference plane on a raised seat so that a short shin can
   // point the toes before reaching. Keep the original seat height.
   const delta=f.grass?0:clamp(Math.min(...gaps)-.001,-.005,.066);
   if(Math.abs(delta)>.00055)a.path={...f,floor:f.floor-delta};
   // A fixed pose still needs two independent supports on a slope. Translate
   // the IK probe points in the ankle frame, never the shoe mesh itself.
   const probes=soles.map((sole,s)=>{
     const dz=clamp(gaps[s]-delta-(picnic?.00148:.00091),-.006,.019);
     if(Math.abs(dz)<.00032)return sole;
     const up=V().set(0,1,0).applyQuaternion(a.rot[s?13:7].clone().invert()).multiplyScalar(dz/a.scale);
     const pts=sole.slice();
     for(let i=0;i<pts.length;i+=3){
       pts[i]+=up.x;pts[i+1]+=up.y;pts[i+2]+=up.z
     }
     return pts
   });
   a.model={...a.model,soles:probes};
   const previous=a.lapOffsets.slice();
   // Seed the second hand fit with the existing wrist positions. The
   // solver then measures a small residual from the newly flexed thigh.
   a.contactFit=false;
   rows.push({a,surfaces,picnic,soles,previous})
 }
 if(!rows.length)return 0;
 people.update(0,0);
 for(const {a,surfaces,picnic,soles,previous} of rows){
   for(let s=0;s<2;s++){
     if(a.restMask&(1<<s))a.lapOffsets[s]+=previous[s]
   }
   a.mesh.updateMatrix();
   const first=a.id*9*N,offset=first+3*N,count=6*N;
   if(picnic){
     // The throw already receives skinned contact darkening. Retire all
     // three generic ground patches for this pose, including the pelvis.
     fixed.push([first,null,new Float32Array(9*N*4)]);
     continue
   }
   const points=new Float32Array(3*count),rgba=new Float32Array(4*count);
   for(let side=0;side<2;side++){
     const floor=surfaces[side],foot=[];
     const gap=sample(a,side,soles[side],p=>{
       const d=p.y-floor(p.x,p.z);
       foot.push([p.x,p.z,d]);return d
     });
     if(!foot.length)continue;
     const axis=v.set(0,0,1).applyQuaternion(a.rot[side?13:7]).applyQuaternion(a.mesh.quaternion);
     const len=Math.max(.001,Math.hypot(axis.x,axis.z)),sx=axis.x/len,cz=axis.z/len;
     let sum=0,x=0,z=0;
     for(const [px,pz,d] of foot){
       const w=Math.exp((gap-d)/.016);
       sum+=w;x+=px*w;z+=pz*w
     }
     x/=sum;z/=sum;
     let width=.042,reach=.059;
     for(const [px,pz,d] of foot){
       if(d>gap+.023)continue;
       width=Math.max(width,Math.abs((px-x)*cz-(pz-z)*sx));
       reach=Math.max(reach,Math.abs((px-x)*sx+(pz-z)*cz))
     }
     const softness=.046+clamp(gap,0,.05);
     width+=softness;reach+=softness;
     const power=.22+.49*Math.exp(-Math.max(0,gap)/.026);
     for(let j=0;j<3;j++)for(let k=0;k<N;k++){
       const angle=2*Math.PI*k/N,r=j===0?0:j===1?.44:1;
       const u=width*r*Math.cos(angle),w=reach*r*Math.sin(angle);
       const px=x+u*cz+w*sx,pz=z-u*sx+w*cz,i=(side*3+j)*N+k;
       points[3*i]=px;points[3*i+1]=floor(px,pz)+.0026;points[3*i+2]=pz;
       rgba[4*i]=.014;rgba[4*i+1]=.009;rgba[4*i+2]=.007;
       rgba[4*i+3]=power*(j===0?1:j===1?.57:0)
     }
   }
   fixed.push([offset,points,rgba])
 }
 // Replace the old circular marks in place, after each animation tick.
 // Only fixed contacts are copied. No second layer or extra draw call.
 const apply=()=>{
   for(let i=0;i<fixed.length;i++){
     const [start,points,rgba]=fixed[i];
     if(points)position.array.set(points,start*3);
     color.array.set(rgba,start*4)
   }
 };
 const update=people.update;
 people.update=(t,night)=>{update(t,night);apply()};
 apply();
 return rows.length
}

// Seated readers already have animated heel contact on the lower turf.
// Add a separate, bounded contact patch on the cap, in the seat's own frame.
function addSeatContact(T,D,people){
 const pos=[],tint=[],indices=[];
 for(const actor of people.actors){
   const p=actor.path;
   if(!actor.sit||p.indoors||!Number.isFinite(p.h))continue;
   const [u,v]=D.toLawn(p.x,p.z);
   const seat=D.siteSurvey.steps.find(([z,h,,lo,hi])=>u>lo&&u<hi&&Math.abs(h+.036-p.h)<.003&&Math.abs(z+.152-v)<.035);
   if(!seat)continue;
   const n=20,k=16,offset=pos.length/3;
   for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
     const dx=(i/n-.5)*1.11,dz=seat[0]-.145+.772*j/k-v;
     const [x,z]=D.fromLawn(u+dx,v+dz);
     const r=dx*dx/.113+dz*dz/.083;
     const wide=Math.exp(-1.7*r),contact=Math.exp(-5.17*r);
     const a=(.35*wide+.42*contact)*Math.min(1,i/3,(n-i)/3,j/1.18,(k-j)/2.4);
     pos.push(x,p.h+.0012,z);tint.push(.012,.008,.009,a);
     if(i&&j){
       let h=offset+j*(n+1)+i;
       indices.push(h-n-2,h-1,h,h-n-2,h,h-n-1)
     }
   }
 }
 if(!indices.length)return 0;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(tint,4));g.setIndex(indices);
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const seats=new T.Mesh(g,mat);seats.name='Staller Steps • seated contact';people.group.add(seats);
 return indices.length/(20*16*6)
}

// Adapt the resting pose on the Staller cap to the curved denim surface.
// The pose solver recomputes its palm basis and digital joints every frame.
// Copy only these small bind parameters, keeping the same skeleton and LODs.
function fitRestingHands(T,people){
 const actor=people.actors.find(p=>p.batch.name==='Staller Steps'&&p.sit&&
   p.avatar===2&&p.restMask===3&&!p.talk&&!p.read&&!p.phone);
 if(!actor){people.update(0);return 0}
 const m=actor.model;
 const bases=m.bases.slice(),hands=m.hands.map(list=>list.slice());
 const bend=(q,a)=>q.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a)).multiply(q);
 for(const [side,tilt,fingers,lift]of [
   [0,.084,[.184,.037,.012,.157],.0014],
   [1,.047,[.187,.029,0,.172],.00016]
 ]){
   const q=actor.rot[side?16:10];
   bases[side]=bases[side].clone().multiply(bend(q,tilt));
   actor.lapOffsets[side]+=lift;
   for(let i=0;i<4;i++){
     const f=m.hands[side][2+i];if(!f||!fingers[i])continue;
     // Compose the extra flexion with the original finger spread.
     const spread=new T.Quaternion().setFromAxisAngle(f.adduct,f.relaxed);
     spread.multiply(bend(actor.rot[f.joint],fingers[i])).normalize();
     hands[side][i+2]={...f,adduct:new T.Vector3(spread.x,spread.y,spread.z).normalize(),
       relaxed:2*Math.acos(Math.min(1,spread.w))}
   }
 }
 actor.model={...m,bases,hands};
 people.update(0);
 shadeRestingPalms(T,actor);
 return 2
}
function shadeRestingPalms(T,actor){
 const m=actor.model;
 // Paint only this actor's own denim colour attribute, shared across its
 // three LODs. A hand fixed to the thigh stays in the same cloth space.
 let color;
 actor.mesh.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position===m.g.attributes.position)color=o.geometry.attributes.color});
 if(!color)return;
 const skinned=i=>{
   const p=new T.Vector3().fromBufferAttribute(m.g.attributes.position,i),v=new T.Vector3(),q=new T.Vector3();
   for(let k=i*4;k<i*4+4&&m.weights[k];k++){
     v.addScaledVector(q.copy(p).applyMatrix4(actor.transforms[m.joints[k]]),m.weights[k]/255)
   }
   return v
 };
 const surface=Array.from(new Set(m.limbs.tri),i=>[i,skinned(i)]);
 for(const [side,hand] of m.limbs.hands.entries()){
   if(!(actor.restMask&(1<<side)))continue;
   const samples=Array.from(hand,skinned);
   const region=new T.Box3().setFromPoints(samples).expandByScalar(.088);
   for(const [i,v] of surface){
     if(!region.containsPoint(v))continue;
     let d=.088**2;
     for(let j=0;j<samples.length;j+=3)d=Math.min(d,v.distanceToSquared(samples[j]));
     const gain=1-.37*Math.exp(-d/.00047)-.23*Math.exp(-d/.0021);
     color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain)
   }
 }
 color.needsUpdate=true
}
// Use the same fitted nail landmarks as src/cast/portrait.py. The two hands
// are mirrored but share the chart. Recheck every corner against its bone
// so a differently indexed future hand simply retains the original skin.
function campusFingers(m){
  const {tint,joints,weights}=m,tips=[];
  for(const side of [0,1]){
    const first=24+side*5,anchor=tint.findIndex((t,i)=>!t&&joints[4*i]===first+1);
    if(anchor<0)continue;
    const offset=anchor-1569;
    for(let finger=0;finger<5;finger++){
      const b=first+finger,base=offset+[2597,1776,2007,2238,2451][finger];
      const marks=[[7,0,4],[6,10,5],[2,11,3],[8,1,9]].map(row=>row.map(i=>i+base));
      if(finger){
        marks.splice(1,0,[1,2,0].map(i=>i+2655+offset+39*(finger-1)));
        marks.splice(4,0,[0,2,1].map(i=>i+2813+offset+41*(finger-1)))
      }
      if(marks.every(row=>row.every(i=>!tint[i]&&joints[4*i]===b&&weights[4*i]===255)))tips[b]=marks
    }
  }
  return tips
}
// Parabolic transverse sections with a small rounded free edge and lunula.
// Close the last row under the fingertip. Thumb grips in the reader view
// use a few extra sections, still bound to exactly the original finger.
function campusNails(T,m,id,reader=false){
  const {position,normal}=m.g.attributes;
  const geo=new T.BufferGeometry(),pos=[],rgb=[],tri=[],bones=[],weights=[],uv=[];
  const tone=[.9,.972,.617,.815,.988,.563,.833,.783,.81,.97,.944,.832,1][id]??.9;
  const ramp=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const get=i=>new T.Vector3().fromBufferAttribute(position,i);
  for(const [b,marks] of campusFingers(m).entries()){
    if(!marks)continue;
    const thumb=(b-24)%5===0;
    if(reader&&!thumb)continue;
    const rows=reader?21:13,cols=reader?15:7;
    const n=new T.Vector3(),v=new T.Vector3();
    for(const row of marks)for(const i of row)n.add(v.fromBufferAttribute(normal,i));
    n.normalize();
    const down=get(marks[marks.length-1][1]).sub(get(marks[0][1])).normalize();
    const arcs=marks[0].map((_,k)=>new T.CatmullRomCurve3(marks.map(r=>get(r[k]))));
    arcs[1].arcLengthDivisions=32;
    for(let j=0;j<rows;j++){
      const y=j/(rows-1),t=arcs[1].getUtoTmapping(y);
      const [a,c,d]=arcs.map(arc=>arc.getPoint(t));
      const across=d.clone().sub(a),curve=a.add(d).addScaledVector(c,-2);
      for(let i=0;i<cols;i++){
        const x=2*i/(cols-1)-1,r=x*x,u=x*(1.072-.143*(1-y)**3-.106*y**8);
        const fold=.000249*(r**10+(1-y)**16);
        const free=.000327*ramp((y-.784)/.187)*(1-.472*r);
        const lift=.00034*(1-r)+.000214*Math.sin(Math.PI*y)-fold+free;
        v.copy(c).addScaledVector(across,.5*u).addScaledVector(curve,.5*u*u);
        v.addScaledVector(n,lift).addScaledVector(down,y**5*(.000223+.000483*(1-r))-.000093+.000713*r*(1-y)**5);
        if(j===rows-1)v.addScaledVector(n,-.000607).addScaledVector(down,-.000198);
        const k=pos.length/3;
        pos.push(v.x,v.y,v.z);bones.push(b,0,0,0);weights.push(255,0,0,0);
        if(reader)uv.push(b===24?x:-x,y);
        const moon=ramp((.127-y-r*.126)*17.4)*.374;
        const tip=ramp((y-.846-r*.037)*17)*.562;
        const value=tone*(1.129-.185*r-.115*r**6)*(1-.201*(1-y)**6);
        rgb.push(value*(.573+.164*moon+.213*tip),value*(.281+.328*moon+.407*tip),value*(.234+.237*moon+.32*tip));
        if(i&&j){
          const q=k-cols-1;
          if(b<29)tri.push(q,q+1,k,q,k,k-1);
          else tri.push(q,k,q+1,q,k-1,k)
        }
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));
  geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
  if(reader)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();
  return geo
}

// Share a compact bind-pose mask per model. Skin has its own interpretation
// of the three unused garment channels. Its neutral value separates the
// eyelid and brow occlusion from the highlights on the lower lip.
function campusFaceMask(model,avatar){
  const {tint,g,row,joints,weights}=model,xyz=g.attributes.position.array;
  const skin=new Uint8Array(tint.length*4),eye=row.joints[17],side=Math.abs(eye[0]);
  const edge=campusHairEdge(model),brows=[];
  const lining=avatar===5?1:avatar===2||avatar===8?.43:0;
  const axes=campusFingers(model).map((marks,b)=>{
    const end=3*marks[marks.length-1][1],start=row.joints[b];
    const v=start.map((s,i)=>xyz[end+i]-s),len=v.reduce((sum,x)=>sum+x*x,0);
    return v.map(x=>x/Math.max(.00024,len))
  });
  const dye=[29,36,8,11,72,9,29,21,12,34,24,10,83][avatar]??22;
  const sq=x=>x*x;
  let lipY,lipZ=eye[2]+.004;
  for(let i=0;i<tint.length;i++){
    const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2];
    if(tint[i]===11&&x>0)brows.push(j);
    // Frontmost upward-facing surface of the moving lower lip.
    if(!tint[i]&&joints[i*4]===23&&Math.abs(x)<.002&&z>lipZ&&y<eye[1]-.04
        &&g.attributes.normal.getY(i)>.53){
      lipY=y+.0009;lipZ=z
    }
  }
  for(let i=0;i<tint.length;i++){
    const j=i*3,x=Math.abs(xyz[j]),y=xyz[j+1],z=xyz[j+2],k=4*i,part=tint[i];
    skin[k]=part;
    if(part===3||part===13){
      // Store a head centre and a pigment scale for guide cards that
      // otherwise go completely black when their back faces turn to the sun.
      skin[k+1]=Math.round(255*(eye[1]+.035-1.25));
      skin[k+2]=Math.round(255*(eye[2]+.024));
      skin[k+3]=dye+([0,4,6,8,10].includes(avatar)?128:0);
      continue
    }
    if(part!==0)continue;
    skin[k+3]=128+Math.round(edge[i]*127/255);
    const b=joints[k],axis=axes[b];
    if(lining&&(b===10||b===16||axis)){
      // The palm and inner finger pads are naturally lighter. Taper the
      // strongest atlas highlights into the wrist using bind-pose normals.
      const n=g.attributes.normal,side=b===10||b>=24&&b<29?1:-1;
      const facing=.71*side*n.getX(i)-.68*n.getY(i)-.09*n.getZ(i);
      const amount=Math.max(0,Math.min(1,(facing+.134)*1.15));
      skin[k+3]=128+Math.round(44*lining*amount*amount*(3-2*amount)*weights[k]/255)
    }
    if(axis){
      const base=row.joints[b];
      const t=axis[0]*(xyz[j]-base[0])+axis[1]*(y-base[1])+axis[2]*(z-base[2]);
      skin[k+1]=Math.round(255*Math.max(0,Math.min(1,t)));
      skin[k+2]=weights[k];continue
    }
    if(y<eye[1]-.119||y>eye[1]+.097||z<eye[2]-.05||x>.1)continue;
    const dy=y-eye[1];
    const cheek=Math.exp(-sq((x-side-.009)/.024)-sq((dy+.029)/.023));
    const nose=Math.exp(-sq(x/.012)-sq((dy+.034)/.013));
    const socket=Math.exp(-sq((x-side)/.023)-sq((dy+.003)/.012));
    const upper=joints[k]===17||joints[k]===18;
    let shade=.16*socket+(upper?.44*sq(weights[k]/255):0);
    if(dy>.001&&dy<.033&&x>.005&&x<.069){
      let d=.012*.012;
      for(let h=0;h<brows.length;h+=4){
        const b=brows[h],dx=x-xyz[b];
        if(dx*dx<d)d=Math.min(d,sq(dx)+sq(y-xyz[b+1])+.3*sq(z-xyz[b+2]))
      }
      shade+=.32*Math.exp(-d/.000016);
    }
    const lip=lipY&&x<.032&&z>lipZ-.012
      ?Math.exp(-sq(sq(x/.022))-sq((y-lipY-.003*sq(x/.023))/.0068)):0;
    skin[k+1]=Math.round(255*Math.max(cheek,nose));
    skin[k+2]=Math.round(255*Math.min(1,shade));
    if(lip>0)skin[k+3]=128-Math.round(127*lip)
  }
  return skin
}

// Real, tapered strand ribbons follow the existing hair charts and terminate
// in the live HD surface. They share one material and one bind-pose geometry
// per hairstyle. The much smaller strands disappear beyond conversational range.
function campusGroom(T,people,expression){
  const V=(...p)=>new T.Vector3(...p),shared=new Map();
  const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.685,side:T.DoubleSide});
  silk.name='Campus • individual locks';
  silk.customProgramCacheKey=()=>'campus-keratin-2';
  silk.onBeforeCompile=s=>{
    s.vertexShader='varying float nail;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n nail=step(23.5,skinIndex.x);');
    s.fragmentShader='varying float nail;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.372,nail);');
    expression.apply(s)
  };
  const palette=[0x624333,0x6a4330,0x2f211c,0x322924,0x926140,0x33231e,0x56372a,
                 0x473124,0x31211c,0x693d26,0x553528,0x302622,0x92867e];
  function groom(m,id){
    const {tint,g,row}=m,a=g.attributes.position,uv=g.attributes.uv;
    const pupil=V(...row.joints[21]);pupil.x=0;
    const focus=pupil.clone().add(V(0,.03,-.077));
    const bob=[4,6,8,10].includes(id),coils=id===2||id===5;
    const pos=[],rgb=[],normal=[],tri=[],bones=[],weights=[];
    let state=341+id;
    const rnd=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
    const pigment=new T.Color(palette[id]),browPigment=pigment.clone().multiplyScalar(1.143),lashPigment=new T.Color(0x4b3128);
    const at=i=>V().fromBufferAttribute(a,i);
    // Only a small part of the animated face is rigidly bound to the head.
    // Use these actual forehead and temple triangles to plant the fringe.
    const skin=[],index=g.index.array;
    for(let j=0;j<index.length;j+=3){
      const i=index[j];
      if(tint[i]||m.joints[4*i]!==4||a.getY(i)<pupil.y+.009||
          a.getY(i)>pupil.y+.087||a.getZ(i)<pupil.z-.051)continue;
      skin.push(new T.Triangle(at(i),at(index[j+1]),at(index[j+2])))
    }
    function anchor(p){
      let d=.009*.009,q=V(),root=null;
      for(const f of skin){
        if(Math.abs(f.a.x-p.x)>.028||Math.abs(f.a.y-p.y)>.026)continue;
        f.closestPointToPoint(p,q);
        const gap=q.distanceToSquared(p);
        if(gap<d){d=gap;root=q.clone()}
      }
      return root
    }
    function ribbon(points,radius,base,colour=pigment,joint=4,w=255,hub=focus){
      const width=V(),out=V(),tangent=V();
      let off=pos.length/3;
      for(let i=0;i<points.length;i++,off+=2){
        const p=points[i],t=i/(points.length-1);
        out.subVectors(p,hub).normalize();
        tangent.subVectors(points[Math.min(points.length-1,i+1)],points[Math.max(i-1,0)]);
        width.crossVectors(tangent,out).setLength(radius*(1.-.942*t*t));
        const light=base*(.95+.21*Math.sin(2.54*t));
        for(const s of [-1,1]){
          pos.push(p.x+width.x*s,p.y+width.y*s,p.z+width.z*s);
          rgb.push(colour.r*light,colour.g*light,colour.b*light);
          bones.push(joint,4,0,0);weights.push(w,255-w,0,0);
          normal.push(out.x,out.y,out.z)
        }
        if(i)tri.push(off-2,off-1,off,off,off-1,off+1)
      }
    }
    const charts=[[bob?42:coils?87:89,bob?(id===10?41:34):23]];
    if(id===2)charts.push([55,24]);
    const part=coils?3:13,partLines=[];
    // Locate the rectangular crown charts by UV continuity, irrespective of
    // the number of clothing or prop vertices ahead of them in the atlas.
    for(const [W,H] of charts)for(let first=0;first+W*H<=tint.length;first++){
      if(tint[first]!==part||tint[first+W*H-1]!==part||
         uv.getX(first)!==uv.getX(first+W)||uv.getX(first)!==uv.getX(first+W*H-W)||
         uv.getY(first)!==uv.getY(first+W-1)||uv.getY(first)!==uv.getY(first+1)||
         Math.abs(uv.getX(first)-uv.getX(first+W-1))<.08||
         Math.abs(uv.getY(first)-uv.getY(first+W*H-1))<.08)continue;
      const cap=Array.from({length:W*H},(_,i)=>at(first+i));
      const flip=bob&&cap[0].z<cap[W-1].z;
      const get=(u,v)=>{
        const x=Math.min(W-1.00001,Math.max(0,(flip?1-u:u)*(W-1)));
        const y=Math.min(H-1.00001,Math.max(0,v*(H-1)));
        const i=Math.floor(y)*W+Math.floor(x),s=x%1,t=y%1;
        return cap[i].clone().lerp(cap[i+1],s).lerp(cap[i+W].clone().lerp(cap[i+W+1],s),t)
      };
      if(W===55){
        // The swept coils also have their own small knot chart. Wrap the
        // outermost curls around it, with shorter flyaways at its silhouette.
        const hub=cap[0].clone().lerp(cap[W*H-1],.5);
        for(let k=0;k<184;k++){
          const u=rnd(),v=.397+.595*rnd(),phase=6.283185*rnd();
          const lift=.0028+.0052*rnd()**2,sweep=.054+.074*rnd();
          const points=[];
          for(let j=0;j<=9;j++){
            const t=j/9,s=Math.sin(t*Math.PI),angle=phase+t*8.37;
            const p=get((u+sweep*t+.008*Math.sin(angle)+1)%1,v-.051*t+.024*Math.cos(angle));
            p.addScaledVector(p.clone().sub(hub).normalize(),lift*s-.00091);
            points.push(p)
          }
          ribbon(points,.00014+.00061*rnd()**2,.77+.82*rnd(),pigment,4,255,hub)
        }
        first+=W*H-1;continue
      }
      if(bob)partLines.push(get);
      const parting=[1,3,11,12].includes(id)?-.021:.022;
      const n=bob?320:525;
      for(let k=0;k<n;k++){
        const fringe=k<n*.34,phase=6.283185*rnd(),jitter=rnd()-.5;
        const u0=bob?(fringe?0:rnd()**1.59):(fringe?.283+.434*rnd():rnd());
        const v0=bob?(fringe?.011+.34*rnd():.289*rnd()**3):fringe?0:.57*rnd()**2;
        const du=bob?(fringe?.041:.024)+.045*jitter:
          (parting+.039*jitter+.027*Math.tanh(9*(u0-.5)))*(fringe?.44:1);
        const dv=bob?(fringe?.041+.085*rnd():.36+.33*rnd()):
          (fringe?.088+.124*rnd():.239+.189*rnd());
        const start=get(u0,v0);
        const lock=.5+.31*Math.sin(412*start.x+78*start.z)+.19*Math.sin(231*start.y-212*start.x);
        const root=fringe?anchor(start.clone().add(V(0,-.00023-rnd()**1.18*(.00263+.00324*lock),0))):null;
        if(fringe&&!root)continue;
        const amplitude=(bob?.0027:.0016)+.0027*rnd()**2,points=[],steps=fringe?5:7;
        for(let l=0;l<=steps;l++){
          const t=l/steps,s=Math.sin(t*Math.PI);
          const wobble=(coils?.0057:.0027)*s*Math.sin(phase+(coils?10:5)*t);
          const p=get(u0+du*t+wobble,v0+dv*t);
          if(root)p.addScaledVector(root.clone().sub(start),(1-t)**3);
          const amount=s*(amplitude+.00062*Math.cos(phase+9*t))-.00035*(1-t)**6-.00099*t**6;
          p.addScaledVector(p.clone().sub(focus).normalize(),amount);
          points.push(p)
        }
        ribbon(points,fringe?.000027+.000045*rnd():.000098+.00016*rnd(),.57+.91*rnd()**2);
        // Fine hairs share the root of a lock then fan out across the
        // forehead. Taper into the parent guide with independent curvature.
        if(root&&k%3!==0){
          const drift=(.00086+.00158*lock)*(jitter>=0?1:-1);
          const spread=points[1].clone().lerp(points[2],.34);
          spread.x+=drift;spread.y-=.00037;
          const mid=root.clone().lerp(spread,.47);
          mid.x+=drift*.46;mid.z+=.00039+.00018*Math.sin(phase);
          ribbon([root,mid,spread,points[2]],.000028+.000021*lock,.94+.619*lock)
        }
      }
      // Small groups leave the crown on a common curve and separate toward
      // their tips. Keep the ends inside the original cap, including along
      // the part. Re-use the original random stream for the next hair chart.
      const seed=state;
      const groups=bob?42:coils?92:77;
      for(let k=0;k<groups;k++){
        const front=rnd()<.74,u0=front?(bob?.46*rnd()**1.64:.258+.474*rnd()):rnd();
        const v0=bob?.063*rnd()**2:.293*rnd()**2;
        const lean=bob?.021*(rnd()-.3):.018*(rnd()-.5)+parting*.61;
        const length=(coils?.183:bob?.289:.334)*(.89+.62*rnd());
        const swing=bob?.009*(.2+rnd()):coils?.008*(rnd()-.4):parting*(.468+.54*rnd());
        const phase=6.283185*rnd(),height=.0026+.0048*rnd()**2;
        const color=.65+.62*rnd()**2,width=.00021+rnd()*.00026;
        for(let thread=0;thread<2;thread++){
          const points=[],shift=(thread-.5)*(.0018+.0021*rnd());
          for(let j=0;j<=8;j++){
            const t=j/8,s=Math.sin(t*Math.PI);
            const wave=coils?.0057*Math.sin(phase+12*t):.0024*Math.sin(phase+5*t);
            const u=u0+lean*t+(swing+wave)*s+shift*(.45+1.2*t);
            const p=get(u,v0+length*t);
            const lift=height*s*(1+.13*Math.sin(phase+9*t))-.00097+thread*.00037;
            p.addScaledVector(p.clone().sub(focus).normalize(),lift);
            points.push(p)
          }
          ribbon(points,width*(thread?.48:1),color*(thread?1.29:.74))
        }
      }
      state=seed;
      first+=W*H-1
    }
    if(partLines.length===2){
      // Stagger the rooting over the two mirrored halves. Interleave short
      // swept strands across the join without opening a gap in the scalp.
      for(let k=0;k<108;k++){
        const root=rnd()**2*.66,side=k%2,reach=.062+.12*rnd(),phase=6.28*rnd();
        const lift=.0016+.0031*rnd(),points=[];
        const start=partLines[1-side](root,.004+.016*rnd());
        for(let n=0;n<=6;n++){
          const t=n/6;
          const p=partLines[side](root+.011*t*Math.sin(phase+2*t),reach*t);
          p.lerp(start,(1-t)**6);
          p.addScaledVector(p.clone().sub(focus).normalize(),lift*Math.sin(Math.PI*t**.72)-.00036);
          points.push(p)
        }
        ribbon(points,.00013+.00026*rnd(),.51+.72*rnd())
      }
    }
    // The swept ponytail uses irregular islands. Match its front surface
    // with a small polar chart built from the existing triangles.
    if(id===0){
      const surface=[],columns=[],hit=V(),ray=new T.Ray(focus,V());
      for(let k=0;k<index.length;k+=3){
        const i=index[k];
        if(tint[i]===3&&a.getZ(i)>focus.z-.026&&a.getY(i)>focus.y-.044)
          surface.push(new T.Triangle(at(i),at(index[k+1]),at(index[k+2])))
      }
      for(let i=0;i<23;i++){
        const path=[],yaw=(i-11)*.106;
        for(let j=0;j<27;j++){
          const angle=-.25+.066*j,c=Math.cos(angle);
          ray.direction.set(Math.sin(yaw)*c,Math.sin(angle),Math.cos(yaw)*c);
          let r=0;
          for(const f of surface){
            if(ray.intersectTriangle(f.a,f.b,f.c,false,hit))r=Math.max(r,hit.distanceTo(focus))
          }
          if(r>.066)path.push(focus.clone().addScaledVector(ray.direction,r))
        }
        columns.push(path)
      }
      for(let k=0;k<287;k++){
        const col=2+Math.floor(18*rnd()),s=rnd(),left=columns[col],right=columns[col+1];
        const n=Math.min(left.length,right.length);
        if(n<7)continue;
        const j=k<131?0:Math.floor((n-7)*rnd());
        const points=[],lift=.0012+.0019*rnd();
        for(let step=0;step<=6;step++){
          const t=step/6,i=j+step;
          const p=left[i].clone().lerp(right[i],s+.21*Math.sin(t*4+col*.19));
          p.addScaledVector(p.clone().sub(focus).normalize(),lift*Math.sin(Math.PI*t)-.00048);
          if(!i){
            const q=anchor(p.clone().add(V(0,-.004*rnd(),0)));
            if(q&&p.distanceToSquared(q)<.000021)p.copy(q)
          }
          points.push(p)
        }
        ribbon(points,.000051+.000092*rnd(),.48+.87*rnd())
      }
    }
    // The upper lid contour is the seven-vertex weight sequence from the
    // source rig. Copy its blended head and eyelid weights onto each new lash.
    // Keep the original lashes if a replacement rig has a different contour.
    const contours=[[],[]],lower=[[],[]],brows=[];
    for(let i=0;i<tint.length;i++){
      const joint=m.joints[i*4];
      if(tint[i]===11&&Math.abs(uv.getX(i)-.975)<.00003)brows.push(i);
      if(!tint[i]&&joint>=19&&joint<=20&&g.attributes.normal.getY(i)>.52
         &&[147,168,155,167,190,182,159].includes(m.weights[i*4]))lower[joint-19].push(i);
      if(tint[i]||joint<17||joint>18||g.attributes.normal.getY(i)>-.55)continue;
      if([154,212,235,239,243,158].includes(m.weights[4*i]))contours[joint-17].push(i)
    }
    for(const [side,strip] of contours.entries()){
      strip.sort((i,j)=>Math.abs(a.getX(i))-Math.abs(a.getX(j)));
      if(strip.map(i=>m.weights[4*i]).join()!=='154,212,235,239,243,212,158')continue;
      const s=side?1:-1;
      for(let i=0;i<54;i++){
        const f=(i+rnd())/54,t=f*6,j=Math.floor(t),u=t-j;
        const start=at(strip[j]).lerp(at(strip[j+1]),u);
        const w=m.weights[4*strip[j]]*(1-u)+m.weights[4*strip[j+1]]*u;
        const amount=(.58+.47*Math.sin(f*2.91))*(.74+.38*rnd());
        const curl=(row.sex==='male'?.81:1.18)*amount;
        const swing=s*(.0056*(f-.28)+.0015*(rnd()-.5))*amount;
        const points=[];
        for(let n=0;n<=3;n++){
          const r=n/3;
          points.push(start.clone().add(V(swing*r,.00047+(.00338*r*r-.00157*r)*curl,.00585*curl*r)))
        }
        ribbon(points,.000089+.000054*rnd(),.62+.44*rnd(),lashPigment,side+17,Math.round(w))
      }
    }
    // A tiny glistening tear meniscus follows the lower lid. Each vertex
    // keeps the original skin weights, including the inner corner.
    const tearTint=new T.Color([2,5,8].includes(id)?0x94574c:0xbf8676);
    for(const [side,row] of lower.entries()){
      row.sort((i,j)=>Math.abs(a.getX(i))-Math.abs(a.getX(j)));
      if(row.map(i=>m.weights[i*4]).join()!=='147,168,155,167,190,182,159')continue;
      const samples=row.map(at),arch=new T.CatmullRomCurve3(samples);
      for(let k=0;k<=24;k++){
        const f=k/24,j=Math.min(5,Math.floor(6*f)),r=6*f-j;
        const w=Math.round((1-r)*m.weights[4*row[j]]+r*m.weights[4*row[j+1]]);
        const p=arch.getPoint(f),off=pos.length/3;
        const width=.00014*Math.sin(Math.PI*f);
        for(const h of [-1,1]){
          pos.push(p.x,p.y+.000093+h*width,p.z+.00012-h*width*.76);
          bones.push(19+side,4,0,0);weights.push(w,255-w,0,0);
          rgb.push(tearTint.r,tearTint.g,tearTint.b);
          normal.push((side?1:-1)*f*.36,.62-.39*h,.76+.2*h)
        }
        if(k)tri.push(off-2,off-1,off,off,off-1,off+1)
      }
    }
    // Fill out the brows with shorter arches rooted in the original guide
    // hairs, following the brow ridge instead of stamping a symmetric shape.
    for(let j=0;j+5<brows.length;j+=6){
      if(rnd()<.35)continue;
      const a=at(brows[j]),b=at(brows[j+2]),c=at(brows[j+4]);
      if(a.distanceToSquared(c)>.00028||b.distanceToSquared(a)>.00014)continue;
      const lift=.00049*(rnd()-.5);
      const mid=b.clone().lerp(c,.21);mid.y+=lift;mid.z+=.00039;
      a.y+=lift;a.z-=.00041;c.y+=lift;c.z+=.0002;
      ribbon([a,mid,c],.000071+.000073*rnd(),.81+.51*rnd(),browPigment)
    }
    // Merge the nail surfaces into the existing close-range skinned draw.
    const nails=campusNails(T,m,id),base=pos.length/3;
    for(const [list,key] of [[pos,'position'],[normal,'normal'],[rgb,'color'],[bones,'skinIndex'],[weights,'skinWeight']]){
      for(const x of nails.attributes[key].array)list.push(x)
    }
    for(const i of nails.index.array)tri.push(base+i);
    nails.dispose();
    if(!tri.length)return null;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(bones,4));
    geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true));
    geometry.setIndex(tri);geometry.computeBoundingSphere();
    geometry.setAttribute('expression',expression.weights(m,id,geometry));
    return geometry
  }
  for(const actor of people.actors){
    const owner=actor.mesh.children.find(o=>o.isLOD)?.levels[0].object||actor.mesh;
    if(!owner.isSkinnedMesh||!actor.transforms?.[4]||!actor.model?.g?.attributes?.wear)continue;
    if(!shared.has(actor.avatar))shared.set(actor.avatar,groom(actor.model,actor.avatar));
    const geo=shared.get(actor.avatar);if(!geo)continue;
    const hair=new T.SkinnedMesh(geo,silk);hair.name='Campus • fitted strands';
    hair.bindMode='detached';hair.bind(owner.skeleton,new T.Matrix4());
    hair.boundingSphere=owner.boundingSphere;hair.boundingBox=owner.boundingBox;
    hair.receiveShadow=true;
    const near=new T.LOD();near.name='Campus • portrait distance';
    near.addLevel(hair,0);near.addLevel(new T.Group(),6,.14);owner.add(near)
  }
  return [...shared.values()].reduce((n,g)=>n+(g?.index.count||0)/3,0)
}

// Original two-line souvenir lettering. One coverage mask, no borrowed
// school mark. Pigment, overlock and the relief of the yarn are shaded in situ.
function campusLettering(T){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
 const pen=canvas.getContext('2d');
 pen.lineJoin='round';pen.textBaseline='middle';pen.textAlign='center';
 const arch=Array.from('STONY BROOK');
 for(let i=0;i<arch.length;i++){
   const t=i-5;
   pen.save();pen.translate(512+t*82,126+t*t*1.86);pen.rotate(.043*t);
   pen.scale(.87,1.12);
   pen.font='900 130px Georgia,serif';pen.strokeStyle='#8f3828';pen.lineWidth=13;
   pen.strokeText(arch[i],0,0,91);
   pen.lineWidth=7.8;pen.strokeStyle='#ecd48e';pen.strokeText(arch[i],0,0,91);
   pen.fillStyle='#fff6ea';pen.fillText(arch[i],0,0,91);
   pen.restore()
 }
 pen.font='700 52px Arial,sans-serif';pen.fillStyle='#fff6ea';
 Array.from('NEW YORK').forEach((c,i)=>pen.fillText(c,512+(i-3.5)*49,274));
 pen.fillRect(199,272,82,4);pen.fillRect(743,272,82,4);
 const map=new T.CanvasTexture(canvas);map.anisotropy=4;map.name='Stony Brook • woven letters';return map
}
