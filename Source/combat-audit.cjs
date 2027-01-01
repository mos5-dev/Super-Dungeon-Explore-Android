const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine('setup')
function cases() {
  const reset = (side = 'C', empty = true) => {
    newGame({
      ...defaultSetup(),
      layout: true,
      role: 'H',
      rooms: [
        { id: 3331, r: 0 },
        { id: 3313, r: 0 },
        { id: 3357, r: 1 }
      ]
    })
    g.units = []
    g.phase = 'play'
    g.side = side
    g.points = 4
    g.active = null
    g.spawners = ['tower', 'tower', 'whirl']
    g.pending = []
    if (empty) field = Array.from({ length: 12 }, () => Array(12).fill('.'))
    viewCache.clear()
  }
  randomDieIndex = () => 3
  reset('C', false)
  let shooter = add('bomb', 2, 5),
    t = add('pal', 4, 3),
    other = add('ranger', 5, 5)
  activate(shooter)
  assert.ok(!sight(shooter, other) && !sight(other, shooter))
  assert.ok(targets(shooter, 'cannon').includes(t) && !area(shooter, 'cannon', t).includes(other))
  assert.ok(!act(shooter, 'cannon', other))
  assert.ok(act(shooter, 'cannon', t))
  if (g.incoming) resolveAttack()
  assert.equal(g.log.filter((i) => i.def).length, 1)
  assert.ok(g.log.find((i) => i.def).shot)
  let tested = 0
  for (const id of tiles)
    for (let r = 0; r < 4; r++) {
      g.setup.rooms[0] = { id, r }
      buildBoard()
      for (let x = 0; x < 12; x++)
        for (let y = 0; y < 12; y++)
          for (let [dx, dy] of [
            [0, 1],
            [1, 0]
          ]) {
            if (
              !floor(x, y) ||
              floor(x + dx, y + dy) ||
              !floor(x + 2 * dx, y + 2 * dy) ||
              x + 2 * dx > 11 ||
              y + 2 * dy > 11
            )
              continue
            const p = { x, y, buff: [] },
              q = { x: x + 2 * dx, y: y + 2 * dy, buff: [] }
            assert.ok(!sight(p, q) && !sight(q, p))
            assert.ok(!attackSquare(p, 'magic', q) && !attackSquare(q, 'missile', p))
            tested++
          }
    }
  assert.ok(tested > 0)
  console.log('Blocked wall tests both ways:', tested, 'on 40 tile orientations. Cannon regression passed.')
  reset()
  const a = add('knuckle', 4, 5),
    victim = add('pal', 5, 5)
  const dice = () => pool(a, 'ATT', '', victim)
  add('knuckle', 3, 4)
  add('hatch', 6, 4)
  assert.equal(dice(), 'BBB')
  let m = add('priest', 4, 4)
  m.uses = 1
  assert.equal(dice(), 'BBBB')
  let spear = add('gouger', 7, 5)
  assert.equal(dice(), 'BBBBB')
  field[5][6] = '#'
  viewCache.clear()
  assert.equal(dice(), 'BBBB')
  field[5][6] = '.'
  viewCache.clear()
  m.hp = 0
  assert.equal(dice(), 'BBBB')
  add('iron', 6, 5)
  add('knuckle', 4, 6)
  add('knuckle', 5, 4)
  assert.equal(dice(), 'BBBBBB')
  activate(a)
  assert.ok(act(a, 'strike', victim))
  if (g.incoming) resolveAttack()
  assert.ok(g.log.find((i) => i.atk).atk.src.some(([k, v]) => k === 'Mob' && v === 'BBB'))
  console.log('Mob: target proximity, spent, defeated, Reach, wall, cap and actual dice passed.')
  reset('H')
  let d = add('iron', 4, 4),
    r = add('rogue', 6, 6),
    b = add('mage', 3, 3)
  const will = 'magic magma wave splash thorn frozen hobbled broken rubyMagic bolt batmagic alluring wink pachi pachiwave assassin pyre monkey vine rotwood cushion forceburst holdpose strangle splortFK winkFK'.split(' ')
  const dex = 'missile sparkle solar wibble bow sling hot javelin arrows seeker sticky stinging crossbow arrest shuriken harass crane knife3 bladeswind acornFK divineFK heartFK cannonFK oilFK wibbleFK'.split(' ')
  let count = 0
  for (let [k, [, , stat]] of Object.entries(actions))
    if (stat) {
      assert.equal(stat, will.includes(k) ? 'WILL' : dex.includes(k) ? 'DEX' : 'ATT', k)
      assert.equal(defenseStat(d, k), k==='sticky'?'DEX':'ARM', k)
      count++
    }
  assert.equal(defenseStat(r, 'curse'), 'WILL')
  assert.equal(defenseStat(r, 'magic'), 'DEX')
  for (const s of ['Immobile', 'Knockdown', 'Slow']) {
    r.bad = [s]
    assert.equal(defenseStat(r, 'magic'), 'ARM')
  }
  for (const [stat, e] of Object.entries({ DEX: 'Cold', ATT: 'Weak', WILL: 'Stun', ARM: 'Fragile' })) {
    b.bad = [e]
    assert.equal(test(b, stat).dice.filter((s) => s.discard).length, 1)
  }
  assert.ok(area(b, 'storm', b).includes(b) && !area(b, 'wave', d).includes(b))
  assert.ok(legal({ ...b, left: 3 }, 'missile'))
  console.log(count, 'attacks plus Curse, Dodge, Dangerous, Missile adjacency and four stat penalties passed.')
  for (let [k, u, v, ax, dx] of [
    ['magic', 'mage', 'priest', 'WILL', 'ARM'],
    ['missile', 'ranger', 'priest', 'DEX', 'ARM'],
    ['strike', 'pal', 'knuckle', 'ATT', 'ARM'],
    ['curse', 'fighter', 'iron', 'ATT', 'WILL'],
    ['magic', 'priest', 'ruby', 'WILL', 'DEX']
  ]) {
    reset(u === 'priest' ? 'C' : 'H')
    const unit = add(u, 3, 4),
      target = add(v, k === 'strike' ? 4 : 6, 4)
    activate(unit)
    assert.ok(act(unit, k, k === 'curse' ? unit : target), k)
    if (g.incoming) resolveAttack()
    const clash = g.log.find((i) => i.def)
    assert.deepEqual([clash.atk.stat, clash.def.stat], [ax, dx])
  }
  for (const [level, max] of [
    ['Easy', 1],
    ['Medium', 2],
    ['Hard', 4]
  ]) {
    reset()
    g.setup.difficulty = level
    const target = add('pal', 5, 5)
    target.hp = 50
    for (let [x, y] of [
      [5, 4],
      [4, 5],
      [5, 6],
      [6, 5]
    ]) {
      g.active = null
      const foe = add('knuckle', x, y)
      activate(foe)
      useOffense(foe, ['strike', target])
      if (g.incoming) resolveAttack()
    }
    let n = g.log.filter((i) => i.def).length
    console.log(level, 'same-target attacks:', n)
    assert.equal(n, max)
  }
}
new Function('assert', code + '\n;(' + cases.toString() + ')()')(assert)
