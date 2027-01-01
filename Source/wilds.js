// Abilities for the printed companion, forest and shrine profiles.
// Affected squares, sight checks and attacks are shared with the first box.
const groveAttacks = [
['stinging','Stinging Shot',2,'DEX',8,'R','Cold',{missile:true}],
['mighty','Mighty Throw',2,'ATT',6,'R','',{lance:6}],
['massiveSword','Massive Sword',3,'ATT',1,'G'],
['lightning','Lightning Charge',2,'ATT',2,'R','',{push:5}],
['trample','Trample',2,'ATT',1,'','Knockdown',{wave:1}],
['crossbow','Crossbow',1,'DEX',6,'B','',{missile:true}],
['arrest','Arrest Warrant',2,'DEX',6,'R','',{missile:true,pull:6}],
['tax','Tax Collector',2,'ATT',1,'R','',{tip:'Draw one Loot, even if this does not defeat a model.'}],
['sweeping','Sweeping Mace',2,'ATT',2,'','',{sweep:2,danger:true}],
['overgrowth','Overgrowth',2,'ATT',1,'','',{wave:1}],
['rollingpan','Rolling Pin',2,'ATT',2,'','',{sweep:2}],
['frying','Frying Pan',2,'ATT',1,'R','Weak'],
['harvest','Harvest Scythe',2,'ATT',3,'','Slow',{sweep:3}],
['sodahit','Soda Detector',2,'ATT',1,'RR'],
['dervish','Sugar Dervish',2,'ATT',1,'','',{wave:1}],
['pachi','Pachi-Pachi-Pachi',2,'WILL',1,'','',{wave:1}],
['pachiwave','Pachi-Pachi-Pachi',2,'WILL',2,'','',{wave:2}],
['assassin','Ninja Assassin',3,'WILL',6,'G','',{massive:true}],
['furycat','Flying Fur',1,'ATT',1,'','',{pounce:true}],
['shuriken','Super Shuriken',2,'DEX',6,'R','',{hook:true}],
['pyre','Outcast Pyre',2,'WILL',8,'','Fire',{burst:1}],
['pierce','Piercing Blade',1,'ATT',2,'','',{lance:2}],
['harass','Harass',2,'DEX',6,'','Slow Knockdown'],
['wolfspirit','Wolf Spirit',2,'ATT',1,'R','',{pounce:true}],
['burnblade','Burning Blade',2,'ATT',1,'B','Fire',{sweep:1}],
['blaze','Blazing Blade',2,'ATT',3,'2','Fire',{sweep:3}],
['silverstar','Silver Star',2,'ATT',3,'','',{cross:3}],
['silverlance','Silver Lance',2,'ATT',1,'R','',{pounce:true}],
['headchop','Head Chopper',2,'ATT',1,'G'],
['dragonslay','Dragon Slayer',3,'ATT',1,'','',{tip:'Each star over defense causes one wound.'}],
['onslaught','Onslaught',2,'ATT',3,'','',{lance:3,push:3}],
['chomp','Chomp! Crunch!',2,'ATT',1,'R','Weak'],
['crane','Crane',2,'DEX',8,'','',{lance:8,pull:3,missile:true}],
['tiger','Tiger',2,'ATT',1,'R','',{pounce:true}],
['monkey','Monkey',2,'WILL',1,'','Knockdown',{wave:1}],
['vine','Stranglethorn',1,'WILL',6,'','Slow',{burst:1}],
['decay','Decay',2,'ATT',1,'','',{tip:'The wounded model loses a piece of equipment.'}],
['rotwood','Overgrowth',2,'WILL',3,'','',{wave:3}],
['frogger','Frogger',1,'ATT',1,'','',{pounce:true}],
['squawk','Supremely Skilled Shrieking Squawk Strike',2,'ATT',1,'R','Knockdown'],
['static','Static Discharge',2,'ATT',2,'B','',{wave:2}],
['brilliant','Brilliant',2,'ATT',1,'R','',{tip:'George suffers one wound.'}],
['cushion','Pin Cushion',3,'WILL',6,'BB','Weak Pacify',{hook:true}],
['homunculus','Homunculus',1,'ATT',1,'','',{tip:'If wounded, the Witch heals one wound.'}],
['disgust','Disgusting',1,'ATT',3,'R','Poison',{lance:3}],
['precision','Precision Strike',2,'ATT',2,'','Knockdown',{wave:2}],
['forestwind','Wind in the Forest',1,'ATT',1,'','',{pounce:true}],
['backstrike','Back Strike',1,'ATT',1,'','',{tip:'Gain a blue die if the target did not activate last Hero turn.'}],
['disaster','Disaster',3,'ATT',3,'','',{wave:3,tip:'Apply a random status to each wounded model.'}],
['devour','Devour',2,'ATT',2,'R','',{tip:'Heal 1 if this wounds.'}],
['swordtoss','Sword Toss',2,'ATT',8,'','',{lance:8}],
['hardhit','Hard Hit',2,'ATT',1,'GG'],
['knife3','Missile',1,'DEX',3,'','',{ordinary:true,missile:true}],
['bladeswind','Wind of Blades',0,'DEX',6,'','',{ordinary:true,missile:true,tip:'Spend all movement for a basic Missile Attack.'}]
]
for(const [k,name,cost,stat,r,extra='',fx='',m={}] of groveAttacks){
  const shape=['wave','sweep','cross','burst','lance'].find(f=>m[f])
  const desc=[shape ? shape[0].toUpperCase()+shape.slice(1)+' '+m[shape] : r>1?'Range '+r:'Melee',
    ...[...extra].map(c=>'+'+({B:'1 blue',R:'1 red',G:'1 green'}[c]||c+' stars')+' '+stat),
    m.push?'Push '+m.push:m.pull?'Pull '+m.pull:'',m.pounce?'Pounce within 5':'',m.massive?'Massive Damage':'',fx,m.tip].filter(Boolean)
  skillDef(k,name,cost,stat,r,desc.join(' · '),{extra,fx,...m})
  if(m.wave)waves.push(k)
  if(m.burst)burst.push(k)
}
const groveSpells={
  vending:['Vending Machine',2,6,'Give one of Candy’s potions to the chosen hero.'],
  scope:['Scope',1,8,'Test DEX against DEX to inflict Weak.'],
  earthshaker:['Earthshaker',2,2,'Test Attack against Dexterity to inflict Slow.'],
  uproot:['Uproot',1,6,'Move a target two squares toward you.'],
  bumper:['Bumper Crop',2,0,'Wave 1 · Heal 2.'],
  smallcrop:['Bumper Crop',2,0,'Wave 1 · Heal 1.'],
  tune:['Jaunty Tune',1,0,'Aura 2 · Allies gain a blue die on offensive rolls.'],
  lullaby:['Lullaby',2,0,'Wave 2 · Slow.'],
  spiritburn:['Spirit Burn',2,6,'Give a hero Backlash and Fire until their next activation.'],
  ancestral:['Ancestral Will',1,6,'Push 2.'],
  gloom:['Gloom Shatter',2,0,'Aura 2 · Reduce offensive rolls by 2, except the Knight’s.'],
  puddle:['Puddle Jump',1,0,'Wave 1 · Push 1.'],
  refreshing:['Refreshing Rain',2,0,'Wave 2 · Heal 2.'],
  hightower:['Hightower',2,0,'Aura 3 · Allies gain two stars of armor and resist Knockdown.'],
  rally:['Rally Cry',2,0,'Wave 5 · Pull 4.'],
  squid:['Squid',1,0,'Aura 2 · Stealth.'],
  ogre:['Ogre',1,0,'Wave 1 · Push 1.'],
  fox:['Fox',1,6,'Test Will against Will to move a target up to 3 squares.'],
  roar:['Primal Roar',1,0,'Wave 3 · Knockdown.'],
  walkwood:['Forestwalker',2,0,'Teleport to a visible open space.'],
  growth:['Rampant Growth',1,0,'Aura 3 · Kodama gain a blue Attack die.'],
  rootdown:['Rootdown',1,4,'Range 4 · Slow.'],
  vines:['Grasping Vines',1,4,'Pull 4.'],
  medicinal:['It’s Medicinal',1,2,'Heal 1 within two squares.'],
  pollen:['Pollen Dream',1,6,'Test Will against Will to move a target up to 4 squares.'],
  jolt:['Electric Jolt',2,0,'Heal one wound.'],
  wakey:['Wakey-Wakey',1,0,'Raise an adjacent Zombie from the pool. The priest suffers one wound.'],
  scare:['Run Birdy',1,0,'Wave 2 · Test Will to inflict Slow.'],
  element:['Elemental Master',1,0,'Change the element granted to this ninja.'],
  poisoned:['Poisoned Weapons',1,0,'Aura 3 · Ninja attacks inflict Poison.'],
  windwalk:['Wind Walk',2,0,'Wave 3 · Move nearby ninja up to three squares.'],
  deceive:['Deceive',1,6,'Test Will against Will to move a target up to 3 squares.'],
  ironwall:['Shield Wall',1,0,'Aura 2 · Allies gain one star of armor.'],
  frostbomb:['Frosty Soda Bomb',2,6,'Test DEX against DEX to inflict Cold in Burst 2.']
}
for(const [k,[name,cost,r,text]] of Object.entries(groveSpells)){
  const buff=['squid','tune','gloom','hightower','ironwall','growth','poisoned'].includes(k)?name:null
  skillDef(k,name,cost,null,r,text,{self:!r,friend:['spiritburn','vending','medicinal'].includes(k),buff})
}
function forestAction(a,k,t){
  if(!groveSpells[k])return
  const around=(r,friendly=false)=>live().filter(u=>u.side!=='N'&&(friendly?u.side===a.side:hostile(a,u))&&range(a,u)<=r&&sight(a,u))
  const heal=(u,n)=>u.hp=Math.min(u.max,u.hp+n)
  const contest=(b,stat='WILL',def=stat)=>test(a,stat).total>test(b,def).total
  if(k==='vending'&&a.pot&&t!==a&&t.pot<t.cap){a.pot--;t.pot++}
  if(k==='medicinal')heal(t,1)
  if(k==='jolt')heal(a,1)
  if(['bumper','smallcrop','refreshing'].includes(k)) for(const u of around(k==='refreshing'?2:1,true))heal(u,k==='smallcrop'?1:2)
  if(k==='scope'&&contest(t,'DEX')) addCondition(t,'Weak')
  if(k==='earthshaker'&&contest(t,'ATT','DEX'))addCondition(t,'Slow')
  if(k==='frostbomb')for(const u of around(8))if(range(t,u)<=2&&contest(u,'DEX'))addCondition(u,'Cold')
  if(k==='rootdown')addCondition(t,'Slow')
  if(k==='spiritburn')t.buff.push('Spirit Burn')
  if(k==='ancestral')offerControl(a,t,2)
  if(['pollen','fox','deceive','vines','uproot'].includes(k)&&(['uproot','vines'].includes(k)||contest(t)))
    offerControl(a,t,{uproot:2,vines:4,pollen:4}[k]||3,['fox','deceive'].includes(k)?0:-1)
  if(['ogre','puddle','rally'].includes(k))for(const u of around(k==='rally'?5:1))offerControl(a,u,k==='rally'?4:1,k==='rally'?-1:1)
  if(['roar','lullaby','scare'].includes(k))for(const u of around(k==='roar'?3:2))if(k!=='scare'||contest(u))addCondition(u,k==='roar'?'Knockdown':'Slow')
  if(k==='wakey'){
    const key=['prowler','swamp','pudge'].find(o=>supplyLeft(o)>0)
    const spot=key&&squares(cards[key]).find(p=>range(a,p)===1)
    if(spot){add(key,spot.x,spot.y);hurt(a,null)}
  }
  if(k==='walkwood')g.warp=a.id
  if(k==='windwalk')windWalk(a,around(3,true).filter(u=>u.ninja))
  if(k==='element'||k.startsWith('attune')) {
    const selected=k==='element'?pickOne(affinities.filter(v=>v!==a.element)):k.slice(6)
    setElement(a,selected)
    note(a.name+' chose '+selected+'.')
  }
}
const affinities=['Earth','Air','Fire','Water','Spirit','Void']
for(const name of affinities) {
  const k='attune'+name
  groveSpells[k]=['Elemental Master · '+name,1,0,'Change this Chunin’s affinity to '+name+'.']
  skillDef(k,groveSpells[k][0],1,null,0,groveSpells[k][3],{self:true})
}
function setElement(a,v){
  a.element=affinities.includes(v)?v:'Earth'
  a.fly=a.element==='Air'||!!cards[a.type].fly||hasFx(a,'fly')||hasFx(a,'batKey')
  a.burn=a.element==='Fire'
  a.inflict=a.element==='Water'?'Slow':null
  a.imm=a.element==='Earth'?['all']:(cards[a.type].imm||[])
  if(a.bad.length)cleanup(a)
}
// A pair of structures shares one printed pool, even after either shrine falls.
function clanStock(type,jade) {
  return packs.shrine[type]-g.units.filter(u=>u.hp&&u.type===type&&!!u.jade===jade).length
}
function shrineSupply(type,site) {
  return cards[type]?.ninja && site?.type==='shrine' ? clanStock(type,!!site.jade) : Infinity
}
function assignAffinity(a) {
  const source=a.summonedBy && $id(a.summonedBy)
  if(a.type==='shrine') a.jade??=g.units.filter(u=>u.type==='shrine').length>=packPoints.shrine
  if(a.type==='oni') a.jade??=g.units.some(u=>u.hp&&u.type==='oni'&&!u.jade)
  // The original game also allows the shared reserve through another type of site.
  if(a.ninja) a.jade??=source?.type==='shrine'?!!source.jade:clanStock(a.type,false)<=0
  const key=a.ninja||a.type==='shrine' ? (a.jade?'jade':'brown') : a.type==='oni'&&a.jade?'oni2':a.type
  const inherited=a.ninja&&source?.type==='shrine' ? source.element : null
  if((g.setup.role==='H'&&a.side==='C')||(g.setup.role==='C'&&a.side==='H')) {
    g.setup.elements??={}
    g.setup.elements[key]??=pickOne(affinities)
  }
  setElement(a,inherited||g.setup.elements?.[key])
}
// Feint is optional. Choose one retained die with the best odds of turning a
// block into a hit, or of cancelling Backlash. Never risk a hit already won.
function feintRoll(a,b,attack,defense) {
  if(a.element!=='Spirit'||!hostile(a,b)||attack.total>defense.total)return
  const margin=defense.total-attack.total
  const backlash=margin>0&&hasBacklash(b)
  let best=0, chosen
  for(const die of defense.dice) {
    if(die.discard||!die.value)continue
    let score=0
    for(const face of faces[die.col]) {
      const gap=margin-die.value+(Number(face)||0)
      if(gap<0)score+=7
      if(backlash&&gap<=0)score++
    }
    if(score>best){best=score;chosen=die}
  }
  if(!chosen)return
  const fresh=roll(chosen.col).dice[0]
  defense.total+=fresh.value-chosen.value
  chosen.feint=chosen.face
  Object.assign(chosen,fresh)
  defense.drops=defense.dice.filter(d=>!d.discard).map(d=>d.drop).join('')
  defense.src.push(['Feint reroll',''])
  return true
}
// The trigger is leaving an adjacent square. Check it before each step, once
// per enemy model even where a big base touches several squares at once.
function predatorStrike(sentries,mover,step,reacted) {
  const dest=hereWithSize(step,mover)
  for(const u of sentries) {
    if(!u.hp||reacted.includes(u.id)||has(u,'Knockdown')||range(u,mover)!==1||guardedByDefender(mover))continue
    if(!footprint(mover).some(p=>range(p,u)===1&&range(p,dest)>0)||!focusSquare(u,'strike',mover))continue
    reacted.push(u.id)
    const attack=test(u,'ATT','',mover,'Predator',undefined,true)
    holyRoll(u,'strike',[mover],attack)
    g.incoming={src:u.id,tgt:[mover.id],attack,k:'strike',checked:true,predator:true}
    note(u.name+' · Predator intercepted '+mover.name+'.')
    if(mover.turtle&&!mover.buff.includes('Shell')) {
      if(g.setup.human)return true
      if(attack.total)defendInShell(mover)
    }
    if(mover.side==='H'&&canReactWithPotion())return true
    const {x,y}=mover
    resolveAttack()
    if(!mover.hp||g.winner||g.relocate||mover.x!==x||mover.y!==y)return true
  }
  return false
}
function resumePredatorWalk(job) {
  const a=$id(job.id)
  if(!a||g.winner||g.relocate)return
  if(!a.hp) {
    if(actor()===a)finish()
  } else if(a.x===job.x&&a.y===job.y) {
    // A potion may teleport the target clear. Do not snap them back to the old path.
    walkRoute(a,job.path,job.reacted)
  }
}
function forestHit(a,b,k){
  if(k==='disaster'&&b.hp)addCondition(b,pickOne(Object.keys(afflict)))
  if(k==='homunculus'){const priest=enemies().find(t=>t.type==='priestz');if(priest)priest.hp=Math.min(priest.max,priest.hp+1)}
  if(k==='decay'){const slot=Object.keys(b.gear).find(s=>b.gear[s]);if(slot){delete b.gear[slot];recalc(b)}}
  if(mods[k]?.pull && b.hp)offerControl(a,b,mods[k].pull,-1)
  if(k==='devour')a.hp=Math.min(a.max,a.hp+1)
}
const groveBrews={
  candy:[['Soothing Soda',1,'Ignore status effects.'],['Sugar Rush',3,'Gain two action points.']],
  emerald:[['Hunter’s Rations',1,'Heal 2 and gain Surefoot.']],
  quest:[['Magic Armor',1,'Add one red Armor die.']],
  hunt:[['Distilled Stampede',1,'All Heroes may move three squares.']],
  warden:[['Bound by Law',1,'Within 6, test strength to immobilize the target.']],
  fae:[['Experimental Concoction',1,'Roll a green die to brew a random effect.'],['Secret Ingredient',1,'Add a green die to the next roll.'],['Waldmeister Syrup',1,'Compel a model within 6 up to three squares.']],
  berserker:[['Rager Root',1,'One free melee attack.']],treant:[['Deadwood Dynamite',1,'Burst 1 within 8 · Poison.']],
  marie:[['Hearty Grog',1,'Heal 1 and remedy status effects.']],jack:[['Pumpkin Bomb',1,'Burst 1 · Test Will against Dexterity to inflict Fire.']],
  brave:[['Soothing Soda',1,'Ignore status effects.'],['Sour Soda Splash',1,'Wave 1 · Poison.']],
  kunocandy:[['Ninja Pop',1,'Gain Fly.']],ninjacola:[['Fizzy Beverage',1,'Add one red Dexterity die.']],
  minstrel:[['Powdered Power Chord',1,'Wave 3 · Knockdown.']],shaman:[['Troll Heart',2,'Regenerate.']],
  twilight:[['Lamplight',1,'Wave 5 · Destroy traps and creeps.']],wolfrider:[['Glimmerberry Juice',1,'Reroll the last defense roll.']],
  tabby:[['Volcanic Spring',1,'Lance 8 · Fire.'],['Arctic Spring',1,'Lance 8 · Cold.']],
  exemplar:[['Portcullis Potion',1,'Damage the next monster moving through a doorway.']],
  chevalier:[['Quicksilver Elixir',1,'Reroll defense dice.']],dragonblade:[['Bottled Dragon Breath',1,'Sweep 2 · Fire.']],
  templar:[['Dragon Dung Confetti',1,'Wave 1 · Pacify.']],
  infiltrator:[['Benevolence',1,'Wave 1 · Heal 2, friend and foe.']],master:[['Valor',1,'Gain one action point.']],
  mystic:[['Wisdom',1,'Dangerous · Range 5 · Burst 2 · Cold.']]
}
Object.assign(potionInfo,groveBrews)
for(const recipes of Object.values(groveBrews))for(const [name,cost,desc] of recipes){
  const boon=['Hunter’s Rations','Magic Armor','Soothing Soda','Ninja Pop','Fizzy Beverage','Portcullis Potion'].includes(name)
  const reaction=['Glimmerberry Juice','Quicksilver Elixir'].includes(name)
  const span=boon?'Until the recipient’s next activation':reaction?'During defense':name==='Secret Ingredient'?'Next roll':'On use'
  potionNotes[name]=[boon?'Augment':reaction?'Defense':'Potion',desc,span]
}
function forestDrink(t,p){
  const heal=(a,n)=>a.hp=Math.min(a.max,a.hp+n)
  if(p==='Benevolence')for(const a of live())if(a.side!=='N'&&range(a,t)<=1&&sight(t,a))heal(a,2)
  if(p==='Hunter’s Rations'){heal(t,2);t.buff.push(p)}
  if(p==='Hearty Grog'){heal(t,1);t.bad=[]}
  if(p==='Soothing Soda'){t.bad=[];t.buff.push('Star Shine')}
  if(p==='Ninja Pop')t.buff.push('Wizard Wings')
  if(p==='Sugar Rush'){if(t===actor()){t.left+=2;t.allowance+=2}else t.nextAP=(t.nextAP||0)+2}
  if(p==='Valor'){if(t===actor()){t.left++;t.allowance++}else t.nextAP=(t.nextAP||0)+1}
  if(p==='Distilled Stampede')for(const a of heroes())if(a===actor())a.move+=3;else a.stampede=true
  if(p==='Rager Root')grantMelee(t,p)
  if(p==='Troll Heart') {
    const dice=roll('B'.repeat(Math.max(0,t.max-t.hp)))
    const healed=Math.min(t.max-t.hp,dice.total)
    heal(t,healed)
    note(t.name+' · Regenerate restored '+healed+' HP.',dice)
  }
  if(p==='Experimental Concoction'){const brew=roll('G');heal(t,brew.total);note('Experimental Concoction',brew)}
  const wave={'Powdered Power Chord':'Knockdown','Sour Soda Splash':'Poison','Dragon Dung Confetti':'Pacify'}[p]
  if(wave)for(const a of enemies())if(range(t,a)<=(wave==='Knockdown'?3:1)&&sight(t,a))addCondition(a,wave)
  if(p==='Lamplight')for(const a of enemies())if(['Creep','Trap'].includes(a.tag)&&range(t,a)<=5)while(a.hp&&!g.winner)hurt(a,t)
  if(['Magic Armor','Fizzy Beverage','Secret Ingredient','Portcullis Potion'].includes(p))t.buff.push(p)
  const status={'Pumpkin Bomb':'Fire','Deadwood Dynamite':'Poison','Wisdom':'Cold','Volcanic Spring':'Fire','Arctic Spring':'Cold','Bottled Dragon Breath':'Fire','Bound by Law':'Immobile'}[p]
  if(status||p==='Waldmeister Syrup'){
    const target=nearest(enemies().filter(b=>range(t,b)<=(p==='Wisdom'?5:p==='Bound by Law'||p==='Waldmeister Syrup'?6:8)&&sight(t,b)),b=>range(t,b))
    if(target){
      if(p==='Waldmeister Syrup')offerControl(t,target,3,-1)
      else for(const u of live())if(u.side!=='N'&&range(target,u)<=({'Wisdom':2,'Deadwood Dynamite':1,'Pumpkin Bomb':1}[p]||0)&&sight(target,u))addCondition(u,status)
    }
  }
}

// Super Ninja Ambush retail card backs. Only the retail Ninja use the
// fixed Stealth penalty when the older models are also on the board.
const shrineStealth = a => !!(a?.ninja || a?.type==='shrine' || (a?.buff && aura(a,'Squid',2)))
function pounceLanding(a,b) {
  if(range(a,b)===1&&sight(a,b))return {x:a.x,y:a.y}
  const options=closeSpaces(a,[b],1).filter(p=>sight({...p,n:a.n},b))
  return nearest(options,p=>range(a,p)+(onLava(a,p)?20:0))
}
function windWalk(a,group) {
  // The wave catches the group at cast time. Resolve the caster first so
  // the other ninjas' destinations use the new three-square radius.
  for(const t of [a,...group.filter(t=>t!==a)]) {
    const job={src:a.id,id:t.id,count:3,sign:0,wind:true,kind:'Wind Walk'}
    if(controlledByPlayer(a)) {
      ;(g.controls??=[]).push(job)
    } else {
      const score=p=>Math.min(...heroes().map(h=>range(h,p)))
      const best=nearest(controlSpots(job),score)
      if(best&&score(best)<score(t))applyControl(job,best)
    }
  }
}
const crystalBoons={
  Amethyst:'Dark Radiance', Citrine:'Predator', Emerald:'Charge',
  Ruby:'Fueled by Fire', Sapphire:'Defender'
}
const crystalNames=Object.keys(crystalBoons)
function crystalHeart(a) {
  const chosen=g.setup.elements?.golem
  a.crystal=crystalNames.includes(chosen)?chosen:g.setup.role==='H'?pickOne(crystalNames):crystalNames[0]
  a.predator=a.crystal==='Citrine'
  note(a.name+' · '+a.crystal+' · '+crystalBoons[a.crystal])
}
function darkRadiance(r) {
  const total=Math.max(0,r.total-1)
  return {...r,total,src:[...(r.src||[]),['Dark Radiance −1','']]}
}
function isDefender(a) {
  return a.crystal==='Sapphire'||a.side==='H'&&hasFx(a,'defender')
}
function guardedByDefender(a) {
  return !isDefender(a)&&g.units.some(u=>u.hp&&u.side===a.side&&range(u,a)===1&&isDefender(u)&&sight(a,u))
}
function chargeThrough(a,focus) {
  if(!a.hp||g.winner||!focus)return
  const points=templateCells(a,'swordtoss',focus)
  const job={src:a.id,id:a.id,sign:0,count:8,kind:'Charge',points}
  const options=controlSpots(job)
  if(!options.length)return
  if(controlledByPlayer(a)) {
    ;(g.controls??=[]).push(job)
  } else {
    const score=p=>Math.min(...heroes().map(h=>range(h,{...p,n:a.n})))+(onLava(a,p)?20:0)
    const best=nearest(options,score)
    if(score(best)<score(a))applyControl(job,best)
  }
}
