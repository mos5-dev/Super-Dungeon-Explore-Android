const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine('setup')
function verify() {
  const want = {
    bramble:{grobbit:1,frog:2,bill:4}, hollow:{sprout:1,wisp:2,turnip:2,mook:6},
    grabby:{priestz:1,prowler:2,pudge:2,swamp:6},shrine:{chunin:1,madoushi:1,kunoichi:2,yajiri:2,kaiken:3},
    grave:{necro:1,dust:2,knight:2,bone:6,rattle:4},
    pumpkin:{spider:1,witch:2,skullbat:4},
    tower: { knuckle: 3, gouger: 3, iron: 2, flinger: 2, priest: 1 },
    pile: { slow: 6, roller: 2, bomb: 2, crush: 1 },
    egg: { hatch: 2, whelp: 2, wyrm: 2 },
    whirl: { beetle: 1, hound: 2, burning: 3 }
  }
  assert.deepEqual(packs, want)
  let tested = 0
  for (const size of [2, 3, 5])
    for (const group of armies(size)) {
      newGame({ ...defaultSetup(), team: roster.slice(0, size), sites: group, layout: true, human: true })
      const expected = {}
      for (const site of group)
        for (const [type, n] of Object.entries(want[site]))
          expected[type] = (expected[type] || 0) + n / (['tower','grave','pile','hollow','grabby','shrine'].includes(site) ? 2 : 1)
      for (const type of Object.keys(supply)) {
        if (cards[type].tier) continue
        assert.equal(supplyLeft(type), expected[type] || 0, type)
        assert.ok(Number.isInteger(supplyLeft(type)))
      }
      roundStart()
      assert.equal(spawns('rex').length, 0)
      fill()
      for (const a of enemies()) {
        assert.ok(expected[a.type])
        assert.equal(supplyLeft(a.type), expected[a.type] - enemies().filter((t) => t.type === a.type).length)
        assert.equal(range(a, $id(a.summonedBy)), 1)
      }
      tested++
    }
  newGame({ ...defaultSetup(), sites: ['egg', 'pile', 'pile'], layout: true, human: true })
  roundStart()
  const egg = sites().find((x) => x.type === 'egg'),
    fromEgg = spawns('slow').find((p) => p.site === egg.id)
  assert.ok(fromEgg)
  assert.equal(spawn({ ...fromEgg, type: 'priest' }), false)
  assert.ok(spawn(fromEgg))
  assert.equal(spawn(fromEgg), false)
  assert.equal(g.budget[egg.id], 3)
  assert.equal(supplyLeft('slow'), 5)
  const slow = enemies()[0]
  assert.equal(slow.origin, 'pile')
  slow.hp = 0
  assert.equal(supplyLeft('slow'), 6)
  assert.equal(spawns('gel').length, 0)
  console.log(
    tested +
      ' legal pack combinations, printed inventories, legal cross-spawning, spent skulls and respawn limits passed.'
  )
  g.phase = 'play'
  g.units = []
  g.side = 'H'
  g.power = 0
  const mage = add('mage', 4, 5),
    pal = add('pal', 4, 6),
    foe = add('slow', 5, 5)
  assert.ok(!dangerous('magma') && !dangerous('wave'))
  assert.deepEqual(area(mage, 'wave', foe), [foe])
  assert.deepEqual(area(mage, 'magma', foe), [foe])
  assert.ok(area(mage, 'blast', foe).includes(pal))
  assert.ok(area(mage, 'acorn', foe, foe).includes(pal))
  assert.ok(dangerous('breath') && dangerous('cleave'))
  console.log('Magma Strike and Fire Wave exclude allies. Acorn Grenade and Backblast include them.')
}
new Function('assert', code + '\n;(' + verify.toString() + ')()')(assert)
