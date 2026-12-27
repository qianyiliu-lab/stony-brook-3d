const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
module.exports=async function run(test,{bake=false}={}){
 const root=path.resolve('docs'),out=path.resolve(process.argv[2]||(bake?'docs/tour':'verify'));fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{
  const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
  if(!f.startsWith(root+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp',mp4:'video/mp4',mp3:'audio/mpeg',json:'application/json',jpg:'image/jpeg'})[path.extname(f).slice(1)]||'application/octet-stream');
  res.setHeader('Content-Length',fs.statSync(f).size);fs.createReadStream(f).pipe(res)
 });await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base=!bake&&process.argv[3]?.startsWith('https:')?process.argv[3]:'http://127.0.0.1:'+server.address().port+'/';
 let b;
 try{
 b=await chromium.launch({channel:process.env.TOUR_BROWSER||'chrome',args:process.env.NATIVE_GPU?[]:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
 await test({b,out,base,errors:[]})
 }finally{await b?.close();server.close()}
}
