// Forgotten King Classic pp. 7–14. Membership of a paired card is frozen at
// deployment so destroying one half never links two different packs together.
const highRank=new Set(['chunin','grobbit','sprout','priestz','crush','beetle','priest','iron','necro','spider','wyrm','bomb','pudge'])
const ordinaryMonster=a=>['Denizen','Minion','Elite'].includes(a.tag)
const superMonster=a=>a.tag==='Mini-Boss'||a.final
function closeSpaces(c,group,d){
  const open=new Map(),n=c.n||1
  for(const s of group){
    for(let x=s.x-d-n+1;x<s.x+s.n+d;x++)for(let y=s.y-d-n+1;y<s.y+s.n+d;y++)
      if(vacant(c,x,y)&&range(s,{x,y,n})<=d)open.set(key(x,y),{x,y})
  }
  return [...open.values()]
}
function classicPopulate(manual=false){
  g.keys=g.coins=g.mighty=0
  g.tokens=[]
  g.backpack=[]
  g.bossQueue=[]
  g.explore=makeExplore(g.setup)
  const count={}
  for(const s of sites()){
    s.pack=s.type+Math.floor((count[s.type]||0)/packPoints[s.type])
    count[s.type]=(count[s.type]||0)+1
  }
  if(manual) return startMuster(activePacks(),true)
  for(const group of activePacks())placeGroup(group,true)
}
function activePacks(){
  return [...new Set(sites().map(s=>s.pack))].map(id=>sites().filter(s=>s.pack===id))
}
function reinforcements(group,initial=false){
  const card=spawnPool(group[0].type,g.setup),types=[]
  for(const [type,count] of Object.entries(card)){
    if(cards[type].risen||initial&&highRank.has(type)&&!(type==='bomb'&&usesConversions(g.setup)))continue
    const n=Math.min(count,supplyLeft(type),shrineSupply(type,group[0]))
    for(let j=0;j<n;j++)types.push(type)
  }
  return types.sort((a,b)=>cards[b].n-cards[a].n)
}
function groupSpaces(c,group) {
  if(group[0].type!=='shrine'){
    const hatchery=usesConversions(g.setup)&&group[0].type!=='egg'?sites().filter(s=>s.type==='egg'):[]
    return closeSpaces(c,group.concat(hatchery),2)
  }
  return [...new Set(group.map(roomOf))].flatMap(i=>squares(c,i))
}
function addRecruit(group,k,p) {
  const footprint={...p,n:cards[k].n||1}
  const source=group.find(s=>s.type==='shrine'&&roomOf(s)===roomOf(p))||nearest(group,s=>range(s,footprint))
  add(k,p.x,p.y,{origin:source.type,summonedBy:source.id})
}
// Save only card identities and the unplaced supply. Rebuild legal squares
// after each placement so a shared pool can use either surviving point.
function startMuster(groups,initial) {
  const pools=groups.map(group=>({pack:group[0].pack,types:reinforcements(group,initial)}))
  g.muster={pools,initial,count:0}
  if(initial)g.place='troops'
  return refreshMuster()
}
const musterGroup=pack=>sites().filter(s=>s.pack===pack)
function musterOptions() {
  const {pack,type}=g.muster
  return groupSpaces(cards[type],musterGroup(pack))
}
function refreshMuster() {
  const m=g.muster
  for(const pool of m.pools) {
    const group=musterGroup(pool.pack)
    const available=new Set([...new Set(pool.types)].filter(t=>group.length&&supplyLeft(t)>0&&
      shrineSupply(t,group[0])>0&&groupSpaces(cards[t],group).length))
    pool.types=pool.types.filter(t=>available.has(t))
  }
  const pool=m.pools.find(p=>p.pack===m.pack&&p.types.length)||m.pools.find(p=>p.types.length)
  if(pool){
    m.pack=pool.pack
    if(!pool.types.includes(m.type))m.type=pool.types[0]
    return true
  }
  delete g.muster
  if(m.initial)g.place='start'
  else if(m.count)return finishSpawn(musterGroup(m.pack))
  return false
}
function musterPick(index,type) {
  const m=g.muster,pool=m?.pools[index]
  if(!pool?.types.includes(type))return false
  m.pack=pool.pack
  m.type=type
  return true
}
function musterDrop(p){
  const m=g.muster
  if(!p||!m||!musterOptions().some(t=>t.x===p.x&&t.y===p.y))return false
  const pool=m.pools.find(a=>a.pack===m.pack)
  const group=musterGroup(m.pack)
  addRecruit(group,m.type,p)
  pool.types.splice(pool.types.indexOf(m.type),1)
  m.count++
  refreshMuster()
  return true
}
function placeGroup(group,initial=false){
  let n=0
  for(const k of reinforcements(group,initial)){
    const opts=groupSpaces(cards[k],group)
    if(!opts.length)continue
    const p=initial?pickOne(opts):nearest(opts,p=>Math.min(...heroes().map(a=>range(p,a))))
    addRecruit(group,k,p)
    n++
  }
  if(n)note(group[0].name+' · '+n+' monsters entered play.')
  return n
}
function classicGroups(){
  if(g.muster||g.side!=='C'||g.phase!=='play'||g.active||g.lastSpawn||g.acted||g.boss)return []
  return activePacks().filter(group=>reinforcements(group).some(k=>groupSpaces(cards[k],group).length))
}
function spawnGroup(id){
  const group=classicGroups().find(gs=>gs[0].id===+id)
  if(!group)return false
  if(g.setup.human)return startMuster([group],false)
  if(!placeGroup(group))return false
  return finishSpawn(group)
}
function finishSpawn(group){
  g.spawning=true
  for(const s of group)hurt(s,null)
  advance()
  return true
}
function autoGroup(){
  if(!kingRules(g.setup))return false
  const groups=classicGroups()
  if(!groups.length)return false
  const value=gs=>reinforcements(gs).reduce((n,k)=>n+cards[k].cost,0)
  const group=nearest(groups,gs=>-value(gs))
  return (!available().length||(!enemies().some(t=>heroes().some(h=>range(t,h)<=3))&&value(group)>=5&&group.every(s=>s.hp>1)))&&spawnGroup(group[0].id)
}
function classicStart(){
  if(!g.tokens)classicPopulate()
  g.visited=[roomOf(g.start)]
  g.phase='play'
  g.points=4
  g.side='H'
  g.acted=0
}
function classicCost(a){
  if(a.side!=='C')return 0
  if(a.type==='gel'||a.insignificant)return heroes().some(h=>roomOf(h)===roomOf(a))?0:a.cost
  if(a.tag==='Creep')return heroes().some(h=>roomOf(h)===roomOf(a))?0:Infinity
  if(superMonster(a)&&!g.freeUsed)return 0
  return a.cost
}
function classicDefeat(b){
  const drop=(type)=>g.tokens.push({type,x:b.x,y:b.y,id:b.id})
  if(b.site){
    drop('coin')
    exploreSiteDown(b)
    g.bossQueue.push({x:b.x,y:b.y,last:!sites().length})
  }else if(b.tag==='Creep'){
    return
  }else if(b.master){
    note(b.name+' may be conjured again.')
  }else if(b.side==='H'){
    drop('skull')
    const pet=livePet(b)
    if(pet)pet.hp=0
    if(b.pet){reward(b.pet,'Choose a new master');delete b.pet}
  }else if(b.tier&&!b.final){
    drop('key')
    g.mightyPending=(g.mightyPending||0)+1
  }else if(ordinaryMonster(b)&&g.side==='H'&&b.type!=='gel'&&!b.insignificant&&g.meter<3){
    g.meter++
    reward(recycleDeck(g.deck).pop(),'Power-Up · '+b.name)
  }
}
function classicArrival(type,p,pos){
  if(p.last)deployBoss(type,pos)
  else {
    const t=add(type,pos.x,pos.y,{fromRoom:roomOf(p)})
    note(t.name+' joined the fight in room '+(roomOf(pos)+1)+'.')
  }
}
function classicPlaceBoss(pos){
  const e=g.classicPlace
  if(!e||(!pos&&e.p.last))return
  if(pos){
    if(!bossSquares(cards[e.type]).some(s=>s.x===pos.x&&s.y===pos.y))return
    classicArrival(e.type,e.p,pos)
  }
  delete g.classicPlace
  classicAdvance()
}
function classicMighty(steps){
  if(!steps||g.mighty>=5)return
  g.mighty=Math.min(5,steps+g.mighty)
  note('Mighty Monsters · '+g.mighty+' of 5.')
  if(g.mighty===5&&!g.mightyEffect){
    if(g.setup.human)g.pending.push({kind:'mighty',opts:mightyChoices})
    else g.mightyEffect='Fire'
  }
}
// Power-Up has an order. A pending gear decision or Consul placement
// suspends the turn until that decision has been made, including on reload.
function classicPower(){
  g.pending.push(...g.backpack.filter(e=>e.c?.set!=='Wonders'),...g.backpack.filter(e=>e.c?.set==='Wonders'))
  g.backpack=[]
  if((g.bossQueue.length||g.mightyPending)&&g.pending.length)return false
  classicMighty(g.mightyPending)
  g.mightyPending=0
  while(g.bossQueue.length){
    if(g.pending.length)return false
    const p=g.bossQueue.shift()
    const opts=p.last?[g.setup.boss]:[...new Set(g.setup.minis.filter((k,i)=>g.setup.minis.slice(0,i+1).filter(t=>t===k).length>enemies().filter(a=>a.type===k).length))]
    if(!opts.length){classicMighty(1);continue}
    const valid=opts.filter(type=>squares(cards[type],roomOf(p)).length)
    const type=valid[0]||opts[0]
    const c=cards[type]
    if(g.setup.human&&valid.length){
      g.classicPlace={type,p,opts:valid}
      return false
    }
    const pos=nearest(valid.length?squares(c,roomOf(p)):squares(c),q=>range(q,p))
    if(pos)classicArrival(type,p,pos)
  }
  return true
}
function classicAdvance(){
  if(g.winner)return
  if(g.classicPlace||!classicPower()){g.afterClassic=true;return}
  delete g.afterClassic
  g.points=4
  g.hostCredit=g.freeUsed=false
  g.acted=0
  g.meter=0
  if(g.side==='H'){
    for(const t of enemies())t.uses=0
    g.side='C'
    if(available().length||classicGroups().length)return
  }
  g.lastSpawn=!!g.spawning
  delete g.spawning
  g.side='H'
  for(const t of live())if(t.tag==='Creep'&&t.side==='H')t.uses=0
  if(!available().some(exploreHero)){
    for(const t of heroes())t.uses=0
    g.round++
    g.trade=false
    g.aiPressure={}
    note('All heroes may act again.')
  }
  if(g.setup.role==='C'&&g.coins){
    const dead=g.units.find(h=>exploreHero(h)&&!h.hp)
    if(dead)spendCoin(dead)
    else{const weak=heroes().find(t=>t.hp<3);if(weak)spendCoin(weak)}
  }
}
// Classic p.22. Use the actual spawning pool. Resolve all of the new
// miniatures around the old footprint before the boss relocates.
function timeoutChoices(b,points){
  return Object.keys(supply).filter(k=>{
    const c=cards[k]
    return c&&!c.risen&&ordinaryMonster(c)&&c.cost>0&&c.cost<=points&&supplyLeft(k)>0&&closeSpaces(c,[b],2).length
  }).sort((a,b)=>cards[b].cost-cards[a].cost)
}
function timeoutArrival(w,type,p){
  add(type,p.x,p.y)
  w.points-=cards[type].cost
  let row=w.rows.find(r=>r.type===type)
  if(!row){row={type,placed:0,moved:0,count:0};w.rows.push(row)}
  row.count++
  row.placed++
}
function classicSummon(b,w={points:6,rows:[]},auto=!g.setup.human){
  while(w.points>0){
    const opts=timeoutChoices(b,w.points)
    if(!opts.length)break
    if(!auto){
      w.type=opts[0]
      w.opts=opts
      g.timeoutPick=w
      return w.rows
    }
    const k=opts[0]
    timeoutArrival(w,k,pickOne(closeSpaces(cards[k],[b],2)))
  }
  delete g.timeoutPick
  note('Timeout reinforcements · '+(6-w.points)+' skulls.')
  return w.rows
}
function timeoutCommand(k,p){
  const w=g.timeoutPick,b=$id(g.boss)
  if(!w||!g.relocate||!b?.hp)return
  if(p){
    if(!closeSpaces(cards[w.type],[b],2).some(q=>q.x===p.x&&q.y===p.y))return
    timeoutArrival(w,w.type,p)
  }else if(w.opts.includes(k)){
    w.type=k
    return
  }else if(k==='skip'){delete g.timeoutPick;return}
  else if(k!=='auto')return
  g.relocate.event.rows=classicSummon(b,w,k==='auto')
}
function spendCoin(t){
  if(!exploreHero(t)||g.side!=='H'||g.active||!g.coins||exploreJammed())return false
  if(!t.hp){
    const p=resurrectionSpot(t)
    if(!p)return false
    t.x=p.x;t.y=p.y
    g.tokens=g.tokens.filter(q=>q.id!==t.id)
  }
  t.hp=t.max;t.bad=[]
  g.coins--
  note('Princess coin · '+t.name+' recovered.')
  return true
}
const nearbyTokens=a=>(g.tokens||[]).filter(t=>range(a,t)<=1&&(t.type!=='potion'||a.pot<a.cap))
function scavenge(a){
  const token=nearbyTokens(a)[0]
  if(!token)return
  if(token.type==='potion'){
    if(exploreScavenge(a,token))note(a.name+' collected a potion.')
    return
  }
  g.tokens.splice(g.tokens.indexOf(token),1)
  if(token.type==='coin')g.coins++
  else if(token.type==='key')g.keys++
  else {
    const fallen=$id(token.id)
    for(const c of Object.values(fallen.gear))reward(c,'Recovered from '+fallen.name)
    fallen.gear={}
  }
  note(a.name+' recovered a '+token.type+'.')
}
// Classic pp. 18, 28 and FAQ 1.04. Resolve the whole draw as one
// transaction. A second Treasure cannot be equipped alongside a Boo Booty.
const classicDecisions=['chestLuck','failedPick','grind','mighty']
const consulDecisions=['failedPick','mighty']
const mightyChoices=['Bane','Fire','Hex','Ice','Knockdown','Poison','Slow']
Object.assign(afflict,{
  Bane:'Discard the highest defense die.',
  Hex:'Discard the highest offense die.',
  Ice:'Cannot use unique actions.'
})
const classicBooStock=()=>enemies().filter(t=>t.type==='boo').length<(g.setup.boxes.includes('S012')?5:3)
function classicTreasureBatch(n,allowBoo){
  const batch=[],unused=[]
  while(batch.length<n){
    const card=recycleDeck(g.treasure).pop()
    if(!card)break
    if(!allowBoo&&card.fx==='boo')unused.push(card)
    else batch.push(card)
  }
  if(unused.length){g.treasure.push(...unused);shuffle(g.treasure)}
  return batch
}
function classicChest(a,k,b){
  if(k==='unlock')g.keys--
  if(k==='picklock'){
    let roll=test(a,'DEX')
    if(roll.total<3&&hasFx(a,'thief'))roll=test(a,'DEX')
    note(a.name+' tried to pick the lock.',roll)
    if(roll.total<3){
      if(!classicBooStock())return
      const opts=relics.filter(c=>c.set==='Forest'&&c.fx==='boo').slice(0,3)
      if(g.setup.human)g.pending.push({kind:'failedPick',opts,chest:b.id})
      else classicBoo(b,pickOne(opts))
      return
    }
  }
  b.hp=0
  const n=k==='open'?1:2
  const luck=a.type==='rogue'||a.lucky||hasFx(a,'batKey')||hasFx(a,'luck')
  const opts=classicTreasureBatch(n+Number(!!luck),classicBooStock())
  if(opts.length>n){
    if(g.setup.role!=='C'){
      g.pending.push({kind:'chestLuck',opts,chest:b.id})
      return
    }
    const i=opts.findIndex(c=>c.fx==='boo')
    g.treasure.push(...opts.splice(i<0?0:i,1))
    shuffle(g.treasure)
  }
  resolveClassicChest(b,opts)
}
function resolveClassicChest(b,opts){
  const boo=opts.find(c=>c.fx==='boo')
  if(boo){
    opts.forEach(discardClassic)
    classicBoo(b,boo)
  }else{
    for(const c of opts)reward(c,'Treasure chest')
    if(!opts.length)note('No available Treasure cards.')
  }
}
function classicBoo(p,c){
  p.hp=0
  const point=nearest(squares(cards.boo),s=>range(p,s))
  if(!point)return
  const idx=c.scan?+c.scan.split('-')[1]-6:0
  const [ATT,ARM,WILL,DEX]=[['RR','BBB','BB','BBB'],['BBB','1','BBB','G'],['BBB','0','B','RR']][idx]
  add('boo',point.x,point.y,{name:c.name,ATT,ARM,WILL,DEX,speed:6,ap:idx===2?2:1,backlash:!idx,abilities:idx===1?['grind']:idx===2?['bounce']:[]})
  g.pending.push({kind:'boo',c})
}
function classicGrind(b){
  const slots=Object.keys(b.gear)
  if(!slots.length)return
  g.pending.push({kind:'grind',who:b.id,slots,opts:slots.map(k=>b.gear[k])})
}
function classicChoose(index){
  const e=g.pending[0]
  if(!e||!classicDecisions.includes(e.kind))return
  const item=e.opts[index]
  if(!item&&!(e.kind==='failedPick'&&index==='skip'))return
  g.pending.shift()
  if(e.kind==='mighty'){
    g.mightyEffect=item
    note('Mighty Monsters · '+item)
  }else if(e.kind==='grind'){
    const b=$id(e.who),slot=e.slots[index]
    discardClassic(b.gear[slot])
    delete b.gear[slot]
    recalc(b)
    note(b.name+' discarded '+item.name+'.')
  }else if(e.kind==='chestLuck'){
    g.treasure.push(...e.opts.splice(+index,1))
    shuffle(g.treasure)
    resolveClassicChest($id(e.chest),e.opts)
  }else if(item)classicBoo($id(e.chest),item)
}

const petStats=[['BBB','2','happycat'],['RR','BBB','tactical'],['BBB','3','grump'],['BG','3','soprano'],['BBB','2','stinkbark'],['RR','2','poof']]
for(const [i,k] of petKeys.entries()){
  const [atk,arm,action]=petStats[i]
  profiles[k]=template(relics.find(c=>c.fx===k).name,i?6:7,1,1,atk,arm,arm,arm,{side:'H',tag:'Pet',abilities:[action],cap:0})
}
const livePet=a=>a?.pet&&live().find(t=>t.master===a.id)
function adoptPet(a,c){
  if(!a?.hp)return
  const old=livePet(a)
  if(old)old.hp=0
  if(a.pet&&a.pet!==c)discardClassic(a.pet)
  a.pet=c
  const p=nearest(closeSpaces(cards[c.fx],[a],2),s=>range(s,a))
  if(p)add(c.fx,p.x,p.y,{master:a.id})
  note(c.name+' joined '+a.name+'.')
}
function petAttack(a){
  const p=livePet(a)
  if(!p)return false
  g.active=p.id
  p.left=p.allowance=1
  p.move=p.pace=p.speed
  exploreEnterTurn(p)
  p.ran=p.marched=false
  note(p.name+' · Pet activation')
  return true
}
special('scavenge','Scavenge',0,'Recover an adjacent potion, Princess coin, dungeon key or fallen hero’s gear.',{ordinary:true})
skillDef('bandage','Bandage',1,null,1,'Roll Willpower. Heal one wound if you roll more stars than the target’s wounds.',{friend:true,ordinary:true})
special('conjure','Conjure Pet',1,'Bring your pet back beside you.',{ordinary:true})
special('basicVigor','Vigor',1,'Roll Armor. Remove a status effect if you roll more stars than statuses.',{ordinary:true})
special('happycat','Happy Cat',1,'Pull enemies within three squares two spaces closer.')
special('tactical','Tactical Strike',1,'Your master makes a basic attack.')
melee('grump','Grump',1,'Knockdown.',{fx:'Knockdown'})
melee('grind','Grind It',1,'A wounded target discards equipment.')
melee('bounce','Bounce It',1,'Pounce on a visible foe within 5.',{pounce:true})
melee('stinkbark','Stink Beard Bark',1,'Sweep 1 · Poison.',{fx:'Poison',sweep:1})
skillDef('soprano','Soprano',1,'ATT',6,'Bane.',{fx:'Fragile'})
skillDef('poof','Poof!',1,'ATT',3,'Lance 3 · Fire.',{fx:'Fire',lance:3})
skillDef('picklock','Pick Lock',1,null,1,'Roll 3 stars on Dexterity to recover two treasures. A failed roll risks a Boo Booty.')
skillDef('unlock','Unlock Chest',1,null,1,'Spend one dungeon key for two treasures.')
skillDef('crosscrush','Pixel Crush',1,'ATT',1,'Cross 4 · Push 2.',{push:2,cross:4})
skillDef('forceburst','Force of Will',2,'WILL',8,'Magic · Burst 1.',{burst:1})
special('shadowstep','Shadows',1,'Move next to another hero.')
special('heartbroken','Heart Broken',1,'Clear all wounds and discard the Lost Love Pendant.')
skillDef('holdpose','Hold That Pose',2,'WILL',8,'Immobile.',{fx:'Immobile'})
skillDef('strangle','Stranglethorn',2,'WILL',8,'Burst 1 · Poison.',{burst:1,fx:'Poison'})
melee('scythe','Thresher',2,'Sweep 3.',{sweep:3})
special('stitch','Stitch',1,'Move one square.')
function classicLineup(a,v){
  if(a.tag==='Creep')return v.filter(k=>k!=='open')
  if(a.master)return ['strike',...a.abilities,...(!a.ran&&a.left===a.allowance?['run']:[])]
  if(a.costume?.skill&&!v.includes(a.costume.skill))v.push(a.costume.skill)
  for(const c of Object.values(a.gear))if(c.skill&&!v.includes(c.skill))v.push(c.skill)
  if(a.bad.length)v.push('basicVigor')
  if(a.side==='H'){
    if(targets(a,'bandage').length)v.push('bandage')
    exploreLineup(a,v)
    if(a.pet&&!livePet(a))v.push('conjure')
    if(livePet(a)&&['fuzzy','hilde'].includes(a.pet.fx))v.push(cards[a.pet.fx].abilities[0])
    if(nearbyTokens(a).length)v.unshift('scavenge')
    if(v.includes('open'))v.push('picklock',...(g.keys?['unlock']:[]))
  }
  return [...new Set(v)]
}
function classicAction(a,k,b){
  if(k==='extraExplore')exploreExtra(a)
  if(k==='disarmTrap')exploreDisarmChoice(a)
  if(k==='openDoors')unlockExplore(a)
  if(k==='scavenge')scavenge(a)
  if(k==='bandage'){
    const r=test(a,'WILL'),healed=r.total>b.max-b.hp
    if(healed)b.hp=Math.min(b.max,b.hp+1)
    note('Bandage · '+b.name+(healed?' recovered a wound.':' did not heal.'),r)
  }
  if(k==='conjure')adoptPet(a,a.pet)
  if(k==='stitch')a.move++
  if(k==='basicVigor'){
    const result=test(a,'ARM')
    if(result.total>a.bad.length)a.bad.shift()
    note('Vigor',result)
  }
  if(k==='heartbroken'){
    a.hp=a.max
    discardClassic(a.gear.I)
    delete a.gear.I
    recalc(a)
  }
  if(k==='shadowstep'){
    const allies=heroes().filter(h=>h!==a)
    const p=nearest(closeSpaces(a,allies,1),p=>range(p,a))
    if(p&&!exploreLocked(a,p)){a.x=p.x;a.y=p.y;enterTile(a,p)}
  }
  if(k==='happycat')for(const u of enemies().filter(u=>range(u,a)<=3))offerControl(a,u,2,-1)
  if(k==='tactical'){
    const m=$id(a.master)
    if(m?.hp){g.active=m.id;m.left=1;m.move=0;m.petDone=true;m.tactical=true}
  }
  if(['open','picklock','unlock'].includes(k))classicChest(a,k,b)
}
