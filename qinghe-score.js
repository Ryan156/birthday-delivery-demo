'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const ambient=$('qinghe-score'), journey=$('journey-score'), toggle=$('score-toggle'), friend=$('shot-media');
 if(!ambient||!journey||!toggle)return;

 let wants=true, friendSpeaking=false, mode='ambient', running=false, target=0;
 let finale=false, carryFinale=false, honkDuck=1, duckTimer=0;
 const loopStart=Number(journey.dataset.loopStart),loopEnd=Number(journey.dataset.loopEnd);
 const loopSpan=loopEnd-loopStart;
 const tailAt=t=>t>=loopEnd?loopStart+(t-loopStart)%loopSpan:t;
 const activeJourney=()=>mode==='film'||(mode==='letters'&&carryFinale);
 const Context=window.AudioContext||window.webkitAudioContext;
 // The hosted preview returns whole files rather than byte ranges. Decode
 // those files like the honks, but keep native audio for local file previews.
 const useWeb=/^https?:$/.test(location.protocol)&&Context&&typeof fetch==='function';
 const tracks=[ambient,journey];
 const web=new Map(), nativeFailed=new Set(), nativePending=new Set(), nativeBlocked=new Set();
 let ctx=null, contextFailed=false, voice=null, ambientOffset=0, journeyOffset=0, journeyEnded=false;
 const levels=Object.freeze({home:.56,film:.78,wishes:.39});
 const filmGain=t=>levels.film-(levels.film-levels.wishes)*Math.min(1,Math.max(0,(t-253)/27));
 const volumeFor=track=>honkDuck*(mode==='letters'?levels.wishes:track===journey?filmGain(target):levels.home);
 ambient.volume=levels.home;journey.volume=levels.film;
 function duckForHonk(seconds){
  clearTimeout(duckTimer);honkDuck=.48;apply();
  duckTimer=setTimeout(()=>{honkDuck=1;apply();},1000*Math.max(.18,seconds+.08));
 }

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
  const position=v.offset+Math.max(0,ctx.currentTime-v.started);
  if(v.track===ambient)ambientOffset=position%v.duration;
  else journeyOffset=tailAt(position);
  const when=ctx.currentTime;
  try{
   v.gain.gain.cancelScheduledValues(when);
   v.gain.gain.setTargetAtTime(.001,when,fade*.26);
   v.src.stop(when+fade);
  }catch{try{v.src.stop();}catch{}}
 }
 function startWeb(track,b){
  const loop=track===ambient;
  // On a late decode or after unmuting, rejoin the current scene. While
  // playing, never seek merely because a render frame was delayed.
  const position=mode==='film'&&!finale&&Math.abs(journeyOffset-target)>.35?target:
    (finale||carryFinale)&&journeyOffset<243?target:journeyOffset;
  const desired=loop?ambientOffset:Math.min(position,Math.max(0,b.duration-.02));
  // The story can render slower than real time on a busy phone. Do not
  // restart audible music on render drift; real stops and cue changes do re-sync.
  if(voice?.track===track){
   const v=volumeFor(track);
   if(Math.abs(v-voice.level)>.012){
    voice.level=v;voice.gain.gain.setTargetAtTime(v,ctx.currentTime,honkDuck<1?.015:.16);
   }
   return;
  }
  if(!loop&&journeyEnded)return;
  stopWeb(.34);
  try{
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=b;src.loop=loop||b.duration>=loopEnd;
   if(!loop&&src.loop){src.loopStart=loopStart;src.loopEnd=loopEnd;}
   src.connect(gain);gain.connect(ctx.destination);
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
  try{
   if(track===journey&&activeJourney()&&track.readyState>=1&&
      ((mode==='film'&&!finale&&Math.abs(track.currentTime-target)>.35)||((finale||carryFinale)&&track.currentTime<243))){
    track.currentTime=target;
   }
   const p=track.play();
   if(p&&typeof p.then==='function'){
    nativePending.add(track);
    p.catch(err=>{
     if(err?.name==='AbortError')return;
     if(err?.name==='NotSupportedError')nativeFailed.add(track);
     else nativeBlocked.add(track);
    }).finally(()=>{nativePending.delete(track);apply();});
   }
  }catch{nativeBlocked.add(track);}
 }
 function apply(){
  const track=activeJourney()?journey:ambient;
  if(!wants||document.hidden||friendSpeaking||(mode==='film'&&!running&&!finale)){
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
 // Native file playback has no loopStart property. The file contains a
 // five-second overlap of the identical tail, so a late timeupdate still
 // wraps to the same point in the Qinghe phrase, not back to the opening.
 journey.addEventListener('timeupdate',()=>{
  if(!journey.paused&&journey.currentTime>=loopEnd+.18&&journey.duration>=loopEnd+1){
   try{journey.currentTime=tailAt(journey.currentTime);}catch{}
  }
 });
 for(const track of tracks){
  track.addEventListener('error',()=>{nativeFailed.add(track);apply();});
  track.addEventListener('loadedmetadata',apply);
 }
 if(friend){
  for(const kind of ['play','pause','ended','error'])friend.addEventListener(kind,recomputeVoice,true);
  new MutationObserver(recomputeVoice).observe(friend,{childList:true,subtree:true});
 }
 window.BIRTHDAY_SCORE=Object.freeze({
  duckForHonk,
  enter(){
   stopWeb(.22);mode='film';running=false;target=0;finale=false;carryFinale=false;journeyOffset=0;journeyEnded=false;nativeBlocked.clear();
   try{journey.currentTime=0;}catch{}
   if(wants)unlock();apply();
  },
  // Explicit timeline jumps re-cue music once; ordinary playback still never seeks.
  seek(t){
   if(mode!=='film')return;
   stopWeb(.065);pauseNative(journey);target=t;
   journeyOffset=tailAt(t);journeyEnded=false;
   if(journey.readyState>=1){try{journey.currentTime=journeyOffset;}catch{}}
  },
  sync(t,playing,finished=false){if(mode!=='film')return;target=t;running=playing;finale=finished;apply();},
  leave(reading=false){
   // The reveal and wishes keep the same playing source and position. A
   // shortcut from an earlier scene still opens on the separate Qinghe bed.
   carryFinale=reading&&(carryFinale||finale||mode==='film'&&target>=245);
   mode=reading?'letters':'ambient';running=false;apply();
  }
 });
 paint();apply();
})();
