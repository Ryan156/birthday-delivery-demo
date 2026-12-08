'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const panel = $('postcard-panel'), invite = $('postcard-invite'), controls = $('postcard-controls');
 const image = $('postcard-photo'), error = $('postcard-error'), strip = $('postcard-strip');
 const count = $('postcard-count'), caption = $('postcard-caption'), credit = $('postcard-credit'), previous = $('postcard-prev'), next = $('postcard-next');
 const local = s => typeof s === 'string' && /^(?:[\w.-]+\/)*[\w.-]+\.(?:avif|webp|png|jpe?g)$/i.test(s) && !s.split('/').includes('..') ? s : '';
 const photos = (Array.isArray(window.SHT_POSTCARD_PHOTOS) ? window.SHT_POSTCARD_PHOTOS : []).filter(p => p && local(p.src));
 const zoomOpen=$('postcard-zoom-open'), receiptOpen=$('receipt-zoom-open'), zoom=$('postcard-zoom'), zoomImage=$('postcard-zoom-image');
 const zoomClose=$('postcard-zoom-close'), zoomCaption=$('postcard-zoom-caption'), zoomTitle=$('postcard-zoom-title');
 let returnTo=null;
 function openViewer(trigger,source,title,description){
  if(!source.src || !zoom || zoom.open || typeof zoom.showModal!=='function')return;
  zoomImage.alt=source.alt;
  zoomImage.src=source.src;
  zoomTitle.textContent=title;
  zoomCaption.textContent=description;
  returnTo=trigger;
  zoom.showModal();
 }
 zoomOpen?.addEventListener('click', () => {
  const src=local(image.getAttribute('src'));
  if(!src || image.hidden)return;
  openViewer(zoomOpen,{src,alt:image.alt},'Postcard photo',[caption.textContent,credit?.textContent].filter(Boolean).join(' \u00b7 '));
 });
 receiptOpen?.addEventListener('click', () => {
  const art=receiptOpen.querySelector('img'), src=art?.getAttribute('src');
  if(!['keepsakes/kai-birthday.webp','keepsakes/sample-artwork.svg'].includes(src))return;
  const sample=src.endsWith('.svg');
  openViewer(receiptOpen,{src,alt:art.alt},sample?'Sample artwork':"Kai's drawing",sample?'Sample artwork for the demo':'Drawn for Sera by Kai');
 });
 zoomClose?.addEventListener('click', () => zoom?.close());
 zoom?.addEventListener('click', event => {
  if(event.target!==zoom)return;
  const r=zoom.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)zoom.close();
 });
 zoom?.addEventListener('close', () => {
  zoomImage.removeAttribute('src');
  if(!panel.hidden&&returnTo?.getClientRects().length&&!returnTo.disabled)returnTo.focus({preventScroll:true});
  returnTo=null;
 });
 const busy = photos.length > 1;
 const eggs=window.SHT_EGGS, help=$('postcard-egg-help'), eggStatus=$('postcard-egg-status'), huntReturn=$('postcard-egg-return');
 const gate=i=>eggs&&eggs.total>0?eggs.needed(i):0;
 const unlocked=i=>!gate(i)||eggs.count()>=gate(i);
 function refreshLocks(){
  for(const [i,b] of [...strip.children].entries()){
   const p=photos[i], thumb=b.querySelector('img'), locked=!unlocked(i);
   b.toggleAttribute('data-egg-locked',locked);
   b.setAttribute('aria-label',locked?'Photo '+(i+1)+' locked. Find '+gate(i)+' goose eggs.':'Show photo '+(i+1));
   b.setAttribute('aria-disabled',String(locked));thumb.hidden=locked;
   if(locked)thumb.removeAttribute('src');
   else if(!thumb.hasAttribute('src'))thumb.src=local(p.thumb)||p.src;
  }
  const remaining=photos.some((_,i)=>!unlocked(i));
  const two=photos.filter((_,i)=>unlocked(i)).length>1;
  previous.disabled=next.disabled=!two;
  huntReturn.hidden=!remaining;
  help.hidden=!busy||!eggs?.total;
  if(help.hidden)return;
  const goal=photos.map((_,i)=>gate(i)).find(n=>n>eggs.count());
  eggStatus.textContent='Goose eggs '+eggs.count()+' / '+eggs.total+
    (goal?' \u00b7 Next photo at '+goal+'.':' \u00b7 Postcards unlocked.');
 }
 function step(delta){
  if(!photos.length)return;
  for(let n=1;n<=photos.length;n++){
   const i=(index+delta*n+photos.length)%photos.length;
   if(unlocked(i)){show(i);return;}
  }
 }

 const cover = $('postcard-cover');
 const toPostcard = $('spotlight-to-postcard'), toSpotlight = $('postcard-to-spotlight');
 cover.addEventListener('error', () => { cover.hidden = true; });
 let index = 0;
 function show(i) {
  if (!photos.length) return;
  const target=(i+photos.length)%photos.length;
  if(!unlocked(target))return;
  index=target;
  const p = photos[index];
  caption.textContent = p.caption || 'A moment with SHT';
  if (credit) credit.textContent = p.credit || 'Made by SHT \u00b7 2026';
  image.alt = p.alt || 'Group screenshot ' + (index + 1);
  image.hidden = false; error.hidden = true; if(zoomOpen)zoomOpen.disabled=false;
  if (image.getAttribute('src') !== p.src) image.src = p.src;
  else if (image.complete && !image.naturalWidth) { image.hidden = true; error.hidden = false; if(zoomOpen)zoomOpen.disabled=true; }
  count.textContent = 'Photo ' + (index + 1) + ' / ' + photos.length;
  for (const [j,button] of [...strip.children].entries()) {
   if (j === index) button.setAttribute('aria-current','true');
   else button.removeAttribute('aria-current');
  }
  const selected = strip.children[index];
  if (selected) {
   if (selected.offsetLeft < strip.scrollLeft) strip.scrollLeft = selected.offsetLeft;
   else if (selected.offsetLeft + selected.offsetWidth > strip.scrollLeft + strip.clientWidth) {
    strip.scrollLeft = selected.offsetLeft + selected.offsetWidth - strip.clientWidth;
   }
  }
 }
 image.addEventListener('error', () => { image.hidden = true; error.hidden = false; if(zoomOpen)zoomOpen.disabled=true; });
 if (busy) {
  photos.forEach((p,i) => {
   const b = document.createElement('button'), thumb = document.createElement('img');
   b.type = 'button'; b.setAttribute('aria-label','Show photo ' + (i + 1));
   thumb.alt = ''; thumb.loading = 'lazy'; thumb.decoding = 'async';
   b.textContent = String(i + 1); b.append(thumb); b.addEventListener('click', () => show(i)); strip.append(b);
  });
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  panel.addEventListener('keydown', event => {
   if (zoom?.open || !['ArrowLeft','ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
   event.preventDefault(); step(event.key==='ArrowRight'?1:-1);
  });
 }
 $('postcard-invite-detail').textContent = busy ? photos.length + ' photos from the road' : 'One last keepsake';
 window.SHT_POSTCARD = {
  available: photos.length > 0,
  render(shot, spotlightAvailable) {
   invite.hidden = !photos.length || shot !== 'finale';
   toPostcard.hidden = !photos.length || shot !== 'encore';
   toSpotlight.hidden = !spotlightAvailable || !photos.length || shot !== 'postcard';
   if (!invite.hidden && !cover.hasAttribute('src')) cover.src = photos[0].src;
   if(shot!=='postcard' && zoom?.open)zoom.close();
   panel.hidden = !photos.length || shot !== 'postcard';
   controls.hidden = !busy;
   if (!panel.hidden) { refreshLocks(); show(index); }
  },
  reset() {index=0;},
  focus() {if (!invite.hidden) invite.focus();},
 };
})();
