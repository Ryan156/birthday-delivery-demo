'use strict';
(() => {
 const host=document.getElementById('wish-artwork');
 const dialog=document.getElementById('wish-art-dialog');
 if(!host||!dialog||typeof dialog.showModal!=='function')return;
 const headline=document.getElementById('wish-art-title');
 const picture=document.getElementById('wish-art-image');
 const credit=document.getElementById('wish-art-credit');
 const error=document.getElementById('wish-art-error');
 const dismiss=document.getElementById('wish-art-close');
 const clean=x=>typeof x==='string'?x.trim():'';
 const file=x=>/^keepsakes\/[a-z0-9][a-z0-9_.-]*\.(?:avif|jpe?g|png|webp|svg)$/i.test(clean(x))?clean(x):'';
 let opener=null;
 function open(entry,button){
  headline.textContent=entry.title;
  credit.textContent=entry.credit;
  error.hidden=true;picture.hidden=false;picture.alt=entry.alt;
  opener=button;dialog.showModal();picture.src=entry.src;dismiss.focus({preventScroll:true});
 }
 dismiss.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
 });
 picture.addEventListener('error',()=>{
  if(!dialog.open)return;
  picture.hidden=true;error.hidden=false;
 });
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  picture.removeAttribute('src');
  if(opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;
 });
 function render(item,shot){
  if(dialog.open)dialog.close();
  const map=window.SHT_ARTWORK_DATA;
  const key=clean(item?.sticker);
  const attachments=item?.artwork??(map&&Object.hasOwn(map,key)?map[key]:null);
  const entries=(shot==='letter'&&Array.isArray(attachments)?attachments:[]).flatMap(x=>{
   const src=file(x?.src);
   return src?[{src,thumb:file(x?.thumb)||src,title:clean(x.title)||'Birthday artwork',
    credit:clean(x.credit),alt:clean(x.alt)||'Birthday artwork'}]:[];
  });
  host.replaceChildren(...entries.map(entry=>{
   const button=document.createElement('button');
   button.type='button';button.className='wish-art-card';button.setAttribute('aria-haspopup','dialog');
   const img=document.createElement('img');img.src=entry.thumb;img.alt='';img.loading='lazy';img.decoding='async';
   const label=document.createElement('span'), title=document.createElement('b'), hint=document.createElement('small');
   title.textContent=entry.title;hint.textContent='Gift artwork';
   const arrow=document.createElement('span');arrow.className='wish-art-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='\u203a';
   label.append(hint,title);button.append(img,label,arrow);
   button.addEventListener('click',()=>open(entry,button));
   img.addEventListener('error',()=>{img.hidden=true;button.style.gridTemplateColumns='minmax(0,1fr) auto';},{once:true});
   return button;
  }));
  host.hidden=entries.length===0;
 }
 window.SHT_WISH_ARTWORK=Object.freeze({render});
})();
