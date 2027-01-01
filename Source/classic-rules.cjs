const assert=require('node:assert/strict')
const {readEngine}=require('./bundle.cjs')
function verify(){
  const load=()=>{
    g={setup:{team:['pal','mage','ranger'],potions:1,boxes:['SKing'],rooms:[{id:5065,r:0}],changes:{},human:false,role:'H',minis:['boris','trent'],boss:'fk'},units:[],phase:'play',side:'H',enemyCards:[],seq:0,log:[],fallen:[],spawners:['bramble','hollow','hollow'],deck:[],treasure:[],discards:[],pending:[],held:[],backpack:[],bossQueue:[],mighty:0,meter:0,keys:1,tokens:[]}
    buildBoard()
    return [add('pal',7,2), add('chest',6,2)]
  }
  {
    const [h]=load()
    h.hp=h.max-3
    let rolls=0
    practiceFace=col=>{assert.equal(col,'B');return [1,3,4][rolls++]}
    forestDrink(h,'Troll Heart')
    practiceFace=null
    assert.equal(rolls,3)
    assert.equal(h.hp,h.max-1)
  }
  const boo=relics.filter(c=>c.set==='Forest'&&c.fx==='boo')
  const gear=relics.filter(c=>c.set==='Forest'&&!c.fx)
  for(const draw of [[boo[0],boo[1]],[gear[0],boo[2]],[boo[0],gear[0]]]){
    const [h,p]=load()
    g.treasure=draw.slice()
    classicChest(h,'unlock',p)
    assert.equal(g.keys,0)
    assert.equal(p.hp,0)
    assert.equal(enemies().length,1)
    assert.equal(g.discards.length,2)
    assert.equal(g.backpack.length,0)
    assert.equal(g.pending[0].kind,'boo')
    assert.equal(enemies()[0].x,6)
  }
  {
    const [h,p]=load()
    h.lucky=true
    g.treasure=[gear[0],boo[0],gear[1]]
    classicChest(h,'unlock',p)
    assert.equal(g.pending[0].kind,'chestLuck')
    classicChoose(1)
    assert.equal(enemies().length,0)
    assert.equal(g.treasure[0],boo[0])
    assert.equal(g.backpack.length,2)
    h.gear.W=gear[0]
    classicGrind(h)
    classicChoose(0)
    assert.equal(g.discards[0],gear[0])
    assert(!h.gear.W)
  }
  {
    const [h,p]=load()
    for(let i=0;i<3;i++)add('boo',i,5)
    g.treasure=[boo[0],boo[1]]
    g.discards=[gear[0],gear[1]]
    classicChest(h,'unlock',p)
    assert.equal(g.backpack.length,2)
    assert.equal(g.treasure.length,2)
    assert.equal(enemies().length,3)
    assert.deepEqual(classicTreasureBatch(1,false),[])
  }
  {
    const [h]=load(), m=add('bill',9,2)
    const mighty=o=>diceSources(m,'DEX','',h,'test',o).find(([s])=>s==='Mighty Monsters')?.[1]
    g.mighty=3
    assert.equal(mighty(),undefined)
    assert.equal(mighty(false),'2')
    assert.equal(mighty(true),'1')
    g.mightyPending=2
    g.setup.human=true
    classicPower()
    assert.equal(g.mighty,5)
    assert.equal(g.pending[0].kind,'mighty')
    classicChoose(mightyChoices.indexOf('Bane'))
    assert.equal(g.mightyEffect,'Bane')
    h.bad=['Bane','Hex']
    assert.equal(test(h,'DEX','','',null,null,false).penalty,'Bane')
    assert.equal(test(h,'DEX','','',null,null,true).penalty,'Hex')
    assert.equal(test(h,'DEX').penalty,'')
    const old=supplyLeft('sprout')
    add('kingsprout',1,2)
    assert.equal(supplyLeft('sprout'),old-1)
  }
  {
    const [h]=load()
    deployBoss('fk',{x:3,y:5})
    const b=$id(g.boss)
    g.discards=[loot[0],gear[0]]
    hurt(b,h)
    assert.equal(g.backpack[0].c,loot[0])
    assert.deepEqual(g.discards,[gear[0]])
    b.hp=1
    b.bad=['Fire']
    const pos={...b}
    timeout()
    assert.equal(b.hp,Math.ceil(b.max/2))
    assert(g.timeout&&g.lastStand)
    assert.deepEqual(b.bad,[])
    const summoned=enemies().filter(a=>a!==b)
    assert(summoned.length>0)
    assert(summoned.every(a=>range(a,pos)<=2))
    assert(summoned.reduce((s,a)=>s+a.cost,0)<=6)
  }
  {
    const [h,p]=load()
    h.DEX=''
    g.setup.human=true
    classicChest(h,'picklock',p)
    assert.equal(g.pending[0].kind,'failedPick')
    classicChoose('skip')
    assert(p.hp>0)
    classicChest(h,'picklock',p)
    classicChoose(1)
    assert.equal(p.hp,0)
    const mimic=enemies()[0]
    assert.equal(mimic.name,'Booty Grinder')
    assert.deepEqual(mimic.abilities,['grind'])
    autoReward()
    assert.equal(g.discards.length,0)
    h.left=3
    assert(targets(h,'magic').includes(mimic))
  }
  {
    const [h]=load()
    const gel=add('gel',8,4)
    assert.equal(classicCost(gel),0)
    g.deck=[loot[0]]
    hurt(gel,h)
    assert.equal(g.deck.length,1)
    assert.equal(g.meter,0)
    const active=add('bill',7,3)
    hurt(active,h)
    assert.equal(g.deck.length,0)
    assert.equal(g.meter,1)
    g.setup.human=true
    g.bossQueue=[{x:3,y:5,last:false},{x:3,y:5,last:true}]
    g.mightyPending=1
    classicAdvance()
    assert.equal(g.pending[0].kind,'card')
    assert.equal(g.side,'H')
    assert.equal(g.mighty,0)
    assert(!g.classicPlace)
    resolveDrop('discard')
    classicAdvance()
    assert.equal(g.mighty,1)
    assert.deepEqual(g.classicPlace.opts,['boris','trent'])
    const spot=bossSpot(cards.boris)
    classicPlaceBoss({x:-1,y:5})
    assert.equal(g.classicPlace.type,'boris')
    classicPlaceBoss(spot)
    assert.equal(g.classicPlace.type,'fk')
    assert.equal(g.side,'H')
    classicPlaceBoss(bossSpot(cards.fk))
    assert.equal(g.side,'C')
    assert(!g.afterClassic&&!g.classicPlace)
    assert.equal(enemies().filter(superMonster).length,2)
    assert.equal(g.points,4)
    const boris=enemies().find(u=>u.type==='boris')
    activate(boris)
    assert.equal(g.points,4)
    assert.equal(classicCost($id(g.boss)),4)
  }
  for(const type of ['fk','star','roxor','drakk']){
    load()
    g.setup.boxes.push('S012','S013','S018')
    g.setup.human=true
    g.setup.boss=type
    g.spawners=['bramble','egg','whirl','grave','grave']
    deployBoss(type,{x:3,y:5})
    const boss=$id(g.boss)
    boss.hp=1
    timeout()
    assert(g.timeoutPick&&g.relocate)
    assert.equal(g.timeoutPick.points,6)
    assert.equal(enemies().length,1)
    const k=g.timeoutPick.opts.at(-1)
    timeoutCommand(k)
    const spots=bossSquares(cards[k])
    assert(spots.length&&spots.every(s=>range({...s,n:cards[k].n},boss)<=2))
    timeoutCommand(null,spots[0])
    assert.equal(g.timeoutPick.points,6-cards[k].cost)
    assert.equal(enemies()[1].type,k)
    g=JSON.parse(JSON.stringify(g))
    timeoutCommand('auto')
    assert(!g.timeoutPick)
    const rows=g.relocate.event.rows
    assert.equal(rows.reduce((s,r)=>s+r.placed,0),enemies().length-1)
    assert(rows.reduce((s,r)=>s+r.placed*cards[r.type].cost,0)<=6)
    const actual=$id(g.boss)
    assert(bossSquares(actual).every(s=>range({...s,n:actual.n},actual)<=10))
    moveBoss(actual,g.relocate,bossSpot(actual))
    assert(!g.relocate&&g.timeoutDone)
  }
  {
    load()
    g.setup.boxes=['SKing','S013','S018']
    buildBoard()
    assert.equal(usesConversions(g.setup),true)
    assert.equal(profileFor('ruby',g.setup).sidestep,true)
    assert.equal(cards.scout.cap,2)
    assert.equal(cards.bomb.tag,'Elite')
    assert.equal(cards.spider.DEX,'RR')
    g.spawners=['whirl','pile','pile']
    assert.equal(reserveSize('gel'),6)
    const initial=k=>reinforcements([{type:k}],true)
    assert.equal(initial('whirl').filter(t=>t==='gel').length,6)
    assert.equal(initial('pile').filter(t=>t==='bomb').length,2)
    assert(!initial('pile').includes('crush')&&!initial('whirl').includes('beetle'))
    for(const [boss,page] of [['roxor',106],['drakk',107],['fk',26]]){
      const s={...g.setup,boss,minis:['gut','spectre']}
      const deck=makeExplore(s)
      assert.equal(deck.length,36)
      assert.equal(deck.filter(c=>c.page===page).length,12)
      assert(gameSets(s).every(t=>!['S013','S018'].includes(t.box)||t.conversion))
    }
    for(const t of rewardSets.filter(s=>s.conversion))for(const c of t.items){
      assert(c.scan.startsWith('conv'))
      if(c.skill)assert(actions[c.skill])
    }
    const h=heroes()[0],r=add('ruby',4,3)
    r.pot=1
    const [x,y]=[loot.find(c=>c.slot==='I'),loot.find(c=>c.slot==='W')]
    h.gear.I=x;r.gear.W=y
    tradeOutfits(r,outfitTrades()[0])
    assert.equal(h.gear.W,y);assert.equal(r.gear.I,x);assert.equal(r.pot,0)
    g.setup.conversions=false
    buildBoard()
    assert.equal(cards.scout.cap,1)
    assert.equal(reserveSize('gel'),0)
    assert(!initial('pile').includes('bomb'))
    assert(!usesConversions({boxes:['SKing','S012','S013']}))
  }
  console.log('Classic chest, Luck, Boo stock, Mighty Monsters, Shapeshift, recycling and timeout checks passed.')
}
new Function('assert',readEngine()+'\n;('+verify.toString()+')()')(assert)
