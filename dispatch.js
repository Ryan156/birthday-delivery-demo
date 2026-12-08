'use strict'
;(() => {
  const $ = id => document.getElementById(id)
  const cfg = window.BIRTHDAY_DISPATCH || {}
  const letters = Array.isArray(cfg.letters)
    ? cfg.letters.filter(x => x && typeof x === 'object')
    : []
  const intro = $('river'),
    film = $('film'),
    story = $('story'),
    title = $('shot-title')
  const advance = $('advance'),
    back = $('back'),
    envelope = $('envelope'),
    keepsake = $('keepsake')
  const envelopeDisplay = $('envelope-display'), postmark = $('goose-postmark'), receipt = $('goose-stamp-receipt');
  const pressedPostmarks = new Set();
  let stampTimer, stampContext, stampClip;
  const spotlight = $('spotlight-invite')
 const archiveInvite = $('goose-archive-invite'), archiveList = $('goose-archive-list');
 let archiveReading = false;
 let eggHunting=false;
 const postcard = window.SHT_POSTCARD;
 const archiveReady = () => letters.length > 0 && read.size === letters.length;
  let disposeSpotlight = null
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const read = new Set()
  const progress = letters.map(() => document.createElement('li'))
  progress.forEach(mark => {
    mark.setAttribute('aria-hidden', 'true')
    $('film-progress').append(mark)
  })
  let index = 0,
    shot = 'flight',
    timer = null,
    gooseTimer = null,
    imageData = null
  const scene = document.body.dataset
  const guessPanel = $('letter-guess'), guessStatus = $('letter-guess-status');
  const guessOptions = $('letter-guess-options'), guessResult = $('letter-guess-result');
  const triedByLetter = new Map();
  let guessing = false;
  const clean = x => (typeof x === 'string' ? x.trim() : '')
  const senderOf = item => clean(item?.from);
  const roster = [...new Set(letters.map(senderOf).filter(Boolean))];
  // Shuffle once per page load; guesses and navigation keep the same order.
  const senderNames = roster.slice();
  for (let i = senderNames.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [senderNames[i], senderNames[j]] = [senderNames[j], senderNames[i]];
  }
  if (senderNames.length > 1 && senderNames.every((name, i) => name === roster[i])) {
    [senderNames[0], senderNames[1]] = [senderNames[1], senderNames[0]];
  }
  const canGuess = () => Boolean(senderOf(letters[index]) && senderNames.length >= 4 && !read.has(index));
  function local (value) {
    const url = clean(value)
    if (
      !url ||
      /^(?:[a-z][a-z0-9+.-]*:|[\\/])/i.test(url) ||
      /[\\\u0000-\u001f]/.test(url)
    )
      return ''
    return url
  }
  function paragraphs (value) {
    const rows = Array.isArray(value) ? value : clean(value).split(/\r?\n/)
    const lines = rows.map(clean).filter(Boolean)
    const list = lines.map((s, i) => {
      const p = document.createElement('p')
      const signature =
        i === lines.length - 1 && /^-(\s*)\*\*([^*]+)\*\*$/.exec(s)
      if (!signature) {
        p.textContent = s
        return p
      }
      const strong = document.createElement('strong')
      strong.textContent = signature[2]
      p.append('-' + signature[1], strong)
      return p
    })
    $('shot-copy').replaceChildren(...list)
  }
  function artReset () {
    const cut = $('cutaway'),
      photo = $('cutaway-image'),
      media = $('shot-media')
    disposeSpotlight?.()
    disposeSpotlight = null
    if (spotlight) spotlight.hidden = true
    cut.hidden = true
    photo.removeAttribute('src')
    photo.alt = ''
    $('cutaway-caption').textContent = ''
    media.hidden = true
    media.replaceChildren()
    keepsake.hidden = true
    keepsake.setAttribute('aria-expanded', 'false')
    keepsake.textContent = 'See an in-game keepsake'
    imageData = null
  }
  function maybeMedia (clip) {
    const video = local(clip.video),
      audio = local(clip.audio),
      src = video || audio,
      frame = $('shot-media')
    if (!src) return
    const el = document.createElement(video ? 'video' : 'audio')
    el.src = src
    el.controls = true
    el.preload = 'metadata'
    el.setAttribute(
      'aria-label',
      (video ? 'Watch' : 'Listen to') + ' the birthday message'
    )
    if (video) {
      el.playsInline = true
      el.setAttribute('playsinline', '')
      el.setAttribute('webkit-playsinline', '')
      const captions = local(clip.captions)
      if (captions) {
        const track = document.createElement('track')
        track.kind = 'captions'
        track.label = 'English'
        track.srclang = 'en'
        track.src = captions
        el.append(track)
      }
    }
    el.addEventListener('error', () => {
      if (!el.isConnected) return
      const msg = document.createElement('p')
      msg.textContent = 'This local recording could not be opened.'
      frame.replaceChildren(msg)
    })
    frame.append(el)
    frame.hidden = false
  }
  function showSpotlight () {
   disposeSpotlight = window.SHT_SPOTLIGHT.mount($('shot-media'), {
     src: local(spotlight.dataset.video),
     poster: local(spotlight.dataset.poster),
     clips: spotlight.dataset.spotlightAlbum === 'true' ? [
       { src: local(spotlight.dataset.video), poster: local(spotlight.dataset.poster), label: 'Sample I', credit: 'Sample footage', title: 'Wide sample' },
       { src: 'spotlight/sample-wide.mp4', poster: 'spotlight/sample-wide.jpg', label: 'Sample II', credit: 'Sample footage', title: 'Cropped wide sample' },
       { src: 'spotlight/sample-square.mp4', poster: 'spotlight/sample-square.jpg', label: 'Sample III', credit: 'Sample footage', title: 'Cropped square sample' }
     ] : undefined
   })
 }
  function maybeKeepsake (pic) {
    if (!pic || !local(pic.image)) return
    imageData = {
      file: local(pic.image),
      alt: clean(pic.alt) || 'An in-game keepsake',
      caption: clean(pic.caption)
    }
    keepsake.hidden = false
  }
  function updateProgress () {
    progress.forEach((mark, i) => {
      mark.classList.toggle('is-read', read.has(i))
      mark.classList.toggle(
        'is-current',
        (shot === 'letter' || shot === 'sealed') && i === index
      )
    })
    $('film-progress').setAttribute(
      'aria-label',
      read.size + ' of ' + letters.length + ' letters opened'
    )
  }
  function animate () {
    story.classList.remove('reveal')
    void story.offsetWidth
    story.classList.add('reveal')
  }
 function openArchive(restoreLetter = false) {
  if (!archiveReady()) return;
  archiveReading = false;
  syncShot('archive');
  if (restoreLetter) {
   const card = archiveList.querySelector('[data-delivery="' + index + '"]');
   card?.focus({preventScroll:true});
   card?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
 }
 function fillArchive() {
  const cards = letters.map((item,i) => {
   const li = document.createElement('li'), button = document.createElement('button');
   button.type = 'button'; button.className = 'goose-archive-entry'; button.dataset.delivery = i;
   const badge = document.createElement('span'); badge.className = 'goose-archive-envelope';
   badge.setAttribute('aria-hidden','true');
   const art = document.createElement('span'); art.className = 'goose-archive-stickers';
   window.WISH_STICKERS?.archive(item.sticker).slice(0,2).forEach(sticker => art.append(sticker));
   badge.append(art);
   const copy = document.createElement('span'), label = document.createElement('small'), name = document.createElement('b');
   label.textContent = 'LETTER ' + String(i + 1).padStart(2,'0');
   name.textContent = senderOf(item) || 'Unsigned wish';
   copy.append(label,name);
   const arrow = document.createElement('span'); arrow.className = 'goose-archive-arrow';
   arrow.textContent = '\u203a'; arrow.setAttribute('aria-hidden','true');
   button.append(badge,copy,arrow);
   button.addEventListener('click', () => {
    if (shot !== 'archive') return;
    index = i; archiveReading = true; syncShot('letter');
   });
   li.append(button); return li;
  });
  archiveList.replaceChildren(...cards);
 }
 function syncShot(next, focus = true, opening = false) {
  if (next !== 'finale') window.SHT_EPILOGUE?.leave();
    guessing = false;
    delete story.dataset.guessing;
    guessPanel.hidden = true; guessResult.hidden = true;
    clearTimeout(timer)
    timer = null
    shot = next
    film.dataset.shot = shot
  artReset(); envelopeDisplay.hidden = true; clearTimeout(stampTimer); receipt.textContent = ''; delete envelopeDisplay.dataset.stamping; advance.disabled = false;
  archiveInvite.hidden = true; archiveList.hidden = true;
  advance.hidden = next === 'archive' || next === 'postcard' || (next==='letter' && (archiveReading||eggHunting));
  postcard?.render(next, Boolean(spotlight && local(spotlight.dataset.video)));
    const item = letters[index] || {}
    window.WISH_STICKERS?.render(item.sticker, shot, opening)
    window.SHT_WISH_ARTWORK?.render(item, shot);
    switch (shot) {
      case 'flight':
        $('film-counter').textContent = 'PROLOGUE'
        $('shot-label').textContent = 'A BIRTHDAY GIFT'
        title.textContent = 'Special delivery'
        paragraphs('The goose has letters to deliver. All of them are for you.')
        advance.textContent = 'Skip intro'
        back.textContent = 'Invitation'
        timer = setTimeout(() => arrive(), reduce.matches ? 1800 : 3950)
        break
      case 'sealed':
        $('film-counter').textContent =
          'LETTER ' + (index + 1) + ' / ' + letters.length
        $('shot-label').textContent = 'A LETTER FOR YOU'
        title.textContent = 'A sealed wish'
        paragraphs('')
        envelopeDisplay.hidden = false; envelopeDisplay.toggleAttribute('data-stamped', pressedPostmarks.has(index))
        advance.textContent = canGuess() ? 'Guess the sender' : 'Read letter';
        $('seal-label').textContent = canGuess() ? 'Tap to guess' : 'Break the seal';
        envelope.setAttribute('aria-label', canGuess() ? 'Guess who sent this letter' : 'Break the seal and read the letter');
        back.textContent = index ? 'Previous letter' : 'Home'
        break
      case 'letter':
        read.add(index)
        $('film-counter').textContent =
          'LETTER ' + (index + 1) + ' / ' + letters.length
        const hasMessage =
          clean(item.message) ||
          (Array.isArray(item.message) && item.message.some(clean)) ||
          local(item.video) ||
          local(item.audio)
        $('shot-label').textContent = hasMessage
          ? 'A BIRTHDAY MESSAGE'
          : 'PREVIEW · MESSAGE SLOT ' + (index + 1)
        title.textContent = clean(item.from)
          ? 'From ' + clean(item.from)
          : 'To Mira'
        paragraphs(
          hasMessage
            ? item.message
            : 'Your friend’s birthday message will go here.'
        )
        maybeMedia(item)
        maybeKeepsake({
          image: item.image,
          alt: item.imageAlt,
          caption: item.imageCaption
        })
        advance.textContent =
          index + 1 < letters.length ? 'Next delivery' : 'To the finale'
    back.textContent = eggHunting?'Back to postcard':archiveReading?'Back to archive':'Back';
        break
      case 'finale':
        $('film-counter').textContent = 'FINALE'
        $('shot-label').textContent = 'DELIVERY COMPLETE'
        title.textContent = 'Happy birthday, Mira!'
        paragraphs(cfg.closing)
        maybeKeepsake(cfg.keepsake)
        if (spotlight) spotlight.hidden = !local(spotlight.dataset.video)
    archiveInvite.hidden = !archiveReady();
    $('goose-archive-count').textContent = letters.length + (letters.length === 1 ? ' delivered letter' : ' delivered letters');
    advance.textContent = 'Replay story';
    back.textContent = letters.length ? 'Last letter' : 'Invitation';
        break
      case 'archive':
    $('film-counter').textContent = 'LETTER BOX';
    $('shot-label').textContent = 'QINGHE COURIER';
    title.textContent = 'Goose Post Archive';
    paragraphs('');
    fillArchive(); archiveList.hidden = false;
    back.textContent = 'Back to finale';
    break;
   case 'postcard':
    $('film-counter').textContent = 'PHOTO ALBUM';
    $('shot-label').textContent = 'ONE LAST KEEPSAKE';
    title.textContent = 'A Postcard from SHT';
    paragraphs('');
    back.textContent = 'Back to finale';
    break;
   case 'encore':
        $('film-counter').textContent = 'ENCORE'
        $('shot-label').textContent = 'A LITTLE EXTRA'
        title.textContent = 'One More Spotlight'
        paragraphs('')
        showSpotlight()
        advance.textContent = 'Replay story'
        back.textContent = 'Back to finale'
        break
    }
    story.scrollTop = 0;
  window.SHT_EGGS?.render(index,shot,eggHunting);
    if (shot === 'letter' || shot === 'finale' || shot === 'archive') {
     story.tabIndex = 0;
     story.setAttribute('role','region');
     story.setAttribute('aria-label',shot === 'archive' ? 'Archived birthday letters' : shot === 'finale' ? 'Delivery complete keepsakes' : 'Birthday letter');
    } else {
     story.removeAttribute('tabindex');
     story.removeAttribute('role');
     story.removeAttribute('aria-label');
    }
    updateProgress()
    animate()
    if (focus) {
      title.focus({ preventScroll: true })
      film.scrollIntoView({ block: 'start', behavior: 'auto' })
    }
  }
  function arrive () {
    if (shot === 'flight' && !film.hidden) {
      index = 0
      syncShot(letters.length ? 'sealed' : 'finale')
    }
  }
  function start () {
  artReset(); archiveReading = false;
  postcard?.reset();
  intro.hidden = true
    film.hidden = true
    scene.scene = 'film'
    index = 0
    read.clear()
    triedByLetter.clear()
    if (window.GOOSE_PROLOGUE) {
      window.GOOSE_PROLOGUE.play(() => {
        film.hidden = false
        index = 0
        syncShot(letters.length ? 'sealed' : 'finale')
      }, home)
    } else {
      film.hidden = false
      syncShot('flight')
    }
  }
 function revisitWishes() {
  if (!window.GOOSE_PROLOGUE?.canRevisit()) return;
  clearTimeout(timer); timer = null;
  artReset(); archiveReading = false; eggHunting = false;
  postcard?.reset(); index = 0;
  intro.hidden = true; film.hidden = false; scene.scene = 'film';
  window.GOOSE_PROLOGUE.stop(true);
  syncShot(letters.length ? 'sealed' : 'finale');
 }
 $('revisit-wishes')?.addEventListener('click',revisitWishes);
 function home() {
    window.GOOSE_PROLOGUE?.stop()
    clearTimeout(timer)
    timer = null
    film.hidden = true
    intro.hidden = false
    artReset()
    scene.scene = 'river'
    $('begin').focus({ preventScroll: true })
    intro.scrollIntoView({ block: 'start', behavior: 'auto' })
  }
  function revealLetter (result) {
    if (shot !== 'sealed') return;
    syncShot('letter', true, true);
    if (!result) return;
    guessResult.dataset.result = result;
    guessResult.querySelector('span').textContent = result === 'right'
      ? 'Honk! You got it.' : 'The goose gives a little pout… then breaks the seal anyway.';
    guessResult.hidden = false;
    if (result === 'right') window.GOOSE_HONKS?.playOnTap(0);
  }
  function startGuess () {
    if (shot !== 'sealed' || guessing) return;
    if (!canGuess()) { revealLetter(); return; }
    guessing = true;
    story.dataset.guessing = 'true';
    $('shot-label').textContent = 'GOOSE POST';
    title.textContent = 'Who sent this?';
    $('seal-label').textContent = 'Check the stickers';
    envelope.setAttribute('aria-label', 'Envelope with sticker clues');
    advance.textContent = 'Open anyway';
    back.textContent = 'Back to envelope';
    guessPanel.hidden = false;
    const tried = triedByLetter.get(index) || new Set();
    triedByLetter.set(index, tried);
    const status = (missed = false) => {
      const remaining = 3 - tried.size;
      guessStatus.textContent = (missed ? 'Not this one! ' : '') + remaining + (remaining === 1 ? ' guess left' : ' guesses left');
    };
    status();
    guessOptions.replaceChildren(...senderNames.map(name => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = name;
      if (tried.has(name)) button.setAttribute('aria-disabled','true');
      button.addEventListener('click', () => {
        if (!guessing || tried.has(name)) return;
        if (name === senderOf(letters[index])) { revealLetter('right'); return; }
        tried.add(name);
        if (tried.size >= 3) { revealLetter('pout'); return; }
        button.setAttribute('aria-disabled','true');
        status(true);
      });
      return button;
    }));
    story.scrollTop = 0; title.focus({preventScroll:true});
  }
  function forward () {
    if (shot === 'flight') arrive()
    else if (shot === 'sealed') { if (guessing) revealLetter(); else startGuess(); }
    else if (shot === 'letter') {
      if (index + 1 < letters.length) {
        index += 1
        syncShot('sealed')
      } else {
        syncShot('finale');
        window.SHT_EPILOGUE?.enter(archiveReady());
      }
    } else start()
  }
  function previous () {
    if (shot === 'flight') home()
    else if (shot === 'sealed') {
      if (guessing) { syncShot('sealed'); return; }
      if (index) {
        index -= 1
        syncShot('letter')
      } else home()
  } else if (shot === 'letter') {
   if(eggHunting){eggHunting=false;syncShot('postcard');}
   else if (archiveReading) openArchive(true);
   else syncShot('sealed');
  } else if (shot === 'archive') {
   syncShot('finale'); archiveInvite.focus();
  }
    else if (shot === 'postcard') {
     syncShot('finale'); postcard?.focus();
    } else if (shot === 'encore') {
      syncShot('finale')
      spotlight.focus({ preventScroll: true })
    } else if (letters.length) {
      index = letters.length - 1
      syncShot('letter')
    } else home()
  }
 $('postcard-egg-return').addEventListener('click', () => {
  const missing=window.SHT_EGGS?.firstMissing()??-1;
  if(shot!=='postcard'||missing<0||!letters[missing])return;
  index=missing;archiveReading=false;eggHunting=true;syncShot('letter');
 });
  archiveInvite.addEventListener('click', () => { if (shot === 'finale') openArchive(); });
 $('postcard-invite').addEventListener('click', () => {
  if (shot !== 'finale' || !postcard?.available) return;
  postcard.reset(); syncShot('postcard');
 });
 $('spotlight-to-postcard').addEventListener('click', () => {
  if (shot === 'encore' && postcard?.available) syncShot('postcard');
 });
 $('postcard-to-spotlight').addEventListener('click', () => {
  if (shot === 'postcard' && spotlight && local(spotlight.dataset.video)) syncShot('encore');
 });
 spotlight?.addEventListener('click', () => {
    if (shot === 'finale' && local(spotlight.dataset.video)) syncShot('encore')
  })
  $('begin').addEventListener('click', start)
  advance.addEventListener('click', forward)
  back.addEventListener('click', previous)

 // A short paper-and-wood impact, independent of the soundtrack.
 function stampThump() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
   stampContext ||= new AudioEngine();
   const ctx = stampContext, hz = ctx.sampleRate;
   if (!stampClip) {
    stampClip = ctx.createBuffer(1, Math.ceil(hz*.13), hz);
    const samples = stampClip.getChannelData(0);
    let previous = 0, seed = 421;
    for(let i=0;i<samples.length;i++){
     const t=i/hz, body = Math.sin(2*Math.PI*(139*t-260*t*t))*Math.exp(-t*48);
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;
     previous=.67*previous+.33*(seed/2147483648-1);
     samples[i]=Math.min(1,t*1900)*(.55*body+.38*previous*Math.exp(-t*105));
    }
   }
   if (ctx.state === 'suspended') ctx.resume().catch(()=>{});
   const click = ctx.createBufferSource(), gain = ctx.createGain();
   click.buffer=stampClip; gain.gain.value=.40;
   click.connect(gain); gain.connect(ctx.destination);
   click.onended=()=>{click.disconnect();gain.disconnect();};
   click.start(ctx.currentTime+.075);
  } catch {}
 }
 postmark.addEventListener('click', () => {
  if (shot !== 'sealed') return;
  pressedPostmarks.add(index);
  envelopeDisplay.setAttribute('data-stamped', '');
  envelopeDisplay.removeAttribute('data-stamping');
  void postmark.offsetWidth;
  envelopeDisplay.setAttribute('data-stamping', '');
  stampThump();
  receipt.textContent = 'Honk. Official Qinghe paperwork.';
  clearTimeout(stampTimer);
  stampTimer = setTimeout(() => {
   envelopeDisplay.removeAttribute('data-stamping'); receipt.textContent = '';
  }, 2700);
 });
  envelope.addEventListener('click', startGuess)
  keepsake.addEventListener('click', () => {
    if (!imageData) return
    const figure = $('cutaway'),
      img = $('cutaway-image')
    const opening = figure.hidden
    if (opening) {
      img.alt = imageData.alt
      img.src = imageData.file
      $('cutaway-caption').textContent = imageData.caption
    }
    figure.hidden = !opening
    keepsake.setAttribute('aria-expanded', String(opening))
    keepsake.textContent = opening
      ? 'Hide the keepsake'
      : 'See an in-game keepsake'
    if (opening)
      figure.scrollIntoView({
        block: 'nearest',
        behavior: reduce.matches ? 'instant' : 'smooth'
      })
  })
  $('cutaway-image').addEventListener('error', () => {
    if (imageData && !$('cutaway').hidden)
      $('cutaway-caption').textContent =
        'This local screenshot could not be opened.'
  })
  const goose = $('goose')
  const gooseSpeech = $('goose-speech');
  const normalHonk = gooseSpeech.textContent.trim();
  let gooseSecretUntil = 0;
  goose.addEventListener('click', () => {
   if (goose.classList.contains('secret-honk')) gooseSecretUntil = performance.now() + 1900;
   const honkLine = performance.now() < gooseSecretUntil ? 'Still poking? Honking Havoc. No cooldown.' : normalHonk;
   if (gooseSpeech.textContent.trim() !== honkLine) gooseSpeech.textContent = honkLine;
    clearTimeout(gooseTimer)
    goose.classList.remove('honk')
    void goose.offsetWidth
    goose.classList.add('honk')
    $('goose-speech').hidden = false
    goose.setAttribute('aria-expanded', 'true')
    gooseTimer = setTimeout(() => {
      $('goose-speech').hidden = true
      goose.setAttribute('aria-expanded', 'false')
    }, 3900)
  })
})()
