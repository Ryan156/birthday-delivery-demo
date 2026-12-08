'use strict';
(() => {
 const goose=document.getElementById('goose');
 const samples=window.GOOSE_HONK_SAMPLES||[];
 if(!samples.length)return;
 const prefix='data:audio/wav;base64,';
 const players=samples.map(data=>{
  const clip=new Audio(prefix+data);
  clip.preload='auto';clip.volume=1;
  return clip;
 });
 // Add a short lead-in to an existing in-game honk. The media still starts
 // inside the tap gesture, so the audible cue can be delayed even on iOS.
 const secretPlayer=(()=>{
  const data=samples[3]||samples[0], raw=atob(data);
  if(raw.length<44||raw.slice(0,4)!=='RIFF'||raw.slice(36,40)!=='data')return new Audio(prefix+data);
  const pcm=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const rate=new DataView(pcm.buffer).getUint32(28,true);
  const pad=Math.round(rate*.235/2)*2, bytes=new Uint8Array(pcm.length+pad);
  bytes.set(pcm.subarray(0,44));bytes.set(pcm.subarray(44),44+pad);
  const sizes=new DataView(bytes.buffer);
  sizes.setUint32(4,bytes.length-8,true);sizes.setUint32(40,bytes.length-44,true);
  // Lower only this sample's pitch; don't change the soundtrack or other honks.
  const sampleRate=Math.round(sizes.getUint32(24,true)*.86);
  sizes.setUint32(24,sampleRate,true);sizes.setUint32(28,sampleRate*sizes.getUint16(32,true),true);
  return new Audio(prefix+btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')));
 })();
 secretPlayer.preload='auto';secretPlayer.volume=1;
 let bag=[],previous=-1,active=null,taps=0,lookTimer=null;
 function clearLook(){
  if(lookTimer!==null)clearTimeout(lookTimer);
  lookTimer=null;
  goose?.classList.remove('secret-honk');
  secretPlayer.pause();
 }
 goose?.addEventListener('click',()=>{
  if(++taps===5){
   taps=0;
   clearLook();
   if(active){active.pause();active=null;}
   goose.classList.add('secret-honk');
   lookTimer=setTimeout(clearLook,980);
   try{secretPlayer.currentTime=0;secretPlayer.play()?.catch(()=>{});}catch{}
   return;
  }
  if(!bag.length){
   bag=players.map((_,i)=>i);
   for(let i=bag.length-1;i>0;i--){
    const k=Math.floor(Math.random()*(i+1));
    [bag[i],bag[k]]=[bag[k],bag[i]];
   }
   if(bag.length>1&&bag[0]===previous)[bag[0],bag[1]]=[bag[1],bag[0]];
  }
  previous=bag.shift();
  try{
   if(active)active.pause();
   const clip=active=players[previous];clip.currentTime=0;
   clip.play()?.catch(()=>{});
  }catch{}
 });
 // Decode the local samples independently of music. Start the audio context
 // on the story's opening gesture so later animation frames can play a cue.
 const Context=window.AudioContext||window.webkitAudioContext;
 const decoded=[];
 let context=null,storySound=null;
 function prepare(){
  taps=0;clearLook();
  if(active){active.pause();active=null;}
  if(!Context)return;
  try{
   if(!context){
    context=new Context();
    samples.forEach((data,i)=>{
     const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
     context.decodeAudioData(bytes.buffer,b=>{decoded[i]=b;},()=>{});
    });
   }
   if(context.state!=='running')context.resume()?.catch(()=>{});
  }catch{}
 }
 function stop(){
  if(storySound){try{storySound.stop();}catch{}storySound=null;}
 }
 function play(i){
  if(document.hidden||context?.state!=='running'||!decoded[i])return;
  stop();
  try{
   const sound=context.createBufferSource(),gain=context.createGain();
   sound.buffer=decoded[i];gain.gain.value=1;
   sound.connect(gain);gain.connect(context.destination);
   sound.onended=()=>{if(storySound===sound)storySound=null;sound.disconnect();gain.disconnect();};
   window.BIRTHDAY_SCORE?.duckForHonk(sound.buffer.duration);
   sound.start(context.currentTime+.035);storySound=sound;
  }catch{}
 }
  // A correct guess is already a trusted tap. Play the recorded cue directly,
  // including when Read wishes bypasses the story's Web Audio preparation.
  function playOnTap(i) {
    const clip = players[i]
    if (document.hidden || !clip) return
    stop()
    try {
      if (active) active.pause()
      active = clip
      clip.currentTime = 0
      const playback = clip.play()
      playback?.catch(() => {})
      const duration = Number.isFinite(clip.duration) ? clip.duration : .55
      window.BIRTHDAY_SCORE?.duckForHonk?.(duration)
    } catch {}
  }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){taps=0;clearLook();if(active){active.pause();active=null;}stop();}
 });
 window.GOOSE_HONKS=Object.freeze({ prepare, play, playOnTap, stop });
})();
