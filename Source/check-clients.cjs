// The Android scenarios need the local content pack. Keep npm test independent of it.
const { spawnSync } = require('node:child_process')
const { root } = require('./bundle.cjs')
const { phonePage } = require('./phone.cjs')

function checkPhone() {
  try {
    phonePage()
    require.resolve('playwright-core')
  } catch (error) {
    console.error(
      error.code === 'MODULE_NOT_FOUND' ? 'Install the browser tools with npm ci.' : error.message
    )
    return 1
  }

  const result = spawnSync(
    process.execPath,
    ['--test', '--test-concurrency=1', '--test-timeout=240000', 'Source/*-test.cjs'],
    { cwd: root, stdio: 'inherit' }
  )
  if (result.error) throw result.error
  return result.status ?? 1
}

process.exitCode = checkPhone()
