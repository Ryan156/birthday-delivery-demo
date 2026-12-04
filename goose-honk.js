'use strict'
;(() => {
  const goose = document.getElementById('goose')
  const samples = window.GOOSE_HONK_SAMPLES || []
  if (!samples.length) return
  const prefix = 'data:audio/wav;base64,'
  const players = samples.map(data => {
    const clip = new Audio(prefix + data)
    clip.preload = 'auto'
    clip.volume = 0.76
    return clip
  })
  let bag = [],
    previous = -1,
    active = null
  goose?.addEventListener('click', () => {
    if (!bag.length) {
      bag = players.map((_, i) => i)
      for (let i = bag.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1))
        ;[bag[i], bag[k]] = [bag[k], bag[i]]
      }
      if (bag.length > 1 && bag[0] === previous)
        [bag[0], bag[1]] = [bag[1], bag[0]]
    }
    previous = bag.shift()
    try {
      if (active) active.pause()
      const clip = (active = players[previous])
      clip.currentTime = 0
      clip.play()?.catch(() => {})
    } catch {}
  })
  // Decode the local samples independently of music. Start the audio context
  // on the story's opening gesture so later animation frames can play a cue.
  const Context = window.AudioContext || window.webkitAudioContext
  const decoded = []
  let context = null,
    storySound = null
  function prepare () {
    if (active) {
      active.pause()
      active = null
    }
    if (!Context) return
    try {
      if (!context) {
        context = new Context()
        samples.forEach((data, i) => {
          const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0))
          context.decodeAudioData(
            bytes.buffer,
            b => {
              decoded[i] = b
            },
            () => {}
          )
        })
      }
      if (context.state !== 'running') context.resume()?.catch(() => {})
    } catch {}
  }
  function stop () {
    if (storySound) {
      try {
        storySound.stop()
      } catch {}
      storySound = null
    }
  }
  function play (i) {
    if (document.hidden || context?.state !== 'running' || !decoded[i]) return
    stop()
    try {
      const sound = context.createBufferSource(),
        gain = context.createGain()
      sound.buffer = decoded[i]
      gain.gain.value = 0.83
      sound.connect(gain)
      gain.connect(context.destination)
      sound.onended = () => {
        if (storySound === sound) storySound = null
        sound.disconnect()
        gain.disconnect()
      }
      sound.start()
      storySound = sound
    } catch {}
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (active) {
        active.pause()
        active = null
      }
      stop()
    }
  })
  window.GOOSE_HONKS = Object.freeze({ prepare, play, stop })
})()
