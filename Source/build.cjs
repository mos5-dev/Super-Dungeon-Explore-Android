// Build the offline WebView page using the local content pack.
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const { root, version, scripts, styles, checkSources } = require('./bundle.cjs')

const read = (file, encoding = 'utf8') => fs.readFileSync(path.join(__dirname, file), encoding)
const image = (file) => 'data:image/webp;base64,' + read(file, 'base64')
const inline = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')

function readTextures() {
  const files = fs
    .readdirSync(path.join(__dirname, 'textures'))
    .filter(
      (file) =>
        /^(shelf-|atlas-|manor-|figure-|status-|size[235]\.webp$|paint-(mat|cave))/.test(file) && file.endsWith('.webp')
    )
  if (!files.length) throw new Error('No game textures found in Source/textures.')
  return Object.fromEntries(files.map((file) => [file.slice(0, -5), image('textures/' + file)]))
}

function readRulebook(art) {
  // Page numbers are one-based. Additional sections follow the numbered original pages.
  const leaves = read('rulebook/Rulebook.md')
    .replace(/\r/g, '')
    .split(/^# Page (\d+)\n/gm)
    .slice(1)
  const pages = [null]
  function addPage(lines) {
    const n = pages.length
    art['book-' + n] = image('rulebook/' + n + '.webp')
    pages.push(lines)
  }
  for (let i = 0; i < leaves.length; i += 2) {
    if (Number(leaves[i]) !== pages.length) throw new Error('Missing rulebook page ' + pages.length)
    addPage(
      leaves[i + 1]
        .split('\n')
        .filter((line) => line.trim() && line !== '---' && !line.startsWith('[Original photograph]'))
    )
  }
  const library = JSON.parse(read('rulebook/library.json'))
  for (const [, lines] of library) addPage(lines)
  return (
    'const folioTitles=' +
    inline(library.map(([name]) => name)) +
    ';\nconst rulePages=' +
    inline(pages) +
    ';\n'
  )
}

function readModels() {
  const models = {}
  for (const [key, name] of Object.entries(require('./miniatures/models.json'))) {
    const glb = fs.readFileSync(path.join(root, 'Models', key, name + '.glb'))
    models[key] = [name, zlib.gzipSync(glb, { level: 4 }).toString('base64')]
  }
  return models
}

function bundleViewer() {
  const result = require('esbuild').buildSync({
    absWorkingDir: __dirname,
    entryPoints: ['viewer.mjs'],
    bundle: true,
    format: 'iife',
    globalName: 'Studio',
    minify: true,
    write: false
  })
  return result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
}

function build() {
  checkSources()
  const required = [
    'Source/textures',
    'Source/rulebook/Rulebook.md',
    'Source/rulebook/library.json',
    'Source/fonts',
    'Models'
  ]
  const missing = required.filter((file) => !fs.existsSync(path.join(root, file)))
  if (missing.length) {
    throw new Error(
      'Local content missing: ' +
        missing.join(', ') +
        '. See README.md or run npm test for the source-only checks.'
    )
  }
  const viewer = bundleViewer()
  const art = readTextures()
  const book = readRulebook(art)
  const code = (
    'const galleryGroups=' +
    inline(require('./lineup.json')) +
    ';\n' +
    scripts.map((name) => (name === 'rulebook' ? book : '') + read(name + '.js')).join('\n;\n')
  ).replaceAll('__VERSION__', version)
  new Function(code)

  const css = styles
    .map((name) => read(name + '.css'))
    .join('\n')
    .replace(
      /fontfile\(([^)]+)\)/g,
      (_, name) => 'url(data:font/woff2;base64,' + read('fonts/' + name + '.woff2', 'base64') + ')'
    )
  // mobile-assets.cjs splits these declarations into WebView resources.
  const html = read('shell.html')
    .replaceAll('__VERSION__', version)
    .replace('/*STYLE*/', () => css)
    .replace(
      '/*APP*/',
      () =>
        "'use strict';\n" +
        viewer +
        ';\nconst MODELS=' +
        inline(readModels()) +
        ';\nconst ART=' +
        JSON.stringify(art) +
        ';\n' +
        code
    )
  fs.writeFileSync(path.join(root, 'Play.html'), html)
  console.log('Built Play.html for Android ' + version + ' with ' + Object.keys(art).length + ' images.')
}

try {
  build()
} catch (error) {
  console.error(
    error.code === 'MODULE_NOT_FOUND'
      ? 'Install the build dependencies with npm ci. ' + error.message
      : error.message
  )
  process.exitCode = 1
}
