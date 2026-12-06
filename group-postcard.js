'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const panel = $('postcard-panel'), invite = $('postcard-invite'), controls = $('postcard-controls');
 const image = $('postcard-photo'), error = $('postcard-error'), strip = $('postcard-strip');
 const count = $('postcard-count'), caption = $('postcard-caption'), previous = $('postcard-prev'), next = $('postcard-next');
 const local = s => typeof s === 'string' && /^(?:[\w.-]+\/)*[\w.-]+\.(?:avif|webp|png|jpe?g)$/i.test(s) && !s.split('/').includes('..') ? s : '';
 const photos = (Array.isArray(window.SHT_POSTCARD_PHOTOS) ? window.SHT_POSTCARD_PHOTOS : []).filter(p => p && local(p.src));
 const busy = photos.length > 1;
 const cover = $('postcard-cover');
 const toPostcard = $('spotlight-to-postcard'), toSpotlight = $('postcard-to-spotlight');
 cover.addEventListener('error', () => { cover.hidden = true; });
 let index = 0;
 function show(i) {
  if (!photos.length) return;
  index = (i + photos.length) % photos.length;
  const p = photos[index];
  caption.textContent = p.caption || 'A moment with SHT';
  image.alt = p.alt || 'Group screenshot ' + (index + 1);
  image.hidden = false; error.hidden = true;
  if (image.getAttribute('src') !== p.src) image.src = p.src;
  else if (image.complete && !image.naturalWidth) { image.hidden = true; error.hidden = false; }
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
 image.addEventListener('error', () => { image.hidden = true; error.hidden = false; });
 if (busy) {
  photos.forEach((p,i) => {
   const b = document.createElement('button'), thumb = document.createElement('img');
   b.type = 'button'; b.setAttribute('aria-label','Show photo ' + (i + 1));
   thumb.alt = ''; thumb.loading = 'lazy'; thumb.decoding = 'async'; thumb.src = local(p.thumb) || p.src;
   b.textContent = String(i + 1); b.append(thumb); b.addEventListener('click', () => show(i)); strip.append(b);
  });
  previous.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  panel.addEventListener('keydown', event => {
   if (!['ArrowLeft','ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
   event.preventDefault(); show(index + (event.key === 'ArrowRight' ? 1 : -1));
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
   panel.hidden = !photos.length || shot !== 'postcard';
   controls.hidden = !busy;
   if (!panel.hidden) show(index);
  },
  reset() {index=0;},
  focus() {if (!invite.hidden) invite.focus();},
 };
})();
