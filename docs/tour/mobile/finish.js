// Reuse the authored turf, paving, sky bounce and a prefiltered level
// of the desktop HDR probe. Only the current area receives full-size maps.
phoneHD.finish=async function(){
 'use strict';
 const hd=phoneHD,recipe=mobileCatalogue.auxiliary;
 const baker=recipe.surfaces;
 await hd.load(baker.helper);
 const tex={};
 for(const [k,file]of Object.entries(baker.ambient)){
   const t=new T.Texture(await hd.image(file));t.name='Bounce • '+k;
   t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;tex[k]=t
 }
 hd.bounce=hd.horizon(tex);
 const {data:[w,h],view}=await hd.unpack(recipe.probe);
 const env=new T.DataTexture(view(Uint16Array,0,w*h*4),w,h,T.RGBAFormat,T.HalfFloatType);
 env.name='Campus • HDR glass probe';env.colorSpace=T.LinearSRGBColorSpace;env.mapping=T.CubeUVReflectionMapping;
 env.minFilter=env.magFilter=T.LinearFilter;env.generateMipmaps=false;env.needsUpdate=true;
 hd.env=env;
 const previews=await hd.unpack(recipe.previews);
 hd.preview=id=>{
    const [k,w,h]=previews.data[id];
    return new T.DataTexture(previews.view(Uint8Array,k,w*h*4),w,h)
 };
 window.SBU_SURFACES=Object.fromEntries(Object.entries(baker.mat).map(([k,r])=>[k,{...r,diff:hd.asset(r.diff),physical:hd.asset(r.physical)}]));
 await upgradeSurfaces(T,land,civic,D);
 hd.bounce(D.earth,true)
};
