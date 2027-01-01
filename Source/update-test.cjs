const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

// Exercise the same state messages the Android host sends without leaving the local game.
phoneTest('updates', async ({ page, run, ensure, tap, shot }) => {
  const next = '0.10.0'
  const status = (state, version = next, done = 0) =>
    page.evaluate(args => window.dungeonUpdates.receive(...args), [state, version, 197000000, done])
  const open = () => page.locator('#updatePanel').evaluate(el => el.open)
  const layout = async () => {
    // Android resizes the content area and the game applies its orientation class on the next frame.
    await page.waitForFunction(() => ['updatePanel', 'popup'].every(id => {
      const p = document.getElementById(id)
      return !p.open || p.scrollWidth <= p.clientWidth + 1
    }), null, { timeout: 2000 })
    await ensure('Array.from(document.querySelectorAll("#updatePanel a,#updatePanel button")).every(b=>b.clientHeight>=42)')
  }
  await page.evaluate(() => {
    window.updateTaps = []
    document.addEventListener('click', e => {
      const a = e.target.closest('a')
      if (!a || e.defaultPrevented) return
      e.preventDefault()
      window.updateTaps.push(a.href)
    })
  })
  const route = async (target, button = '#updatePanel') => {
    await tap(button + ' a[href$="/' + target + '"]')
    assert.equal(await run('window.updateTaps.pop()'), 'https://appassets.androidplatform.net/game/update/' + target)
  }
  const save = await run('localStorage.getItem(saveKey)')
  await status('idle', '')
  await shot('title')
  assert.equal(await open(), false)
  await route('check', '#popup')
  await status('checking', '')
  await status('current', '')
  await tap('#updatePanel button')
  await status('available')
  await layout()
  await shot('offer')
  assert.equal(await run('dungeonBack()'), 'update')
  assert.equal(await open(), false)
  await tap('.updateCheck')
  await route('download')
  await status('downloading', next, 98500000)
  await ensure('document.querySelector("#updatePanel progress").value===50')
  await shot('progress')
  await route('cancel')
  await status('cancelled')
  assert.equal(await open(), false)
  await status('available')
  await route('download')
  await status('cached')
  await route('save')
  await status('verifying')
  await status('ready')
  await ensure('document.querySelector("#updatePanel p").textContent.includes("Dungeon-Explore-v0.10.0.apk")')
  await shot('downloads')
  await route('downloads')
  await status('manual')
  await layout()
  await tap('[data-later]')
  await status('idle', '')
  await tap('[data-do="startGame"]')
  await status('available', '0.10.1')
  assert.equal(await open(), false, 'A late result cannot cover setup or a match')
  await run('homeScreen()')
  assert.equal(await open(), true)
  await ensure('getComputedStyle(document.querySelector("#updatePanel p")).color==="rgb(53, 24, 42)"')
  await page.setViewportSize({width: 680, height: 320})
  await status('ready')
  await layout()
  await shot('landscape')
  await page.setViewportSize({width: 320, height: 570})
  for (const state of ['ready','cached','saved','storage','space','retry','saveFailed','invalid','offline']) {
    await status(state, state === 'offline' ? '' : next)
    await layout()
  }
  await shot('offline')
  await tap('[data-later]')
  await status('available', 'bad"<img>')
  assert.equal(await open(), false)
  assert.equal(await run('localStorage.getItem(saveKey)'), save)
  await ensure('modal.open&&modal.classList.contains("titleScreen")')
})
