// Supplied first edition v1.5 rulebook, pp. 12–15, 17, 20 and 28–31.
const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine()
function suite() {
  function reset(size=3,human=true) {
    const team = ['pal','mage','ranger','hex','fighter'].slice(0,size)
    newGame({...defaultSetup(),team,human,layout:true})
    assert.ok(!kingRules(g.setup))
    g.units=[]
    g.seq=0
    g.phase='play'
    g.round=2
    g.points=4
    field=Array.from({length:12},()=>Array(size*12).fill('.'))
    viewCache.clear()
    team.forEach((id,i)=>add(id,i+1,5))
    add('tower',size*12-4,5)
    g.power=14
    return heroes()[0]
  }
  // A Delve ends spawning at 16-Bit, even with a live spawning point.
  let h=reset(2,false)
  hurt(sites()[0],h)
  assert.equal(g.power,15)
  assert.equal(g.enemyCards.length,0)
  roundStart()
  const mini=$id(g.boss)
  assert.equal(mini.type,g.setup.minis[0])
  assert.equal(g.phase,'initiative')
  assert.equal(activationLimit(mini),2)
  mini.hp=1
  timeout()
  assert.ok(!g.timeout)
  hurt(mini,h)
  assert.equal(g.winner,'Heroes')
  // A Crawl unlocks a mini-boss at 16-Bit, with no Loot upgrade.
  h=reset()
  hurt(sites()[0],h)
  assert.equal(g.power,15)
  assert.ok(!g.level&&!g.offer)
  roundStart()
  assert.equal(g.phase,'spawn')
  assert.ok(!g.boss)
  // A Siege draws once per surviving hero at the first Super!, then resumes.
  h=reset(5)
  heroes().at(-1).hp=0
  const lieutenant=add('rex',12,4)
  g.power=30
  activate(h)
  const before=g.deck.length
  hurt(sites()[0],h)
  assert.equal(g.phase,'offer')
  assert.equal(g.offer.length,4)
  assert.equal(g.power,0)
  assert.ok(g.overcharge)
  const card=g.offer[0]
  pickLoot(card)
  assert.equal(g.phase,'play')
  assert.equal(actor(),h)
  assert.equal(g.deck.length,before-1)
  assert.ok(effects(lieutenant).includes(card))
  assert.ok(effects(add('gouger',9,7)).includes(card))
  assert.ok(!effects(sites()[0]).includes(card))
  g.power=30
  hurt(sites()[0],h)
  assert.equal(g.power,31)
  assert.ok(!g.offer)
  deployBoss('star',{x:23,y:5})
  assert.ok(!effects($id(g.boss)).includes(card))
  h=reset(5,false)
  g.power=30
  hurt(sites()[0],h)
  assert.equal(g.enemyCards.length,1)
  // A banked skull can be spent once, even when spawning has stopped.
  h=reset()
  const t=add('rex',7,4)
  t.bad=['Fire','Poison']
  g.nextSkulls=1
  roundStart()
  assert.ok(!spendSkull(h,'Fire'))
  assert.ok(spendSkull(t,'Fire'))
  assert.deepEqual(t.bad,['Poison'])
  assert.ok(!spendSkull(t,'Poison'))
  g.nextSkulls=1
  deployBoss('star',{x:23,y:5})
  roundStart()
  assert.equal(g.phase,'spawn')
  assert.ok(spendSkull(t,'Poison'))
  startInit()
  assert.equal(g.skulls,0)
  // Fire advances Loot on monsters only. Breaking Immobile grants temporary immunity.
  h=reset()
  const target=add('rex',9,5)
  addCondition(target,'Immobile')
  hurt(target,null)
  assert.equal(g.power,14)
  assert.equal(g.meter,1)
  addCondition(target,'Immobile')
  assert.ok(!has(target,'Immobile')&&immune(target,'Immobile'))
  hurt(h,h)
  assert.equal(g.meter,1)
  g.side='C'
  activate(target)
  assert.equal(actor(),target)
  assert.ok(!immune(target,'Immobile'))
  h=reset()
  h.bad=['Choke']
  assert.equal(unavailable(h,0,heroes()[1]),'')
  assert.ok(unavailable(h,0,h).includes('Choke'))
  const ranger=heroes()[2]
  add('knuckle',ranger.x,ranger.y+1)
  activate(ranger)
  assert.ok(legal(ranger,'missile'))
  h=reset()
  activate(h)
  assert.ok(act(h,'run',h))
  h.left=2
  assert.ok(!legal(h,'strike'))
  // Errata p. 46. Smoke affects only friends, travels with them and expires
  // when the caster next activates. It does not block sight across the board.
  h=reset()
  const rogue=add('rogue',1,6),foe=add('knuckle',2,6)
  activate(rogue)
  assert.ok(act(rogue,'bam',rogue))
  assert.ok(hidden(h)&&!hidden(foe)&&!rogue.cloud)
  h.x=9
  assert.ok(hidden(h))
  g.active=null
  rogue.uses=0
  activate(rogue)
  assert.ok(!hidden(h))
  h=reset()
  const flinger=add('flinger',6,5),friend=add('knuckle',3,6),ally=add('gouger',4,6)
  g.side='C'
  activate(flinger)
  assert.ok(!targets(flinger,'smoke').includes(h))
  assert.ok(act(flinger,'smoke',friend))
  assert.ok(hidden(friend)&&hidden(ally)&&!hidden(heroes()[2]))
  assert.ok(!flinger.cloud&&sight(flinger,h))
  hurt(flinger,h)
  assert.ok(!hidden(friend))
  console.log('First edition 1.5 passed. Delve, Crawl, Siege, skull cures, shared Loot, Fire, Immobile, Choke, Missile, Run and both Smoke augments.')
}
new Function('assert',code+'\n;('+suite.toString()+')()')(assert)
