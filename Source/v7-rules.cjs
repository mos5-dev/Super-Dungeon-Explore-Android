const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine()
const suite = () => {
  const read = []
  let bytes = []
  window.crypto.getRandomValues = (b) => {
    assert.ok(bytes.length, 'Unexpected random draw')
    b[0] = bytes.shift()
    return b
  }
  assert.deepEqual(faces, { B: ['h', 0, 0, 1, 1, 2], R: ['p', 0, 1, 1, 2, 3], G: ['hp', 1, 2, 2, 3, 4] })
  // All accepted bytes and all four rejections go through the real sampler.
  bytes = Array.from({ length: 256 }, (_, i) => 255 - i)
  for (let i = 0; i < 252; i++) read.push(randomDieIndex())
  assert.equal(bytes.length, 0)
  for (let i = 0; i < 6; i++) assert.equal(read.filter((x) => x === i).length, 42)
  let triples = 0
  for (let i = 0; i < 216; i++) {
    bytes = [Math.floor(i / 36), Math.floor(i / 6) % 6, i % 6]
    const want = bytes.map((k) => faces.R[k]),
      r = roll('RRR')
    assert.equal(
      r.total,
      want.reduce((n, v) => n + (Number(v) || 0), 0)
    )
    assert.equal(r.drops, 'p'.repeat(want.filter((x) => x === 'p').length))
    if (r.drops === 'ppp') {
      triples++
      assert.equal(r.total, 0)
    }
  }
  assert.equal(triples, 1)
  bytes = [0, 1, 5]
  assert.equal(roll('BRG2', true).total, 2)
  console.log(
    'All 256 bytes, six equally sized buckets, 216 red triplets, fixed bonuses and printed faces passed.'
  )
  newGame({ ...defaultSetup(), layout: true, role: 'H', boss: 'roxor' })
  g.units = []
  g.phase = 'play'
  g.side = 'H'
  g.round = 1
  const ranger = add('ranger', 1, 5),
    slow = add('slow', 3, 5),
    mage = add('mage', 1, 6)
  add('tower', 6, 5)
  equip(
    ranger,
    loot.find((c) => c.name === 'Rune of the Panther')
  )
  equip(
    mage,
    relics.find((c) => c.fx === 'gold')
  )
  assert.equal(pool(ranger, 'DEX'), 'RRR')
  activate(ranger)
  ranger.pot = 0
  bytes = [0, 0, 0]
  assert.ok(act(ranger, 'missile', slow))
  assert.equal(g.log[0].atk.drops, 'ppp')
  assert.equal(g.log[0].atk.total, 0)
  assert.equal(g.log[0].def.total, 0)
  assert.equal(slow.hp, 1)
  assert.equal(ranger.pot, 0)
  assert.equal(g.pending.length, 0)
  // Slowpoke may Turtle for 2 fixed stars against a nonzero roll.
  bytes = [0, 0, 5]
  assert.ok(act(ranger, 'missile', slow))
  assert.equal(g.pending.filter((d) => d.kind === 'p').length, 2)
  g.pending = []
  g.active = null
  const start = g.deck.length
  activate(mage)
  bytes = [2, 4, 2, 4]
  const roll1 = test(mage, 'WILL'),
    other = test(ranger, 'WILL')
  assert.equal(roll1.owner, mage.name)
  assert.equal(roll1.penalty, 'Fool’s Gold')
  assert.equal(roll1.total, 1)
  assert.equal(roll1.dice.find((d) => d.discard).value, 2)
  assert.equal(other.penalty, '')
  finish()
  assert.equal(g.pending[0].reason, 'Ember Mage’s Fool’s Gold · End of activation')
  assert.equal(g.deck.length, start - 1)
  const discard = g.pending[0].c.name
  resolveDrop('discard')
  assert.ok(g.log[0].msg.includes(discard + ' without a benefit.'))
  console.log(
    'Ranger vs Slowpoke, a wound with two potions, Mage relic attribution, discard and reward passed.'
  )
}
new Function('assert', 'window', code + '\n;(' + suite.toString() + ')()')(assert, { crypto: {} })
