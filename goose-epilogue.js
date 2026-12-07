'use strict'
;(() => {
  const stage = document.getElementById('sht-epilogue')
  if (!stage) return
  const screen = document.getElementById('screen')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let played = false, honkTimer = 0, endTimer = 0
  function leave () {
    if (stage.hidden) return
    stage.hidden = true
    clearTimeout(honkTimer)
    clearTimeout(endTimer)
    window.GOOSE_HONKS?.stop()
  }
  function enter (allRead) {
    if (!allRead || played || motion.matches || document.hidden) return
    played = true
    stage.hidden = false
    window.GOOSE_HONKS?.prepare()
    honkTimer = setTimeout(() => {
      if (!stage.hidden && !document.hidden) window.GOOSE_HONKS?.play(1)
    }, 4100)
    endTimer = setTimeout(leave, 5500)
  }
  screen.addEventListener('pointerdown', leave, { capture: true, passive: true })
  screen.addEventListener('focusin', event => {
    if (event.target.id !== 'shot-title') leave()
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave() })
  motion.addEventListener?.('change', event => { if (event.matches) leave() })
  window.SHT_EPILOGUE = Object.freeze({enter, leave})
})()
