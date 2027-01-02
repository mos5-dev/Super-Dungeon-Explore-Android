// Source order is explicit. The final script initializes the table after every
// feature has registered its data, listeners and drawing helpers.
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const engine = [
  'data',
  'foundry',
  'releases',
  'forest',
  'board',
  'loot',
  'combat',
  'consul',
  'abilities',
  'control',
  'manor',
  'wilds',
  'classic',
  'explore',
  'conversions'
]
function readEngine(...extra) {
  return [...engine, ...extra]
    .map((file) => fs.readFileSync(path.join(__dirname, file + '.js'), 'utf8'))
    .join('\n;\n')
}
const scripts = [
  ...engine,
  'floor',
  'cards',
  'table',
  'ui',
  'pc',
  'equipment',
  'tracker',
  'expansions',
  'deck-view',
  'setup',
  'clan-panel',
  'hero-picker',
  'action-prompts',
  'table-panels',
  'tooltips',
  'reference',
  'touch',
  'initiative',
  'android',
  'skill-preview',
  'party-potions',
  'aim',
  'range',
  'zoom',
  'conditions',
  'review',
  'replay',
  'rulebook',
  'lesson-match',
  'tutorial',
  'demonstrations',
  'commands',
  'updates',
  'session'
]
const styles = [
  'style',
  'components',
  'battle',
  'cards',
  'theme',
  'desktop',
  'tooltips',
  'touch',
  'initiative',
  'potions',
  'finale',
  'skill-preview',
  'party-potions',
  'aim',
  'range',
  'targets',
  'rulebook',
  'review',
  'replay',
  'clan-panel',
  'hero-picker',
  'tutorial',
  'expansions',
  'deck-view',
  'guild',
  'adventure',
  'tabletop',
  'updates',
  'playtest'
]
const manifest = fs.readFileSync(path.join(root, 'Android/AndroidManifest.xml'), 'utf8')
const version = manifest.match(/android:versionName="(\d+\.\d+\.\d+)"/)?.[1]
if (!version) throw new Error('Expected a three-part versionName in Android/AndroidManifest.xml')

function checkSources() {
  const files = [...scripts.map((name) => name + '.js'), ...styles.map((name) => name + '.css')]
  const listed = new Set(files)
  if (listed.size !== files.length) throw new Error('Duplicate script or stylesheet in bundle.cjs')
  const actual = new Set(
    fs.readdirSync(__dirname).filter((name) => /\.(js|css)$/.test(name) && name !== 'viewer.min.js')
  )
  const missing = files.filter((name) => !actual.has(name))
  const extra = [...actual].filter((name) => !listed.has(name))
  if (missing.length) throw new Error('Missing sources: ' + missing.join(', '))
  if (extra.length) throw new Error('Unlisted sources in bundle.cjs: ' + extra.join(', '))
}

module.exports = { root, version, scripts, styles, checkSources, readEngine }
