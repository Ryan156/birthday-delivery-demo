'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const ambient=$('qinghe-score'), journey=$('journey-score'), toggle=$('score-toggle'), friend=$('shot-media');
 if(!ambient||!journey||!toggle)return;

 let wants=true, friendSpeaking=false, mode='ambient', running=false, target=0, interlude=false;
 const Context=window.AudioContext||window.webkitAudioContext;
 // The hosted preview returns whole files rather than byte ranges. Decode
 // those files like the honks, but keep native audio for local file previews.
 const useWeb=/^https?:$/.test(location.protocol)&&Context&&typeof fetch==='function';
 const tracks=[ambient,journey];
 const web=new Map(), nativeFailed=new Set(), nativePending=new Set(), nativeBlocked=new Set();
 let ctx=null, contextFailed=false, voice=null, ambientOffset=0, journeyEnded=false;
 const filmGain=t=>.55-.30*Math.min(1,Math.max(0,(t-163-40.900)/13));
 const volumeFor=track=>track===journey?filmGain(target):mode==='letters'?.27:.39;
 ambient.volume=.39;journey.volume=.55;

 if(useWeb){
  for(const track of tracks){
   const asset={state:'loading',bytes:null,buffer:null};
   web.set(track,asset);
   fetch(track.src,{credentials:'same-origin'}).then(r=>{
    if(!r.ok)throw Error('score download');
    return r.arrayBuffer();
   }).then(bytes=>{asset.bytes=bytes;decode(asset);},()=>{asset.state='failed';apply();});
  }
 }
 function decode(asset){
  if(!ctx||!asset.bytes||asset.state!=='loading')return;
  const bytes=asset.bytes;asset.bytes=null;
  try{
   const job=ctx.decodeAudioData(bytes,b=>{asset.buffer=b;asset.state='ready';apply();},
    ()=>{asset.state='failed';apply();});
   job?.catch(()=>{});
  }catch{asset.state='failed';apply();}
 }
 function unlock(){
  if(!useWeb||contextFailed)return;
  try{
   if(!ctx){
    ctx=new Context();
    ctx.addEventListener('statechange',apply);
    for(const asset of web.values())decode(asset);
   }
   if(ctx.state!=='running'&&ctx.state!=='closed')ctx.resume()?.then(apply,()=>{});
  }catch{contextFailed=true;}
 }
 function stopWeb(fade=.055){
  if(!voice)return;
  const v=voice;voice=null;
  if(v.track===ambient)ambientOffset=(v.offset+Math.max(0,ctx.currentTime-v.started))%v.duration;
  const when=ctx.currentTime;
  try{
   v.gain.gain.cancelScheduledValues(when);
   v.gain.gain.setTargetAtTime(.001,when,fade*.26);
   v.src.stop(when+fade);
  }catch{try{v.src.stop();}catch{}}
 }
 function startWeb(track,b){
  const loop=track===ambient;
  const desired=loop?ambientOffset:Math.min(target,Math.max(0,b.duration-.02));
  // The story can render slower than real time on a busy phone. Do not
  // restart audible music on render drift; real stops and cue changes do re-sync.
  if(voice?.track===track){
   const v=volumeFor(track);
   if(Math.abs(v-voice.level)>.012){
    voice.level=v;voice.gain.gain.setTargetAtTime(v,ctx.currentTime,.16);
   }
   return;
  }
  if(!loop&&journeyEnded)return;
  stopWeb(.34);
  try{
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=b;src.loop=loop;src.connect(gain);gain.connect(ctx.destination);
   const when=ctx.currentTime;
   gain.gain.setValueAtTime(.001,when);
   const level=volumeFor(track);
   gain.gain.setTargetAtTime(level,when,.075);
   const playing={src,gain,track,offset:desired,started:when,duration:b.duration,level};
   src.onended=()=>{if(voice===playing){voice=null;if(!loop)journeyEnded=true;}src.disconnect();gain.disconnect();};
   src.start(when,desired);
   voice=playing;
  }catch{const a=web.get(track);if(a)a.state='failed';}
 }
 function pauseNative(track){
  if(!track.paused)track.pause();
 }
 function playNative(track){
  track.volume=volumeFor(track);
  if(nativeFailed.has(track)||nativePending.has(track)||nativeBlocked.has(track))return;
  if(!track.paused||track===journey&&track.ended)return;
  if(track===journey&&track.readyState>=1&&Math.abs(track.currentTime-target)>.10){
   try{track.currentTime=Math.min(target,Number.isFinite(track.duration)?track.duration:target);}catch{}
  }
  try{
   const p=track.play();
   if(p&&typeof p.then==='function'){
    nativePending.add(track);
    p.catch(err=>{
     if(err?.name==='AbortError')return;
     if(err?.name==='NotSupportedError')nativeFailed.add(track);
     else nativeBlocked.add(track);
    }).finally(()=>{nativePending.delete(track);});
   }
  }catch{nativeBlocked.add(track);}
 }
 function apply(){
  const track=mode==='film'&&!interlude?journey:ambient;
  if(!wants||document.hidden||friendSpeaking||(mode==='film'&&!running)){
   stopWeb(friendSpeaking?.30:.055);tracks.forEach(pauseNative);return;
  }
  const asset=web.get(track);
  if(useWeb&&!contextFailed&&ctx?.state!=='closed'&&asset?.state!=='failed'){
   tracks.forEach(pauseNative);
   if(ctx?.state==='running'&&asset?.buffer)startWeb(track,asset.buffer);
   else stopWeb();
   return;
  }
  stopWeb();
  const nativeTrack=track===journey&&nativeFailed.has(journey)?ambient:track;
  tracks.filter(a=>a!==nativeTrack).forEach(pauseNative);
  playNative(nativeTrack);
 }
 function paint(){
  toggle.setAttribute('aria-pressed',String(wants));
  toggle.textContent=wants?'Music on':'Music off';
 }
 function recomputeVoice(){
  if(!friend)return;
  const next=[...friend.querySelectorAll('audio,video')].some(el=>!el.paused&&!el.ended);
  if(next===friendSpeaking)return;
  friendSpeaking=next;apply();
 }
 document.addEventListener('visibilitychange',apply);
 window.addEventListener('pagehide',()=>{stopWeb();tracks.forEach(pauseNative);});
 document.addEventListener('click',event=>{
  if(!event.isTrusted||event.target===toggle)return;
  nativeBlocked.clear();if(wants)unlock();apply();
 });
 toggle.addEventListener('click',()=>{wants=!wants;nativeBlocked.clear();if(wants)unlock();paint();apply();});
 for(const track of tracks){
  track.addEventListener('error',()=>{nativeFailed.add(track);apply();});
  track.addEventListener('loadedmetadata',apply);
 }
 if(friend){
  for(const kind of ['play','pause','ended','error'])friend.addEventListener(kind,recomputeVoice,true);
  new MutationObserver(recomputeVoice).observe(friend,{childList:true,subtree:true});
 }
 window.BIRTHDAY_SCORE=Object.freeze({
  enter(){
   mode='film';running=false;interlude=false;target=0;journeyEnded=false;nativeBlocked.clear();
   try{journey.currentTime=0;}catch{}
   if(wants)unlock();apply();
  },
  sync(t,playing,onDetour=false){if(mode!=='film')return;target=t;running=playing;interlude=onDetour;apply();},
  leave(reading=false){mode=reading?'letters':'ambient';running=false;apply();}
 });
 paint();apply();
})();
