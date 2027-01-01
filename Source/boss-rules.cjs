const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine()
function suite() {
  function reset(boss = 'star', manual = false) {
    newGame({ ...defaultSetup(), layout: true, human: manual, boss })
    g.units = []
    g.seq = 0
    g.round = 3
    g.phase = 'play'
    g.side = 'H'
    g.points = 4
    field = Array.from({ length: 12 }, () => Array(36).fill('.'))
    add('pal', 4, 5)
    add('mage', 3, 5)
    add('fighter', 2, 5)
    add('tower', 28, 5)
  }
  function hit(b, k = 'strike', stars = 15) {
    const a = actor()
    g.incoming = { src: a.id, tgt: [b.id], attack: { total: stars, drops: '' }, k }
    resolveAttack()
  }
  function check() {
    const cells = new Set()
    for (const a of live()) {
      assert.ok(fits(a, a.x, a.y), a.name + ' in wall')
      for (const p of footprint(a)) {
        const id = key(p.x, p.y)
        assert.ok(!cells.has(id), a.name + ' overlaps')
        cells.add(id)
      }
    }
  }
  for (const type of ['star', 'roxor']) {
    const star = type === 'star'
    reset(type)
    g.power = 31
    roundStart()
    let b = $id(g.boss)
    assert.equal(g.phase, 'initiative')
    assert.equal(b.type, type)
    assert.ok(heroes().every((t) => has(t, star ? 'Fire' : 'Slow')))
    assert.ok(heroes().every((t) => range(t, b) >= 10))
    assert.equal(enemies().length, 1)
    assert.equal(activationLimit(b), 2)
    assert.equal(spawns('wyrm').length, 0)
    sites()[0].hp = 0
    assert.equal(activationLimit(b), 1)
    assert.equal(b.max, star ? 8 : 10)
    if (star) {
      assert.ok(b.fly && immune(b, 'Knockdown'))
    } else {
      assert.ok(immune(b, 'Poison') && pool(b, 'ARM') === '2RRG')
      first('C')
      activate(b)
      assert.ok(!legal(b, 'strike') && choosingForm(b))
      assert.ok(act(b, 'fireform', b) && b.left === 4 && !choosingForm(b))
      assert.equal(pool(b, 'ATT'), '1RRG')
      assert.ok(!immune(b, 'Poison'))
      assert.ok(!act(b, 'rockform', b))
    }
    reset(type, true)
    const old = { x: 6, y: 5, n: 2 },
      spot = { x: 18, y: 5 }
    const copy = add(star ? 'wyrm' : 'beetle', 32, 3, { uses: 1 })
    copy.hp = 1
    const close = add('knuckle', 17, 5)
    const adjacent = add('gouger', 5, 4)
    deployBoss(type, old)
    b = $id(g.boss)
    activate($id(1))
    const id = g.boss,
      hp = b.max / 2,
      actions = actor().left
    b.hp = hp + 2
    b.bad = ['Stun']
    hit(b)
    assert.ok(!g.timeout)
    hit(b)
    assert.equal(b.hp, hp)
    assert.deepEqual(b.bad, [])
    assert.ok(g.relocate)
    assert.ok(bossSquares(b).some((q) => q.x === spot.x && q.y === spot.y))
    moveBoss(b, g.relocate, spot)
    assert.equal(b.id, id)
    assert.equal(b.hp, hp)
    assert.equal(actor().left, actions)
    assert.ok(!g.relocate && g.timeoutDone && g.bossNotice.rows.length === 3)
    assert.equal(
      g.bossNotice.rows.reduce((n, o) => n + o.placed, 0),
      6
    )
    assert.ok(g.bossNotice.rows.some((o) => o.moved === 1))
    assert.equal(copy.uses, 1)
    assert.equal(copy.hp, copy.max)
    const expected = star ? { wyrm: 2, whelp: 2, hatch: 2 } : { beetle: 1, hound: 2, burning: 3 }
    for (const [k, n] of Object.entries(expected)) {
      const batch = enemies().filter((a) => a.type === k)
      assert.equal(batch.length, n)
      assert.ok(batch.every((a) => a.timeoutBoss === id && range(old, a) === 1))
    }
    check()
    if (star) assert.ok(!has(close, 'Fire') && has(adjacent, 'Fire'))
    else assert.ok(has($id(1), 'Knockdown') && !has($id(3), 'Knockdown'))
    const count = g.seq
    hit(b)
    timeout()
    assert.equal(g.seq, count)
    assert.equal(b.hp, hp - 1)
    hit(b, 'coup')
    assert.equal(g.winner, 'Heroes')
    assert.equal(b.hp, 0)
    assert.ok(!g.bossNotice && !g.relocate)
    assert.equal(enemies().length, 0)
    assert.equal(g.active, null)
    roundStart()
    continueRound()
    deployBoss(type, old)
    moveBoss(b, old, spot)
    timeout()
    assert.equal(g.phase, 'over')
    assert.equal(g.seq, count)
    assert.equal(g.boss, id)
    reset(type)
    deployBoss(type, old)
    activate($id(1))
    b = $id(g.boss)
    hit(b, 'coup')
    assert.ok(!g.winner && g.timeout && g.bossNotice && b.hp===Math.floor(b.max/2))
    // Surrounded: use the nearest open squares even beyond the adjacent ring.
    reset(type)
    deployBoss(type, spot)
    b = $id(g.boss)
    for (let y = 4; y < 8; y++) for (let x = 5; x < 9; x++) if (x !== 6 || y !== 5) field[y][x] = '#'
    timeoutEvent(b, old)
    check()
    assert.equal(
      g.bossNotice.rows.reduce((n, r) => n + r.placed, 0),
      6
    )
    console.log(
      type,
      'entry, distance, powers, Timeout roster, restored survivors, crowded summons, lethal rescue and victory passed'
    )
  }
  reset('star')
  deployBoss('star', { x: 20, y: 5 })
  g.side = 'C'
  const minion = add('gouger', 4, 6)
  activate(minion)
  $id(1).bad = []
  hit($id(1))
  assert.ok(has($id(1), 'Fire'))
  reset('roxor')
  deployBoss('roxor', { x: 20, y: 5 })
  g.side = 'C'
  const b = $id(g.boss)
  activate(b)
  assert.ok(act(b, 'fireform', b) && act(b, 'magmaform', b) && b.buff.includes('Backlash'))
  assert.deepEqual(mods.riddle, { fx: 'Weak' })
  assert.equal(effectRadius('volcano'), 3)
  assert.equal(actions.spray[3], 5)
  assert.deepEqual(mods.tail, { sweep: 2, fx: 'Knockdown' })
  assert.deepEqual(mods.smash, { extra: 'G', massive: true })
  assert.equal(mods.cuddle.fx, 'Immobile Weak')
  assert.equal(mods.thwomp.push, 5)
  assert.equal(mods.bite.lance, 6)
  assert.equal(mods.feast.extra, 'R')
  assert.ok(profiles.gut.tough && profiles.gut.cold)
  assert.ok(mods.bash.massive && mods.bash.extra === '1' && mods.javelin.fx === 'Fire')
  console.log('Burning Blades, Magma and named attacks for both bosses, Rex, Rock Gut and Herald passed')
}
new Function('assert', code + '\n;(' + suite.toString() + ')()')(assert)
