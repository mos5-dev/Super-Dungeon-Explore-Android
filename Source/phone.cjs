// Each scenario gets its own Chrome profile. Only save screenshots when REF is set.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const { pathToFileURL } = require('node:url')
const { root } = require('./bundle.cjs')

function phonePage() {
  const file = path.resolve(process.env.PHONE || path.join(root, 'Play.html'))
  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(
      'Missing game page at ' +
        file +
        '. Set PHONE to the extracted assets/Play.html or run npm test for the source-only checks.'
    )
  }
  return pathToFileURL(file).href
}

function phoneTest(
  name,
  scenario,
  { width = 390, height = 844, deviceScaleFactor = 1, timeout = 12000 } = {}
) {
  test(name, async (t) => {
    const url = phonePage()
    const { chromium } = require('playwright-core')
    const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
    t.after(() => browser.close())
    const viewport = { width, height }
    const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor })
    page.setDefaultTimeout(timeout)
    page.setDefaultNavigationTimeout(60000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.stack || error.message))
    page.on('console', (message) => {
      if (/SecurityError|Tainted canvases|Missing miniature/.test(message.text())) {
        errors.push(message.text().slice(0, 200))
      }
    })
    const run = (expression) => page.evaluate(expression)
    const ensure = async (expression) => assert.ok(await run(expression), expression)
    const tap = (selector) => page.locator(selector).first().tap()
    const command = (action, parent = '#popup') => tap(parent + ' [data-do="' + action + '"]')
    const shot = async (label, delay = 210) => {
      if (!process.env.REF) return
      const folder = path.resolve(process.env.REF, name)
      fs.mkdirSync(folder, { recursive: true })
      await page.waitForTimeout(delay)
      const file = label.replace(/[^a-z0-9_. -]/gi, '_') + '.jpg'
      await page.screenshot({ path: path.join(folder, file), scale: 'css', quality: 92 })
    }

    await page.goto(url)
    await scenario({ page, viewport, run, ensure, tap, command, shot, errors })
    assert.deepEqual(errors, [])
  })
}

// Shared interactions for the three box-selection scenarios.
function shelfTest(name, scenario) {
  phoneTest(name, async (context) => {
    const { page, run, ensure, command, tap } = context
    const back = () => run('dungeonBack()')
    const fits = () =>
      ensure(
        'modal.scrollWidth <= modal.clientWidth + 1 && modal.scrollHeight <= modal.clientHeight + 1 && ' +
          '[...modal.querySelectorAll("img")].every(image => image.src)'
      )
    const options = (id) =>
      page.locator('select[id="' + id + '"] option').evaluateAll((items) => items.map((o) => o.value))
    const select = (id, value) => page.locator('select[id="' + id + '"]').selectOption(value)
    const team = async (role, size) => {
      await command('chooseTeam')
      await command('role ' + role)
      await command('size6 ' + size)
    }
    const addHero = async (key) => {
      await command('previewHero ' + key, '.partygrid')
      await tap('#pickToggle')
    }
    await scenario({ ...context, back, fits, options, select, team, addHero })
  })
}

module.exports = { phoneTest, shelfTest, phonePage }
