// Chapters for the continuous recording. Each link also works as a stand-alone MP3.
(()=>{
  const player=document.querySelector('#walk-music audio');
  const links=[...document.querySelectorAll('.suite-cues a')];
  if(!player||!links.length)return;
  let active=null,requested=null,single=null;
  function highlight(){
    const hit=player.ended?null:single||links.filter(link=>player.currentTime>=+link.dataset.at).at(-1);
    if(hit===active)return;
    active?.removeAttribute('aria-current');
    active=hit;active?.setAttribute('aria-current','true')
  }
  function play(link){
    player.play().catch(e=>{
      if(e.name!=='AbortError'&&link===requested)location.assign(link.href)
    })
  }
  function seek(link){
    const time=+link.dataset.at;
    // A static host without byte ranges may report a zero-length seekable range.
    if(single||(time&&player.seekable.length&&player.seekable.end(player.seekable.length-1)<time)){
      single=link;player.src=link.href;
      play(link)
    }else{
      player.currentTime=time
    }
  }
  player.addEventListener('loadedmetadata',()=>{
    if(requested&&!single)seek(requested)
  });
  links.forEach(link=>link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
    event.preventDefault();requested=link;
    if(player.readyState||single)seek(link);
    else player.currentTime=+link.dataset.at;
    if(!single)play(link)
  }));
  for(const type of ['playing','timeupdate','seeked','ended'])player.addEventListener(type,highlight)
})();
