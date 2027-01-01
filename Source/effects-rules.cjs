const assert = require('node:assert/strict')
const { readEngine } = require('./bundle.cjs')
function run() {
  function setup() {
    newGame({
      ...defaultSetup(),
      layout: true,
      role: 'both',
      human: true,
      rooms: [
        { id: 3325, r: 0 },
        { id: 3313, r: 0 },
        { id: 3357, r: 1 }
      ]
    })
    g.round = 1
    g.units = []
    g.seq = 0
    g.side = 'H'
    g.phase = 'play'
    g.points = 4
    field = Array.from({ length: 12 }, () => Array(36).fill('.'))
    viewCache.clear()
  }
  setup()
  const barbarian = add('barbarian', 3, 4)
  add('knuckle', 3, 3)
  activate(barbarian)
  barbarian.buff.push('Backlash')
  applySkill(barbarian, 'rage', barbarian)
  barbarian.fury = true
  assert.equal(pool(barbarian, 'ARM'), 'BB')
  assert.ok(lineup(barbarian).includes('fury'))
  g.pending.push({ kind: 'h' })
  finish()
  assert.ok(isRaging(barbarian))
  g.pending.length = 0
  finish()
  assert.equal(g.active, null)
  assert.equal(pool(barbarian, 'ARM'), 'BBB')
  assert.deepEqual(barbarian.buff, ['Backlash'])
  assert.equal(barbarian.fury, false)
  assert.ok(!lineup(barbarian).includes('fury'))
  console.log('Rage · blocking choices, normal armor, retained Backlash and discarded strike passed')
  const oldTest = test
  function attack(a, b, stars, guard, drops = '') {
    test = (t, s) => ({ ...oldTest(t, s), total: guard })
    g.incoming = { src: a.id, k: 'strike', tgt: [b.id], attack: { ...oldTest(a, 'ATT'), total: stars, drops } }
    try {
      resolveAttack()
    } finally {
      test = oldTest
    }
    return g.log.find((l) => l.def).def.resolved
  }
  for (const source of ['Backlash', 'Fury’s Blood', 'Burning Chitin', 'gear', 'boo', 'none']) {
    for (const diff of [-1, 0, 1]) {
      setup()
      const unit = add('knuckle', 3, 3),
        bear = add(source === 'boo' ? 'boo' : 'bear', 4, 3)
      add('pal', 1, 1)
      add('tower', 8, 8)
      if (source === 'gear')
        equip(
          bear,
          relics.find((c) => c.fx === 'backlash')
        )
      else if (!['boo', 'none'].includes(source)) bear.buff.push(source)
      const d = attack(unit, bear, 2, 2 + diff)
      const reflected = source !== 'none' && diff === 1
      assert.equal(!!d.backlash, reflected, source)
      assert.equal(!!d.attackerDefeated, reflected)
      assert.equal(unit.hp, reflected ? 0 : 1)
      assert.equal(g.power, diff < 0 ? 1 : 0)
    }
  }
  setup()
  const druid = add('druid', 4, 4)
  activate(druid)
  applySkill(druid, 'briar', druid)
  const anchor = shiftSpots(druid)[0]
  applySkill(druid, 'shift', druid, anchor)
  assert.equal(druid.type, 'bear')
  assert.ok(hasBacklash(druid))
  const kobold = add('knuckle', 6, 4)
  assert.ok(attack(kobold, druid, 1, 3).attackerDefeated)
  console.log(
    'Backlash · Bear after shapeshift, equipment, Boo Booty, all buffs, ties, defeat and Power passed'
  )
  setup()
  const caster = add('fighter', 3, 5),
    victim = add('iron', 6, 5)
  add('tower', 4, 5)
  add('pal', 5, 5)
  field[4][5] = '*'
  assert.ok(offerControl(caster, victim, 3, -1))
  assert.ok(controlSpots(currentControl()).every((p) => range(caster, p) < 3 && vacant(victim, p.x, p.y)))
  assert.ok(controlSpots(currentControl()).some((p) => p.x === 4 && p.y === 4))
  g = JSON.parse(JSON.stringify(g))
  const moved = $id(victim.id)
  chooseControl({ x: 4, y: 5 })
  assert.ok(currentControl(), 'occupied cannot land')
  chooseControl({ x: 5, y: 4 })
  assert.ok(has(moved, 'Fire'))
  assert.equal(moved.uses, 0)
  assert.ok(!currentControl())
  setup()
  const src = add('rogue', 1, 5),
    large = add('bear', 2, 5)
  for (const line of field) line[5] = '#'
  assert.ok(offerControl(src, large, 5))
  assert.ok(controlSpots(currentControl()).every((p) => p.x < 4 && range(src, { ...p, n: 2 }) > 1))
  chooseControl()
  assert.equal(large.x, 2)
  const shell = add('slow', 1, 2)
  shell.buff.push('Shell')
  const roller = add('roller', 1, 1)
  const moves = controlSpots({ src: roller.id, id: shell.id, sign: 1, count: 6, shell: true })
  assert.ok(moves.some((p) => p.hit))
  assert.ok(moves.every((p) => p.path.slice(0, -1).every((q) => heroes().every((t) => range(q, t) !== 1))))
  console.log(
    'Control · legal endpoints, walls, lava, occupied bases, 2×2, skip, shell stop and saved queue passed'
  )
  setup()
  const healer = add('fighter', 3, 5),
    patient = add('druid', 4, 5),
    target = add('rex', 2, 5)
  healer.buff.push('Healer')
  patient.hp -= 2
  patient.bad.push('Cold')
  attack(healer, target, 3, 0, 'h')
  assert.equal(g.pending.length, 2)
  resolveDrop('clear', patient, 'Cold')
  resolveDrop('heal', patient)
  assert.deepEqual(patient.bad, [])
  assert.equal(patient.hp, patient.max - 1)
  patient.buff = ['Healer']
  healer.buff = []
  attack(healer, target, 3, 0, 'h')
  assert.equal(g.pending.length, 1)
  resolveDrop('heal', patient)
  patient.hp -= 2
  reward(loot[0])
  resolveDrop('heal', patient)
  assert.equal(patient.hp, patient.max - 1)
  assert.equal(g.pending.length, 0)
  console.log('Healer · two independent hearts, recipient-only buff and single sacrifice passed')
}
new Function('assert', readEngine() + '\n;(' + run.toString() + ')()')(assert)
