// Assemble the three shots with the last eight bars of the score at 96 bpm.
// Run from the repository root. FFmpeg preserves existing exports.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {env}=process,frames=path.resolve(process.argv[2]),cards=path.resolve(process.argv[3]||frames);
const out=path.resolve(process.argv[4]||frames);
fs.mkdirSync(out,{recursive:true});
if(!env.SCORE||!fs.existsSync(env.SCORE))throw Error('Set SCORE to the cinema.wav mix.');
for(let i=0;i<480;i++){
  const file=path.join(frames,String(i).padStart(4,'0')+'.jpg');
  if(!fs.existsSync(file)||fs.statSync(file).size<12000)throw Error('Missing frame '+i)
}
const still=(name,d)=>['-loop','1','-framerate','24','-t',d,'-i',path.join(cards,name+'.png')];
const outputs={
 web:['sky-over-melville-zh.mp4',19],
 share:['SBU-Sky-over-Melville-ZH.mp4',16],
 clean:['SBU-Sky-over-Melville-clean.mp4',14]
};
for(const key of (env.EXPORTS||'web,share,clean').split(',')){
 const [file,crf]=outputs[key],clean=key==='clean',web=key==='web',dest=path.join(out,file);
 const source='[0:v]scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv444p';
 const titles='[p];[1:v]format=rgba,fade=t=in:st=0.08:d=0.38:alpha=1,fade=t=out:st=2.055:d=0.425:alpha=1[a];'+
   '[2:v]format=rgba,fade=t=in:st=0.12:d=0.71:alpha=1,setpts=PTS+15/TB[z];'+
   '[p][a]overlay=eof_action=pass:format=yuv444[main];'+
   '[main][z]overlay=eof_action=pass:format=yuv444,scale=1080:1920:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709';
 const graph=source+(clean?'':titles)+',format=yuv420p,setsar=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709[v];'+
   '['+(clean?1:3)+':a]atrim=duration=20,asetpts=PTS-STARTPTS,afade=t=in:d=0.38,afade=t=out:st=19.75:d=0.235[aud]';
 const proc=spawnSync(env.FFMPEG||'ffmpeg',[
   '-hide_banner','-v','error','-n','-framerate','24','-i',path.join(frames,'%04d.jpg'),
   ...clean?[]:[...still('intro','2.5'),...still('end','5')],'-ss','40','-i',path.resolve(env.SCORE),
   '-filter_complex_threads','4','-filter_complex',graph,'-map','[v]','-map','[aud]','-t','20',
   '-threads','10','-c:v','libx264','-preset','slow','-crf',String(crf),'-g','48','-keyint_min','12',
   ...web?['-maxrate','6650k','-bufsize','9000k']:[],
   '-profile:v','high','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
   '-c:a','aac','-b:a',web?'192k':'256k','-ar','48000','-metadata','title=云过石溪 | Courts of Light',
   '-metadata','artist=Qianyi Liu','-metadata','comment=Unofficial 3D campus study. Original AI-assisted score. © OpenStreetMap contributors, NYS ITS / USGS 2024.',
   '-movflags','+faststart',dest
 ],{windowsHide:true,stdio:'inherit'});
 if(proc.error)throw proc.error;
 if(proc.status!==0)throw Error('FFmpeg exit '+proc.status);
 console.log(file,fs.statSync(dest).size)
}
