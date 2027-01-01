// The Android WebView loads the viewer and game first. Each model and scan can
// then be read on demand. Keep the resource names in sync with GameActivity.
const fs = require('node:fs')
const path = require('node:path')
const { root } = require('./bundle.cjs')

function splitPage(source, emit) {
  const start = source.indexOf('<script>')
  const body = start + '<script>'.length
  const modelsAt = source.indexOf('const MODELS=', body)
  const artAt = source.indexOf('const ART=', modelsAt)
  const artEnd = source.indexOf('};', artAt)
  const end = source.indexOf('</script>', body)
  if (start < 0 || modelsAt <= body || artAt <= modelsAt || artEnd <= artAt || end <= artEnd) {
    throw new Error(
      'Expected the viewer, models and artwork in an inline script. Run npm run build:web first.'
    )
  }

  const models = JSON.parse(
    source
      .slice(modelsAt + 'const MODELS='.length, artAt)
      .trim()
      .replace(/;$/, '')
  )
  const images = JSON.parse(source.slice(artAt + 'const ART='.length, artEnd + 1))
  for (const [key, row] of Object.entries(models)) {
    const name = 'piece-' + key + '.js'
    emit(name, 'globalThis.dungeonPiece(' + JSON.stringify(name) + ',' + JSON.stringify(row[1]) + ')')
    row[1] = name
  }

  const prefix = 'data:image/webp;base64,'
  for (const [key, uri] of Object.entries(images)) {
    if (!uri.startsWith(prefix)) throw new Error('Expected a WebP image for ' + key)
    // These twelve images also become canvas textures and must stay inline.
    if (/^atlas-(6[4-9]|7[0-5])-0$/.test(key)) continue
    const name = 'art-' + key + '.webp'
    emit(name, Buffer.from(uri.slice(prefix.length), 'base64'))
    images[key] = name
  }

  const scripts = {
    'Studio.js': source.slice(body, modelsAt),
    'Models.js': 'const MODELS=' + JSON.stringify(models) + ';',
    'Art.js': 'const ART=' + JSON.stringify(images) + ';',
    'Engine.js': "'use strict';\n" + source.slice(artEnd + 2, end)
  }
  for (const [name, code] of Object.entries(scripts)) {
    new Function(code)
    emit(name, code)
  }
  const tags = Object.keys(scripts)
    .map((file) => '<script src="' + file + '"></script>')
    .join('\n')
  return source.slice(0, start) + tags + source.slice(end + '</script>'.length)
}

function mobileAssets(dir, source, pageName = 'Play.html') {
  function emit(name, content) {
    if (!/^[a-zA-Z0-9_-]+\.(js|html|webp)$/.test(name)) throw new Error('Unexpected resource ' + name)
    fs.writeFileSync(path.join(dir, name), content)
  }
  fs.mkdirSync(dir, { recursive: true })
  emit(pageName, splitPage(source, emit))
}

if (require.main === module) {
  const source = path.join(root, 'Play.html')
  if (!process.argv[2]) throw new Error('Pass the output directory for the WebView assets.')
  if (!fs.existsSync(source)) throw new Error('Missing Play.html. Run npm run build:web first.')
  mobileAssets(process.argv[2], fs.readFileSync(source, 'utf8'))
}

module.exports = { mobileAssets, splitPage }
