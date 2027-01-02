// The Android host sends only a state and numbers. These local links are consumed by GameActivity.
window.dungeonUpdates = (() => {
  const route = 'https://appassets.androidplatform.net/game/update/'
  const panel = document.createElement('dialog')
  panel.id = 'updatePanel'
  panel.setAttribute('aria-labelledby', 'updateTitle')
  document.body.append(panel)
  let state = '', version = '', bytes = 0, dismissed = '', shown = '', closedCheck = false
  let retryAt = 0
  const mb = value => Math.round(value / 1000000) + ' MB'
  const busy = () => ['downloading', 'verifying', 'staging', 'installing'].includes(state)
  const onTitle = () => modal.open && modal.classList.contains('titleScreen')
  function dismiss() {
    if (state === 'checking') closedCheck = true
    dismissed = version
    if ($('guideTip').parentElement===panel) document.body.append($('guideTip'))
    $('guideTip').hidden=true
    panel.close()
    shown = ''
  }
  function back() {
    if (!panel.open) return false
    if (!busy()) dismiss()
    return true
  }
  panel.oncancel = e => { e.preventDefault(); back() }
  panel.onclick = e => {
    if (e.target.closest('[data-later]')) dismiss()
  }

  function render() {
    const retryTime = state === 'limited' && retryAt > 0
      ? new Date(retryAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
      : ''
    const messages = {
      available: ['Update available', 'Download from GitHub and confirm the update in Android. Android may ask you to allow installs from Dungeon Explore the first time.', 'Update now', 'download'],
      downloading: ['Downloading', 'Keep Dungeon Explore open.'],
      verifying: ['Checking update', 'Verifying the download and game signature…'],
      staging: ['Preparing update', 'Sending the verified update to Android…'],
      installing: ['Installing', 'Tap Update when Android asks. Reopen the game when it finishes.'],
      cached: ['Update ready', 'The download is ready. Confirm the update in Android.', 'Install update', 'install'],
      permission: ['Allow updates', 'Android needs permission to install updates from Dungeon Explore. You can return to the game and update later.', 'Settings', 'install'],
      blocked: ['Install blocked', 'Android blocked this update. Your game and saves are unchanged.', 'Retry', 'install'],
      installSpace: ['Storage full', 'Free some space and try installing again.', 'Try again', 'install'],
      failed: ['Install stopped', 'Android couldn’t finish the update. Retry with the same download.', 'Try again', 'install'],
      checking: ['Checking', 'Looking for a newer version on GitHub…'],
      current: ['Up to date', 'You have the latest version.'],
      limited: ['Checks paused', 'GitHub has paused update checks. Try again ' + (retryTime ? 'after ' + retryTime : 'in a minute') + '. You can keep playing.'],
      offline: ['Check failed', 'Couldn’t reach the GitHub release. You can still play offline.', 'Try again', 'check'],
      retry: ['Download failed', 'Check your connection and try again. Your game is unchanged.', 'Retry', 'download'],
      space: ['Storage full', 'Free some space on your phone and try again.', 'Retry', 'download'],
      invalid: ['Update rejected', 'The file did not match this game. Nothing was installed.', 'Check again', 'check']
    }
    const [heading, text, action, command] = messages[state]
    const detail = version ? 'v' + version + '  ·  ' + mb(bytes) : 'Android  ·  v__VERSION__'
    const link = (label, target, theme = '') =>
      '<a class="cutGem ' + theme + '" href="' + route + target + '">' + label + '</a>'
    const later = '<button class="cutGem" type="button" data-later>' +
      (state === 'current' || state === 'limited' ? 'Done' : state === 'checking' ? 'Close' : 'Later') + '</button>'
    const controls = state === 'downloading' ? link('Cancel', 'cancel') : busy() ? '' :
      later + (action ? link(action, command, 'ruby') : '')
    if ($('guideTip').parentElement===panel) document.body.append($('guideTip'))
    $('guideTip').hidden=true
    panel.innerHTML = courtTitle(heading, 'paladin', 'mageart') +
      '<section class="updateCard"><strong>' + detail + '</strong><p>' + text + '</p>' +
      (state === 'downloading' ? '<progress max="100" value="0" aria-label="Download"></progress><output></output>' : '') +
      '</section>' + (controls ? '<div class="updateButtons">' + controls + '</div>' : '')
    panel.querySelector('h2').id = 'updateTitle'
    hydrate(panel)
    shown = state
    if (!panel.open) panel.showModal()
  }

  function title() {
    if (!state || !onTitle()) return
    const choices = modal.querySelector('.openingChoices')
    let check = choices.querySelector('.updateCheck')
    if (!check) {
      const label = choices.querySelector('small')
      check = document.createElement('a')
      check.className = 'updateCheck'
      check.href = route + 'check'
      label.replaceWith(check)
      check.append(label, document.createElement('span'))
      check.onclick = e => {
        dismissed = ''
        if (version) {
          e.preventDefault()
          render()
        }
      }
    }
    const current = state === 'latest' || state === 'current'
    check.classList.toggle('upToDate', current)
    check.lastChild.textContent = version ? 'Update available' : current ? 'Up to date' : 'Check for updates'
    check.setAttribute('aria-label', check.firstChild.textContent +
      (current ? ', up to date. Check again' : ', ' + check.lastChild.textContent))
    if (!document.hidden && version && version !== dismissed && !panel.open) render()
  }

  function receive(next, offered = '', size = 0, done = 0) {
    if (offered && !/^\d+\.\d+\.\d+$/.test(offered)) return
    if (next === 'limited') retryAt = Number.isSafeInteger(done) ? done : 0
    state = next
    version = offered
    bytes = size
    if (['idle', 'latest', 'checking', 'current', 'limited', 'offline', 'invalid', 'cancelled'].includes(next)) version = ''
    if (next === 'checking') closedCheck = false
    else if (closedCheck) {
      closedCheck = false
      dismissed = version
      title()
      return
    }
    if (next === 'latest') {
      title()
      return
    }
    if (next === 'idle' || next === 'cancelled') {
      if (panel.open) dismiss()
      title()
      return
    }
    if (!onTitle()) return
    if (next === 'downloading') {
      if (shown !== next) render()
      const percent = Math.min(100, Math.floor(done * 100 / size))
      panel.querySelector('progress').value = percent
      panel.querySelector('output').textContent = mb(done) + ' / ' + mb(size) + '  ·  ' + percent + '%'
      return
    }
    title()
    if (shown !== next && (panel.open || ['checking', 'current', 'limited', 'offline', 'invalid'].includes(next))) render()
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) title() })
  return { title, receive, back }
})()
