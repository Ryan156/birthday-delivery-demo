'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const section=$('opening-film'), screen=$('cut-screen'), pause=$('cut-play'), open=$('cut-open');
 const label=$('cut-chapter'), caption=$('cut-caption'), chapterMark=$('cut-act-cn'), chapterSub=$('cut-act-en');
 const head=$('cut-head-rig'), wing=$('cut-wing-rig');
 const bill=$('cut-bill-open'), jaw=$('cut-bill-jaw'), mouth=$('cut-bill-shadow');
 let billFrame=-1;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const HANGZHOU_AT=153, HANGZHOU_SPAN=10, WEIYANG_SPAN=18, QINGZHOU_SPAN=16;
 const WEIYANG_AT=HANGZHOU_AT+HANGZHOU_SPAN, QINGZHOU_AT=WEIYANG_AT+WEIYANG_SPAN;
 const DETOUR_SPAN=HANGZHOU_SPAN+WEIYANG_SPAN+QINGZHOU_SPAN;
 const afterDetour=t=>t+DETOUR_SPAN;
 const DURATION=afterDetour(190);
 // These edit points map the existing storyboard to viewing seconds. Only
 // dialogue windows stretch; the chase, honks and tap gates keep their cues.
 const readingWindows=[
  {at:31, knots:[[0,0],[0.85,0.85],[3.55,4.7],[5.96,8.2],[9,12.25]]}, // velvet
  {at:76, knots:[[0,0],[0.3,0.3],[1.95,4],[3.65,7.7],[5.25,11.4],[7,15.1]]}, // luck
  {at:106, knots:[[0,0],[1.55,1.55],[4.45,5.85],[8.1,11.05],[12,15.55]]}, // gvg
  {at:118, knots:[[0,0],[0.4,0.4],[2.06,4.1],[3.7,8.1],[4.95,11.4],[9.65,16.1],[12,20.45]]}, // divorce
  {at:130, knots:[[0,0],[0.95,0.95],[3.6,5.45],[6.35,9.6],[9.62,14.85],[12,18.75]]}, // pearls
  {at:142, knots:[[0,0],[0.45,0.45],[3.2,5.95],[5.5,9.7],[6.85,11.05],[8.4,16.25],[11,21.8]]}, // anniversary
  {at:153, knots:[[0,0],[0.3,0.3],[2.4,3.95],[4.8,7.7],[7.35,11.6],[10,15.1]]}, // lake
 ];
 const readingClock=[[0,0]];
 let added=0;
 for(const {at,knots} of readingWindows){
  for(const [authored,viewed] of knots){
   if(at+authored>readingClock[readingClock.length-1][0])readingClock.push([at+authored,at+added+viewed]);
  }
  const [authored,viewed]=knots[knots.length-1];
  added+=viewed-authored;
 }
 const PLAY_LENGTH=DURATION+added, wholeLength=Math.ceil(PLAY_LENGTH-1e-6), progressBar=$("cut-progress");
 progressBar.max=wholeLength;
 const timeReadout=$('cut-time');
 let seekPointer=null,scrub=null;
 readingClock.push([DURATION,PLAY_LENGTH]);
 function mapTime(seconds,from){
  const to=1-from;
  for(let i=1;i<readingClock.length;i++){
   const a=readingClock[i-1],z=readingClock[i];
   if(seconds<=z[from])return a[to]+(z[to]-a[to])*((seconds-a[from])/(z[from]-a[from]));
  }
  return readingClock[readingClock.length-1][to];
 }
 const viewTime=t=>mapTime(t,0), storyTime=t=>mapTime(t,1);
 // A single regional mix follows the reading clock and carries Qinghe into the wishes.
 function syncScore(t,playing){
  window.BIRTHDAY_SCORE?.sync(viewTime(t),playing,t>=DURATION);
 }
 const regionalReels={"grove":"grove","path":"path","ferry":"ferry","river":"water","live":"water","city":"kaifeng","palace":"palace","hexi":"hexi","qinchuan":"qinchuan","hidden":"hidden-mist","hangzhou":"hangzhou","weiyang":"weiyang","qingzhou":"qingzhou","homeward":"homeward","wish":"love-tree"};
 const warmed = new Set();
 function warmReel(location){
  const asset=regionalReels[location];
  if(reduce.matches||!asset||warmed.has(asset))return;
  const img=new Image();
  warmed.add(asset);img.onerror=()=>warmed.delete(asset);
  img.src='regions/motion/'+asset+'.webp'+(location==='hangzhou'?'?v=2':'');
 }
 const market=$('cut-market'), vendor=$('cut-vendor');
 const lookout=$('cut-lookout'), bubbleStage=$('cut-bubble-stage');
 const toadStage=$('cut-toad-scene'), taichiStage=$('cut-taichi-scene');
 const TAI_CHI_AT=149.28;
 const velvetStage=$('cut-velvet');
 const lakeChat=$('cut-lake-chat'), lakeLines=[...lakeChat.querySelectorAll('.cut-lake-words')];
 const palm=$('cut-palm'), palmActor=$('cut-palm-actor');
 const palmBeats=[
  [0,82,67,.83,0,1],[1.47,82,67,.86,-5,.77],
  [1.87,80,44,.80,-17,1.09],[2.18,79,49,.75,6,.87],
  [2.55,77,32,.70,-18,1.13],[2.87,76,36,.68,-5,.86],
  [3.30,74,16,.63,-16,1.10],[4.30,73,18,.66,-8,1],
  [5.17,70.6,21,.74,-175,1],[6.85,69.5,24,.72,-174,1],
  [7.63,69,23,.75,-170,1],[8.18,69,24,.74,-166,1],
  [8.48,69,29,.76,-167,1.12],[8.72,69,46,.83,-171,1.14],
  [8.92,69,75,.83,-179,1.10],[9.16,69,91,.60,-176,.82],
  [10.03,69,91,.60,-176,.82],[10.56,70,75,.74,6,.86],
  [11.5,70.7,77,.72,1,1],[16,71.8,77,.72,-3,1]
 ];
 function updatePalm(active,d,motion){
  palm.hidden=!active;
  if(!active)return;
  // Threefold Skywalk, the upside-down aerial cast, then a mistimed water landing.
  const t=motion?d:d<8.9?5.8:11.6;
  let [x,y,scale,r,squash]=glide(palmBeats,t);
  if(motion&&t>=10.55)y+=Math.sin((t-10.55)*3.6)*.94;
  const phase=t<1.52?'ready':t>=7.74?'wet':'air';
  if(palmActor.dataset.phase!==phase)palmActor.dataset.phase=phase;
  const crown=ease(clamp((t-3.9)/.9))*(1-ease(clamp((t-7.32)/.71)));
  const splash=motion?pulse(t,8.95,.07,.63):0;
  const ripple=motion?ease(clamp((t-8.9)/.2))*(1-clamp((t-9.05)/1.8)):0;
  const plop=ease(clamp((t-8.89)/.14))*(1-ease(clamp((t-9.55)/.88)));
  const visible=1-ease(clamp((t-8.94)/.20))+ease(clamp((t-10.10)/.35));
  for(const [key,val] of Object.entries({
   '--palm-x':x+'%','--palm-y':y+'%','--palm-s':scale,'--palm-r':r+'deg','--palm-q':squash,
   '--palm-actor-in':visible,'--palm-wet':t>=10.1?.34:0,'--palm-shine':crown,
   '--palm-reveal':.91+.10*ease(clamp((t-4.05)/2.6)),
   '--palm-splash':splash,'--palm-ripple':ripple,'--palm-plop':plop,
   '--palm-plop-y':-10*clamp((t-8.9)/1.5)+'px',
   '--palm-skiff-y':(motion?Math.sin(t*2.1)*1.6:0)+'px'
  }))palm.style.setProperty(key,val);
 }
 const lightness=$('cut-lightness');
 const lightBirds=['a','b'].map(id=>({
  actor:$('cut-lightness-'+id), tail:$('cut-lightness-tail-'+id), step:$('cut-lightness-step-'+id)
 }));
 // [seconds, x, y, apparent distance/scale, bank, vertical squash, opacity]
 // The lead bird finds each foothold. Its friend takes the same shortcut with
 // considerably less dignity. Independent clocks are staggered by 2.45 s.
 const skySteps=[
  [0,60,65,.54,-8,1,1],[1.10,60,65,.56,-12,.76,1],
  [1.43,61,52,.65,-23,1.14,1],[1.86,57,55,.70,12,.88,1],
  [2.15,56,40,.81,-16,1.12,1],[2.57,53,45,.84,15,.87,1],
  [2.96,49,31,.99,-19,1.08,1],[3.72,36,39,1.20,-19,1,1],
  [4.80,30,52,1.68,-7,.96,1],[5.68,43,39,1.45,21,1,1],
  [6.65,61,29,1.02,25,1,1],[8.0,74,23,.65,17,1,1],
  [9.85,78,18,.38,11,1,1],[11.8,81,15,.20,4,1,.9],
  [13.4,83,13,.09,0,1,.65],[14.6,84,12,.035,0,1,0]
 ];
 const skyKick=[1.12,1.87,2.59];
 function flightPose(t,follower){
  const a=glide(skySteps,t);
  if(!follower)return a;
  const wobble=clamp((t-2.9)/1.45)*(1-clamp((t-5.3)/2.5));
  // Offset the second arc so the gust and the performers still read apart.
  a[0]+=8+3*Math.sin(t*1.7)*wobble;
  a[1]+=4+4*Math.sin((t-3)*2.2)*wobble;
  a[2]*=.94;
  a[3]+=wobble*27*Math.sin((t-3)*4.1);
  return a;
 }
 function updateLightness(active,d,motion){
  lightness.hidden=!active;
  if(!active)return;
  for(let i=0;i<lightBirds.length;i++){
   const {actor,tail,step}=lightBirds[i];
   const t=motion?d-i*2.45:4.8-i*2.45;
   const [x,y,scale,bank,squash,alpha]=flightPose(t,i);
   const phase=t<1.16?'ready':'air';
   if(actor.dataset.phase!==phase)actor.dataset.phase=phase;
   actor.style.setProperty('--lx',x+'%');
   actor.style.setProperty('--ly',y+'%');
   actor.style.setProperty('--ls',scale);
   actor.style.setProperty('--lb',bank+'deg');
   actor.style.setProperty('--lq',squash);
   actor.style.setProperty('--la',alpha);
   let trail='';
   if(motion&&t>=1.22&&t<14.6){
    for(let k=0;k<=6;k++){
     const a=flightPose(Math.max(1.15,t-.91*(1-k/6)),i);
     trail+=(k?'L':'M')+a[0].toFixed(2)+' '+(a[1]+1.65*a[2]).toFixed(2)+' ';
    }
   }
   tail.setAttribute('d',trail);
   tail.setAttribute('opacity',(alpha*(.25+.36*clamp(scale))).toFixed(2));
   const kick=motion?skyKick.find(s=>t>=s&&t<s+.66):undefined;
   if(kick===undefined){step.setAttribute('opacity','0');continue;}
   const f=(t-kick)/.66, a=flightPose(kick,i);
   step.setAttribute('cx',a[0]);step.setAttribute('cy',a[1]+a[2]*3.5);
   step.setAttribute('rx',1+f*5.1);step.setAttribute('ry',.45+f*1.1);
   step.setAttribute('opacity',.78*(1-f));
  }
 }
 const velvetTalk=[1,2,3,4].map(i=>[$('cut-bird-chat-channel-'+i),$('cut-bird-chat-line-'+i)]);
 const birdChat={
  velvet:{channel:'World \u00b7 Velvet Shade',lines:['LF partner. My place after reset?','Is your partner offline?','Which one? \u2661'],
   description:'Two Velvet Shade birds chat as the goose walks past.',at:[.85,3.55,5.96],enter:.55},
  gvg:{channel:'World \u00b7 GvG',lines:['Our GvG tower fell in two seconds.','Same bird cleared Sword Trial before the boss spawned.',
   'World chat still said "skill issue."'],
   description:'Two birds argue about impossible GvG and Sword Trial times as the goose walks past.',at:[1.55,4.45,8.1],enter:1.25},
  pearls:{channel:'World \u00b7 Pearl offers',lines:['LF whale. 6,000 Pearls to hear your rants.',
   'Does a Mirage Boat get me a discount?',
   '10,000 Pearls: breathe in your ear. 12,000: a date.',
   'Do you take Echo Jade?'],
   description:'Two blue birds haggle over a Pearl price list while the goose walks past.',
   at:[.95,3.6,6.35,9.62],enter:.66},
  divorce:{channel:'World \u00b7 Guild drama',
   lines:['I hit Sever Partnership.',"Then why's the whole guild in voice?",'My ex is screensharing.','Now there\'s a receipts channel.'],
   description:'Two blue birds discuss a partnership breakup spilling into guild voice chat. The goose walks past.',
   at:[.40,2.06,3.70,9.65],enter:.24},
  anniversary:{channel:'World \u00b7 Anniversary',
   lines:["Devs, ten more Lingering Melody? I'm pulling for Veil of Lotus.",
    'We got 69 anniversary pulls.',
    "Only 42 are Lingering! The other 27 can't pull Lotus.",
    "While you're in the mailbox... one Harmonic Core for my Wraithflame?"],
   description:'Two blue birds petition for more anniversary pulls and a Harmonic Core as the goose walks past.',
   at:[.45,3.2,6.85,8.4],enter:.25},
  luck:{channel:'World \u00b7 Celestial Echo',
   lines:['Harmonic Core. Second ten-pull.',
    '150 pulls. One core. Congrats.',
    'My alt got Veil of Lotus in 28.',
    'Congrats. Muting both accounts.'],
   description:'One blue bird shows off an early core and a banner outfit. The other goes from a strained congratulations to muting both accounts.',
   at:[.3,1.95,3.65,5.25],enter:.14}
 };
 const catchButton=$('cut-catch'), catchLabel=$('cut-catch-label'), catchStatus=$('cut-catch-status'), qteMeter=$('cut-qte-meter');
 // The story clock waits at a reachable point on each envelope path.
 const stops=[
  [13.7,'Bamboo Grove','Time to wake up.','wake'],
  [88,'Kaifeng','It slips over the rooftops.','roof',6,'Too slow. The letter clears the roof.'],
  [113.4,'Hexi','Caught for a heartbeat. The wind has it again!','storm',5,'A gust sends the letter over the dunes.'],
  [123.8,'Qinchuan','Got it!','proud',5.5,'Just past its beak!'],
  [147.5,'Hutuo River','The current carries it downstream.','river',5.5,'The current sweeps it out of reach.'],
  [afterDetour(173.4),'Qinghe Love Tree','This time, the letter stays.','tree',6,'A low branch catches the letter.']
 ].map(([at,place,line,kind,seconds=0,miss=''])=>({at,place,line,kind,seconds,miss,final:kind==='tree'}));
 let stopIndex=0,waiting=null,released=null;
 let qteFrame=0,qteLast=null,qteSpent=0,qteTotal=0;
 const hexiCatch=stops.find(stop=>stop.kind==='storm');
 // Stage this on the story clock so it holds at Pause and rewinds on replay.
 const marketImpact=90.53;
 const vendorPoses=[
  [0,0,0,0],[.10,1,-2,12],[.28,3,-4,35],[.59,7,1,85],
  [.83,7.7,2,97],[1.18,7.7,2,97],[1.47,7.4,-4,47],[1.78,7,0,-8],
  [2.02,7,0,0],[3.47,7,0,0]
 ];
 function updateMarket(b,t,motion){
  const active=b.id==='city'&&t>=85.25;
  market.hidden=!active;
  if(!active)return 0;
  const d=t-marketImpact;
  const at=motion?d:d<0?0:d<.31?.10:d<1.43?.83:2.02;
  const [vX,vY,vR]=sample(vendorPoses,at);
  const shake=motion&&d>1.83?Math.sin((d-1.83)*35)*pulse(d,2.06,.24,.74)*4:0;
  const offer=motion&&d<0?Math.sin(t*3.5)*2.8*ease(clamp(-d/.45)):0;
  const mood=d>=1.57?'angry':'neutral';
  if(vendor.dataset.mood!==mood)vendor.dataset.mood=mood;
  const description=d<0?'A vendor tends a tray of steamed buns.':d<1.57?'The goose bumps the vendor, who tumbles as the buns scatter.':'The vendor jumps up furious. The goose keeps chasing the letter.';
  if(vendor.dataset.description!==description){vendor.dataset.description=description;vendor.setAttribute('aria-label',description);}
  const bump=motion?pulse(d,.23,.23,.68):0;
  const roll=d>0?(motion?ease(clamp(d/1.6)):1):0;
  const hop=motion&&d>0?Math.sin(ease(clamp(d/.92))*Math.PI):0;
  const slide=[
   ['--market-alpha',motion?ease(clamp((t-85.25)/.60)):1],
   ['--vendor-x',(67.9+vX)+'%'],['--vendor-y',(79.5+vY)+'%'],['--vendor-r',(vR+shake+offer)+'deg'],
   ['--vendor-face',mood==='angry'?-1:1],['--stall-r',(8*bump+5*roll)+'deg'],
   ['--bun-roll',roll],['--bun-hop',hop],['--market-thump',motion?pulse(d,.10,.10,.38):0]
  ];
  for(const [key,value] of slide)market.style.setProperty(key,value);
  return motion?pulse(d,.1,.1,.46):0;
 }
 // The two sound cues fall exactly where their painted lettering begins.
 const proudAt=123.8, proudHonk=125.80;
 const honks=[{at:69.29,attack:.17,decay:.64,sample:1},{at:69.77,attack:.15,decay:.52,sample:3},{at:proudHonk,attack:.13,decay:.56,sample:2}];
 let honkIndex=0;
 // Official backgrounds and reaction poses are played from one pausable timeline.
 const beats=[["establish",0,"卷一 · 清河","I · A morning in Qinghe",[""],"grove","rest",0,[1.04,1.12],[[0,27,75,-17,0.62,0.65],[7,28,75,-17,0.62,0.65]],[0,0.9,0.8]],["sleep",7,"竹林旧居","Bamboo Grove",["Not even the wind gets up this early."],"grove","rest",1,[1.18,1.27],[[0,32,74,-20,0.94,0.64],[7,32,74,-20,0.94,0.64]],[0,0.8,0.5]],["wake",14,"竹林旧居","Bamboo Grove",["…Except the goose.","Water. Then back to bed."],"grove","alert",1,[1.23,1.16],[[0,31,73,-19,0.94,0.64],[1.25,31,72,3,0.92,1.04],[2.5,31,70,-11,0.98,1.08],[4.2,36,72,3,0.9,1],[8,42,72,0,0.9,1]],[0.65,0.35,0.9]],["walk",22,"清河小径","The path downhill",["Not that way.","The other way."],"path","alert",1,[1.14,1.27],[[0,19,71,-2,0.7,1],[2.5,39,71,4,0.77,1],[4.7,39,71,-7,0.78,1],[6.1,34,71,-3,0.75,1],[9,63,73,3,0.8,1]],[0.8,1,0.4]],["path",31,"奔水而行","The waterwheels",[""],"ferry","alert",1,[1.1,1.21],[[0,17,74,2,0.56,1],[4,41,74,-4,0.65,1],[9,70,72,1,0.73,1]],[0.8,0.6,0.5]],["sip",40,"卷二 · 水边","II · At the water",["Just one sip.","Maybe two."],"live","squint",1,[1.14,1.25],[[0,32,70,0,1.07,1],[1.65,34,73,25,1.07,0.88],[3.3,34,74,28,1.07,0.85],[4.7,33,72,3,1.06,1],[6.1,34,74,27,1.07,0.87],[8,34,73,25,1.04,0.9],[10,31,71,-6,1,1]],[0.4,0.7,0.7]],["leaf",50,"芦苇间","Among the reeds",["A leaf.","The goose goes back for another sip."],"river","squint",0,[1.63,1.8],[[0,31,73,0,0.9,1],[7,31,73,0,0.9,1]],[0.75,1,0.7]],["drift",57,"随流而来","Something in the current",["Wait. That’s not a leaf."],"river","startled",1,[1.15,1.26],[[0,28,74,-4,0.98,1],[2.75,26,72,-16,1.04,1.1],[4.2,28,74,6,0.99,1],[9,34,75,10,1,1]],[0.85,1,0.3]],["miss",66,"水花初起","The first attempt",["Almost.","Honk."],"live","startled",1,[1.3,1.24],[[0,35,74,6,0.99,1],[2,51,74,27,1,0.9],[3.3,48,77,13,1.03,1],[4.9,37,70,-14,1.03,1.07],[7.5,38,73,0,0.97,1],[10,44,73,2,0.95,1]],[0.7,0.25,0.6]]].map(([id,start,cn,label,lines,location,eye,bird,camera,pose,light])=>({id,start,cn,label,lines,location,eye,bird,camera,pose,light}));
 const route = [["launch",76,"清河 · 河畔","Qinghe · Riverside",["The wind has other plans."],"path","alert",1,[1.17,1.3],[[0,20,75,-5,0.74,1],[2,38,76,7,0.77,1],[4,65,73,9,0.83,1],[7,92,73,8,0.84,1]],[0.44,0.84,0.56],[[0,94,59,-18,0.62,1],[1.2,76,49,-26,0.62,1],[3.5,86,34,20,0.56,1],[7,109,36,7,0.52,1]],"A gust takes the letter"],["city",83,"开封","Kaifeng",[""],"city","alert",1,[1.06,1.15],[[0,12,80,-3,0.63,1],[3.2,35,78,4,0.66,1],[5.8,48,79,-3,0.7,1],[8.1,62,78,2,0.71,1],[11,86,78,5,0.75,1]],[0.61,0.73,0.53],[[0,-8,36,7,0.52,1],[2.9,35,43,19,0.59,1],[5.3,54,48,-16,0.63,1],[8.1,80,39,-22,0.57,1],[11,108,32,10,0.5,1]],"Through the city rooftops"],["palace",94,"开封皇宫","Kaifeng Imperial Palace",["Of course it went over the gate."],"palace","squint",1,[1.09,1.17],[[0,18,80,0,0.59,1],[3.3,37,77,6,0.65,1],[5.55,46,77,-8,0.71,1],[7.65,57,75,-4,0.72,1],[12,91,72,5,0.75,1]],[0.57,0.73,0.75],[[0,-8,32,10,0.5,1],[3,38,40,-17,0.51,1],[6.7,55,37,14,0.5,1],[9.4,73,27,-32,0.48,1],[12,109,35,8,0.51,1]],"Over the palace walls"],["desert",106,"河西","Hexi",[""],"hexi","alert",1,[1.07,1.16],[[0,12,81,-3,0.57,1],[3.3,40,80,8,0.63,1],[6.25,48,77,-2,0.68,1],[8.1,65,75,6,0.68,1],[12,91,74,10,0.73,1]],[0.86,1,0.76],[[0,-8,35,8,0.51,1],[2.4,32,33,-28,0.57,1],[4.65,54,46,34,0.67,1],[7.7,72,43,10,0.62,1],[12,109,47,-10,0.54,1]],"Caught in the desert wind"],["plains",118,"河西 · 秦川","Qinchuan",["So close."],"qinchuan","squint",1,[1.08,1.16],[[0,14,78,8,0.66,1],[3.4,36,77,4,0.74,1],[6.3,52,75,21,0.85,0.87],[7.2,53,74,-9,0.83,1.04],[9,63,76,4,0.78,1],[12,90,73,9,0.77,1]],[0.76,0.84,0.46],[[0,-8,47,-10,0.54,1],[3.3,53,46,-6,0.62,1],[6.1,63,61,19,0.68,1],[7.2,68,57,-10,0.63,1],[9.8,85,35,-33,0.55,1],[12,109,31,11,0.47,1]],"Low over the grasslands"],["mountain",130,"不见山","Hidden Mountain",[""],"hidden","alert",1,[1.13,1.23],[[0,14,78,-3,0.58,1],[4,42,75,4,0.65,1],[7,54,71,-9,0.71,1],[9,66,72,5,0.74,1],[12,90,70,9,0.77,1]],[0.39,0.59,0.81],[[0,-8,31,11,0.47,1],[3.1,37,40,24,0.57,1],[6.7,63,34,-25,0.56,1],[9.5,81,38,14,0.55,1],[12,109,55,-19,0.53,1]],"Into the mist"],["hutuo",142,"不见山 · 滹沱","Hutuo River",[""],"hutuo","squint",1,[1.09,1.19],[[0,15,80,3,0.67,1],[3,37,78,5,0.71,1],[5.8,49,76,-7,0.76,1],[7.8,61,77,15,0.76,0.88],[11,93,75,5,0.84,1]],[0.49,0.65,0.6],[[0,-8,55,-19,0.53,1],[3,41,53,13,0.62,1],[5.7,61,62,20,0.66,1],[7.7,76,45,-29,0.61,1],[11,109,39,12,0.52,1]],"The river turns it home"],["hangzhou",HANGZHOU_AT,"\u6c5f\u5357 \u00b7 \u676d\u5dde","Jiangnan: Hangzhou",["Across West Lake. One stroke at a time.","The wind is heading for the city lights."],"hangzhou","alert",1,[1.02,1.08],[[0,12,84,-6,.57,1],[2.2,29,80,-3,.61,1],[4.4,43,76,4,.65,1],[7,63,78,-7,.70,1],[10,90,75,6,.75,1]],[.18,.54,.68],[[0,-4,49,8,.51,1],[2.5,26,53,-11,.57,1],[4.3,52,47,18,.61,1],[7.2,74,33,-21,.54,1],[10,107,36,8,.53,1]],"South by ferry, north on the wind"],["weiyang",WEIYANG_AT,"江南 · 未央城","Jiangnan: Weiyang City",["All that gold, and the goose only wants the envelope.","No time to stay. The tide is turning."],"weiyang","alert",1,[1.035,1.1],[[0,10,80,-3,.60,1],[4,27,79,2,.64,1],[8,45,79,3,.68,1],[12,66,78,0,.72,1],[15,80,78,2,.74,1],[18,94,77,4,.76,1]],[.40,.65,.55],[[0,-5,39,-8,.51,1],[4.5,31,38,18,.57,1],[7.75,52,48,-29,.63,1],[10.2,60,45,12,.59,1],[14.2,83,27,-18,.55,1],[18,108,30,9,.50,1]],"Follow the lanterns"],["qingzhou",QINGZHOU_AT,"青州 · 海岱","Qingzhou: Coast",["The sea wind nearly takes it out of sight.","Then it turns inland. The goose knows where to go."],"qingzhou","squint",1,[1.02,1.09],[[0,10,83,-4,.58,1],[4.1,32,81,3,.63,1],[8.8,50,77,-4,.68,1],[12.5,69,80,2,.72,1],[16,92,78,5,.75,1]],[.31,.57,.53],[[0,-5,37,12,.52,1],[3.6,30,31,-18,.59,1],[7.2,57,23,34,.53,1],[10.2,72,30,-17,.61,1],[13.1,80,43,10,.62,1],[16,108,39,-14,.52,1]],"The sea wind carries it home"],["homeward",afterDetour(153),"清河","Back in Qinghe",["Wait. I know this way."],"homeward","alert",1,[1.1,1.2],[[0,11,80,4,0.59,1],[4,32,78,4,0.67,1],[7,53,75,7,0.72,1],[10,66,75,5,0.77,1]],[0.4,0.7,0.56],[[0,-8,39,12,0.52,1],[3,36,42,-15,0.56,1],[6,63,40,8,0.6,1],[9,75,35,-13,0.63,1],[10,79,35,-12,0.64,1]],"Back where it began"],["catch",afterDetour(163),"清河 · 祈缘树","Qinghe · Love Tree",["This time, the goose waits."],"wish","squint",1,[1.05,1.16],[[0,34,78,2,0.69,1],[3.7,39,78,-6,0.78,1],[6.1,45,76,-2,0.81,1],[9,45,77,5,0.82,1]],[0.58,0.83,0.66],[[0,79,35,-12,0.64,1],[3.5,69,40,19,0.66,1],[6.2,60,54,-12,0.71,1],[9,56,71,2,0.74,1]],"Under the Love Tree"],["settle",afterDetour(172),"清河 · 祈缘树","Qinghe · Love Tree",[""],"wish","alert",1,[1.16,1.2],[[0,45,77,5,0.82,1],[3,39,77,-9,0.86,1],[6,34,74,-5,0.86,1]],[0.83,0.93,0.63],[[0,56,71,2,0.74,1],[3.8,57,65,-7,0.79,1],[6,59,57,-8,0.88,1]],""],["reveal",afterDetour(178),"清河 · 祈缘树","Qinghe · Love Tree",["“For Mira.”","There’s more than one wish inside."],"wish","rest",1,[1.2,1.25],[[0,34,74,-5,0.86,1],[5,25,72,-4,0.77,1],[12,23,71,0,0.8,1]],[0.87,1,0.55],[[0,59,57,-8,0.88,1],[3,62,45,-2,1.3,1],[8,64,43,1,1.58,1],[12,64,43,0,1.6,1]],""]].map(([id,start,cn,label,lines,location,eye,bird,camera,pose,light,letter,waypoint])=>({id,start,cn,label,lines,location,eye,bird,camera,pose,light,letter,waypoint}));
 beats.push(...route);
 const travelIds=new Set(['launch','city','palace','desert','plains','mountain','hutuo','hangzhou','weiyang','qingzhou','homeward']);
 const place=$('cut-route-stop');
 // Reblock the miss and recovery: load backwards, reach, overshoot, recoil, and reset.
 beats.find(b=>b.id==='miss').pose=[[0,35,74,6,.99,1],[.62,37,74,-4,1,.96],[1.42,33,75,-13,1.03,.87],[2.45,50,74,24,1.04,1.03],[3.24,53,76,29,1.06,.88],[3.62,46,70,-16,1.13,1.1],[4.55,40,67,-19,1.11,1.08],[5.5,39,71,-8,1.01,.95],[7.5,38,73,0,.97,1],[10,44,73,2,.95,1]];
 // The long river hold works in silence; let the card and water do the talking.
 beats.find(b=>b.id==='leaf').lines=[''];
 beats.find(b=>b.id==='miss').lines=[''];
 const cardKeys=[
  [57,94,44,12,.44,0],[58.8,89,48,8,.47,1],[63,73,55,-8,.48,1],[66,66,62,7,.54,1],
  [68.2,64,67,-9,.6,1],[69.6,70,69,16,.62,1],[73,87,69,-11,.55,1],[76,100,62,13,.57,1],
  [77,100,58,8,.57,1]
 ];
 const acts=[{at:0,until:6.2,cn:'风起有信',en:'A letter on the current'},{at:37.4,until:42.3,cn:'临水听风',en:'II · At the water'}];
 let frame=0,running=false,elapsed=0,last=null,callbacks=null,shownSecond=-1,cue='',actCue=-1;
 const mix=(a,b,t)=>a+(b-a)*t, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 const ease=f=>f*f*(3-2*f);
 function sample(keys,t){
  if(t<=keys[0][0])return keys[0].slice(1);
  for(let i=1;i<keys.length;i++){
   if(t<=keys[i][0]){const left=keys[i-1],right=keys[i],f=ease(clamp((t-left[0])/(right[0]-left[0])));return left.slice(1).map((x,k)=>mix(x,right[k+1],f));}
  }return keys[keys.length-1].slice(1);
 }
 // Use continuous slopes between travel marks instead of stopping at every key.
 // A change of direction gets its own zero-velocity point.
 function glide(keys,t) {
  if(t<=keys[0][0])return keys[0].slice(1);
  for(let i=1;i<keys.length;i++){
   const a=keys[i-1],b=keys[i];
   if(t>b[0])continue;
   const p=keys[i-2],q=keys[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt),u2=u*u,u3=u2*u;
   const tangent=(m,n)=>m*n<=0?0:2*m*n/(m+n);
   return a.slice(1).map((v,k)=>{
    const n=k+1, slope=(b[n]-v)/dt;
    const m0=p?tangent((v-p[n])/(a[0]-p[0]),slope):slope;
    const m1=q?tangent(slope,(q[n]-b[n])/(q[0]-b[0])):slope;
    const z=(2*u3-3*u2+1)*v+(u3-2*u2+u)*m0*dt+(-2*u3+3*u2)*b[n]+(u3-u2)*m1*dt;
    return clamp(z,Math.min(v,b[n]),Math.max(v,b[n]));
   });
  }
  return keys[keys.length-1].slice(1);
 }
 function pulse(t,at,attack,decay){return ease(clamp((t-at+attack)/attack))*ease(clamp(1-(t-at)/decay));}
 // Pose the lower bill independently; the upper bill and face stay on-model.
 // Quantizing avoids rewriting the SVG paths on every animation frame.
 function poseBill(amount){
  const frame=Math.round(clamp(amount)*16);
  if(frame===billFrame)return;
  billFrame=frame;
  bill.setAttribute('visibility',frame?'visible':'hidden');
  if(!frame)return;
  const angle=frame*1.04, gap=frame*.73;
  jaw.setAttribute('transform','rotate('+angle.toFixed(2)+' 122 85)');
  mouth.setAttribute('d','M123 86 Q145 99 168 93 Q157 '+(94+gap).toFixed(2)+' '+(168-gap*.30).toFixed(2)+' '+(94+gap).toFixed(2)+' Q142 '+(98+gap*.58).toFixed(2)+' 123 86Z');
 }
 function lap(x){return x-Math.floor(x);}
 function time(t){const s=Math.floor(t);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
 function render(){
  const t=clamp(elapsed,0,DURATION), ready=t>=DURATION, motion=!reduce.matches, audienceTime=viewTime(t);
  let ix=beats.length-1;while(ix>0&&t<beats[ix].start)ix--;
  const b=beats[ix], span=(beats[ix+1]?.start??DURATION)-b.start, d=t-b.start, f=clamp(d/span);
  // At 8 frames/s; waits, pause and replay naturally follow the same clock.
  const westLake=b.id==='hangzhou';
  const coast=b.id==='qingzhou', weiyang=b.id==='weiyang', rowing=westLake||coast;
  updateLightness(weiyang,d,motion);
  updatePalm(coast,d,motion);
  // Jiangnan: freeze only the Deflect sprite. The timeline, boat and second bird
  // keep moving; a late, two-step pose correction sells the dropped packets.
  lakeChat.hidden=!westLake;
  if(westLake){
   const line=d<.30?0:d<2.4?1:d<4.8?2:d<7.35?3:4;
   const lag=d>=1.85&&d<7.12;
   const snap=d>=7.12&&d<8.18;
   const phase=lag?'lag':snap?'catch-up':'idle';
   if(lakeChat.dataset.phase!==phase)lakeChat.dataset.phase=phase;
   if(lakeChat.dataset.line!==String(line)){
    lakeChat.dataset.line=String(line);
    lakeLines.forEach((bubble,i)=>{bubble.hidden=i+1!==line;});
    lakeChat.setAttribute('aria-label','Two blue birds talk Arena ping in a moored boat.'+(line?' '+lakeLines[line-1].lastElementChild.textContent:''));
   }
   const late=motion&&snap?pulse(d,7.29,.14,.54):0;
   const arrived=[0,.30,2.4,4.8,7.35][line];
   const lineAge=audienceTime-viewTime(b.start+arrived);
   const chirp=motion?Math.sin(lineAge*16)**2*(1-ease(clamp((lineAge-1.10)/.65))):0;
   for(const [key,value] of Object.entries({
    '--lake-chat-in':motion?ease(clamp(d/.38)):1,
    '--lake-bob':(motion?Math.sin(d*2.6)*2:0)+'px',
    '--lake-rock':(motion?Math.sin(d*2.1)*1.4:0)+'deg',
    '--lake-left-r':(lag?-13:snap?8+late*16:motion?Math.sin(d*4)*2-(line===1?chirp*5:0):0)+'deg',
    '--lake-left-y':(lag?-1:snap?-late*6:0)+'px',
    '--lake-right-r':(motion?Math.sin(d*3.6)*2+((line===2||line===4)?chirp*6:0):0)+'deg',
    '--lake-right-y':(motion&&(line===2||line===4)?-chirp*2.5:0)+'px'
   }))lakeChat.style.setProperty(key,value);
  }
  const stroke=motion&&rowing?Math.sin(d*(coast?6.2:5.35)):0;
  const lakeCut=span*.51;
  const afterLakeCut=d>lakeCut;
  const lakeFrame=afterLakeCut?24+Math.min(23,Math.floor((d-lakeCut)*24/(span-lakeCut))):Math.min(23,Math.floor(d*24/lakeCut));
  const sceneryFrame=motion?(westLake?lakeFrame:weiyang||coast?Math.min(47,Math.floor(f*48)):Math.floor(audienceTime*8)%24):0;
  if(motion&&t>beats[ix].start+1&&beats[ix+1])warmReel(beats[ix+1].location);
  const travelling=travelIds.has(b.id);
  const poseT=motion?d:travelling?span*.53:f<.5?0:span;
  const posed=travelling&&motion?glide(b.pose,poseT):sample(b.pose,poseT);
  let [x,y,angle,scale,squash]=posed, face=-1;
  let foot=0, load=0, taiWing=0, taiHead=0;

  let expression=b.eye;
  if(b.id==='wake'){expression=d<.75?'rest':d<2.3?'startled':'alert';}
  if(b.id==='walk'&&d>2.8&&d<5.8){expression='squint';if(d>4.6)face=1;}
  if(b.id==='sip')expression=(d>1.35&&d<4.15)||(d>5.75&&d<8.65)?'squint':'alert';
  if(b.id==='drift')expression=d<1.3?'alert':d<4.45?'startled':'squint';
  if(b.id==='miss')expression=d<3?'squint':d<7.2?'startled':'alert';
  if(b.id==='catch')expression=d<5.1?'squint':'startled';
  if(b.id==='plains'&&d>5.5&&d<7.3)expression=d<6.55?'squint':'startled';
  if(b.id==='reveal')expression=d<3?'alert':'rest';
  // Blinks are keyed with the other facial reactions below.
  const sleepy=b.id==='sleep'||(b.id==='wake'&&d<1.4);
  if(motion&&sleepy)squash+=Math.sin(t*2.3)*.032;
  if(motion&&rowing){
   y+=Math.sin(d*2.7)*.40+stroke*.23;angle=mix(angle,0,.84)+stroke*1.35;squash=1+stroke*.012;
  }
  if(motion&&!rowing&&(travelling||['walk','path'].includes(b.id))){
   const stepping=(b.id!=='walk'||d<2.9||d>4.7)&&(b.id!=='plains'||d<5.7||d>7.3)&&!(b.id==='palace'&&d>5.3&&d<7.6);
   if(stepping){
    const fast=travelling&&b.id!=='palace'&&b.id!=='mountain';
    const speed=travelling?Math.abs(glide(b.pose,d+.065)[0]-glide(b.pose,d-.065)[0])/.13:9;
    const pace=travelling?(x-b.pose[0][1])/(fast?3.35:4.15):d*1.62;
    load=clamp(speed/6.4);

    const stride=lap(pace), hop=Math.sin(Math.PI*stride);
    const plant=ease(clamp(stride/.26))*(1-ease(clamp((stride-.68)/.3)));
    const alternate=Math.floor(pace)%2===0?1:-1;
    foot=hop**1.65*load;
    y-=foot*(fast?2.2:1.45); x+=alternate*plant*(fast?.43:.25)*load;
    angle+=(alternate*(plant*3.3-1.15)+(fast?2.2:0))*load;
    squash+=(hop*.041-(1-hop)*.042)*load;
   }
  }
  let [cx,cy,cr,cs,ca]=b.letter?(motion&&travelling?glide:sample)(b.letter,motion?d:ready?span:span*.57):sample(cardKeys,motion?t:b.start);
  if(t<57)ca=0;
  if(motion&&t>=58.5&&t<afterDetour(172)){
   const wind=travelling?1.55:.64;
   cy+=Math.sin(t*2.62)*wind;cr+=Math.sin(t*2.08)*(travelling?7:2.8);
  }
  const sinceRelease=released?t-released.at:Infinity;
  const shoulder=updateMarket(b,t,motion);
  if(shoulder){y-=shoulder*1.7;squash-=shoulder*.13;angle+=shoulder*12;}
  const responding=sinceRelease>=0&&sinceRelease<2.2&&!released.skipped;
  const qteProgress=waiting?.seconds?clamp(qteSpent/qteTotal):0;
  const sandstorm=b.id==='desert'?ease(clamp((t-hexiCatch.at+2.45)/1.45))*(1-ease(clamp((t-hexiCatch.at-1.75)/1.75))):0;
  if(sandstorm){
   const u=t-hexiCatch.at, held=waiting?.kind==='storm';
   const captured=released?.kind==='storm'&&released.hit;
   const close=ease(clamp((u+1.75)/1.75))*(1-ease(clamp((u-1.12)/1.52)));
   const twitch=motion?(held?Math.sin(qteProgress*15)*qteProgress:Math.sin(u*8)*.6):0;
   const float=held?qteProgress*(motion?1.8:0):0;
   const inputFloat=released?.kind==='storm'?released.fraction*(1-ease(clamp(u/.28))):0;
   const grab=captured?ease(clamp(u/.23))*(1-ease(clamp((u-.61)/.36))):0;
   const escape=u>=0?ease(clamp((u-(captured?.59:0))/(captured?.71:.64)))*(1-ease(clamp((u-1.43)/1.15))):0;
   const recoil=u>0&&motion?pulse(u,captured?.94:.20,.17,.44):0;
   const offset=motion?1.8*inputFloat:0;
   cx=mix(cx,mix(x+13,x+8,grab)+twitch+float+offset+escape*(captured?17:24),close);
   cy=mix(cy,mix(y-24,y-19,grab)-twitch*1.35-(float+offset)*.95-escape*20,close);
   cr=mix(cr,-16+grab*16+twitch*9+escape*66,close);
   cs=mix(cs,.57+grab*.05,close);ca=1;
   x+=grab*4.2-recoil*2.9;y-=grab*4.5+recoil*1.2;
   angle+=grab*16-recoil*19;squash+=grab*.09-recoil*.08;
   foot*=1-close;load*=1-close;
   expression=grab>.45?'rest':close>.54?'squint':'alert';
  }
  const escape=motion&&released&&!released.hit&&!released.final&&released.kind!=='storm'&&sinceRelease>=0&&sinceRelease<1.56
   ?pulse(sinceRelease,.32,.32,1.24):0;
  if(escape){cx+=12*escape;cy-=9*escape;cr+=28*escape;}
  const gust=motion&&released?.kind==='gust'&&sinceRelease>0&&sinceRelease<1.15
   ?Math.sin(Math.PI*sinceRelease/1.15)**2:0;
  if(gust){cx+=6*gust;cy-=9*gust;cr+=27*gust;expression='startled';}
  if(released?.kind==='wake'&&sinceRelease>=0&&sinceRelease<1.05){
   expression='alert';
   if(motion){const r=Math.sin(Math.PI*sinceRelease/1.05);y-=r*2.4;angle+=r*7;}
  }
  // Let each featured set piece approach, settle, then exit differently.
  const setPiece=stops.find(stop=>stop.kind==='roof'&&b.id==='city'||stop.kind==='river'&&b.id==='hutuo'||stop.final&&b.id==='settle');
  if(setPiece){
   const u=t-setPiece.at;
   const weight=ease(clamp((u+1.6)/1.15))*(1-ease(clamp(u/(setPiece.final?1.75:1.85))));
   const isRoof=setPiece.kind==='roof', isRiver=setPiece.kind==='river';
   const restX=isRoof?54:isRiver?49:56, restY=isRoof?42:isRiver?66:71;
   const kick=motion&&u>0&&u<1.43?Math.sin(Math.PI*u/1.43)**2:0;
   cx=mix(cx,restX,weight)+(isRoof?4:isRiver?11:0)*kick;
   cy=mix(cy,restY,weight)+(isRoof?-12:isRiver?4:0)*kick;
   cr=mix(cr,isRoof?-9:isRiver?4:2,weight)+(isRoof?36:isRiver?-18:0)*kick;
   if(kick&&(isRoof||isRiver))expression='startled';
  }
  const proudScene=b.id==='plains'&&t>=proudAt-.85&&t<128.2;
  const landed=proudScene&&released?.kind==='proud'&&released.hit&&t>=proudAt;
  const proudPhase=landed?(t<proudHonk?'hold':t<proudHonk+.6?'honk':'lost'):'';
  // Plant the goose's feet, hold the envelope at its beak, then let the honk knock it loose.
  if(proudScene){
   const arrive=ease(clamp((t-(proudAt-.85))/.85));
   const settle=arrive*(1-ease(clamp((t-126.55)/1.65)));
   const lift=landed?ease(clamp((t-proudAt)/.46)):0;
   const pop=landed&&motion?pulse(t,proudHonk,.08,.66):0;
   const escape=landed?ease(clamp((t-proudHonk)/.8)):0;
   x=mix(x,52,settle);y=mix(y,75,settle)-pop*2;
   angle=mix(angle,landed?-9:5,settle)-pop*14;
   scale=mix(scale,.88,settle);squash=mix(squash,landed?1.08:.92,settle);
   foot*=1-settle;load*=1-settle;face=-1;
   const bypass=released?.kind==='proud'&&!released.hit?ease(clamp((t-proudAt)/.66)):0;
   const hold=settle*(1-escape)*(1-bypass);
   cx=mix(cx,x+9,hold)+escape*settle*10+(motion?7*pop:0);
   cy=mix(cy,y-16-lift*6,hold)-escape*settle*12-(motion?8*pop:0);
   cr=mix(cr,landed?4:-12,hold)+(motion?32*pop:0);
   cs=mix(cs,.47,hold);ca=1;
   if(landed)expression=t<proudHonk?'rest':'startled';
  }
  // When the lookout glances away, the "statue" bolts.
  const lookoutScene=b.id==='palace'&&t>95.2;
  lookout.hidden=!lookoutScene;
  let stone=0;
  if(lookoutScene){
   const u=t-95.2;
   const stamp=t>=97.1&&t<99.87;
   const enter=motion?ease(clamp((t-96.25)/.85)):(stamp?1:0);
   const leave=motion?ease(clamp((t-99.87)/1.25)):(stamp?0:1);
   stone=stamp?(motion?ease(clamp((t-97.1)/.16)):1):0;
   const perch=enter*(1-leave);
   const hop=motion?2.8*Math.sin(enter*Math.PI):0;
   x=mix(x,41,perch);y=mix(y,74,perch)-hop;
   angle=mix(angle,-8,perch);scale=mix(scale,.70,perch);
   squash=mix(squash,1.02,perch);foot*=1-perch;load*=1-perch;
   if(perch>.75)expression='rest';
   const gaze=motion?sample([[0,-18],[.7,-9],[1.8,-24],[3.0,-29],[4.05,-11],[4.65,19],[5.45,30],[6.1,-24],[7.35,-26],[8.55,-6],[9.35,16],[10.25,23],[10.85,15]],u)[0]:stamp?-24:u<5.4?27:-25;
   const guardX=motion?sample([[0,83],[1.75,72],[3.8,71],[4.7,66],[5.85,66],[7.35,69]],u)[0]:u<4.5?73:67;
   const turnaround=(u>=4.36&&u<6.02)||u>=8.55;
   lookout.style.setProperty('--lookout-alpha',motion?ease(clamp(u/.65)):1);
   lookout.style.setProperty('--watchman-x',guardX+'%');
   const face=turnaround?1:-1;
   const lean=motion?gaze*.28+Math.sin(u*7)*.9:gaze*.23;
   lookout.style.setProperty('--watchman-r',lean+'deg');
   lookout.style.setProperty('--watchman-face',face);
   // Keep the original sweep angle after the parent leans and mirrors.
   lookout.style.setProperty('--beam-r',(face*(gaze-lean))+'deg');
  }
  // Phantom Bubbles: the letter skims away while the courier unexpectedly takes flight.
  const bubbleScene=b.id==='homeward'&&t>=afterDetour(154.1);
  bubbleStage.hidden=!bubbleScene;
  let floatUp=0, bubbleHold=0;
  if(bubbleScene){
   const u=t-afterDetour(154.1);
   const caught=u>=1.22, popped=u>=4.67;
   const floatTime=motion?u:!caught?0:!popped?3.8:u<5.38?4.95:5.7;
   const [balloonLift,spin]=sample([[0,0,0],[1.22,0,0],[1.66,6,-11],[2.58,18,-23],[3.60,24,22],[4.55,25,-9],
    [4.67,25,-7],[4.92,23,8],[5.20,12,23],[5.47,0,11],[5.67,3,-9],[5.93,0,0]],floatTime);
   floatUp=balloonLift/25;
   const activeWeight=ease(clamp((u-1.22)/.33))*(1-ease(clamp((u-5.47)/.70)));
   y-=balloonLift;angle+=spin;foot*=1-activeWeight;load*=1-activeWeight;
   if(caught&&u<5.64)expression='startled';
   if(motion)squash-=.19*pulse(u,5.48,.08,.22);
   // Once caught, the shell uses the exact same coordinate system as the goose.
   bubbleHold=caught&&!popped?.88:0;
   const lead=motion?1-ease(clamp((u-1.07)/.15)):caught?0:1;
   const sphere=(motion?ease(clamp((u-.2)/.82))*.9:.65)*lead;
   const pop=motion?pulse(u,4.78,.11,.44):popped&&u<5.38?.66:0;
   const sphereX=caught?x:mix(10,x,ease(clamp(u/1.22)));
   const sphereY=caught?y-13:mix(92,y-13,ease(clamp(u/1.22)));
   bubbleStage.style.setProperty('--bubble-x',sphereX+'%');
   bubbleStage.style.setProperty('--bubble-y',sphereY+'%');
   bubbleStage.style.setProperty('--bubble-grow',motion?mix(.19,1,ease(clamp(u/1.22))):1);
   bubbleStage.style.setProperty('--bubble-shell',sphere);
   bubbleStage.style.setProperty('--bubble-pop',pop);
   bubbleStage.style.setProperty('--bubble-pop-x',(caught?mix(x,48,ease(clamp((u-4.67)/.28))):sphereX)+'%');
   bubbleStage.style.setProperty('--bubble-pop-y','39%');
  }
  // Two visual riffs on Mystic Arts. They use the story clock, including on pause and replay.
  const toadScene=b.id==='walk'&&d>=1.9;
  const taichiScene=b.id==='hutuo'&&released?.kind==='river'&&t>=TAI_CHI_AT;
  toadStage.hidden=!toadScene;taichiStage.hidden=!taichiScene;
  if(toadScene){
   const u=d-1.9, pose=motion?u:u<1.56?.7:u<3.10?2.48:u<4.95?3.56:5.8;
   const [tx,ty,tr]=sample([[0,57,77,-3],[.78,57,77,-3],[1.14,63,64,-19],[1.46,70,76,8],
    [3.58,70,76,0],[4.3,70,75,-8],[4.73,79,64,-19],[5.12,83,74,8],[6,84,76,0]],pose);
   const [gx,gy,gr,gs,ss]=sample([[0,34,72,1,.77,1],[.95,38,72,-6,.79,.98],[1.7,41,73,8,.81,.83],
    [2.28,41,74,12,.81,.69],[2.72,35,58,-72,.82,1.06],[3.12,27,62,-183,.8,1],
    [3.55,25,77,-355,.81,.72],[4.12,26,80,-361,.79,.77],[4.8,29,74,-353,.79,.95],[5.55,40,73,-357,.79,1],[6.95,61,73,-357,.8,1]],pose);
   const weight=ease(clamp(u/.55))*(1-ease(clamp((u-5.92)/1.03)));
   x=mix(x,gx,weight);y=mix(y,gy,weight);
   angle=mix(angle,gr>=-183?gr:gr+360,weight);
   // During the flip, allow the keyframed rotation to cross half a turn continuously.
   if(motion&&u>2.24&&u<3.55)angle=gr;
   scale=mix(scale,gs,weight);squash=mix(squash,ss,weight);
   foot*=1-weight;load*=1-weight;face=-1;
   if(weight>.5)expression=u<1.55?'alert':u<2.39?'squint':u<4.95?'startled':'alert';
   const drop=motion?pulse(u,3.58,.07,.88):u>=3.1&&u<4.95?.85:0;
   const fade=motion?ease(clamp(u/.45)):1;
   // Observe the little toad, then project its shape only when the goose copies it.
   // Both the projection and the aftermath are keyed to the same landing as the puddle.
   const spirit=motion?ease(clamp((u-2.14)/.24))*(1-ease(clamp((u-3.56)/.41))):u>=2.28&&u<3.1?.78:0;
   const contact=3.55, after=Math.max(0,u-contact);
   const ground=u<contact?0:motion?ease(clamp(after/.095))*(1-ease(clamp((after-.17)/1.34))):after<1.3?.62:0;
   const sparks=!motion||u<contact?0:ease(clamp(after/.115))*(1-ease(clamp((after-.28)/.63)));
   for(const [k,v] of Object.entries({'--mystic-a':fade,'--crit-x':tx+'%','--crit-y':ty+'%','--crit-r':(tr+(motion&&u>=6?Math.sin(u*3)*.9:0))+'deg',
    '--mystic-hit':drop,'--mystic-grow':.64+drop*.46,
    '--toad-qi-a':spirit,'--toad-qi-x':(x+(motion?Math.sin(gr*Math.PI/180)*4.2:0))+'%','--toad-qi-y':y+'%','--toad-qi-bank':(motion?mix(-13,3,ease(clamp((u-2.48)/1.08))):0)+'deg',
    '--toad-qi-stretch':motion?mix(.85,1.14,ease(clamp((u-2.22)/.61))):1,
    '--toad-ground-a':ground,'--toad-ground-s':motion?mix(.54,1.2,1-(1-clamp(after/1.30))**2):1,
    '--toad-spark-a':sparks,'--toad-spark-rise':(motion?-32*ease(clamp(after/.85)):0)+'px'}))toadStage.style.setProperty(k,v);
  }
  if(taichiScene){
   // Real viewer seconds, not the expanded dialogue clock. The cast snaps,
   // the fish rolls into one quick tail strike, then the river settles.
   const u=audienceTime-viewTime(TAI_CHI_AT);
   const wind=.43, tailHit=.99, plop=1.48;
   const p=motion?u:u<wind?.24:u<.73?.54:u<1.26?tailHit:u<1.8?plop:2.05;
   const [fx,fy,fr]=sample([[0,57.5,80,-42],[wind,57.5,80,-69],[.57,58,62,-56],
     [.74,61.3,56,-112],[.87,65.8,61,32],[tailHit,71,65.5,14],
     [1.13,74,68,47],[1.31,76,70,74],[plop,78,83,87],[1.63,78.5,88,92]],p);
   const [gx,gy,gr,ss]=sample([[0,57,77,4,1],[.24,52,78,-14,.86],[wind,53,74,15,1.08],
     [.62,52,74,3,1.02],[.85,51,74,-4,.99],[tailHit,51,74,-5,1],
     [1.15,49,75,-22,.88],[1.38,50,77,-12,.93],[1.64,54,76,2,1],
     [2.14,66,75,5,1]],p);
   const weight=ease(clamp(u/.24))*(1-ease(clamp((u-1.57)/.64)));
   x=mix(x,gx,weight);y=mix(y,gy,weight);angle=mix(angle,gr,weight);squash=mix(squash,ss,weight);
   foot*=1-weight;load*=1-weight;
   if(weight>.45)expression=u<tailHit?'squint':'startled';
   taiWing=motion?-19*pulse(u,.24,.22,.16)+34*pulse(u,.445,.11,.18)-13*pulse(u,1.1,.13,.22):0;
   taiHead=motion?11*pulse(u,.45,.08,.20)-12*pulse(u,1.09,.10,.24):0;
   const [lx,ly,lr]=sample([[0,69,49,-12],[wind,65,53,-5],[.76,64,52,-4],[tailHit,69,52,8],
     [1.12,79,40,45],[1.29,92,29,88],[1.48,108,30,145],[1.65,115,36,179]],p);
   const lock=ease(clamp(u/.25));
   cx=mix(cx,lx,lock);cy=mix(cy,ly,lock);cr=mix(cr,lr,lock);
   ca*=1-ease(clamp((u-1.44)/.23));
   const releaseFx=motion?pulse(u,wind+.07,.16,.81):u>=.37&&u<1.25?.78:0;
   const landingFx=motion?pulse(u,plop,.075,.48):u>=1.26&&u<1.8?.64:0;
   const air=motion?pulse(u,tailHit-.05,.15,.27):u>=.73&&u<1.26?.84:0;
   const flick=motion?pulse(u,tailHit+.035,.065,.26):u>=.88&&u<1.26?.9:0;
   const fishAlpha=motion?ease(clamp((u-.38)/.145))*ease(clamp((1.56-u)/.14)):u>=.37&&u<1.53?1:0;
   for(const [k,v] of Object.entries({'--mystic-a':1,'--crit-x':fx+'%','--crit-y':fy+'%','--crit-r':fr+'deg',
    '--fish-a':fishAlpha,'--ring-a':Math.max(releaseFx,landingFx*.78),'--ring-s':motion?mix(.51,1.42,ease(clamp((u-.34)/1.05))):1,
    '--ring-x':u<1.30?'57.5%':'78%','--ring-y':u<1.30?'77%':'82%',
    '--gather-a':motion?Math.max(pulse(u,.25,.2,.17),pulse(u,.46,.08,.17)*.7):u<.52?.77:0,
    '--gather-x':(x+4)+'%','--gather-y':(y-10)+'%',
    '--jet-a':Math.max(releaseFx,landingFx),'--jet-s':u<1.3?mix(.60,1.17,ease(clamp((u-.4)/.31))):.65,
    '--air-turn':air,'--air-spin':(motion?mix(-60,51,ease(clamp((u-.73)/.42))):8)+'deg',
    '--mystic-hit':flick}))taichiStage.style.setProperty(k,v);
  }
  // Background chatter uses the same stage, but separate casts and locations.
  const chatKey=b.id==='path'?'velvet':b.id==='desert'?'gvg':b.id==='mountain'?'pearls':b.id==='plains'?'divorce':b.id==='hutuo'?'anniversary':b.id==='launch'?'luck':'';
  const topic=chatKey&&d>=birdChat[chatKey].enter?chatKey:'';
  velvetStage.hidden=!topic;
  if(topic){
   const chat=birdChat[topic];
   if(velvetStage.dataset.topic!==topic){
    velvetStage.dataset.topic=topic;
    velvetTalk.forEach(([channel,line],i)=>{channel.textContent=chat.channel;line.textContent=chat.lines[i]??'';});
   }
   // Once the Qinchuan catch begins, do not replay the interrupted line after the honk.
   const qinchuanBreak=topic==='divorce'&&t>=proudAt-.85&&d<chat.at[3];
   const riverBreak=topic==='anniversary'&&d>=5.5&&d<chat.at[2];
   const giveCatchRoom=qinchuanBreak||riverBreak;
   const lineNumber=giveCatchRoom?0:chat.at.reduce((count,mark)=>count+Number(d>=mark),0);
   const line=String(lineNumber),at=chat.at[lineNumber-1]??chat.at[0];
   const lineAge=audienceTime-viewTime(b.start+at);
   const progress=motion?ease(clamp(lineAge/.18)):1;
   if(velvetStage.dataset.line!==line||velvetStage.dataset.description!==topic+line){
    velvetStage.dataset.line=line;velvetStage.dataset.description=topic+line;
    velvetTalk.forEach(([,text],i)=>{text.parentElement.hidden=i+1!==lineNumber;});
    const speech=chat.lines[Number(line)-1];
    velvetStage.setAttribute('aria-label',chat.description+(speech?' '+speech:''));
   }
   const syllable=motion?Math.sin(lineAge*18)**2*(1-ease(clamp((lineAge-1.15)/.65))):0;
   const speakingLeft=line==='1'||line==='3';
   const speakingRight=line==='2'||line==='4';
   const idle=motion?Math.sin(audienceTime*2.4):0;
   const sway=motion?ease(clamp((d-chat.enter)/.4)):1;
   for(const [k,v] of Object.entries({
    '--velvet-a':sway,'--velvet-rise':(6*(1-progress))+'px','--velvet-line':line==='0'?0:progress,
    '--velvet-left-r':(-2.5*idle-(speakingLeft?syllable*7:0))+'deg',
    '--velvet-right-r':(2*idle+(speakingRight?syllable*8:0)+(topic==='luck'&&line==='4'&&motion?pulse(d,5.42,.14,.48)*11:0))+'deg',
    '--velvet-left-y':(speakingLeft?-syllable*3.5:0)+'px',
    '--velvet-right-y':(speakingRight?-syllable*4:0)+'px',
    '--velvet-left-s':1+(speakingLeft?syllable*.07:0),
    '--velvet-right-s':1+(speakingRight?syllable*.08:0) + (topic==='anniversary'&&line==='4'&&motion?pulse(d,8.62,.14,.42)*.12:0)
   }))velvetStage.style.setProperty(k,v);
  }
  if(ready)[cx,cy,cr,cs,ca]=b.letter[b.letter.length-1].slice(1);
  if(motion&&b.id==='catch'&&d>8.2){cy-=Math.sin(clamp((d-8.2)/.8)*Math.PI)*1.5;}
  const folding=motion&&proudPhase!=='hold'?(travelling?Math.sin(t*3.4)*24+Math.sin(t*1.19)*11:b.id==='catch'?-12*(1-ease(f)):0):0;
  const tilt=motion&&proudPhase!=='hold'?(travelling?Math.cos(t*2.7)*19:b.id==='catch'?24*ease(f):b.id==='settle'?24*(1-ease(f)):0):0;
  // A few match cuts on the same gust, not a full-screen transition at every stop.
  const seams=[83,106,130,HANGZHOU_AT,WEIYANG_AT,QINGZHOU_AT,afterDetour(HANGZHOU_AT)];
  const seam=motion?seams.find(s=>Math.abs(t-s)<.55):null;
  const seamT=seam==null?0:ease(clamp((t-seam+.55)/1.10));
  const seamA=seam==null?0:Math.sin(Math.PI*seamT)*.76;
  const drift=motion?Math.sin(t*.43)*14:0;

  const drink=b.id==='sip'&&((d>1.35&&d<4.3)||(d>5.8&&d<8.7));
  const inWater=t>=57&&t<76;
  const ring=motion?lap(t*1.15):0;
  const atRiverCatch=b.id==='hutuo'&&(waiting?.kind==='river'||released?.kind==='river'&&sinceRelease<1.65);
  const rippleAlpha=rowing?(motion?.47*(1-ring):.27):atRiverCatch?(motion?(waiting?.kind==='river'?.56:(1-ring)*.7):.46):
   motion&&(drink||inWater||b.id==='leaf')?(1-ring)*(drink?.82:.64):0;
  const splash=motion?Math.max(0,1-Math.abs(t-69.35)/.72):0;
  const reaction=(b.id==='drift'&&d>1.35&&d<6.7)||(b.id==='miss'&&d>3.5&&d<6.7)||(b.id==='catch'&&d>5.05&&d<7.6)||(b.id==='walk'&&d>3.2&&d<5.65);
  const activeAct=acts.findIndex(a=>t>=a.at&&t<=a.until);
  const chapter=activeAct>=0?acts[activeAct]:null;
  const titleAlpha=chapter?(motion?Math.min(1,(t-chapter.at)/.7,(chapter.until-t)/.68):1):0;
  const light=mix(...b.light.slice(0,2),ease(f));
  const pan=motion?(ease(f)-.5)*b.light[2]*6:0;
  const frameIndex=motion?Math.floor(d*5)%24:0;
  // One continuous illustrated performance. The shot rhythm comes from the
  // reference: hold the anticipation, hit a clear pose, then let it breathe.
  const impact=motion ? pulse(t,69.32,.16,1.05) : 0;
  const ink=cue=>pulse(t,cue.at+cue.attack,cue.attack,cue.decay);
  const comicA=motion?Math.max(ink(honks[0]),landed?ink(honks[2]):0):0, comicB=motion?ink(honks[1]):0;
  const honkCaption=!motion&&honks.some(cue=>t>=cue.at&&t<cue.at+cue.attack+cue.decay);
  const reveal=motion ? pulse(t,afterDetour(179.7),.68,5.6) : 0;
  const lean=motion?(
   b.id==='wake'?sample([[0,0],[.64,-6],[1.03,-15],[1.95,8],[3.15,0],[8,0]],d)[0]:
   b.id==='sip'?sample([[0,-7],[.95,-10],[1.9,24],[3.5,19],[4.35,-11],[5.35,0],[6.2,24],[7.55,16],[8.43,-12],[10,0]],d)[0]:
   b.id==='drift'?sample([[0,-3],[1.8,-12],[3.3,12],[6,8],[9,4]],d)[0]:
   b.id==='miss'?sample([[0,2],[1,-13],[2.44,24],[3.25,22],[3.58,-17],[4.64,-11],[6.8,6],[10,0]],d)[0]:
   b.id==='catch'?sample([[0,4],[1.86,-10],[3.2,17],[4.92,22],[5.57,-14],[6.9,-6],[9,0]],d)[0]:
   proudPhase==='hold'?-12*ease(clamp((t-proudAt)/.44)):
   proudPhase==='honk'?-14*pulse(t,proudHonk+.1,.16,.43):
   travelling?-8+Math.sin(d*9)*3:Math.sin(d*1.3)*1.15
  ):0;
  // Match-cut the warm backlight at the grove and the wishing tree. During the
 // discovery the water glints first; the card, then the goose, takes focus.
 const bamboo=motion?(
   b.location==='grove' ? sample([[0,.82],[3.8,.65],[7,.52],[14,.45],[21.8,.18],[22,0]],t)[0]
   : b.location==='wish' ? sample([[163,.42],[169,.30],[178,.24],[187,.15],[190,.13]],t-DETOUR_SPAN)[0] : 0
 ):0;
 const frameSlide=motion?(b.location==='grove'?Math.min(t*1.21,27):Math.min(Math.max(d*2,0),20)):0;
 const glint=motion?Math.max(pulse(t,59.85,.54,.84),pulse(t,afterDetour(171.5),.27,.73),pulse(t,afterDetour(181.5),.48,1.08)):0;
 const focus=motion?(b.id==='drift'?pulse(t,59.85,1.45,2.05):b.id==='catch'?pulse(t,afterDetour(170.66),1.05,2.05):0):0;
 const pickup=motion?pulse(t,afterDetour(171.45),.55,1.52):0;
 const follow=motion&&(travelling||['drift','miss','catch'].includes(b.id))?clamp((cx-55)*.081,-2.3,2.5):0;
 const peck=motion&&(b.id==='miss'||b.id==='catch') ? Math.max(0,lean)*.22:0;
  // The lifted feather tips trail the torso by a fraction of a step.
  // Return to the pose from the bamboo grove: a last yawn, then tuck down.
  const settlingNap=b.id==='reveal'&&d>=8.2;
  const nap=settlingNap?(motion?ease(clamp((d-9.46)/1.45)):1):0;
  const napYawn=motion&&settlingNap?pulse(d,8.98,.39,.49):0;
  if(nap||napYawn){
   x-=nap*4.05;y+=nap*2.45;scale*=1-.055*nap;angle+=7.5*nap-4.1*napYawn;
   squash-=.24*nap-.034*napYawn;
   if(motion&&!ready)squash+=.011*nap*Math.sin(d*2.1);
  }
  const feather=motion?(-2.3*foot+Math.sin(d*4.7)*.9*load-5*pulse(t,69.57,.15,.72)+ (landed?12*pulse(t,124.55,.50,1.04):0)-2.8*pulse(t,afterDetour(171.7),.30,.85)):0;
  if(wing)wing.setAttribute('transform','rotate('+((1-stone)*feather+floatUp*7+stroke*11+taiWing-6.4*nap).toFixed(2)+' 62 78)');
  if(head)head.setAttribute('transform','translate('+(peck-9*nap).toFixed(2)+' '+(7*nap).toFixed(2)+') rotate('+((1-stone)*(lean+12*shoulder)+floatUp*11+taiHead+19*nap-8*napYawn).toFixed(2)+' 131 108)');
  // Reactions follow the story clock, including pauses and replays. Leave the
  // stone pose alone and use only held expressions in reduced-motion mode.
  const billCue=(cue,peak)=>peak*pulse(t,cue.at+.105,.13,.23);
  const call=motion?Math.max(billCue(honks[0],.86),billCue(honks[1],.74),landed?billCue(honks[2],1):0):0;
  const yawn=motion&&b.id==='wake'?pulse(d,2.02,.46,.68):0;
  const lost=landed&&t>=proudHonk+.6?t-proudHonk-.6:-1;
  const recoil=motion&&lost>=0?pulse(lost,.24,.23,.41):0;
  const checkBack=motion&&lost>=0?pulse(lost,.84,.22,.29):0;
  const relief=b.id==='settle'&&t>=afterDetour(173.8);
  if(yawn>.15||relief)expression='rest';
  if(motion&&call>.35)expression='startled';
  if(motion&&lost>=0&&lost<1.32){
   if(lost>.50&&lost<.63)expression='rest';
   else if(lost>.63&&lost<1.01)expression='squint';
   else expression='startled';
  }
  const blinkPhase=lap((d+1.37)/4.9)*4.9;
  if(motion&&blinkPhase>4.73&&blinkPhase<4.85&&stone===0&&
      !waiting&&!ready&&!sleepy&&!rowing&&lost<0&&call<.1&&yawn<.1&&
      (expression==='alert'||expression==='squint'))expression='rest';
  if(nap>.28)expression='asleep';
  poseBill((1-stone)*Math.max(call,yawn*.44,napYawn*.53));
  if(motion&&stone===0&&(recoil||checkBack||yawn)){
   squash+=.033*yawn-.072*recoil+.030*checkBack;
   angle+=-4.8*recoil+3.1*checkBack;
   if(wing)wing.setAttribute('transform','rotate('+((1-stone)*feather+floatUp*7+stroke*11-8*recoil+4*yawn).toFixed(2)+' 62 78)');
   if(head)head.setAttribute('transform','translate('+(peck-2.6*recoil).toFixed(2)+' 0) rotate('+((1-stone)*(lean+12*shoulder)+floatUp*11-9*recoil+7*checkBack-4*yawn).toFixed(2)+' 131 108)');
  }
  const podium=b.id==='reveal'||b.id==='ready'||b.id==='catch';
  const lightPosition=podium?cx:b.id==='miss'?x+10:x+4;
  const values={
   '--seam-a':seamA,'--seam-x':(-116+232*seamT)+'%','--air-x':drift+'px','--air-y':(motion?Math.cos(t*.38)*7:0)+'px',
   '--statue-tone':stone,'--bubble-hold':bubbleHold,'--hexi-sand':sandstorm.toFixed(3),
   '--paper-turn':folding+'deg','--paper-tilt':tilt+'deg','--lift-flap':motion?(-34*ease(clamp((t-afterDetour(178.5))/2.5)))+'deg':'0deg',
   '--paper-rest':b.location==='wish'?clamp((t-afterDetour(168))/4.2)*.52:0,
   '--foot':foot,'--ease-dolly':motion?Math.sin(Math.PI*f)*load*.014:0,

   '--row-oar':(15+stroke*32)+'deg','--row-dip':(Math.max(0,stroke)*4)+'px',
   '--gx':x+'%','--gy':y+'%','--gr':angle+'deg','--gs':scale,'--face':face,'--facing':-face,'--squash':squash,'--bird-alpha':b.bird,
   '--cx':cx+'%','--cy':cy+'%','--cr':cr+'deg','--cs':cs,'--card-alpha':ca,'--name-reveal':ready?1:ease(clamp((t-afterDetour(178.2))/2.7)),
   '--route-label':b.waypoint?(motion?ease(clamp(d/.62))*ease(clamp((span-d)/.85)):1):0,
   '--route-wind':(motion&&travelling?Math.max(pulse(d,.31,.31,.73),pulse(d,span-.4,.46,.39),gust)*.53:gust*.5),
   '--route-swipe':(f*186-38)+'%',
   '--camera':motion?mix(...b.camera,ease(f)) +impact*.082+reveal*.06+pickup*.04+(motion?Math.sin(Math.PI*f)*load*.014:0):1.1,
    '--camera-x':(pan-impact*.9-follow)+'%','--camera-y':(pan*.22+impact*.48)+'%',
   '--stage-frame':bamboo,'--stage-slide':frameSlide+'px','--stage-wind':(motion?Math.sin(t*1.27)*1.08:0)+'deg',
   '--rack':(focus*2.9).toFixed(2)+'px','--rack-goose':(focus*1.12).toFixed(2)+'px',
   '--paper-light':glint*ca,'--water-sweep':t<76?glint*.51:0,
   '--water-x':cx+'%','--water-y':(cy+2.8)+'%',
   '--spot-x':clamp(lightPosition,18,84)+'%', '--spot-power':podium?.24+reveal*.45:b.id==='miss'?.14+impact*.28:.13,
   '--ink-1':comicA,'--ink-2':comicB,'--ink-lift-1':(1-comicA)*12+'px','--ink-lift-2':(1-comicB)*15+'px',
   '--ground-x':x+'%','--ground-y':(y+scale*3.8+foot*2.2)+'%','--ground-size':scale,'--ground-alpha':b.bird*(sleepy?.58:.7)*(1-foot*.36),
   '--region-reel-x':(sceneryFrame%6*20)+'%','--region-reel-y':(Math.floor(sceneryFrame/6)*100/(westLake||weiyang||coast?7:3))+'%',
   '--reel-x':((frameIndex%6)*20)+'%','--reel-y':(Math.floor(frameIndex/6)*100/3)+'%',
   '--nap-note':nap>.7?(motion?.90:.78):0,'--nap-rise':(motion?-3*ease(clamp(d-10.5)):0)+'px',
   '--dawn':light*.6,'--zzz':sleepy?(motion?.49+.3*Math.sin(t*1.25):.72):0,'--zzz-rise':motion?(-3-(t*7%24))+'px':'0px',
   '--rx':(rowing?x-9:drink?x+13:b.id==='leaf'?74-(d*5.4):cx)+'%','--ry':(rowing?y+6:drink?y-5:b.id==='leaf'?68:cy+3)+'%','--ring':.4+ring*1.38,'--ring-alpha':rippleAlpha,'--strike':splash,
   '--leaf-x':(b.id==='leaf'?89-d*8.5:motion?(t*2.4%110)-8:72)+'%','--leaf-angle':(motion?Math.sin(t)*15:6)+'deg','--reed-lean':(motion?Math.sin(t*1.14)*2.5:0)+'deg',
   '--reaction-alpha':reaction?(motion?.66+.34*Math.sin(t*5)**2:1):0,'--reaction-hop':(motion?Math.sin(t*5)*-3:0)+'px',
   '--title-alpha':titleAlpha,'--title-rise':(motion?9*(1-titleAlpha):0)+'px','--iris':motion?Math.max(0,1-t/1.35,(b.id==='carry'?.65*(1-clamp(d/.92)):0)):0,
   '--gold-silence':b.location==='wish'?clamp(.4+d*.06):0,'--petal-x':(motion?Math.sin(d*.75)*32:0)+'px','--petal-y':(motion?(d*8%65):0)+'px'
  };
  Object.entries(values).forEach(([k,v])=>screen.style.setProperty(k,v));
  if(screen.dataset.expression!==expression)screen.dataset.expression=expression;
  const part=b.lines.length>1&&f>.51?1:0,key=ready?'ready':b.id+part;
  if(cue!==key){
   cue=key;screen.dataset.beat=ready?'ready':b.id;screen.dataset.location=b.location;
   screen.dataset.travel=String(travelling);
   if(place){
    place.hidden=!b.waypoint||ready;
    $('cut-route-cn').textContent=b.waypoint?b.cn:'';
    $('cut-route-en').textContent=b.waypoint?b.label:'';
   }
   label.textContent=ready?'生辰帖 · SPECIAL DELIVERY':(b.id==='establish'?'':b.cn+' / '+b.label);
  }
  const interaction=waiting?.kind||'';
  if(screen.dataset.interaction!==interaction)screen.dataset.interaction=interaction;
  if(waiting){
   catchButton.dataset.kind=interaction;
   catchButton.dataset.labelSide=interaction==='wake'||cy>57?'above':'below';
  }
  const prompt=interaction==='roof'?'Caught on a roof tile.':interaction==='storm'?'The wind is pulling it loose.':interaction==='river'?'Close enough to reach.':interaction==='proud'?'One chance. Right at beak height.':interaction==='tree'?'One last reach.':waiting?.place;
  const proudCaption=proudPhase==='hold'?(t<proudAt+.45?'Got it!':'The goose is very proud of itself.'):proudPhase==='honk'?'Honk!':proudPhase==='lost'?'...It honked the letter away.':null;
  const nextCaption=ready?'Open the letter to read the birthday wishes.':waiting?prompt:proudCaption!==null?proudCaption:responding&&(!released.hit||released.kind==='storm')?released.line:honkCaption?'Honk!':toadScene||taichiScene||topic==='divorce'?'':responding?released.line:(b.id==='plains'&&released?.kind==='proud'?'':b.lines[part]);
  if(caption.textContent!==nextCaption)caption.textContent=nextCaption;
  if(actCue!==activeAct){actCue=activeAct;chapterMark.textContent=chapter?.cn??'';chapterSub.textContent=chapter?.en??'';}
  const s=ready?wholeLength:Math.floor(audienceTime);
  if(!scrub&&shownSecond!==s){shownSecond=s;paintSeek(s);}
  syncScore(t,running);
  open.hidden=!ready;pause.hidden=ready;
 }
 // Only elapsed time played by the story clock counts, never a seek jump.
 const finishKey='sht-story-complete-v1';
 const shortcut=$('revisit-wishes'),playLabel=$('home-play-label');
 let complete=false;
 function paintReturn(){
  try{complete=complete||localStorage.getItem(finishKey)==='1';}catch{}
  if(shortcut)shortcut.hidden=!complete;
  if(playLabel)playLabel.textContent=complete?'Replay story':'Open your gift';
 }
 paintReturn();
 window.addEventListener('pageshow',paintReturn);
 window.addEventListener('storage',event=>{if(event.key===finishKey)paintReturn();});
 const watched=[];
 function recordWatched(from,to){
  if(complete||document.hidden||to<=from)return;
  let i=0;
  while(i<watched.length&&watched[i][1]<from-.025)i++;
  if(i===watched.length){watched.push([from,to]);return;}
  if(watched[i][0]>to+.025){watched.splice(i,0,[from,to]);return;}
  const range=watched[i];
  range[0]=Math.min(range[0],from);range[1]=Math.max(range[1],to);
  while(i+1<watched.length&&watched[i+1][0]<=range[1]+.025){
   range[1]=Math.max(range[1],watched[i+1][1]);watched.splice(i+1,1);
  }
 }
 function unlockReturn(){
  if(complete||watched.length!==1||watched[0][0]>.025||watched[0][1]<DURATION-.025)return;
  complete=true;
  try{localStorage.setItem(finishKey,'1');}catch{}
  paintReturn();
 }
 function tick(now){
  if(!running)return;
  const delta=last===null?0:Math.max(0,now-last)/1000;
  const next=storyTime(viewTime(elapsed)+delta);
  const stop=stops[stopIndex];
  recordWatched(elapsed,Math.min(next,stop?.at??DURATION,DURATION));
  if(stop&&next>=stop.at){
   elapsed=stop.at;stopClock();waiting=stop;render();offerCatch();return;
  }
  elapsed=next;last=now;
  while(honkIndex<honks.length&&elapsed>=honks[honkIndex].at){
   const cue=honks[honkIndex++];
   if(cue.at!==proudHonk||released?.kind==='proud'&&released.hit)window.GOOSE_HONKS?.play(cue.sample);
  }
  if(elapsed+1e-6>=DURATION){elapsed=DURATION;running=false;frame=0;render();open.focus({preventScroll:true});return;}
  render();frame=requestAnimationFrame(tick);
 }
 function clock(){window.GOOSE_HONKS?.prepare();running=true;last=null;syncScore(elapsed,true);pause.textContent='Pause';frame=requestAnimationFrame(tick);}
 function stopClock(){window.GOOSE_HONKS?.stop();running=false;if(frame)cancelAnimationFrame(frame);frame=0;last=null;}
 function stopQte(){
  if(qteFrame)cancelAnimationFrame(qteFrame);qteFrame=0;qteLast=null;
 }
 function qteTick(now){
  qteFrame=0;
  if(!waiting?.seconds||document.hidden||screen.dataset.qte!=='active')return;
  if(qteLast!==null)qteSpent+=Math.max(0,now-qteLast);
  qteLast=now;
  if(qteSpent>=qteTotal){resolveCatch(false);return;}
  qteMeter.style.setProperty('--qte-left',(1-qteSpent/qteTotal).toFixed(4));
  if(waiting.kind==='storm')render();
  qteFrame=requestAnimationFrame(qteTick);
 }
 function setQtePaused(paused){
  stopQte();
  screen.dataset.qte=paused?'paused':'active';
  catchButton.disabled=paused;pause.textContent=paused?'Resume':'Pause';
  if(!paused)qteFrame=requestAnimationFrame(qteTick);
 }
 function offerCatch(){
  const actions={wake:'Wake the goose',roof:'Free the letter',storm:'Snatch the letter',river:'Lift the letter',proud:'Catch it!',tree:'Collect the letter'};
  const label=actions[waiting.kind]||'Catch the letter';
  catchLabel.textContent=label;catchButton.setAttribute('aria-label',label);
  catchButton.hidden=false;pause.disabled=!waiting.seconds;
  if(waiting.seconds){
   qteSpent=0;qteTotal=(waiting.seconds+(reduce.matches?2:0))*1000;
   qteMeter.style.setProperty('--qte-left','1');setQtePaused(false);
  }
  const keys=waiting.seconds?' Press E or tap the gold ring before it runs out.':'';
  catchStatus.textContent=label+'.'+keys;
  if(document.activeElement===document.body||section.contains(document.activeElement)){
   catchButton.focus({preventScroll:true});
  }
 }
 function resetChase(){
  stopQte();stopIndex=0;waiting=null;released=null;honkIndex=0;qteSpent=0;qteTotal=0;
  delete screen.dataset.qte;catchButton.hidden=true;catchButton.disabled=false;catchStatus.textContent='';pause.disabled=false;
 }
 function resolveCatch(hit){
  if(!callbacks||!waiting||document.hidden||scrub||screen.dataset.qte==='paused')return;
  const hadFocus=document.activeElement===catchButton;
  const fraction=waiting.seconds?clamp(qteSpent/qteTotal):0;
  released={...waiting,hit,fraction,line:hit?waiting.line:waiting.miss};
  waiting=null;stopIndex++;stopQte();delete screen.dataset.qte;
  catchButton.hidden=true;pause.disabled=false;
  catchStatus.textContent=released.line;
  if(hadFocus)$('opening-title').focus({preventScroll:true});
  render();clock();
 }
 catchButton.addEventListener('click',()=>resolveCatch(true));
 screen.addEventListener('click',event=>{
  if(waiting?.seconds&&event.target.closest?.('.cut-bird,.cut-card'))resolveCatch(true);
 });
 document.addEventListener('keydown',event=>{
  if(!waiting?.seconds||event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.code!=='KeyE'||
     event.target.closest?.('input,textarea,select,[contenteditable]'))return;
  event.preventDefault();resolveCatch(true);
 });
 function paintSeek(seconds){
  progressBar.value=seconds;
  progressBar.style.setProperty('--seek-progress',(100*seconds/wholeLength).toFixed(2)+'%');
  progressBar.setAttribute('aria-valuetext',time(seconds)+' of '+time(wholeLength));
  timeReadout.textContent=time(seconds)+' / '+time(wholeLength);
 }
 function wantsPlayback(){return running||!!waiting&&screen.dataset.qte!=='paused';}
 function seekTo(seconds,resume){
  if(!callbacks||!Number.isFinite(seconds))return;
  const previous=elapsed,previousRelease=released;
  const now=seconds>=wholeLength?DURATION:storyTime(clamp(seconds,0,PLAY_LENGTH));
  stopClock();resetChase();cue='';actCue=-1;shownSecond=-1;
  elapsed=now;
  while(stopIndex<stops.length&&stops[stopIndex].at<now-.045)stopIndex++;
  const prior=stops[stopIndex-1];
  if(prior){
   released=now>=previous&&previousRelease?.at===prior.at?previousRelease:
    {...prior,hit:false,fraction:0,line:'',skipped:true};
  }
  honkIndex=honks.findIndex(c=>c.at>now+.04);if(honkIndex<0)honkIndex=honks.length;
  pause.textContent='Resume';
  window.BIRTHDAY_SCORE?.seek(viewTime(now));
  render();
  if(resume&&elapsed<DURATION&&!document.hidden)clock();
 }
 progressBar.addEventListener('pointerdown',event=>{
  if(callbacks&&event.isPrimary&&event.button===0)seekPointer=event.pointerId;
 });
 progressBar.addEventListener('input',()=>{
  if(!callbacks)return;
  const seconds=Number(progressBar.value);
  if(seekPointer===null){seekTo(seconds,wantsPlayback());return;}
  if(!scrub){
   scrub={resume:wantsPlayback(),seconds};
   stopClock();stopQte();syncScore(elapsed,false);
  }
  scrub.seconds=seconds;paintSeek(seconds);
 });
 function endScrub(cancel,resumeAllowed=true){
  seekPointer=null;
  if(!scrub)return;
  const pending=scrub;scrub=null;
  if(!cancel){seekTo(pending.seconds,pending.resume&&resumeAllowed);return;}
  shownSecond=-1;render();
  const resume=pending.resume&&resumeAllowed;
  if(waiting?.seconds)setQtePaused(!resume);
  else if(resume&&elapsed<DURATION)clock();
 }
 window.addEventListener('pointerup',event=>{if(event.pointerId===seekPointer)endScrub(false);});
 window.addEventListener('pointercancel',event=>{if(event.pointerId===seekPointer)endScrub(true);});
 function play(onDone,onBack){
  stopClock();resetChase();callbacks={onDone,onBack};elapsed=0;cue='';actCue=-1;shownSecond=-1;section.hidden=false;window.BIRTHDAY_SCORE?.enter();render();clock();
  $('opening-title').focus({preventScroll:true});section.scrollIntoView({block:'start',behavior:'auto'});
 }
 function stop(reading=false){seekPointer=null;scrub=null;stopClock();resetChase();section.hidden=true;callbacks=null;window.BIRTHDAY_SCORE?.leave(reading);}
 function finish(){if(!callbacks)return;const f=callbacks.onDone;unlockReturn();stop(true);f();}
 function pausePlayback(){
  if(!running)return;
  stopClock();
  syncScore(elapsed,false);
  pause.textContent='Resume';
 }
 pause.addEventListener('click',()=>{
  if(!callbacks||elapsed>=DURATION||document.hidden||scrub)return;
  if(waiting?.seconds){setQtePaused(screen.dataset.qte!=='paused');return;}
  if(waiting)return;
  if(running)pausePlayback();else clock();
 });
 // Background tabs freeze both clocks, with no surprise timeouts on return.
 function suspend(){endScrub(true,false);if(waiting?.seconds)setQtePaused(true);else pausePlayback();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
 window.addEventListener('pagehide',suspend);
 open.addEventListener('click',()=>{if(elapsed>=DURATION)finish();});
 $('cut-back').addEventListener('click',()=>{if(!callbacks)return;const f=callbacks.onBack;stop();f();});
 window.GOOSE_PROLOGUE=Object.freeze({play,stop,canRevisit:()=>complete});
})();
