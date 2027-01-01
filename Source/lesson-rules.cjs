const assert = require('node:assert/strict')
const { readEngine } = require('./bundle.cjs')
function run() {
  for(const role of ['H','C','both']){
  const m = practiceMatch(role)
  // Check every combination of initiative roller and reward timing.
  for (const path of [0, 1, 2, 3]) {
    let choices = path
    m.reset()
    for (const [i, l] of m.lessons.entries()) {
      try {
        l.observe?.()
        const target = l.target?.()
        const tiles = l.tiles?.()
        if (tiles && target) assert.ok(tiles.some((p) => p.x === target.x && p.y === target.y))
        if (l.versus) l.versus()
        if (l.targets && target) assert.ok(l.targets().includes(target))
        const alt = l.alternative ? choices & 1 : 0
        if (l.alternative) choices >>= 1
        l.run?.(alt, target && { x: target.x, y: target.y })
        for (const u of live()) {
          assert.ok(fits(u, u.x, u.y))
          for (const v of live()) if (u !== v) assert.ok(range(u, v) > 0, 'Overlapping bases')
        }
        assert.equal(practiceFace, null)
      } catch (e) {
        console.log(
          i,
          l.title,
          g.phase,
          g.side,
          g.pending.map((p) => p.kind),
          live().map((t) => [t.type, t.hp, t.x, t.y]),
          g.log.slice(0, 2).map((l) => l.msg)
        )
        throw e
      }
    }
    assert.equal(g.winner, role==='C'?'Consul':'Heroes')
  }
  console.log('Practice match',role,'passed. Steps',m.lessons.length)
  }
}
new Function('assert', readEngine('setup', 'lesson-match') + '\n;(' + run.toString() + ')()')(assert)
