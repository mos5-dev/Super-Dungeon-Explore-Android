// These checks run on a source-only checkout without dependencies or a content pack.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const { Script } = require('node:vm')
const { version, checkSources, scripts } = require('./bundle.cjs')
const { splitPage } = require('./mobile-assets.cjs')
const source = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8')

test('Android, npm and the visible version labels agree', () => {
  const lock = require('../package-lock.json')
  assert.equal(require('../package.json').version, version)
  assert.equal(lock.version, version)
  assert.equal(lock.packages[''].version, version)
  assert.match(source('shell.html'), /Android v__VERSION__<\/title>/)
  assert.match(source('session.js'), /Android · __VERSION__<\/small>/)
})

test('the full script list parses together and all styles are included', () => {
  checkSources()
  const code = scripts.map((name) => source(name + '.js')).join('\n;\n')
  new Script("'use strict';\n" + code.replaceAll('__VERSION__', version))
})

test('each gallery entry identifies a distinct model', () => {
  const models = require('./miniatures/models.json')
  const entries = Object.values(require('./lineup.json')).flat()
  assert.ok(entries.length > 0)
  assert.equal(new Set(entries).size, entries.length)
  for (const key of entries) assert.ok(Object.hasOwn(models, key), key)
})

test('the WebView loads dependencies in order and keeps large assets out of the page', () => {
  const image = 'data:image/webp;base64,' + Buffer.from('fixture').toString('base64')
  const models = { demo: ['Demo', 'payload'] }
  const art = { cover: image, 'atlas-64-0': image }
  const input = [
    '<script>const Studio = {};',
    'const MODELS=' + JSON.stringify(models) + ';',
    'const ART=' + JSON.stringify(art) + ';',
    'const ready = true;</script>'
  ].join('\n')
  const files = new Map()
  const page = splitPage(input, (name, bytes) => files.set(name, bytes))
  const order = Array.from(page.matchAll(/<script src="([^"]+)"><\/script>/g), (m) => m[1])
  assert.deepEqual(order, ['Studio.js', 'Models.js', 'Art.js', 'Engine.js'])
  assert.equal(page.includes('payload'), false)
  assert.equal(files.get('piece-demo.js'), 'globalThis.dungeonPiece("piece-demo.js","payload")')
  assert.match(files.get('Models.js'), /"piece-demo\.js"/)
  assert.equal(files.get('art-cover.webp').toString(), 'fixture')
  assert.ok(files.get('Art.js').includes(image))
  assert.equal(files.has('art-atlas-64-0.webp'), false)
  assert.ok(files.get('Engine.js').includes('const ready = true;'))
  assert.throws(() => splitPage(page, assert.fail), /inline script/)
})
