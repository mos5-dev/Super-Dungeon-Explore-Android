// The book and inspection sheet own their own gestures. The map keeps its
// independent camera. Native scrolling pans the enlarged content with one finger.
function bindMagnifier(root, surface, scale, resize, prepare, swipe) {
  let pinch,
    start,
    blockUntil = 0
  function pair(touches) {
    const [a, b] = touches,
      r = surface().getBoundingClientRect()
    return {
      center: [(a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top],
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      zoom: scale()
    }
  }
  function consume(e) {
    if (e.cancelable) e.preventDefault()
    blockUntil = performance.now() + 460
    cancelHold()
  }
  root.addEventListener(
    'touchstart',
    (e) => {
      const p = e.touches
      if (p.length === 1) {
        blockUntil = 0
        start = swipe && scale() === 1 && surface()?.contains(e.target) ? [p[0].clientX, p[0].clientY] : null
        return
      }
      start = null
      if (p.length !== 2) return
      if (!surface()?.contains(p[0].target) && !prepare?.(p[0].target)) return
      consume(e)
      pinch = pair(p)
    },
    { passive: false }
  )
  root.addEventListener(
    'touchmove',
    (e) => {
      if (!pinch || e.touches.length !== 2 || !surface()) return
      consume(e)
      const current = pair(e.touches)
      resize((pinch.zoom * current.distance) / pinch.distance, pinch.center, current.center)
      pinch.center = current.center
    },
    { passive: false }
  )
  root.addEventListener(
    'touchend',
    (e) => {
      if (pinch) {
        consume(e)
        if (e.touches.length < 2) pinch = null
      }
      if (start && !e.touches.length) {
        const t = e.changedTouches[0],
          dx = t.clientX - start[0],
          dy = t.clientY - start[1]
        if (Math.abs(dx) > Math.max(46, 1.5 * Math.abs(dy))) {
          consume(e)
          swipe(dx < 0 ? 1 : -1)
        }
      }
      start = null
    },
    { passive: false }
  )
  root.addEventListener('touchcancel', () => {
    start = pinch = null
  })
  root.addEventListener(
    'click',
    (e) => {
      if (performance.now() < blockUntil && e.detail) {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    },
    true
  )
  root.addEventListener(
    'wheel',
    (e) => {
      const el = surface()
      if (!el?.contains(e.target) || (swipe && !e.ctrlKey)) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      resize(scale() * Math.exp(-e.deltaY * 0.002), [e.clientX - r.left, e.clientY - r.top])
    },
    { passive: false }
  )
}
