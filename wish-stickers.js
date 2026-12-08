'use strict';
(() => {
 const kits = Object.freeze({
  'milk-and-cores': ['milk', 'core', 'snack-goose'],
  'warm-wishes': ['heart-bird', 'blossom'],
  'snow-pup': ['snow-pup', 'heart-bird'],
  'early-core': ['lucky-bird', 'core'],
  'artist': ['ink-scroll', 'spotlight'],
  'core-stack': ['core', 'core', 'core'],
  'mirror-luck': ['mirror', 'joy-bird'],
  'peach-and-yanji': ['sample-peeking-yanji-cut.svg', 'sample-peach-branch.svg'],
  'bright-spotlight': ['spotlight', 'heart-bird'],
 });
 const plushClues = Object.freeze({
  'warm-wishes': ['muhmo.svg', 'blossom'],
  'snow-pup': ['snow-pup-plush.svg', 'heart-bird'],
  'core-stack': ['sus-cat.webp', 'core'],
  'artist': ['kuromi-night.webp', 'spotlight'],
  'mirror-luck': ['miimu.svg', 'mirror'],
  'early-core': ['bocchi-plush.svg', 'core'],
  'milk-and-cores': ['snack-goose.webp', 'milk'],
 });
 const mounts = {
  sealed: document.getElementById('envelope-stickers'),
  letter: document.getElementById('paper-stickers'),
 };
 const seal = document.getElementById('letter-seal');
 const sealMark = document.getElementById('letter-seal-mark');
 function buildParts(key, kit, clue) {
  const parts = (clue || kit).map((name, index) => {
   const img = document.createElement('img');
   const mainClue = !!clue && index === 0;
   img.src = 'wish-art/' + name + (mainClue || name.endsWith('.svg') ? '' : '.webp');
   if (mainClue) img.className = 'wish-plush';
   img.alt = '';
   img.decoding = 'async';
   img.draggable = false;
   return img;
  });
  if (key === 'core-stack') {
   const label = document.createElement('span');
   label.className = 'wish-sticker-quantity';
   label.textContent = '×888';
   parts.push(label);
  }
  return parts;
 }
 function archive(key) {
  if (!Object.hasOwn(kits, key)) return [];
  return buildParts(key, kits[key], Object.hasOwn(plushClues,key) ? plushClues[key] : null);
 }
 function render(key, shot, opening = false) {
  const active = mounts[shot];
  const kit = Object.hasOwn(kits, key) ? kits[key] : null;
  if (seal && sealMark) {
   if (shot === 'sealed' && kit) {
    seal.dataset.kit = key;
    sealMark.setAttribute('href', '#wax-' + key);
   } else {
    delete seal.dataset.kit;
    sealMark.removeAttribute('href');
   }
  }
  for (const mount of Object.values(mounts)) {
   if (!mount) continue;
   const visible = mount === active && !!kit;
   const clue = visible && Object.hasOwn(plushClues, key) ? plushClues[key] : null;
   mount.toggleAttribute('data-charm', !!clue);
   mount.hidden = !visible;
   mount.classList.toggle('seal-reaction', visible && shot === 'letter' && opening);
   if (!visible) {
    mount.replaceChildren();
    delete mount.dataset.kit;
    continue;
   }
   mount.dataset.kit = key;
   const parts = buildParts(key, kit, clue);
   mount.replaceChildren(...parts);
  }
 }
 window.WISH_STICKERS = Object.freeze({render, archive});
})();
