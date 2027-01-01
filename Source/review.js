// Review never changes the actor, targeting state, resources or command list.
function reviewCard(unit) {
  if (!unit) return
  const team = unit.side === 'H' ? squad() : [unit]
  let index = team.indexOf(unit),
    back = false,
    zoom = 1
  const control = (key, text) => '<button type="button" data-review="' + key + '">' + text + '</button>'
  show('Review cards', '')
  modal.className = 'review'
  modal.innerHTML =
    '<div id="inspection"><header>' +
    (team.length > 1 ? control('prev', '‹') : '') +
    '<b aria-live="polite"></b>' +
    (team.length > 1 ? control('next', '›') : '') +
    btn('close', '×', '', '', 'Back to board') +
    '</header>' +
    '<div id="reviewPort"><div id="reviewSize"><div id="reviewCard"></div></div></div>' +
    '<footer>' +
    control('flip', 'Flip Card') +
    control('minus', '−') +
    control('fit', '100%') +
    control('plus', '+') +
    '</footer></div>'
  const root = $('inspection'),
    port = $('reviewPort'),
    size = $('reviewSize'),
    card = $('reviewCard')
  const key = (k) => root.querySelector('[data-review="' + k + '"]')
  function resize(value, from, to) {
    from = from || [port.clientWidth / 2, port.clientHeight / 2]
    to = to || from
    const x = (port.scrollLeft + from[0]) / zoom,
      y = (port.scrollTop + from[1]) / zoom
    zoom = Math.min(4, Math.max(1, value))
    size.style.width = zoom * 100 + '%'
    card.style.width = 100 / zoom + '%'
    card.style.transform = 'scale(' + zoom + ')'
    size.style.height = Math.ceil(card.offsetHeight * zoom) + 'px'
    port.scrollTo(x * zoom - to[0], y * zoom - to[1])
    port.classList.toggle('zoomed', zoom > 1)
    key('fit').textContent = Math.round(zoom * 100) + '%'
    key('minus').disabled = zoom <= 1
    key('plus').disabled = zoom >= 4
    $('guideTip').hidden = true
  }
  function paint(dir) {
    index = (index + dir + team.length) % team.length
    const a = team[index]
    root.querySelector('header b').textContent =
      a.name + (team.length > 1 ? ' · ' + (index + 1) + ' / ' + team.length : '')
    card.innerHTML = '<div class="reviewTags">' + tags(a) + '</div>' + cardRack(a, false, back, true)
    for (const button of card.querySelectorAll('button')) {
      button.removeAttribute('data-do')
      button.disabled = false
      if (!button.dataset.help) button.dataset.help = button.innerText.trim() || button.title
    }
    for (const item of card.querySelectorAll('[data-help]')) {
      if (item.tagName !== 'BUTTON') {
        item.tabIndex = 0
        item.setAttribute('role', 'button')
      }
    }
    hydrate(card)
    resize(1)
    port.scrollTo(0, 0)
  }
  const commands = {
    prev: () => paint(-1),
    next: () => paint(1),
    flip: () => {
      back = !back
      paint(0)
    },
    minus: () => resize(zoom / 1.4),
    plus: () => resize(zoom * 1.4),
    fit: () => resize(1)
  }
  root.onclick = (e) => {
    const button = e.target.closest('[data-review]')
    if (button) return commands[button.dataset.review]()
    if (card.contains(e.target)) {
      e.stopPropagation()
      hoverRule(e)
    }
  }
  root.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key) && zoom === 1 && team.length > 1) {
      e.preventDefault()
      paint(e.key === 'ArrowLeft' ? -1 : 1)
    } else if (['Enter', ' '].includes(e.key) && e.target.matches('[data-help]:not(button)')) {
      e.preventDefault()
      hoverRule(e)
    }
  }
  bindMagnifier(
    root,
    () => port,
    () => zoom,
    resize,
    null,
    team.length > 1 ? paint : null
  )
  paint(0)
  const observer = new ResizeObserver(() => {
    if (!port.isConnected) {
      observer.disconnect()
      return
    }
    if (port.clientWidth) resize(zoom)
  })
  observer.observe(port)
  observer.observe(card)
  key('flip').focus({ preventScroll: true })
}
function expandPanel() {
  const a = $id($('peek')?.dataset.hero) || actor() || readySource || squad()[0]
  if (a) return reviewCard(a)
  expandHand(!$('side').classList.contains('spread'))
}
