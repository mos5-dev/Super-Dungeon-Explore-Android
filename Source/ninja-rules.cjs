// Retail Super Ninja Ambush reference cards and the Classic encounter roster.
const assert = require('node:assert/strict')
const { readEngine } = require('./bundle.cjs')

function verify() {
  const elements = { brown:'Fire', jade:'Water', oni:'Air', oni2:'Spirit', master:'Void', infiltrator:'Earth', mystic:'Spirit' }
  function start(king=false) {
    const boxes = selectedBoxes([king?'SKing':'S012', 'SNinja'])
    const team = [...shrineParty, ...(king?['emerald']:['pal','mage'])]
    const sites = armies(team.length,boxes).find(row=>row.filter(k=>k==='shrine').length===4)
    newGame({...defaultSetup(), human:true, role:'both', layout:true, potions:0,
      boxes,team,sites,boss:king?'fk':'star',minis:['oni','oni'],elements})
  }

  start()
  const shrines=sites().filter(a=>a.type==='shrine')
  assert.deepEqual(shrines.map(a=>a.element),['Fire','Fire','Water','Water'])
  assert.ok(shrines.every(a=>miniatureFor(a)==='shrine'))
  assert.deepEqual(heroes().slice(0,3).map(a=>a.element),shrineParty.map(k=>elements[k]))
  roundStart()
  assert.ok(spawns('kaiken').some(p=>range($id(p.site),p)>2&&roomOf(p)===roomOf($id(p.site))))
  const atSite=(k,i)=>spawns(k).find(p=>p.site===shrines[i].id)
  // Spawn from the second pair first. Both halves of the pair share one limit.
  assert.ok(spawn(atSite('madoushi',3)))
  const summoned=enemies()[0]
  assert.equal(miniatureFor(summoned),'madoushijade')
  assert.equal(summoned.inflict,'Slow')
  assert.ok(!atSite('madoushi',2))
  const bad=squares(cards.madoushi).find(p=>range(p,shrines[2])===1&&sight(p,shrines[2]))
  assert.ok(bad)
  assert.equal(spawn({...bad,type:'madoushi',site:shrines[2].id}),false)
  assert.ok(spawn(atSite('madoushi',1)))
  assert.equal(enemies()[1].burn,true)
  summoned.hp=0
  assert.ok(atSite('madoushi',2))
  assert.ok(!atSite('madoushi',0))
  for(const [k,j] of [['oni',false],['oni2',true]]) {
    const p=squares(cards.oni)[0]
    const u=add('oni',p.x,p.y)
    assert.equal(u.jade,j)
    assert.equal(u.element,elements[k])
    assert.equal(miniatureFor(u),j?'onijade':'oni')
  }

  start(true)
  classicPopulate()
  const groups=activePacks()
  for(const [i,group] of groups.entries()) {
    const troops=enemies().filter(u=>group.some(s=>s.id===u.summonedBy))
    assert.equal(troops.length,8)
    assert.ok(troops.every(u=>u.jade===!!i&&u.element===elements[i?'jade':'brown']))
    assert.deepEqual(reinforcements(group),['chunin'])
  }
  enemies().find(u=>u.jade&&u.type==='madoushi').hp=0
  groups[1][0].hp=0
  assert.deepEqual(reinforcements(groups[0]),['chunin'])
  const remaining=activePacks().find(group=>group[0].jade)
  assert.ok(reinforcements(remaining).includes('madoushi'))
  placeGroup(remaining)
  assert.ok(enemies().some(u=>u.type==='madoushi'&&u.jade&&u.element==='Water'))
  const leader=enemies().find(u=>u.type==='chunin')
  setElement(leader,'Air')
  assert.equal(remaining[0].element,'Water')
  assert.equal(leader.fly,true)
  assert.ok(!leader.inflict)

  function arena() {
    start()
    g.units=[]
    g.phase='play'
    field=Array.from({length:12},()=>Array(60).fill('.'))
    viewCache.clear()
    const a=add('mystic',3,3),b=add('oni',4,3)
    g.active=a.id
    a.move=a.pace=5
    a.allowance=a.left=2
    return {a,b}
  }
  {
    const {a,b}=arena()
    assert.ok(!a.dodge)
    a.ATT='B'
    b.ARM='B'
    const facesToUse=[3,5,0]
    practiceFace=()=>facesToUse.shift()
    assert.ok(act(a,'strike',b))
    assert.equal(b.hp,b.max-1)
    const d=g.log.find(l=>l.def?.feint).def
    assert.equal(d.dice[0].face,0)
    assert.equal(d.dice[0].feint,5)
    assert.equal(d.total,0)
    assert.equal(d.drops,'h')
    assert.equal(facesToUse.length,0)
    practiceFace=()=>5
    const fragile=test(b,'ARM','B',null,'Test',true)
    assert.ok(feintRoll(a,b,{total:2},fragile))
    assert.equal(fragile.dice.filter(d=>d.discard).length,1)
    assert.equal(fragile.dice.filter(d=>d.feint!==undefined&&!d.discard).length,1)
    assert.ok(!feintRoll(a,b,{total:4},fragile))
    b.DEX='2'
    assert.ok(!feintRoll(a,b,{total:1},test(b,'DEX','',null,'Test',true)))
    setElement(a,'Earth')
    addCondition(a,'Fire')
    assert.ok(!has(a,'Fire'))
    assert.ok(!feintRoll(a,b,{total:2},fragile))
  }
  for(const react of [false,true]) {
    const {a,b}=arena()
    setElement(b,'Void')
    b.ATT='3'
    a.ARM='0'
    a.pot=react?1:0
    const destination=paths(a).get(key(1,3))
    assert.ok(moveUnit(a,destination))
    if(react) {
      assert.ok(g.incoming?.resumeWalk)
      assert.equal(a.x,3)
      assert.equal(a.hp,a.max)
      // Reactions must survive an app restart and resume exactly once.
      g=JSON.parse(JSON.stringify(g))
      resolveAttack()
    }
    assert.equal(actor().x,1)
    assert.equal(actor().hp,actor().max-1)
    assert.equal(actor().move,3)
    assert.equal(actor().left,2)
    assert.equal(g.log.filter(l=>l.def&&l.msg.includes('Predator')).length,1)
    assert.equal($id(b.id).uses,0)
  }
  {
    const {a,b}=arena()
    b.ATT='3'
    setElement(b,'Void')
    a.ARM='0'
    a.hp=1
    add('ranger',7,2)
    moveUnit(a,paths(a).get(key(2,3)))
    assert.equal(a.hp,0)
    assert.equal(a.x,3)
    assert.equal(g.active,null)
  }
  {
    const {a,b}=arena()
    setElement(b,'Void')
    addCondition(b,'Knockdown')
    moveUnit(a,paths(a).get(key(2,3)))
    assert.equal(a.hp,a.max)
  }
  function duel(hero,foe,dist=3) {
    arena()
    g.units=[]
    const h=add(hero,1,3),m=add(foe,1+dist,3)
    for(const u of [h,m])Object.assign(u,{move:6,pace:6,left:3,allowance:3})
    g.active=h.id
    return {h,m}
  }
  {
    const {h,m}=duel('master','oni',5)
    assert.ok(act(h,'tiger',m))
    assert.equal(range(h,m),1)
    assert.equal(h.move,6)
    assert.equal(h.left,1)
    forestDrink(h,'Valor')
    assert.equal(h.left,2)
    assert.equal(h.allowance,4)
    assert.equal(pool(h,'ATT'),'BB')
  }
  {
    const {h,m}=duel('infiltrator','kaiken',4)
    assert.ok(!targets(h,'sling').includes(m))
    assert.equal(actions.crane[2],'DEX')
    m.x--
    assert.ok(targets(h,'sling').includes(m))
    assert.ok(targets(m,'knife3').includes(h))
    g.previousHero=h.id
    assert.equal(attackBonus(m,'backstrike',h),'')
    g.previousHero=m.id
    assert.equal(attackBonus(m,'backstrike',h),'B')
    assert.ok(act(h,'squid',h))
    assert.equal(targetReach(m,'knife3',h),1)
    assert.equal(targetReach(m,'sling',h),3)
  }
  {
    const {h,m}=duel('master','yajiri')
    g.active=m.id
    g.side='C'
    setElement(h,'Earth')
    assert.ok(act(m,'bladeswind',h))
    assert.equal(m.left,3)
    assert.equal(m.move,0)
    assert.ok(!legal(m,'bladeswind'))
    assert.ok(legal(m,'sling'))
  }
  {
    const {h,m}=duel('master','chunin')
    assert.equal(lineup(m).filter(k=>k.startsWith('attune')).length,5)
    g.active=m.id
    g.side='C'
    assert.ok(act(m,'attuneSpirit',m))
    assert.equal(m.element,'Spirit')
    assert.ok(!lineup(m).includes('attuneSpirit'))
  }
  {
    const {h,m}=duel('mystic','oni')
    h.WILL='3'
    m.WILL='0'
    assert.ok(act(h,'fox',m))
    assert.equal(currentControl().kind,'Compel')
    assert.ok(controlSpots(currentControl()).some(p=>range(h,p)>range(h,m)))
    chooseControl()
    m.x=7
    forestDrink(h,'Wisdom')
    assert.ok(!has(m,'Cold'))
    m.x=6
    forestDrink(h,'Wisdom')
    assert.ok(has(m,'Cold'))
  }
  {
    const {m}=duel('master','madoushi')
    const scout=add('kunoichi',m.x+1,m.y)
    assert.equal(defenseStat(scout,'strike'),'DEX')
    g.active=m.id
    g.side='C'
    assert.ok(act(m,'windwalk',m))
    assert.equal(currentControl().id,m.id)
    chooseControl()
    assert.equal(currentControl().id,scout.id)
    assert.ok(controlSpots(currentControl()).every(p=>range(m,p)<=3&&p.path.length<=3))
    chooseControl()
  }
  for(const name of crystalNames) {
    elements.golem=name
    const {h,m}=duel('infiltrator','golem',1)
    assert.equal(m.crystal,name)
    if(name==='Amethyst') {
      h.ATT='2'
      m.ARM='1'
      assert.ok(act(h,'strike',m))
      assert.equal(m.hp,m.max)
      g.active=m.id
      m.ATT='2'
      h.ARM='2'
      assert.ok(act(m,'strike',h))
      assert.equal(h.hp,h.max-1)
    }
    if(name==='Citrine') {
      m.ATT='3'
      h.ARM='0'
      assert.ok(moveUnit(h,paths(h).get(key(0,3))))
      assert.equal(h.hp,h.max-1)
    }
    if(name==='Emerald') {
      g.active=m.id
      m.x=7
      assert.ok(act(m,'swordtoss',h))
      assert.equal(currentControl()?.kind,'Charge')
      const spot=controlSpots(currentControl())[0]
      assert.ok(spot)
      chooseControl(spot)
      assert.equal(m.x,spot.x)
      assert.equal(m.move,6)
    }
    if(name==='Ruby') {
      h.bad.push('Fire')
      assert.equal(pool(m,'ATT'),'2RRR')
      g.active=m.id
      assert.ok(act(m,'ironwall',m))
      assert.equal(pool(m,'ARM'),'RRR1')
    }
    if(name==='Sapphire') {
      const t=add('kaiken',2,2)
      assert.ok(!targets(h,'strike').includes(t))
      assert.ok(targets(h,'strike').includes(m))
      const wearer=add('ranger',1,2)
      const card=relics.find(c=>c.set==='Golem')
      assert.equal(card.fx,'defender')
      wearer.gear.W=card
      assert.ok(!targets(m,'strike').includes(h))
      assert.ok(targets(m,'strike').includes(wearer))
      assert.ok(!gameSets(g.setup).some(set=>set.key==='Golem'))
      assert.ok(gameSets({...g.setup,minis:['golem','oni']}).some(set=>set.key==='Golem'))
    }
  }
  console.log('Ninja rules passed. Two shrine pairs, both editions, all elements, all five crystals, retail ninja actions, potions and treasure.')
}
const engine=readEngine('setup')
new Function('assert',engine+'\n;('+verify.toString()+')()')(assert)
