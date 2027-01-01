const assert = require('node:assert/strict')
const {readEngine} = require('./bundle.cjs')
function cases() {
  function reset() {
    newGame({...defaultSetup(), boxes:['S012','S018'], team:['celestial','sister','wilding'], boss:'drakk',
      minis:['spectre'], sites:['grave','grave','pumpkin'], layout:true, human:true, role:'both'})
    Object.assign(g,{units:[], phase:'play', round:2, side:'H', points:4, start:{x:1,y:1}})
    field=Array.from({length:12},()=>Array(36).fill('.'))
    viewCache.clear()
    practiceFace=()=>3
  }
  function start(a) {
    g.side=a.side
    g.active=null
    activate(a)
    assert.equal(actor()?.id,a.id,'activate '+a.name)
  }
  const count=k=>live().filter(t=>t.type===k).length
  reset()
  const v=add('wilding',4,4)
  add('grave',9,6)
  equip(v,relics[31])
  start(v)
  v.hp--
  v.move-=2
  v.bad.push('Fragile')
  const counters=[v.hp,v.pot,v.gear.R,v.id]
  for(const form of ['wilder','wilding']){
    assert.ok(act(v,'shift',v))
    assert.equal(v.type,form)
    assert.deepEqual([v.hp,v.pot,v.gear.R,v.id],counters)
    assert.ok(has(v,'Fragile')&&v.fly)
    assert.equal(v.pace-v.move,2)
    assert.equal(v.n,form==='wilder'?2:1)
  }
  assert.equal(v.left,v.allowance-2)
  reset()
  const w=add('witch',4,4), h=add('sister',4,5), c=add('celestial',4,6)
  start(w)
  assert.equal(w.pot,1)
  assert.ok(act(w,'transmogrify',h))
  if(g.incoming)resolveAttack()
  assert.equal(h.type,'toad')
  assert.equal(w.pot,0)
  assert.ok(!legal(w,'transmogrify'))
  start(c)
  assert.ok(act(c,'smooch',h))
  assert.equal(h.type,'sister')
  assert.ok(!h.toadForm)
  reset()
  const n=add('necro',4,5), s=add('sister',5,4)
  hurt(add('bone',4,4),null)
  assert.equal(boneSpots(n,6).length,1)
  assert.equal(spawns('rattle').length,0)
  start(n)
  assert.ok(act(n,'mend',n,boneSpots(n,6)[0]))
  assert.equal(at(4,4).type,'rattle')
  hurt(at(4,4),null)
  s.x=4
  start(s)
  assert.equal(boneSpots(n,6).length,0)
  assert.ok(act(s,'stomp',s))
  assert.equal(s.move,s.pace-2)
  assert.equal(g.bones.length,0)
  reset()
  const pumpkin=add('pumpkin',5,5)
  add('wilding',3,2)
  g.budget={[pumpkin.id]:1}
  g.skulls=0
  assert.ok(spawn(spawns('skullbat')[0]))
  assert.ok(g.hostSource)
  assert.equal(g.budget[pumpkin.id],0)
  hostPlace(hostSpots()[0])
  assert.equal(count('skullbat'),2)
  g.points=1
  const [bat1,bat2]=enemies().filter(t=>t.host)
  start(bat1)
  finish()
  assert.ok(available().includes(bat2))
  activate(bat2)
  assert.equal(actor(),bat2)
  assert.equal(g.points,0)
  assert.equal(g.hostCredit,false)
  reset()
  const near=add('celestial',5,7), far=add('sister',15,5)
  g.bones=Array.from({length:6},(_,x)=>({x:x+2,y:2}))
  deployBoss('drakk',{x:5,y:5})
  const b=$id(g.boss)
  assert.equal(count('rattle'),4)
  assert.equal(g.bones.length,2)
  start(b)
  assert.ok(act(b,'shift',b))
  assert.ok(b.final && b.fly && b.type==='nocturne' && b.id===g.boss)
  b.hp=1
  hurt(b,near)
  timeout()
  assert.equal(b.hp,3)
  assert.ok(has(near,'Stun')&&!has(far,'Stun'))
  assert.ok(g.relocate)
  moveBoss(b,g.relocate,bossSpot(b))
  assert.ok(has(near,'Stun')&&!has(far,'Stun'))
  for(const [k,num] of Object.entries(drakkWave))assert.equal(count(k),num,k)
  timeout()
  assert.equal(g.relocate,null)
  reset()
  const site=add('grave',5,5), u=add('celestial',3,4)
  g.bones=[{x:2,y:2}]
  hiddenLever(site)
  turnManor(1)
  assert.deepEqual([u.x,u.y,g.start.x,g.start.y,g.bones[0].x,g.bones[0].y],[7,3,10,1,9,2])
  hiddenLever(site)
  turnManor(-1)
  assert.deepEqual([u.x,u.y,g.setup.rooms[0].r],[3,4,0])
  const spider=add('spider',11,4)
  hiddenLever(site)
  assert.equal(spider.hp,spider.max-1)
  assert.ok(!g.levers.length)
  reset()
  const herald=add('celestial',2,3), grave=add('grave',7,3), head=add('bone',7,4)
  start(herald)
  assert.equal(reach(herald,'sling'),6)
  assert.ok(!targets(herald,'sling').includes(grave))
  assert.ok(targets(herald,'sling').includes(head))
  herald.x++
  assert.ok(targets(herald,'sling').includes(grave))
  reset()
  const spectre=add('spectre',2,2), victim=add('sister',6,6)
  start(spectre)
  spectre.hp--
  assert.ok(!act(spectre,'ghost',spectre,{x:5,y:5}))
  assert.ok(act(spectre,'ghost',spectre,{x:4,y:4}))
  assert.ok(act(spectre,'lifesap',victim))
  assert.ok(victim.hp===victim.max-1 && spectre.hp===spectre.max)
  reset()
  const source=add('necro',3,3)
  add('wilding',8,9)
  g.bones=[{x:4,y:3},{x:5,y:4},{x:7,y:8}]
  start(source)
  assert.ok(act(source,'tide',source))
  assert.equal(count('rattle'),2)
  assert.equal(g.bones.length,1)
  reset()
  const priest=add('sister',3,3), provider=add('wilding',4,2), target=add('knight',5,4)
  add('bone',6,4)
  start(priest)
  assert.ok(act(priest,'water',target))
  assert.equal(provider.pot,0)
  assert.equal(priest.left,priest.allowance)
  assert.ok(has(target,'Vulnerable-Holy') && has(at(6,4),'Vulnerable-Holy'))
  g.treasure=[relics[33],relics[31]]
  treasure({type:'chest'},true)
  resolveDrop('hold')
  assert.equal(g.pending[0].c.fx,'talisman')
  resolveDrop('equip',priest)
  equip(priest,relics[31])
  assert.equal(priest.gear.R.fx,'talisman')
  const fallen=add('celestial',7,5)
  fallen.hp=0
  equip(provider,relics[36])
  start(provider)
  assert.ok(act(provider,'second',provider,fallen))
  assert.ok(fallen.hp>0 && !provider.gear.R)
  // One physical figure, including when Vandella is the overcharge pick.
  reset()
  g.setup.minis=['vandella']
  const gate=add('grave',5,6)
  g.budget={[gate.id]:4}
  g.skulls=0
  g.power=14
  assert.equal(spawns('vandella').length,0)
  g.power=15
  assert.ok(spawn(spawns('vandella')[0]))
  assert.equal(g.budget[gate.id],1)
  assert.equal(supplyLeft('vandella'),0)
  g.overcharge=true
  assert.equal(supplyLeft('vandella'),0)
  reset()
  g.setup.team.push('pal','mage')
  g.setup.minis=['spectre','vandella']
  g.power=17
  assert.equal(supplyLeft('vandella'),0)
  g.overcharge=true
  assert.equal(supplyLeft('vandella'),1)
  reset()
  g.setup.team=['pal','mage']
  g.setup.minis=['vandella']
  g.setup.human=false
  add('pal',5,6)
  add('mage',6,6)
  roundStart()
  assert.equal($id(g.boss).type,'vandella')
  assert.ok($id(g.boss).final)
  assert.equal(supplyLeft('vandella'),0)
  reset()
  g.setup.human=false
  g.setup.role='H'
  g.setup.difficulty='Hard'
  const computerV=add('vandella',6,5)
  add('pal',7,5)
  add('sister',6,7)
  start(computerV)
  computer()
  assert.ok(!currentControl()&&computerV.left===2)
  assert.equal(readyMove(computerV)[0],'alluring')
  // Companion pack SPM210300. Check the printed dice, not just hit points.
  reset()
  const vd=add('vandella',4,4), hero=add('sister',8,4)
  start(vd)
  assert.deepEqual([vd.cost,vd.tier,vd.n,vd.move,vd.left,vd.hp,g.points],[3,16,1,7,4,4,1])
  assert.ok(vd.demon && !vd.undead && vd.fly && vd.dodge)
  assert.deepEqual([vd.ATT,vd.ARM,vd.WILL,vd.DEX],['BR','BB','BBBR','RRR'])
  assert.equal(defenseStat(vd,'strike'),'DEX')
  for (const condition of ['Slow','Knockdown','Immobile']){
    vd.bad=[condition]
    assert.equal(defenseStat(vd,'strike'),'ARM')
  }
  vd.bad=['Pacify']
  assert.ok(!legal(vd,'alluring') && legal(vd,'batmagic'))
  vd.bad=[]
  vd.hp=2
  assert.ok(!legal(vd,'hither'))
  assert.ok(act(vd,'alluring',hero))
  assert.equal(vd.hp,2)
  assert.equal(g.incoming.attack.dice.map(d=>d.col).join(''),'BBBRR')
  resolveAttack()
  assert.ok(vd.hp===3 && vd.left===2 && has(hero,'Pacify'))
  practiceFace=()=>1
  assert.ok(act(vd,'alluring',hero))
  if(g.incoming)resolveAttack()
  assert.equal(vd.hp,3)
  reset()
  const caster=add('vandella',5,5), close=add('pal',5,3), edge=add('sister',8,5)
  add('skullbat',5,4)
  add('ranger',9,5)
  add('mage',2,5)
  for(let i=4;i<=6;i++)field[i][3]='#'
  start(caster)
  caster.bad=['Bind']
  assert.ok(!legal(caster,'hither'))
  caster.bad=[]
  assert.deepEqual(area(caster,'hither',caster),[close,edge])
  assert.ok(act(caster,'hither',caster))
  assert.equal(caster.left,2)
  assert.deepEqual(g.controls.map(job=>[job.id,job.sign,job.count]),[[close.id,0,3],[edge.id,0,3]])
  const move=controlSpots(currentControl()).find(p=>p.x===6&&p.y===6)
  assert.equal(move.path.length,3)
  chooseControl(move)
  chooseControl(null)
  assert.deepEqual([close.x,close.y,edge.x,edge.y],[6,6,8,5])
  assert.ok(!currentControl())
  reset()
  const user=add('mage',3,4), demon=add('vandella',7,4)
  const original=pool(user,'WILL')
  addCondition(user,'Pacify')
  equip(user,relics[37])
  start(user)
  assert.ok(immune(user,'Pacify')&&!has(user,'Pacify'))
  assert.equal(pool(user,'WILL'),original+'R')
  // Three red dice on both sides. A tie is defended, then force a hit.
  assert.ok(lineup(user).includes('wink')&&act(user,'wink',demon))
  assert.deepEqual(demon.bad,[])
  user.left=user.allowance
  let draws=0
  practiceFace=()=>draws++<3?4:3
  assert.ok(act(user,'wink',demon))
  assert.ok(user.left===user.allowance-2 && has(demon,'Weak') && has(demon,'Pacify'))
  assert.equal(test(demon,'ATT').dice.filter(d=>d.discard).length,1)
  assert.ok(!legal({...demon,left:4},'alluring'))
  demon.hp=1
  const booCard=relics.find(c=>c.fx==='boo')
  g.treasure=[relics[31],booCard]
  hurt(demon,user)
  assert.ok(g.pending.some(d=>d.c===relics[31]))
  assert.deepEqual(g.treasure,[booCard])
  treasure(demon)
  assert.deepEqual(g.treasure,[booCard])
  console.log('Vandella and Perfume passed. Alluring, Dodge, Wave 3, Compel 3, Wink, immunity and Treasure redraw.')
  console.log('Manor rules passed: forms, Smooches, Bone Piles, Host, Halloween, timeout, Hidden Lever, potions, relics.')
}
new Function('assert',readEngine()+'\n;('+cases.toString()+')()')(assert)
