// The old opaque vestibule remains only at non-public rear entrances.
  // Public doors are modelled as two open leaves, a clear transom and fixed sidelights.
  function publicDoor(f,width,b,depth,slot=2.28){
    const {part,panel}=f,h=2.53,left=-width/2,right=width/2;
    part(0,b+h+.122,-depth/2,width+.19,.245,depth+.26,trim,metal);
    part(0,b+h+.273,-depth/2,width+.23,.076,depth+.29,0xa9b7b5,metal);
    part(0,b+.019,-depth/2,width,.038,depth+.03,0x524d45);
    for(let s of [-1,1]){
      const u=s*width/2;
      part(u,b+h*.5,-depth/2,.036,h,depth,0xd5e3e9,windowFilm);
      for(let o of [0,-depth/2,-depth])part(u,b+h*.5,o,.104,h,.104,trim,metal);
      for(let y of [.17,1.02,2.38])part(u,b+y,-depth/2,.12,.092,depth,trim,metal);
    }
    for(let plane of [0,-depth]){
      part(0,b+2.36,plane,width,.113,.105,trim,metal);
      if(width>3)panel(left,right,b+2.42,b+h,plane,windowFilm,0xf6fdff);
      for(let s of [-1,1]){
        let span=.5*(width-slot),n=Math.max(1,Math.round(span/1.1));
        if(span>.025)for(let i=0;i<n;i++){
          const u=s*(slot/2+span*i/n),v=u+s*span/n,x=(u+v)*.5,w=span/n;
          panel(Math.min(u,v),Math.max(u,v),b+.14,b+2.35,plane,windowFilm,0xe0f2ff);
          for(const y of [.11,.99,2.26])part(x,b+y,plane,w,y<.2?.22:.118,.083,trim,metal);
          part(u,b+1.22,plane,.092,2.44,.102,trim,metal);
          if(w>.78)part(x+s*w*.31,b+1.03,plane+.082,.035,.438,.038,ink,metal);
        }
        part(s*slot/2,b+1.22,plane,.105,2.44,.122,trim,metal);
        if(plane===0&&depth>1){
          // Folded leaves, stainless panic hardware and dark rubber seals.
          const x=s*(slot/2-.073),z=-.49*slot/2;
          part(x,b+1.17,z,.023,2.31,slot/2-.076,0xc5dce2,windowFilm);
          for(const y of [.128,1.014,2.25])part(x,b+y,z,.084,.154,slot/2-.05,trim,metal);
          for(const d of [-.045,-slot/2+.076])part(x,b+1.173,d,.081,2.32,.082,trim,metal);
          part(x-s*.075,b+1.016,z,.048,.051,slot/2-.27,0x4a5557,metal);
        }
      }
    }
  }
