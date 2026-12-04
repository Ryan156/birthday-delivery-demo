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
  const clean = x => (typeof x === 'string' ? x.trim() : '')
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
  function syncShot (next, focus = true) {
    clearTimeout(timer)
    timer = null
    shot = next
    film.dataset.shot = shot
    artReset()
    envelope.hidden = true
    advance.disabled = false
    const item = letters[index] || {}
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
        title.textContent = clean(item.from)
          ? 'From ' + clean(item.from)
          : 'One more delivery'
        paragraphs('')
        envelope.hidden = false
        advance.textContent = 'Read letter'
        back.textContent = index ? 'Previous letter' : 'Replay intro'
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
        back.textContent = 'Back'
        break
      case 'finale':
        $('film-counter').textContent = 'FINALE'
        $('shot-label').textContent = 'DELIVERY COMPLETE'
        title.textContent = 'Happy birthday, Mira!'
        paragraphs(cfg.closing)
        maybeKeepsake(cfg.keepsake)
        advance.textContent = 'Replay story'
        back.textContent = letters.length ? 'Last letter' : 'Invitation'
        break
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
    intro.hidden = true
    film.hidden = true
    scene.scene = 'film'
    index = 0
    read.clear()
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
  function home () {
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
  function forward () {
    if (shot === 'flight') arrive()
    else if (shot === 'sealed') syncShot('letter')
    else if (shot === 'letter') {
      if (index + 1 < letters.length) {
        index += 1
        syncShot('sealed')
      } else syncShot('finale')
    } else start()
  }
  function previous () {
    if (shot === 'flight') home()
    else if (shot === 'sealed') {
      if (index) {
        index -= 1
        syncShot('letter')
      } else start()
    } else if (shot === 'letter') syncShot('sealed')
    else if (letters.length) {
      index = letters.length - 1
      syncShot('letter')
    } else home()
  }
  $('begin').addEventListener('click', start)
  advance.addEventListener('click', forward)
  back.addEventListener('click', previous)
  envelope.addEventListener('click', () => {
    if (shot === 'sealed') syncShot('letter')
  })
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
  goose.addEventListener('click', () => {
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
