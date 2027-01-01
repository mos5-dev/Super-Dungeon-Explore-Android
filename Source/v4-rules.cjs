const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine('setup')
function cases() {
  let seed = 1049
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  let total = 0
  const valid = () => {
    for (const a of live()) {
      assert.ok(fits(a, a.x, a.y), a.name + ' in wall')
      for (const t of footprint(a)) assert.equal(at(t.x, t.y).id, a.id, 'overlap')
    }
  }
  for (const n of [2, 3, 5])
    for (const role of ['H', 'C', 'both'])
      for (let pass = 0; pass < 6; pass++) {
        const map = []
        for (const pair of shuffle(tilePairs.slice()).slice(0, n)) {
          map.push({ id: pickOne(pair), r: Math.floor(Math.random() * 4), ...pickOne(freeEdges(map)) })
        }
        for (const axis of ['col', 'row']) {
          const low = Math.min(...map.map((t) => t[axis]))
          map.forEach((t) => (t[axis] -= low))
        }
        newGame({
          ...defaultSetup(),
          draft: true,
          layout: true,
          role,
          human: role !== 'H',
          team: shuffle(roster.slice()).slice(0, n),
          rooms: map,
          sites: pickOne(armies(n))
        })
        assert.equal(g.place, role === 'H' ? 'start' : 'sites')
        while (g.place !== 'ready') {
          const options = placementOptions()
          assert.ok(options.length)
          if (g.place === 'start') assert.ok(options.every((p) => p.d >= 1 && p.d <= 4))
          putPiece(pickOne(options))
          runPlacement()
        }
        valid()
        assert.equal(new Set(sites().map(roomOf)).size, n)
        assert.equal(
          new Set(
            live()
              .filter((t) => t.type === 'chest')
              .map(roomOf)
          ).size,
          n
        )
        assert.equal(heroes().length, n)
        assert.ok(heroes().every((h) => h.pot === 1 && adjacentStart(h, h)))
        roundStart()
        if (g.phase === 'spawn') {
          fill()
          startInit()
        }
        valid()
        assert.equal(g.phase, 'initiative')
        for (const [i, { col, row }] of map.entries()) {
          assert.equal(roomIndex(col * 12, row * 12), i)
          for (const [dx, dy] of [
            [1, 0],
            [0, 1]
          ]) {
            if (roomIndex((col + dx) * 12, (row + dy) * 12) < 0) continue
            const x = 12 * col + (dx ? 11 : 5),
              y = 12 * row + (dy ? 11 : 5)
            assert.ok(sight({ x, y }, { x: x + dx, y: y + dy }))
            assert.ok(edge(x, y, x + dx, y + dy))
            assert.ok(!edge(x - 2 * dy, y - 2 * dx, x + dx - 2 * dy, y + dy - 2 * dx))
            assert.ok(fits({ n: 2 }, x, y))
          }
        }
        total++
      }
  console.log(
    total,
    'drafts completed through first spawning across 2, 3 and 5 heroes, all roles, orientations and both axes.'
  )
  const clean = () => {
    newGame({ ...defaultSetup(), role: 'H', layout: true })
    g.units = []
    g.phase = 'play'
    g.round = 1
    g.points = 4
    field = Array.from({ length: 12 }, () => Array(12).fill('.'))
    viewCache.clear()
  }
  clean()
  const ranger = add('ranger', 1, 5),
    foe = add('iron', 3, 5),
    site = add('tower', 5, 5)
  activate(ranger)
  assert.ok(targets(ranger, 'missile').includes(site))
  assert.ok(sight(ranger, site))
  foe.x = 2
  assert.ok(legal(ranger, 'missile'))
  assert.ok(legal(ranger, 'sparkle'))
  foe.x = 3
  field[5][4] = '#'
  viewCache.clear()
  assert.ok(!sight(ranger, site))
  field[5][4] = '.'
  field[4].fill('#')
  field[6].fill('#')
  viewCache.clear()
  assert.ok(!paths(ranger).has(key(4, 5)))
  equip(
    ranger,
    relics.find((c) => c.fx === 'fly')
  )
  assert.ok(paths(ranger).has(key(4, 5)) && !paths(ranger).has(key(3, 5)))
  delete ranger.gear.R
  recalc(ranger)
  assert.ok(!paths(ranger).has(key(4, 5)))
  foe.side = 'H'
  assert.ok(paths(ranger).has(key(4, 5)) && !paths(ranger).has(key(3, 5)))
  clean()
  const pal = add('pal', 4, 4)
  add('knuckle', 5, 4)
  add('iron', 4, 5)
  assert.ok(!paths(pal, 1).has(key(5, 5)))
  clean()
  const a = add('ranger', 1, 5),
    tower = add('tower', 5, 5)
  activate(a)
  add('knuckle', 3, 5)
  add('iron', 4, 5)
  add('priest', 5, 4)
  add('gouger', 5, 6)
  add('mage', 4, 4)
  assert.equal(area(a, 'sparkle', tower).length, 4)
  assert.ok(act(a, 'sparkle', tower))
  assert.equal(a.left, 1)
  const rolls = g.log.filter((l) => l.def && l.msg.includes('Sparkle Burst'))
  assert.equal(rolls.length, 4)
  assert.equal(new Set(rolls.map((l) => l.atk)).size, 1)
  assert.equal(new Set(rolls.map((l) => l.def)).size, 4)
  console.log(
    'Ranger, Missile adjacency, enemy sight lines, walls, Fly, passage, four defenses and friendly exclusions passed.'
  )
}
new Function('assert', code + '\n;(' + cases.toString() + ')()')(assert)
