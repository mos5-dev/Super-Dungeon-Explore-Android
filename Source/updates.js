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
  const busy = () => ['downloading', 'verifying', 'staging', 'installing'].includes(state)
  const onTitle = () => modal.open && modal.classList.contains('titleScreen')
  function dismiss() {
    if (state === 'checking') closedCheck = true
    dismissed = version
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
      available: ['Update available', 'Download from GitHub and confirm in Android. The first time, Android may ask you to allow installs from Dungeon Explore.', 'Update now', 'download'],
      downloading: ['Downloading', 'Keep Dungeon Explore open.'],
      verifying: ['Checking update', 'Verifying the download and game signature…'],
      staging: ['Preparing update', 'Getting the update ready for Android…'],
      installing: ['Installing', 'Tap Update when Android asks. Reopen the game when it finishes.'],
      cached: ['Update ready', 'Your download is ready. Android will ask you to confirm.', 'Install update', 'install'],
      permission: ['Allow updates', 'Allow installs from Dungeon Explore in Android settings, then return here. You can also save the APK.', 'Settings', 'install'],
      blocked: ['Install blocked', 'Android blocked the installer. You can save the verified APK and open it yourself.', 'Save APK', 'save'],
      installSpace: ['Storage full', 'Free some space on your phone, then try installing again.', 'Try again', 'install'],
      failed: ['Install stopped', 'Android couldn’t finish the update. Try again or save the APK.', 'Try again', 'install'],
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
    const fallback = command === 'install' ? link('Save APK', 'save', 'saveApk') : ''
    const controls = state === 'downloading' ? link('Cancel', 'cancel') : busy() ? '' :
      later + (action ? link(action, command, 'ruby') : '')
    panel.innerHTML = courtTitle(heading, 'paladin', 'mageart') +
      '<section class="updateCard"><strong>' + detail + '</strong><p>' + text + '</p>' +
      (state === 'downloading' ? '<progress max="100" value="0" aria-label="Download"></progress><output></output>' : '') +
      '</section>' + (controls ? '<div class="updateButtons">' + controls + '</div>' : '') + fallback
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
    check.lastChild.textContent = version ? 'Update available' : 'Check for updates'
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
    if (['idle', 'checking', 'current', 'offline', 'invalid', 'cancelled'].includes(next)) version = ''
    if (next === 'checking') closedCheck = false
    else if (closedCheck) {
      closedCheck = false
      dismissed = version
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
