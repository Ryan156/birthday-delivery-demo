'use strict'
;(() => {
  const clock = seconds => {
    const whole = Math.max(
      0,
      Math.floor(Number.isFinite(seconds) ? seconds : 0)
    )
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0')
  }

  const marks = {
    play: '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M8 5.5 19 12 8 18.5Z"/></svg>',
    pause:
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6.5v11m6-11v11"/></svg>',
    replay:
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5.2 11a7 7 0 1 1 2.2 6.1M5.2 6v5h5"/></svg>'
  }

  function mountClip (frame, { src, poster, credit: creditText = 'Sample footage', title = 'Sample spotlight', muted = false }) {
    const reel = document.createElement('div')
    reel.className = 'sht-reel'
    reel.innerHTML =
      '<div class="reel-picture"><span class="reel-corner" aria-hidden="true"></span><button type="button" class="reel-overlay" aria-label="Play dance" hidden><span aria-hidden="true"></span></button><p class="reel-status" role="status">Preparing the dance…</p></div>' +
      '<div class="reel-transport"><button type="button" data-reel="play" aria-label="Play dance" disabled><span aria-hidden="true"></span></button><label class="reel-position"><span class="sr-only">Dance playback position</span><input type="range" min="0" max="1" step="0.1" value="0" disabled></label><span class="reel-time" aria-hidden="true">0:00 / 0:00</span><button type="button" data-reel="sound" aria-label="Mute dance" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10h4l5-4v12l-5-4H4zm12-1.5q3 3.5 0 7"/><path class="reel-sound-cut" d="m4 4 16 16"/></svg></button><button type="button" data-reel="full" aria-label="Enter fullscreen" hidden><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></button></div>'
    const video = document.createElement('video')
    video.poster = poster
    video.preload = 'metadata'
    video.playsInline = true
    video.setAttribute('playsinline', '')
    video.setAttribute('aria-label', title)
    video.muted = muted
    const find = selector => reel.querySelector(selector)
    find('.reel-picture').prepend(video)
    const overlay = find('.reel-overlay'),
      status = find('.reel-status')
    const play = find('[data-reel=play]'),
      icon = play.firstElementChild
    const seek = find('input'),
      time = find('.reel-time'),
      mute = find('[data-reel=sound]')
    const full = find('[data-reel=full]')
    const credit = document.createElement('p')
    credit.className = 'spotlight-credit'
    credit.textContent = creditText
    frame.append(reel, credit)
    frame.hidden = false

    const abort = new AbortController()
    let objectUrl = null, ready = false, audioMix = null;
    const fullscreen = () =>
      document.fullscreenElement === reel ||
      video.webkitDisplayingFullscreen === true
    full.hidden = !(
      (document.fullscreenEnabled && reel.requestFullscreen) ||
      typeof video.webkitEnterFullscreen === 'function'
    )

    function paint () {
      const duration = Number.isFinite(video.duration) ? video.duration : 0
      const current = video.ended
        ? duration
        : Number.isFinite(video.currentTime)
        ? video.currentTime
        : 0
      const paused = video.paused || video.ended
      const playLabel = !paused
        ? 'Pause dance'
        : video.ended
        ? 'Replay dance'
        : 'Play dance'
      const mark = !paused ? 'pause' : video.ended ? 'replay' : 'play'
      if (icon.dataset.mark !== mark) {
        icon.dataset.mark = mark
        icon.innerHTML = overlay.firstElementChild.innerHTML = marks[mark]
      }
      play.setAttribute('aria-label', playLabel)
      overlay.setAttribute('aria-label', playLabel)
      overlay.hidden = !ready || !paused
      if (overlay.hidden && document.activeElement === overlay)
        play.focus({ preventScroll: true })
      play.disabled = !ready
      seek.disabled = !ready || !duration
      seek.max = duration || 1
      seek.value = current
      seek.style.setProperty(
        '--reel-progress',
        (duration ? Math.min(100, (current / duration) * 100) : 0) + '%'
      )
      seek.setAttribute(
        'aria-valuetext',
        clock(current) + ' of ' + clock(duration)
      )
      time.textContent = clock(current) + ' / ' + clock(duration)
      mute.setAttribute(
        'aria-label',
        video.muted ? 'Unmute dance' : 'Mute dance'
      )
      mute.setAttribute('aria-pressed', String(video.muted))
      full.setAttribute(
        'aria-label',
        fullscreen() ? 'Exit fullscreen' : 'Enter fullscreen'
      )
    }

    function enableAudioMix() {
      const Context = window.AudioContext || window.webkitAudioContext;
      // A browser can block media routing for local-file or cross-origin URLs.
      if (!Context || src.endsWith('/encore-louder.mp4') || !/^https?:$/.test(location.protocol) ||
          !(objectUrl || (video.currentSrc && new URL(video.currentSrc).origin === location.origin))) return;
      try {
        if (!audioMix) {
          const ctx = new Context();
          const gain = ctx.createGain(), headroom = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
          gain.gain.value = 1.41;
          headroom.gain.value = .94;
          limiter.threshold.value = -5;
          limiter.knee.value = 4;
          limiter.ratio.value = 8;
          limiter.attack.value = .004;
          limiter.release.value = .10;
          const from = ctx.createMediaElementSource(video);
          from.connect(gain);gain.connect(limiter);limiter.connect(headroom);headroom.connect(ctx.destination);
          audioMix = {ctx,from,gain,limiter,headroom};
        }
        if (audioMix.ctx.state !== 'running') audioMix.ctx.resume()?.catch(()=>{});
      } catch (_) {}
    }
    function togglePlay() {
      if (!ready) return
      if (!video.paused && !video.ended) {
        video.pause()
        return
      }
      if (video.ended) video.currentTime = 0
      status.hidden = true;
      enableAudioMix();
      video.play()?.catch(() => {
        if (abort.signal.aborted) return
        status.hidden = false
        status.textContent = 'Tap Play to try again.'
      })
    }
    play.addEventListener('click', togglePlay)
    overlay.addEventListener('click', togglePlay)
    seek.addEventListener('input', () => {
      if (!ready) return
      video.currentTime = Number(seek.value)
      paint()
    })
    mute.addEventListener('click', () => {
      video.muted = !video.muted
      paint()
    })
    full.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement === reel) await document.exitFullscreen()
        else if (video.webkitDisplayingFullscreen)
          video.webkitExitFullscreen?.()
        else if (document.fullscreenEnabled && reel.requestFullscreen)
          await reel.requestFullscreen()
        else video.webkitEnterFullscreen?.()
      } catch (_) {
        try {
          video.webkitEnterFullscreen?.()
        } catch (_) {}
      }
    })
    document.addEventListener('fullscreenchange', paint, {
      signal: abort.signal
    })
    for (const event of [
      'play',
      'pause',
      'ended',
      'timeupdate',
      'seeking',
      'seeked',
      'volumechange',
      'webkitbeginfullscreen',
      'webkitendfullscreen'
    ])
      video.addEventListener(event, paint)
    video.addEventListener('loadedmetadata', () => {
      ready = true
      status.hidden = true
      paint()
    })
    video.addEventListener('error', () => {
      if (abort.signal.aborted) return
      ready = false
      status.hidden = false
      status.textContent =
        'The dance couldn’t load. Go back and reopen the spotlight to retry.'
      paint()
    })
    // The hosted static preview can ignore byte ranges. A same-origin blob
    // gives Safari seekable bytes without starting playback or exposing a URL.
    if (location.protocol === 'https:' && typeof fetch === 'function') {
      fetch(src, { signal: abort.signal, credentials: 'same-origin' })
        .then(response => {
          if (!response.ok) throw new Error('Encore unavailable')
          return response.blob()
        })
        .then(bytes => {
          if (abort.signal.aborted) return
          objectUrl = URL.createObjectURL(
            new Blob([bytes], { type: 'video/mp4' })
          )
          video.src = objectUrl
        })
        .catch(() => {
          if (!abort.signal.aborted) video.src = src
        })
    } else video.src = src
    paint()

    return () => {
      abort.abort()
      if (document.fullscreenElement === reel)
        document.exitFullscreen()?.catch(() => {})
      if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.()
      video.pause()
      video.removeAttribute('src')
      video.load()
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (audioMix) { audioMix.from.disconnect(); audioMix.ctx.close()?.catch(()=>{}); audioMix=null; }
    }
  }
  function mount (frame, options) {
    const clips = options.clips?.filter(clip => clip.src) || []
    if (clips.length < 2) return mountClip(frame, clips[0] || options)
    const choices = document.createElement('div')
    choices.className = 'spotlight-choices'
    choices.setAttribute('role', 'group')
    choices.setAttribute('aria-label', 'Choose a Spotlight clip')
    const stage = document.createElement('div')
    stage.className = 'spotlight-stage'
    frame.append(choices, stage)
    frame.hidden = false
    let active = -1, dispose
    const select = i => {
      if (active === i) return
      const muted = stage.querySelector('video')?.muted || false
      dispose?.()
      stage.replaceChildren()
      active = i
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)))
      dispose = mountClip(stage, { ...clips[i], muted })
    }
    const buttons = clips.map(({label, title}, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = label
      b.setAttribute('aria-label', label + ': ' + title)
      b.addEventListener('click', () => select(i))
      choices.append(b)
      return b
    })
    select(0)
    return () => { dispose?.(); choices.remove(); stage.remove() }
  }
  window.SHT_SPOTLIGHT = Object.freeze({ mount })
})()
