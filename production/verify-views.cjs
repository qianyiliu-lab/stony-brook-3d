// Verify the full exported set and check that no face has been swapped
// between its quick atlas and its independently compressed detail texture.
const sharp=require('sharp'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||'docs/tour',places=require('../docs/tour/places.json').filter(p=>p.zone!=='library');
const featured=require('../docs/tour/seats.js').featured;
const pixel=48;
async function verify(id){
  const open=(filename,width,height)=>{
    const pic=sharp(path.join(root,filename),{failOn:'warning'});
    return pic.metadata().then(m=>{
      assert.equal(m.format,'webp',filename);assert.equal(m.width,width,filename);assert.equal(m.height,height,filename);
      return pic.resize(width===3072?3*pixel:pixel,width===3072?2*pixel:pixel).removeAlpha().raw().toBuffer()
    })
  };
  const base=await open('views/'+id+'.webp',3072,2048);
  const errors=[];
  for(let n=0;n<6;n++){
    const file='detail/'+id+'-'+n+'.webp',full=await open(file,2048,2048);
    let error=0,peak=0;
    for(let y=0;y<pixel;y++){
      const offset=((Math.floor(n/3)*pixel+y)*3*pixel+(n%3)*pixel)*3;
      for(let x=0;x<pixel*3;x++){
        const b=full[y*pixel*3+x];peak=Math.max(peak,b);error+=Math.abs(base[offset+x]-b)
      }
    }
    error/=full.length;
    assert(peak>8,file+' is blank');
    assert(error<6,file+' does not match its atlas, mean error '+error);
    errors.push(error)
  }
  return Math.max(...errors)
}
(async()=>{
  assert.equal(places.length,38);
  places.push(...featured);assert.equal(places.length,42);
  let high=0,worst;
  for(let i=0;i<places.length;i+=4){
    const ids=places.slice(i,i+4).map(p=>p.id),values=await Promise.all(ids.map(verify));
    values.forEach((v,j)=>{if(v>high){high=v;worst=ids[j]}})
  }
  console.log('Verified',places.length,'panoramas and',6*places.length,'faces. Largest low-frequency difference:',high.toFixed(2),'/ 255',worst)
})().catch(e=>{console.error(e);process.exitCode=1})
