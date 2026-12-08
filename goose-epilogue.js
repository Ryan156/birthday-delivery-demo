'use strict'
;(() => {
  const stage = document.getElementById('sht-epilogue')
  if (!stage) return
  const film = document.getElementById('film')
  const title = document.getElementById('shot-title')
  const controls = [film?.querySelector('.story'), film?.querySelector('.film-controls')].filter(Boolean)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let played = false, honkTimer = 0, endTimer = 0, oldInert = []
  stage.tabIndex = -1
  stage.setAttribute('role', 'region')
  stage.setAttribute('aria-label', 'Goose post-credits scene. Gallery controls return when it finishes.')
  function leave () {
    if (stage.hidden) return
    const restoreFocus = document.activeElement === stage
    stage.hidden = true
    stage.setAttribute('aria-hidden', 'true')
    controls.forEach((element, i) => { element.inert = oldInert[i] })
    clearTimeout(honkTimer)
    clearTimeout(endTimer)
    window.GOOSE_HONKS?.stop()
    if (restoreFocus && film?.dataset.shot === 'finale') title?.focus({ preventScroll: true })
  }
  function enter (allRead) {
    if (!allRead || played || motion.matches || document.hidden) return
    played = true
    oldInert = controls.map(element => element.inert)
    controls.forEach(element => { element.inert = true })
    stage.hidden = false
    stage.removeAttribute('aria-hidden')
    stage.focus({ preventScroll: true })
    window.GOOSE_HONKS?.prepare()
    honkTimer = setTimeout(() => {
      if (!stage.hidden && !document.hidden) window.GOOSE_HONKS?.play(1)
    }, 4100)
    endTimer = setTimeout(leave, 6200)
  }
  motion.addEventListener?.('change', event => { if (event.matches) leave() })
  window.SHT_EPILOGUE = Object.freeze({enter, leave})
})()
