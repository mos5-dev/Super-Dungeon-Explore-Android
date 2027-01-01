// S018, 2013 profile cards and the November 2013 FAQ. Field counters stay
// separate from units, so they never alter collision, line of sight or initiative.
const manorTypes = 'celestial sister wilding wilder toad drakk nocturne spectre pumpkin spider witch skullbat grave necro dust knight bone rattle'.split(' ')
const drakkWave = {knight:2,dust:2,bone:4}
Object.assign(bossSummons,{drakk:drakkWave,nocturne:drakkWave})
Object.assign(afflict,{
  'Vulnerable-Magic':'Discard the highest defense die against Magic.',
  'Vulnerable-Holy':'Discard the highest defense die against Holy.'
})
Object.assign(potionInfo,{
  celestial:[['Halo Extract',1,'Aura 1 grants one fixed ARM star.']],
  sister:[['Elixir of Light',1,'All melee attacks gain Cross 1, Holy and Fire.']],
  wilding:[['Holy Water',1,'Range 4, Burst 1. Apply Vulnerable to Holy.'],['Holy Oil',1,'Range 4, Burst 1. Holy and Fire.']],
  wilder:[],toad:[]
})
for(const id of ['celestial','sister','wilding'])
  for(const [name,,desc] of potionInfo[id])
    potionNotes[name]=[id==='wilding'?'Offensive':'Augment',desc,id==='wilding'?'Use on the active hero. Choose the enemy on the board.':'Until the recipient activates again.']
skillDef('arrows','Arrow Storm',2,'DEX',4,'Spray 4 · DEX against ARM.',{spray:4})
skillDef('seeker','Heart Seeker',2,'DEX',8,'Missile 8 · +1 red DEX. Hookshot ignores line of sight.',{extra:'R',missile:true,hook:true})
melee('judgement','Hammer of Judgement',1,'Cross 1 · Push 1.',{cross:1,push:1})
special('purify','Purification',1,'Heal 1 and remove status effects on yourself and allies in Cross 2.',{cross:2,friend:true})
melee('master','Whip Master',2,'Reach 2 · +1 blue ATT and Pacify.',{extra:'B',fx:'Pacify'})
skillDef('crack','Crack the Whip',1,null,2,'Compel a model in reach up to 2 squares.')
melee('shag','Shag Fest',1,'Sweep 1 · +1 red ATT · Dangerous. Survivors gain a red ATT die and Vulnerable to Magic.',{sweep:1,danger:true,extra:'R'})
skillDef('sticky','Sticky Tongue',1,'DEX',2,'Missile 2 against DEX. Gain an extra heart or potion on a hit.',{missile:true})
skillDef('smooch','Smooches',1,null,1,'Return an adjacent Miserable Toad to its original form.',{friend:true,ordinary:true})
skillDef('water','Holy Water',0,null,4,'Spend one potion. Burst 1 inflicts Vulnerable to Holy.',{oil:true})
skillDef('oil','Holy Oil',0,'ATT',4,'Spend one potion. Range 4 · Burst 1 · Holy and Fire.',{oil:true,fx:'Fire'})
special('vigor','Ghastly Vigor',1,'Augment · Undead within Aura 3 gain one blue ATT die.',{buff:'Ghastly Vigor'})
special('tide','Tide of Bones',2,'Raise unoccupied Bone Piles in Wave 2.')
skillDef('screech','Terrifying Screech',2,'ATT',3,'Wave 3 · Stun.',{fx:'Stun'})
skillDef('lifesap','Lifesap',1,'ATT',1,'Range 1 · Deal one wound without rolling and heal one wound.',{direct:true})
special('ghost','Ghost Form',1,'Teleport to a visible, unoccupied base within 10.')
melee('enervate','Enervating Bite',2,'+1 red ATT · Poison.',{extra:'R',fx:'Poison'})
skillDef('silk','Silk Spinner',1,null,3,'Spray 3 · Slow · Dangerous.',{spray:3,danger:true})
skillDef('bolt','Shocking Bolt',2,'WILL',6,'Magic 6 · +1 red WILL · Knockdown and Stun.',{extra:'R',fx:'Knockdown Stun'})
skillDef('transmogrify','Transmogrify',0,null,1,'Spend this Witch’s potion. Turn a hero in melee into a Miserable Toad.')
skillDef('batmagic','Magic',1,'WILL',4,'Magic 4.',{ordinary:true})
// SPM210300, both sides of the companion cards (pp. 2–3).
skillDef('alluring','Alluring',2,'WILL',4,'Magic 4 · +1 red WILL. Heal 1 on success. Pacify on damage.',{extra:'R'})
special('hither','Come Hither',2,'Wave 3 · Compel each visible enemy up to 3 squares in any direction.')
skillDef('wink','Wink',2,'WILL',4,'Magic 4 · Inflict Weak and Pacify on damage.',{fx:'Weak Pacify'})
skillDef('juxtapose','Juxtapose',1,null,1,'Oppose WILL in melee. Inflict Vulnerable to Magic on a win. Destroy this bat either way.')
special('mend','Mend Bones',1,'Raise a Rattle Bone from a visible Bone Pile within 6.')
special('renew','Renewed Vigor',2,'Compel allies in Wave 2 by up to 3 squares.',{friend:true})
melee('cursed','Cursed Blade',2,'+1 red ATT · Fragile.',{extra:'R',fx:'Fragile'})
special('stomp','Stomp',0,'Spend 2 Speed to remove the Bone Pile under this base.',{ordinary:true})
special('drop','Just a Drop',1,'Clear your status effects. You are immune to all status effects until your next activation begins.',{buff:'Just a Drop'})
special('confuse','Confuse',2,'Wave 2 · Compel 1 · Dangerous.',{danger:true})
special('second','Second Chance',1,'Discard Withered Ring to attempt to resurrect one fallen hero.')
waves.push('hither','screech','confuse','renew','tide')
burst.push('water','oil')
function manorDusk(a,k){
  return a.buff?.includes('Elixir of Light') && actions[k]?.[2]==='ATT' && actions[k][3]===1 && !mods[k]?.direct
}
function holyAttack(a,k){return a.holy || a.buff?.includes('Elixir of Light · Classic') || a.type==='pal' || manorDusk(a,k) || k==='oil'}
function holyRoll(a,k,list,r){
  if(!holyAttack(a,k)||!list.some(t=>t.undead || t.demon))return
  // One shared roll even for mixed targets. Keep hits, hearts and potions.
  const die=nearest(r.dice.filter(d=>!d.value&&!d.drop&&!d.discard),d=>-({G:3,R:2,B:1}[d.col]))
  if(!die)return
  const fresh=roll(die.col).dice[0]
  Object.assign(die,fresh)
  r.total+=fresh.value
  r.drops+=fresh.drop
  r.src.push(['Holy reroll',''])
}
function weakDefense(b,k,a,fx){
  if((b.vulnerable==='Magic'||has(b,'Vulnerable-Magic')) && actions[k][2]==='WILL')return 'Vulnerable to Magic'
  if(has(b,'Vulnerable-Holy')&&holyAttack(a,k))return 'Vulnerable to Holy'
  if(hasFx(b,'bewitched')&&fx.includes('Fire'))return 'Vulnerable to Fire'
  return ''
}
function applyForm(a,type,spot){
  const old=footprint(a), spent=(a.pace||0)*(a.ran?2:1)-(a.move||0)
  // Only exchange the printed profile. Keep counters, gear, activation,
  // boss identity, remaining AP and current effects.
  const hp=a.hp
  for(const key of Object.keys(cards[a.type]))delete a[key]
  Object.assign(a,cards[type],{type,hp,x:spot.x,y:spot.y})
  a.fly=!!a.fly||hasFx(a,'fly')||hasFx(a,'batKey')
  cleanup(a)
  a.pace=has(a,'Immobile')?0:Math.ceil(a.speed/(has(a,'Slow')?2:1))
  a.move=Math.max(0,a.pace*(a.ran?2:1)-spent)
  viewCache.clear()
  enterTile(a,a,old)
}
function transformToad(a,t){
  if(!t?.hp||!a.hp||range(a,t)!==1||!sight(a,t)||t.type==='toad'||heroes().filter(h=>h.type==='toad').length>=2)return
  t.toadForm=t.type
  note(t.name+' became a Miserable Toad. An adjacent ally can spend 1 AP on Smooches.')
  applyForm(t,'toad',t)
}
const waterOwner=()=>heroes().find(h=>h.type==='wilding'&&h.pot>0&&(!kingRules(g.setup)||!choked(h)))
function boneSpots(a,dist){
  if(!supplyLeft('rattle'))return []
  return (g.bones||[]).filter(p=>!at(p.x,p.y)&&(!a||range(a,p)<=dist&&sight(a,p)))
}
function raisePile(p){
  if(!p||at(p.x,p.y)||!supplyLeft('rattle'))return false
  const i=(g.bones||[]).findIndex(t=>!range(t,p))
  if(i<0)return false
  g.bones.splice(i,1)
  add('rattle',p.x,p.y,{origin:'grave'})
  note('A Rattle Bone rose in room '+(roomOf(p)+1)+'.')
  return true
}
function boneUnder(a){return g.bones?.find(t=>!range(a,t))}
function manorLineup(a,v){
  if(boneUnder(a)&&a.move>=2)v.push('stomp')
  if(a.side==='H'){
    if(heroes().some(t=>t!==a&&t.toadForm&&range(a,t)===1))v.push('smooch')
    if(waterOwner()&&!choked(a))v.push(...(usesConversions(g.setup)?['waterFK','oilFK']:['water','oil']))
    if(usesConversions(g.setup)&&bloomOwner()&&!choked(a))v.push('bloomFK')
  }
}
function fallenForRing(){return g.units.filter(t=>t.side==='H'&&!t.hp&&resurrectionSpot(t))}
function manorLegal(a,k){
  switch(k){
    case 'transmogrify':return a.pot>0&&!choked(a)&&heroes().filter(t=>t.toadForm).length<2
    case 'stomp':return a.move>=2&&!!boneUnder(a)
    case 'hither':return area(a,k,a).length>0
    case 'tide':return !!boneSpots(a,2).length
    case 'mend':return !!boneSpots(a,6).length
    case 'ghost':return !!flickerSpots(a).length
    case 'second':return !!fallenForRing().length
    case 'bloomFK':return !!bloomOwner()&&!choked(a)
    case 'oilFK':case 'waterFK':case 'oil':case 'water':return !!waterOwner()&&!choked(a)
    default:return true
  }
}
function manorAction(a,k,b,p){
  if(k==='smooch'){
    applyForm(b,b.toadForm,shiftSpots(b)[0])
    delete b.toadForm
  }
  if(k==='transmogrify'){
    a.pot--
    if(canReactWithPotion()){
      g.incoming={src:a.id,tgt:[b.id],k,attack:{src:[],total:0,dice:[],drops:'',stat:'Potion'}}
    }else transformToad(a,b)
  }
  if(k==='ghost'){a.x=p.x;a.y=p.y;enterTile(a,a)}
  if(k==='mend')raisePile(p)
  if(k==='tide')for(const t of boneSpots(a,2))raisePile(t)
  if(k==='stomp'){a.move-=2;g.bones.splice(g.bones.indexOf(boneUnder(a)),1)}
  if(k==='crack')offerControl(a,b,2,0)
  if(k==='second')resurrect(a,p,'R')
  if(k==='juxtapose'){
    const r=test(a,'WILL'),d=test(b,'WILL')
    if(r.total>d.total)addCondition(b,'Vulnerable-Magic')
    note('Juxtapose · '+(r.total>d.total?'Vulnerable to Magic':'Resisted'),r,d)
    hurt(a,null)
    if(!a.hp&&!g.winner)finish()
  }
  if(['silk','water','purify','renew','confuse','hither'].includes(k))
    for(const t of area(a,k,b,p)){
      if(k==='purify'){t.hp=Math.min(t.max,t.hp+1);t.bad=[]}
      if(k==='silk')addCondition(t,'Slow')
      if(k==='water')addCondition(t,'Vulnerable-Holy')
      if(['renew','confuse','hither'].includes(k))offerControl(a,t,k==='confuse'?1:3,0)
    }
}
function hiddenLever(site){
  const room=roomOf(site)
  const crossing=live().filter(t=>t.n>1&&footprint(t).some(p=>roomOf(p)===room)&&footprint(t).some(p=>roomOf(p)!==room))
  if(crossing.length){
    for(const t of crossing){note(t.name+' blocked the Hidden Lever and took one wound.');hurt(t,null)}
    return
  }
  ;(g.levers??=[]).push(room)
}
function turnManor(direction){
  const i=g.levers?.shift()
  if(i==null)return
  const tile=g.setup.rooms[i],{col,row}=roomPos(i)
  tile.r=(tile.r+4+direction)%4
  function rotate(t){
    if(!t||roomOf(t)!==i)return
    const x=t.x-12*col,y=t.y-12*row,n=t.n||1
    t.x=col*12+(direction===1?12-n-y:y)
    t.y=row*12+(direction===1?x:12-n-x)
  }
  for(const t of live()){
    rotate(t)
    if(t.cloud){const moved=roomOf(t.cloud)===i;rotate(t.cloud)
      if(moved && t.cloud.offsets)t.cloud.offsets=t.cloud.offsets.map(k=>{const y=Math.round(k/72),x=k-72*y;return key(-direction*y,direction*x)})
    }
  }
  rotate(g.start)
  for(const t of g.tokens||[])rotate(t)
  for(const p of g.passages||[])p.forEach(rotate)
  for(const t of g.traps||[])t.cells.forEach(rotate)
  for(const p of g.bones||[])rotate(p)
  buildBoard()
  note('Hidden Lever · Room '+(i+1)+' turned '+(direction===1?'clockwise.':'counterclockwise.'))
}
function hostSpots(){
  const a=$id(g.hostSource)
  if(!a?.hp||!supplyLeft('skullbat'))return []
  return squares(cards.skullbat).filter(p=>range(a,p)===1&&sight(a,p))
}
function hostPlace(p){
  const a=$id(g.hostSource)
  if(p&&a&&hostSpots().some(q=>!range(p,q)))add('skullbat',p.x,p.y,{origin:'pumpkin',summonedBy:a.id})
  delete g.hostSource
}
function manorAI(a){
  // Break up a group, leaving enough AP to cast Alluring after the wave.
  if(a.type==='vandella'&&a.left>=4&&!a.ran&&attacksLeft(a)&&aiDifficulty()!=='Easy'&&legal(a,'hither')){
    const group=area(a,'hither',a)
    if(group.length>=2&&willingToHit(a,group))return act(a,'hither',a)
  }
  if(a.type==='spectre'&&a.left>1&&legal(a,'ghost')&&!targets(a,'lifesap').length){
    const score=p=>Math.min(...heroes().map(t=>range({...p,n:a.n},t)))
    const p=nearest(flickerSpots(a),score)
    if(p&&score(p)<score(a))return act(a,'ghost',a,p)
  }
  if(a.type==='drakk'&&a.left>1&&legal(a,'shift')&&!a.shiftAI&&aiDifficulty()!=='Easy'){
    a.shiftAI=true
    return act(a,'shift',a,nearest(shiftSpots(a),p=>Math.min(...heroes().map(t=>range(p,t)))))
  }
  if(a.type==='witch'&&attacksLeft(a)){
    const t=targets(a,'transmogrify')[0]
    if(t&&willingToHit(a,[t]))return act(a,'transmogrify',t)
  }
  if(a.abilities?.includes('tide')&&legal(a,'tide')&&boneSpots(a,2).length>1)return act(a,'tide',a)
  if(a.abilities?.includes('mend')&&legal(a,'mend'))return act(a,'mend',a,boneSpots(a,6)[0])
  return false
}
