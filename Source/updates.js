// The Android host sends only a state and numbers. These local links are consumed by GameActivity.
window.dungeonUpdates = (() => {
  const route = 'https://appassets.androidplatform.net/game/update/'
  const panel = document.createElement('dialog')
  panel.id = 'updatePanel'
  panel.setAttribute('aria-labelledby', 'updateTitle')
  document.body.append(panel)
  let state = '', version = '', bytes = 0, dismissed = '', shown = '', closedCheck = false
  let apkName = ''
  const mb = value => Math.round(value / 1000000) + ' MB'
  const busy = () => ['downloading', 'verifying'].includes(state)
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
    const messages = {
      available: ['Update available', 'Download the game from GitHub, then open the verified APK in Downloads to finish updating.', 'Download', 'download'],
      downloading: ['Downloading', 'Keep Dungeon Explore open.'],
      verifying: ['Checking update', 'Verifying the download and game signature…'],
      cached: ['Download complete', 'Save the verified APK to finish updating through Android.', 'Save APK', 'save'],
      ready: ['Update ready', 'Open ' + apkName + ' in Downloads, then tap Update.', 'Open Downloads', 'downloads'],
      saved: ['Update saved', 'Open the APK where you saved it and tap Update.', 'Open Downloads', 'downloads'],
      manual: ['Update ready', 'Open the Dungeon Explore APK you saved in My Files, then tap Update.'],
      checking: ['Checking', 'Looking for a newer version on GitHub…'],
      current: ['Up to date', 'You have the latest version.'],
      offline: ['Check failed', 'Couldn’t reach the GitHub release. You can still play offline.', 'Try again', 'check'],
      retry: ['Download failed', 'Check your connection and try again. Your game is unchanged.', 'Retry', 'download'],
      space: ['Storage full', 'Free some space on your phone and try again.', 'Retry', 'download'],
      storage: ['Storage full', 'Free up space for the APK in Downloads and try again.', 'Save again', 'save'],
      invalid: ['Update rejected', 'The file did not match this game. Nothing was installed.', 'Check again', 'check'],
      saveFailed: ['Couldn’t save', 'Choose a folder on your phone and try again.', 'Save again', 'save']
    }
    const [heading, text, action, command] = messages[state]
    const detail = version ? 'v' + version + '  ·  ' + mb(bytes) : 'Android  ·  v__VERSION__'
    const link = (label, target, theme = '') =>
      '<a class="cutGem ' + theme + '" href="' + route + target + '">' + label + '</a>'
    const later = '<button class="cutGem" type="button" data-later>' +
      (state === 'current' || state === 'manual' ? 'Done' : state === 'checking' ? 'Close' : 'Later') + '</button>'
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

  function receive(next, offered = '', size = 0, done = 0, suffix = 0) {
    if (offered && !/^\d+\.\d+\.\d+$/.test(offered)) return
    if (next === 'ready') {
      const numbered = Number.isInteger(suffix) && suffix > 0 && suffix < 1000000
      apkName = 'Dungeon-Explore-Update' + (numbered ? ' (' + suffix + ')' : '') + '.apk'
    }
    state = next
    version = offered
    bytes = size
    if (['idle', 'latest', 'checking', 'current', 'offline', 'invalid', 'cancelled'].includes(next)) version = ''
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
    if (shown !== next && (panel.open || ['checking', 'current', 'offline', 'invalid'].includes(next))) render()
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) title() })
  return { title, receive, back }
})()
