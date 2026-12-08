'use strict';
(() => {
 const colors=['Crimson','Amber','Gold','Jade','Azure','Indigo','Violet'];
 const total=Math.min(colors.length,Array.isArray(window.BIRTHDAY_DISPATCH?.letters)?window.BIRTHDAY_DISPATCH.letters.filter(x=>x&&typeof x==='object').length:7);
 const key='sht-rainbow-eggs-v1';
 const found=new Set();
 try{for(const i of (JSON.parse(localStorage.getItem(key))||[]))if(Number.isInteger(i)&&i>=0&&i<total)found.add(i);}catch{}
 const $=id=>document.getElementById(id);
 const sealed=$('goose-egg-sealed'), open=$('goose-egg-open'), hint=$('goose-egg-hint');
 const receipt=document.createElement('div');
 receipt.className='goose-egg-pickup';receipt.hidden=true;
 const receiptIcon=document.createElement('span');
 receiptIcon.className='goose-egg-pickup-icon';receiptIcon.setAttribute('aria-hidden','true');
 const receiptEgg=document.createElement('span');receiptEgg.className='goose-egg-sprite';
 receiptIcon.append(receiptEgg);
 const receiptCopy=document.createElement('span');receiptCopy.className='goose-egg-pickup-copy';
 function receiptLine(name){const line=document.createElement('span');line.className='goose-egg-pickup-'+name;receiptCopy.append(line);return line;}
 receiptLine('label').textContent='Item obtained';
 const receiptName=receiptLine('name'),receiptDetail=receiptLine('detail');
 receipt.append(receiptIcon,receiptCopy);$('film').append(receipt);
 const announce=document.createElement('span');announce.className='sr-only';announce.setAttribute('role','status');
 announce.setAttribute('aria-atomic','true');$('film').append(announce);
 let shown=-1, current=null, settle=0, receiptTimer=0;
 const firstMissing=()=>colors.findIndex((_,i)=>i<total&&!found.has(i));
 const needed=i=>i===0?0:Math.min(total,i===1?3:7);
 function paint(button,i){
  const sprite=button.querySelector('.goose-egg-sprite');
  button.dataset.eggColor=String(i);
  button.setAttribute('aria-label','Collect the '+colors[i].toLowerCase()+' goose egg');
  sprite.style.setProperty('--egg-turn', (i%2?9:-8)+'deg');
 }
 function render(index,shot,clue=false){
  clearTimeout(settle);
  clearTimeout(receiptTimer);receipt.hidden=true;receipt.removeAttribute('data-playing');
  shown=index;
  current=shot==='sealed'?sealed:shot==='letter'?open:null;
  for(const b of [sealed,open]){
   b.removeAttribute('data-collecting');b.removeAttribute('aria-disabled');
   b.hidden=b!==current || index<0 || index>=total || found.has(index);
   if(!b.hidden)paint(b,index);
  }
  hint.style.removeProperty('visibility');
  hint.hidden=!current||index>=total;
  hint.textContent=!hint.hidden&&(clue||index===0)&&!found.has(index)?
   (clue?'Look for the egg peeking out beside the letter.':'A little color is peeking out from the letter.'): '';
 }
 function collect(b){
  if(b!==current||b.hidden||found.has(shown)||shown<0||shown>=total)return;
  found.add(shown);
  try{localStorage.setItem(key,JSON.stringify([...found]));}catch{}
  b.setAttribute('aria-disabled','true');b.setAttribute('data-collecting','');
  const item=colors[shown]+' Goose Egg';
  let detail=found.size+' / '+total+' collected';
  if(found.size===total)detail+=' · All postcard photos unlocked';
  else if(found.size===needed(1))detail+=' · New postcard photo unlocked';
  receipt.dataset.eggColor=String(shown);
  receiptName.textContent=item+' ×1';
  receiptDetail.textContent=detail;
  receipt.hidden=false;receipt.setAttribute('data-playing','');
  announce.textContent='Item obtained: '+item+'. '+detail+'.';
  if(!hint.hidden&&hint.textContent)hint.style.visibility='hidden';
  receiptTimer=setTimeout(()=>{receipt.hidden=true;receipt.removeAttribute('data-playing');},2450);
  // The egg click is a trusted tap. Do not wait for the story audio to warm up.
  window.GOOSE_HONKS?.playOnTap(1);
  settle=setTimeout(()=>{
   const focused=document.activeElement===b;
   b.hidden=true;b.removeAttribute('data-collecting');
   if(focused)$('shot-title').focus({preventScroll:true});
  },matchMedia('(prefers-reduced-motion: reduce)').matches?120:690);
 }
 for(const b of [sealed,open])b.addEventListener('click',()=>collect(b));
 window.SHT_EGGS=Object.freeze({total,count:()=>found.size,firstMissing,needed,render});
})();

