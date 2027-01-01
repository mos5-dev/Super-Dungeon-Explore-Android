// One entry per physical card, including duplicate faces. W weapon, A armor, I item.
const loot = [
  ['Wizard’s Robes', 'A', 'WILL', 'B', '-Bind'],
  ['Rune of Haste', 'I', 'AP', '1'],
  ['Sneaky Stiletto', 'W', 'DEX', 'B', 'Slow'],
  ['Wizarding Wand', 'W', 'WILL', 'B', 'Bind'],
  ['Frozen Falchion', 'W', 'ATT', 'B', 'Cold'],
  ['Berserker’s Helm', 'A', 'ATT', 'B', '-Pacify'],
  ['Rune of the Ogre', 'W', 'ATT', 'R'],
  ['Coward’s Boots', 'A', 'DEX', 'B', '-Immobile'],
  ['Sorcerer’s Cowl', 'A', 'WILL', 'B', '-Stun'],
  ['Rune of Super Defense', 'A', 'ARM', '1'],
  ['Rune of the Ogre', 'W', 'ATT', 'R'],
  ['Diamond Shield', 'A', 'ATT', 'B', '-Fragile'],
  ['Rune of Defense', 'A', 'ARM', 'B'],
  ['Rune of Strength', 'W', 'ATT', 'B'],
  ['Rune of Defense', 'A', 'ARM', 'B'],
  ['Rune of Meditation', 'I', 'WILL', 'R'],
  ['Drunken Dwarf Plate', 'A', 'ARM', 'B', '-Knockdown'],
  ['Rune of Rage', 'W', 'ATT', '1'],
  ['Blazing Blade', 'W', 'ATT', 'B', 'Fire'],
  ['Rune of Focus', 'I', 'WILL', 'B'],
  ['Silver Torq', 'I', 'ARM', 'B', '-Choke'],
  ['Caltrop Dagger', 'W', 'DEX', 'B', 'Immobile'],
  ['Rune of the Panther', 'I', 'DEX', 'R'],
  ['Rune of the Stray', 'I', 'DEX', 'B'],
  ['Rune of Focus', 'I', 'WILL', 'B'],
  ['Resurrection Charm', 'I', 'revive', ''],
  ['Rune of the Lynx', 'I', 'DEX', '1'],
  ['Rune of the Sage', 'I', 'WILL', '1'],
  ['Elfin Boots', 'A', 'DEX', 'B', '-Slow'],
  ['Rune of Health', 'I', 'HP', '1'],
  ['Rune of Better Defense', 'A', 'ARM', 'R'],
  ['Sorcerer’s Stave', 'W', 'WILL', 'B', 'Stun'],
  ['Intimidating Axe', 'W', 'ATT', 'B', 'Pacify'],
  ['Spiked Gauntlets', 'A', 'ATT', 'B', '-Weak'],
  ['Molten Shield', 'A', 'ATT', 'B', '-Fire'],
  ['Rune of Better Defense', 'A', 'ARM', 'R'],
  ['Glass Hammer', 'W', 'ARM', 'B', 'Fragile'],
  ['Resurrection Charm', 'I', 'revive', ''],
  ['Serpent Plate', 'A', 'ARM', 'B', '-Poison'],
  ['Serpent Sword', 'W', 'ATT', 'B', 'Poison'],
  ['Sapper’s Axe', 'W', 'ATT', 'B', 'Weak'],
  ['Rune of the Panther', 'I', 'DEX', 'R'],
  ['Fur-Lined Gauntlets', 'A', 'ATT', 'B', '-Cold'],
  ['Rune of Strength', 'W', 'ATT', 'B'],
  ['Rune of Meditation', 'I', 'WILL', 'R'],
  ['Horned Mace', 'W', 'ARM', 'B', 'Knockdown'],
  ['Corpse Hand', 'I', 'ATT', 'B', 'Choke'],
  ['Rune of the Stray', 'I', 'DEX', 'B']
].map(([name, slot, stat, die, fx, set = 'CoreLoot'], i) => ({ name, slot, stat, die, fx, img: 'card' + i, set }))
const slots = { W: 'Weapon', A: 'Armor', I: 'Item', R: 'Relic' }
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}
function effects(a) {
  const gear = Object.values(a.gear || {})
  if(a.costume)gear.push(a.costume)
  if (a.side === 'C' && (kingRules(g.setup) ? ['Denizen','Minion'].includes(a.tag) : !a.site&&!a.final&&a.tag!=='Dungeon Boss')) gear.push(...g.enemyCards)
  return gear
}
const relics = [
  ['Roxor', 'Fire Gel Goo', 'WILL', 'G', '-Fire', 'splash'],
  ['Gold', 'Pegasus Feather', 'DEX', 'R', 'fly'],
  ['Gold', 'Rune of the Archmage', 'WILL', 'G'],
  ['Gold', 'Boo Booty!', '', '', 'boo'],
  ['Roxor', 'Roxor’s Bane', 'ATT', 'R', 'Cold', null, { ARM: 'R' }],
  ['Starfire', 'Dragon Lance', '', '', null, 'coup'],
  ['Gold', 'Rune of Quicksilver', 'DEX', 'G'],
  ['Gold', 'Hero’s Regalia', 'ATT', 'R', null, null, { ARM: 'R' }],
  ['Gold', 'Rune of Quicksilver', 'DEX', 'G'],
  ['Gold', 'Cloak of Shadows', 'DEX', 'R', 'stealth'],
  ['Roxor', 'Rumble & Ruckus', 'ATT', 'R', 'Knockdown', 'tremor'],
  ['Vulcanis', 'Vulcanis’ Maul', 'ATT', 'R', 'Fire', 'blast'],
  ['Starfire', 'Dragon Bow', 'DEX', 'G', null, 'solar'],
  ['Roxor', 'Wobbling Stalactite', 'DEX', 'G', null, 'wibble'],
  ['Gold', 'Rune of the Titans', 'ATT', 'G'],
  ['Roxor', 'Fool’s Gold', '', '', 'gold'],
  ['Gold', 'Glittering Candle', 'WILL', 'R', null, 'flicker'],
  ['Gold', 'Rune of Mithril', 'ARM', 'G'],
  ['Starfire', 'Burning Horn', 'ATT', 'G', null, 'breath'],
  ['Gold', 'Bejeweled Shield', 'ARM', 'R', 'backlash'],
  ['Gold', 'Rune of Mithril', 'ARM', 'G'],
  ['Gold', 'Boo Booty!', '', '', 'boo'],
  ['Gold', 'Sword of Alacrity', 'ATT', 'R', null, null, { AP: '1' }],
  ['Starfire', 'Wyrm Scale', 'ARM', 'G', null, 'storm'],
  ['Gold', 'Runic Cloak', 'ARM', 'R', '-all'],
  ['Gold', 'Priest’s Vestments', 'WILL', 'R', null, 'soothe'],
  ['Roxor', 'Grimy Grim Granite Greaves', 'ARM', 'R', '-Knockdown,Slow,Immobile'],
  ['Starfire', 'Gem of Greed', '', '', 'greed'],
  ['Gold', 'Rune of the Archmage', 'WILL', 'G'],
  ['Starfire', 'Petrified Dragon Heart', 'HP', '2', 'healer'],
  ['Gold', 'Rune of the Titans', 'ATT', 'G'],
  ['Von Drakk','Bat Winged Key','DEX','R','batKey'],
  ['Von Drakk','Bewitched Wand','WILL','G','bewitched'],
  ['Von Drakk','Cursed Talisman','ARM','G','talisman'],
  ['Von Drakk','Mournful Vial','WILL','R','healer','drop'],
  ['Von Drakk','Possessed Cloak','ATT','BB',null,'confuse'],
  ['Von Drakk','Withered Ring','WILL','R',null,'second'],
  ['Vandella','Temptress Perfume','WILL','R','-Pacify','wink']
].map(([set, name, stat, die, fx, skill, extra], i) => ({
  name,
  slot: 'R',
  stat,
  die,
  fx,
  skill,
  extra,
  img: 'relic' + i,
  set
}))
// A box owns its cards. The included spawn groups in S013 are model inventories
// and do not supply the standalone packs' bonus cards. Each copy has its own img ID.
// Page and scan indices come from the supplied collection, pp. 47–56.
// The manifest gives 36 names. It does not identify the 12 repeat printings.
function printCard(stack,set,scan,[name,slot,stat='',die='',fx,skill,extra]){
  stack.push({img:(stack===loot?'card':'relic')+stack.length,name,set,scan,slot,stat,die,fx,skill,extra})
}
const woodLoot=[
  ['Arcane Tome','A','WILL','R'],['Bent Nail','I','ATT','B','Weak'],['Brass Knuckles','A','ATT','B'],
  ['Burnt Twig','I','DEX','B','Fire'],['Chainmail','A','ARM','B'],['Crystal Shard','R','WILL','R'],
  ['Deadly Dirk','W','DEX','B'],['Diamond Helm','R','ARM','R'],['Diamond Plate','A','ARM','R'],
  ['Dirty Penny','I','ARM','B'],['Dwarven Axe','W','ATT','1'],['Dwarven Helm','R','ATT','1'],
  ['Dwarven Horn','R','ATT','B'],['Elvish Boots','A','DEX','B'],['Elvish Bracelet','R','DEX','B'],
  ['Elvish Rapier','W','DEX','R'],['Fashionable Cape','R','DEX','1'],['Fizzy Beverage','I','AP','1'],
  ['Granite Pendant','R','ARM','B'],['Heart-Shaped Locket','I','HP','1'],['Itty-Bitty Wings','I','SPD','2'],
  ['Lemon Peel','I','WILL','B','Fire'],['Ogre Mace','W','ATT','R'],['Potion Bandolier','I','POT','1'],
  ['Riftling Orb','R','DEX','R'],['Rusty Gauntlets','W','ARM','B'],['Silk Gloves','A','DEX','R'],
  ['Spikes!','R','ATT','R'],['Steel Sword','W','ATT','B'],['Sturdy Cloak','A','ARM','1'],
  ['Witch Hat','R','WILL','1'],['Witch Robes','A','WILL','B'],['Witch Wand','W','WILL','R'],
  ['Wizard Cowl','R','WILL','B'],['Wizard Ring','R','ARM','1'],['Wizard Wand','W','WILL','B']
]
const woodGold=[
  ['Amethyst Crystal Shard','I','WILL','R',null,null,{AP:'1'}],['Ancestral Mail','A','ARM','G'],
  ['Bejeweled Shield','A','ARM','R','backlash'],['Blessed Spear','A','ATT','G'],['Burning Eye','R','ATT','G','Fire'],
  ['Citrine Crystal Shard','W','ATT','R','citrine'],['Cloak of Wards','R','ARM','G','-Fire'],
  ['Divine Vestments','A','WILL','G',null,'soothe'],['Emerald Crystal Shard','A','DEX','R','emerald'],
  ['Executioner’s Axe','W','ATT','R','massive'],['Gem of Alar City','R','WILL','G'],['Guttering Candle','I','WILL','R',null,'flicker'],
  ['Hero’s Blade','W','ATT','R',null,'tremor',{AP:'1'}],['Lucky Striped Pants','I','ARM','R','luck'],
  ['Monstrous Maul','W','ARM','G','Knockdown'],['Nether Sword','W','DEX','G','Slow'],
  ['Pegasus Wings','R','DEX','R','fly',null,{SPD:'2'}],['Pixelated Pendant','I','ATT','G',null,'crosscrush'],
  ['Ruby Crystal Shard','R','WILL','R','ruby'],['Sapphire Crystal Shard','I','ARM','R','sapphire'],
  ['Sceptre of the Archmage','W','WILL','G',null,'forceburst'],['Shadow Crown','R','DEX','R',null,'shadowstep',{AP:'1'}],
  ['Stone Heart','A','HP','2','invincible'],['Trusty Lock Picks','I','DEX','G','thief']
]
woodLoot.forEach((v,i)=>printCard(loot,'ForestLoot',(47+Math.floor(i/9))+'-'+i%9,v))
woodGold.forEach((v,i)=>printCard(relics,'Forest',(51+Math.floor(i/6))+'-'+i%6,v))
for(let j=0;j<2;j++)['Booty Biter','Booty Grinder','Bouncing Booty'].forEach((name,i)=>printCard(relics,'Forest','56-'+(6+i),[name,'R','','','boo']))
const petKeys=['fuzzy','colonel','gruff','hilde','snorts','chompers']
;['Admiral Fuzzybottom','The Colonel','Lord Gruff','Madam Hilde','Miss G. Snorts','Mr. Chompers'].forEach((name,i)=>printCard(relics,'Wonders','56-'+i,[name,'I','','',petKeys[i]]))
;[
  ['Deeproot Acorn','R','ARM','B',null,null,{ATT:'B',WILL:'B',DEX:'B'}],
  ['King’s Map','A','DEX','G','burrow'],['Lady’s Favor','I','ATT','R',null,null,{ARM:'R'}],
  ['Lost Love Pendant','I','HP','1',null,'heartbroken'],['Posh Pajamas','A','ARM','R','reroll',null,{DEX:'R'}],
  ['Regal Portrait','R','WILL','R',null,'holdpose']
].forEach((v,i)=>printCard(relics,'Forgotten King','25-'+i,v))
for(const [set,scan,...card] of [
  ['boris','27-1','Boris’s Bashful Bammer','W','ATT','G','Knockdown'],
  ['trent','28-1','Bramble Bracers','A','ATT','R','Poison','strangle',{WILL:'R'}],
  ['jackboss','225-1','Harvest Scythe','W','ATT','G',null,'scythe'],
  ['george','180-1','Brain Soufflé','R','ATT','B','berserk','stitch'],
  ['candyninja','83-1','Sweet Kimono','A','SPD','2','sidestep'],
  ['colaninja','84-1','The Whirling Doom','W','DEX','R','emerald','disaster'],
  ['snapjaw','156-1','Exemplar Shield','A','ARM','2','Knockdown'],
  ['sharpclaw','172-1','Drake Kabob','W','ATT','G',null,'onslaught'],
  ['Golem','n66','Von Hulf’s Sword','W','ARM','G','defender']
])printCard(relics,set,scan,card)
function isTreasure(c){return c?.img?.startsWith('relic')&&c.set!=='Wonders'}
function modelCards(s,sets){
  const eligible=sets.filter(t=>t.deck==='Treasure'&&(t.mini||t.boss)).flatMap(t=>t.items)
  const ids=s.modelTreasure||sets.filter(t=>t.mini).flatMap(t=>t.items.map(c=>c.img))
  return [...new Set([...ids.map(id=>eligible.find(c=>c.img===id)).filter(Boolean),...eligible])].slice(0,6)
}
function discardClassic(c){
  if(c && kingRules(g.setup)) (g.discards??=[]).push(c)
}
function recycleDeck(deck){
  if(kingRules(g.setup)&&!deck.length && g.discards?.length){
    const eligible=c=>c.img.startsWith(deck===g.treasure?'relic':'card')
    deck.push(...shuffle(g.discards.filter(eligible)))
    g.discards=g.discards.filter(c=>!eligible(c))
  }
  return deck
}

// Append after the original gallery to preserve all existing card IDs.
for(const [box,key,owner,who,prints] of [
  ['S013','fkRoxor','boss','roxor',[
    ['146-5','Fire Gel Goo','R','WILL','G','Fire','splash'],
    ['146-6','Fireflow Brew','I','ATT','R',null,'combustFK'],
    ['146-7','Fool’s Gold','I','','','foolFK'],
    ['147-1','Grimy Grim Granite Greaves','A','ARM','R','-Knockdown,Slow'],
    ['147-2','Miner’s Helm','R','ARM','BB','minersHelm'],
    ['147-6','Roxor’s Bane','W','ATT','R',null,null,{ARM:'R'}],
    ['147-7','Rumble & Ruckus','W','ATT','R','Knockdown','tremor'],
    ['148-4','Wobbling Stalactite','W','DEX','G',null,'wibbleFK']
  ]],
  ['S013','fkHerald','mini','herald',[['148-2','Vulcanis’s Maul','W','ATT','G','Fire','backblastFK']]],
  ['S013','fkGut','mini','gut',[['148-1','Vial of Burning Bile','I','ARM','G',null,'bileFK']]],
  ['S018','fkDrakk','boss','drakk',[
    ['145-1','Bat Winged Key','R','DEX','R','fly'],
    ['145-2','Bewitched Wand','W','WILL','G','Ice'],
    ['145-6','Cursed Talisman','I','ARM','G','talismanFK'],
    ['147-3','Mournful Vial','R','ARM','G',null,'dropFK'],
    ['147-5','Possessed Cloak','A','ATT','B','possessedFK','nomFK'],
    ['148-3','Withered Ring','A','ATT','R',null,'unlifeFK']
  ]],
  ['S018','fkVandella','mini','vandella',[['148-0','Temptress Perfume','I','WILL','R','Ice','winkFK']]],
  ['S018','fkSpectre','mini','spectre',[['145-7','Death Scythe','W','ATT','1',null,'harvestFK']]]
]){
  releases[box].cardSets.push({key,deck:'Treasure',[owner]:who,conversion:true})
  for(const [scan,...card] of prints)printCard(relics,key,'conv'+scan,card)
}
function editionSet(set,s){
  return !['S013','S018'].includes(set.box)||!!set.conversion===usesConversions(s)
}
const rewardSets = releaseKeys.flatMap(box =>
  (releases[box].cardSets || []).map(spec => ({
    ...spec, box,
    items: (spec.deck === 'Loot' ? loot : relics).filter(card => card.set === spec.key)
  }))
)
const originByCard = new Map(rewardSets.flatMap(set => set.items.map(card => [card.img, set])))

// Rulebook pp. 14–15. Check the roster for this game, not who is on the map now.
// In 8-Bit only the mini-boss is used. A second mini-boss slot exists only in Super!
function eligibleSets(s) {
  const ids = s.boxes ? selectedBoxes(s.boxes) : ['S012','S013','S018']
  const n = s.team.length
  const sets=rewardSets.filter(set => {
    if(kingRules(s)&&['CoreLoot','Gold'].includes(set.key))return false
    if (!ids.includes(set.box)||!editionSet(set,s)) return false
    if (!s.boxes && s.all) return true // old unrestricted tables
    if (set.boss) return n > 2 && s.boss === set.boss
    if (set.mini) return s.minis.slice(0, miniSlots(n,s)).includes(set.mini)
    if (set.site) return !!s.sites?.includes(set.site)
    return true
  })
  return sets
}
function gameSets(s){
  const sets=eligibleSets(s)
  if(!kingRules(s))return sets
  const included=modelCards(s,sets)
  return sets.map(t=>t.mini||t.boss?{...t,items:t.items.filter(c=>included.includes(c))}:t).filter(t=>t.items.length)
}
function cardsInSets(sets, deck) {
  return sets.filter(set => set.deck === deck).flatMap(set => set.items)
}
function setupDecks(s) {
  const sets = gameSets(s)
  const base = cardsInSets(sets, 'Loot'), treasure = cardsInSets(sets, 'Treasure')
  // Save a collection-order index for browsing. Never read the shuffled piles
  // to build a list, and never reconstruct a saved pile when resuming a game.
  return {
    startingCards: [...base, ...treasure].map(card => card.img),
    deck: shuffle(base),
    treasure: shuffle(treasure)
  }
}
function tableCardIds() {
  // v9.17 and earlier have the lineup but no initial card index.
  return new Set(g.startingCards || gameSets(g.setup).flatMap(set => set.items.map(card => card.img)))
}
Object.assign(actions, {
  splash: ['Splash', 2, 'WILL', 6, 'Magic 6 • Burst 1 • Fire.'],
  coup: [
    'Coup de Grace',
    3,
    'ATT',
    1,
    'Inflict one wound per attack star on a hit. Remove Dragon Lance even on a miss.'
  ],
  tremor: ['Tremor Strike', 2, 'ATT', 1, 'Wave 1 against all adjacent enemies.'],
  blast: ['Backblast', 1, 'ATT', 1, 'Wave 1 • Push 2 • Dangerous. Includes yourself and allies.'],
  solar: ['Solar Flare', 2, 'DEX', 8, 'Missile 8 • Burst 1.'],
  wibble: ['Wibble', 1, 'DEX', 8, 'Missile 8 • Stun.'],
  flicker: ['Flicker', 1, null, 10, 'Teleport to a visible empty square within 10.'],
  breath: ['Dragon’s Breath', 2, 'ATT', 5, 'Spray 5 • Fire • Dangerous. Hits allies too.'],
  soothe: ['Soothe', 1, null, 6, 'Heal a wound or remove one status within 6.']
})
const hasFx = (a, fx) => effects(a).some((c) => c.fx === fx)
function bonus(a, stat) {
  return effects(a)
    .map((i) => (i.stat === stat ? i.die : i.extra?.[stat] || ''))
    .join('')
}
const sumBonus = (a, stat) => [...bonus(a, stat)].reduce((n, v) => n + Number(v), 0)
function immune(a, s) {
  return (
    (s==='Immobile'&&a.immobileGuard) ||
    (g.lastStand && (a.type==='fk'||['Minion','Elite'].includes(a.tag))) ||
    (s==='Knockdown'&&aura(a,'Hightower',3)) ||
    a.imm?.includes(s) ||
    a.imm?.includes('all') ||
    a.form === 'rockform' ||
    ['Star Shine', 'Shell','Just a Drop'].some((k) => a.buff.includes(k)) ||
    effects(a).some((c) => c.fx === '-all' || (c.fx?.startsWith('-') && c.fx.slice(1).split(',').includes(s)))
  )
}
function addCondition(a, s) {
  if (a.hp > 0 && !has(a, s) && !immune(a, s) && !a.site) a.bad.push(s)
}
function cleanup(a) {
  a.bad = a.bad.filter((s) => !immune(a, s))
}
function recalc(a) {
  cleanup(a)
  if(kingRules(g.setup)&&a.side==='H'){
    a.cap=(cards[a.type].cap||0)+sumBonus(a,'POT');a.pot=Math.min(a.cap,a.pot)
  }
  a.fly = a.element==='Air' || !!cards[a.type].fly || hasFx(a, 'fly') || hasFx(a,'batKey')
  const newMax = cards[a.type].hp + sumBonus(a, 'HP')
  a.hp += newMax - a.max
  a.max = newMax
  if (a.hp <= 0) {
    a.hp = 0
    outcome()
  }
}
function equip(a, c, slot) {
  if(c.slot==='R' && hasFx(a,'talisman'))return
  const dest = slot || (c.slot !== 'R' && hasFx(a, 'greed') && a.gear[c.slot] ? c.slot + '2' : c.slot)
  if(kingRules(g.setup)){
    for(const [slot,was] of Object.entries(a.gear)){
      if(slot!==dest&&!(isTreasure(c)&&isTreasure(was)))continue
      delete a.gear[slot]
      discardClassic(was)
      if(isTreasure(was))g.pending.unshift({kind:'h',replaced:was.name})
    }
  }
  a.gear[dest] = c
  if (!hasFx(a, 'greed')) for (let s of ['W', 'A', 'I']) delete a.gear[s + '2']
  recalc(a)
  note(a.name + ' equipped ' + c.name + '.')
}
function reward(c, reason = '') {
  if(c&&kingRules(g.setup)&&g.phase==='play'&&!g.paying)return (g.backpack??=[]).push({kind:'card',c,reason})
  if (c) g.pending.push({ kind: 'card', c, reason })
}
function treasure(p, lucky = false) {
  if(kingRules(g.setup)&&p.type!=='chest')return reward(classicTreasureBatch(1,false)[0])
  recycleDeck(g.treasure)
  if (lucky && g.treasure.length >= 2) {
    const pair = [g.treasure.pop(), g.treasure.pop()]
    const curse = pair.find(card => card.fx === 'talisman')
    if (curse) reward(curse, 'Luck drew the Cursed Talisman. Equip it immediately.')
    else g.pending.push({ kind: 'lucky', p, pair })
    return
  }
  const c = g.treasure.pop()
  if (!c) {
    note('The Treasure deck is empty.')
    return
  }
  if (c.fx === 'boo') {
    if (p.type !== 'chest') {
      // FAQ p. 3. Shuffle it back and redraw outside a chest. The first
      // non-Boo is uniformly random, even when only one relic remains.
      g.treasure.push(c)
      shuffle(g.treasure)
      const eligible = g.treasure.findIndex(card => card.fx !== 'boo')
      if (eligible >= 0) reward(g.treasure.splice(eligible, 1)[0])
      else note('Only Boo Booty cards remain in the Treasure deck.')
      return
    }
    if(c.scan){discardClassic(c);return classicBoo(p,c)}
    let sq = nearest(squares(cards.boo), (s) => range(p, s))
    if (sq) {
      add('boo',sq.x,sq.y)
      note('Boo Booty! A monster emerged.')
      g.pending.push({ kind: 'boo', c })
    }
    return
  }
  reward(c)
}
const charmSlot = (a) => ['I', 'I2'].find((s) => a.gear[s]?.stat === 'revive')
function resolveDrop(mode, a, stat) {
  const card=g.pending[0]?.c
  if(card?.slot==='R'&&mode==='equip'&&(!a||hasFx(a,'talisman')))return
  if(card?.fx==='talisman'&&mode!=='equip')return
  let drop = g.pending.shift(),
    c = drop.c
  if (c && ['potion', 'heal', 'clear'].includes(mode)) note('Sacrificed ' + c.name + ' for ' + a.name + '.')
  if(c&&mode!=='equip'&&mode!=='hold'&&mode!=='pass')discardClassic(c)
  if (mode === 'equip') {
    if(c.set==='Wonders')adoptPet(a,c)
    else equip(a,c,stat)
  }
  if (mode === 'hold') g.held.push(drop)
  if (mode === 'heal') {
    a.hp = Math.min(a.max, a.hp + 1)
    note(a.name + ' recovered one heart.')
  }
  if (mode === 'clear') {
    a.bad = a.bad.filter((b) => b !== stat)
    note(a.name + ' cleared ' + stat + '.')
  }
  if (mode === 'potion') {
    a.pot = Math.min(a.cap, a.pot + 1)
    note(a.name + ' gained a potion.')
  }
  if (mode === 'discard') note(c ? 'Discarded ' + c.name + ' without a benefit.' : 'Reward passed.')
}
function resurrectionSpot(t) {
  return g.start && nearest(layoutSpots(t), (p) => p.y)
}
function resurrect(owner, t, slot = owner && charmSlot(owner)) {
  // A preview, an old button or a blocked starting area never consumes the card.
  if (
    (slot==='R' ? g.phase!=='play'||owner!==actor() : g.phase!=='revive') ||
    !owner ||
    !t ||
    !heroes().includes(owner) ||
    owner.skipped ||
    (slot==='R'?owner.gear.R?.skill!=='second':owner.gear[slot]?.stat!=='revive') ||
    !g.units.includes(t) ||
    t.side !== 'H' ||
    t.hp !== 0
  )
    return
  const pos = resurrectionSpot(t)
  if (!pos) return
  const r = roll('B'.repeat(cards[t.type].hp))
  if (r.total) {
    Object.assign(t, { hp: Math.min(r.total, t.max), x: pos.x, y: pos.y, bad: [], buff: [], uses: 0 })
    delete t.cloud
    viewCache.clear()
  }
  delete owner.gear[slot]
  note(
    owner.name +
      (slot==='R'?' used Second Chance. ':' used Resurrection Charm. ') +
      t.name +
      (t.hp ? ' returned with ' + t.hp + ' HP next to START.' : ' remains fallen. No stars rolled.'),
    r
  )
  return r
}
const choked = (a) =>
  has(a, 'Choke') || (a.cloudChoke && exploreChoked(a)) ||
  (!immune(a, 'Choke') &&
    enemies().some((t) => t.buff.includes('Ash Cloud') && range(t, a) <= 1 && sight(t, a)))
// One reference shared by the card, reaction, inventory and confirmation.
const potionNotes = {
  Elixir: ['Recovery', 'Restore up to 3 HP and remove every status effect.', 'Immediate'],
  'White Mage': [
    'Group heal',
    'Restore 1 HP to the recipient and each visible hero within 5 squares.',
    'Immediate'
  ],
  'Fire Water': ['Attack', 'Add one blue ATT die. Wounds inflict Fire. This adds no defense dice.'],
  'Pixie Dust': [
    'Agility',
    'Add one blue DEX die and gain Stealth. Stealth can help against later ranged attacks.'
  ],
  'Nourishing Berries': [
    'Party',
    'Each eligible hero gains Healer until their next activation begins. Hearts they roll when wounding an enemy count twice. Sacrifices give one benefit.'
  ],
  'Hero’s Balm': ['Guard', 'Redirect the current attack to the chosen hero.', 'This attack only'],
  'Fury’s Blood': [
    'Armor',
    'Add one blue ARM die and gain Backlash. A higher defense roll wounds the attacker.'
  ],
  'Wizard Wings': ['Flight', 'Add one blue WILL die and fly over enemies and terrain.'],
  'Dimensional Draught': [
    'Escape',
    'Teleport to an empty visible square within 10. Move out of reach to escape an incoming attack.',
    'Immediate'
  ],
  'Happily Ever After': [
    'Treasure',
    'Discard a newly drawn Loot or Relic and draw again.',
    'Choose when drawing a card'
  ],
  'Burning Bloom': ['Attack', 'Ordinary attacks gain range 8 and inflict Fire.'],
  'Sprite Syrup': [
    'Action',
    'Gain 1 AP for the current activation or the next one if inactive.',
    'One extra action point'
  ],
  'Dragon’s Blood': ['Attack', 'Take 1 wound. Add one red ATT die and inflict Fire on hits.']
}
function recipes(a) {
  const base = brewsFor(a.type,g.setup) || []
  return a.side === 'H' && a.tag!=='Pet' && adventure() === 'star'
    ? [...base, ['Dragon’s Blood', 1, potionNotes['Dragon’s Blood'][1]]]
    : base
}
function unavailable(a, i, t) {
  const [name, c] = recipes(a)[i]
  if (!a.hp || !a.pot || a.pot < c) return 'No potions left'
  if (kingRules(g.setup)&&choked(a)) return 'Owner is Choked'
  if (currentControl()) return 'Finish forced movement first'
  if (g.pending.length) return 'Resolve the reward first'
  if(name==='Dress-up Draught'&&!outfitTrades().length)return 'No eligible equipment to exchange'
  if (offensiveBrew(name)) {
    if (!actor() || actor().side!=='H'||g.incoming||g.phase!=='play')return 'Only during a hero activation'
    if(t&&t!==actor())return 'Choose the active hero'
    const k=offensiveBrew(name)
    if(!targets(actor(),k).length)return 'No eligible target in range'
  }
  if (name === 'Hero’s Balm' && (!g.incoming||g.incoming.k==='transmogrify')) return 'Incoming attacks only'
  if (name === 'Happily Ever After') return 'Use when drawing Loot or a Relic'
  if (t) {
    if (!t.hp || choked(t)) return 'Choose a living hero without Choke'
    if (name === 'Dragon’s Blood' && t.hp < 2) return 'Requires at least 2 HP'
    if (t.buff.includes(name)) return 'Already active on this hero'
  }
  return ''
}
// Page 20. A living hero can spend a bottle even after finishing their turn.
// Use the same recipient checks for the defense pause and the party picker.
function potionBlock(a, i) {
  return unavailable(a, i) || (heroes().some((t) => !unavailable(a, i, t)) ? '' : 'No eligible hero')
}
function canReactWithPotion() {
  return g.setup.role !== 'C' && heroes().some((a) => a.pot && recipes(a).some((_, i) => !potionBlock(a, i)))
}
function drink(a, i, t) {
  let [p, price] = brewsFor(a.type,g.setup)[i]
  if (unavailable(a, i, t)) return
  delete g.repick
  a.pot -= price
  if (groveBrews[a.type])forestDrink(t,p)
  else if (p==='Bottled Faerie')t.hp=Math.min(t.max,t.hp+2)
  else if (p==='Lycanthropy')forestDrink(t,'Troll Heart')
  else if (p==='Elixir of Light'&&usesConversions(g.setup)){t.bad=[];t.buff.push('Elixir of Light · Classic')}
  else if (p === 'Elixir') {
    t.hp = Math.min(t.max, t.hp + 3)
    t.bad = []
  } else if (p === 'White Mage') {
    for (const b of heroes())
      if (range(t, b) <= 5 && sight(t, b) && !choked(b)) b.hp = Math.min(b.max, b.hp + 1)
  } else if (p === 'Nourishing Berries') {
    for (const h of heroes()) if (!choked(h) && !h.buff.includes('Healer')) h.buff.push('Healer')
  } else if (p === 'Sprite Syrup') {
    if (t === actor()) {
      t.left++
      t.allowance++
    } else t.nextAP = (t.nextAP || 0) + 1
  } else if (p === 'Hero’s Balm' && g.incoming) {
    g.incoming.tgt = [t.id]
    g.incoming.redirected = true
  } else if (p === 'Dimensional Draught') {
    g.warp = t.id
  } else if (!t.buff.includes(p)) t.buff.push(p)
  note(a.name + ' used ' + p + ' on ' + t.name + '.')
}
function consulLoot(immediate=false) {
  let draw = [],
    count = immediate ? heroes().length : sites().length
  for (let i = g.deck.length - 1; i >= 0 && draw.length < count; i--)
    if (g.deck[i].stat !== 'revive') draw.push(...g.deck.splice(i, 1))
  if (g.deck.some((c) => c.stat === 'revive')) shuffle(g.deck)
  if (!draw.length) return
  if (g.setup.human) {
    g.offer = draw
    if(immediate)g.offerResume=g.phase
    g.phase = 'offer'
  } else
    pickLoot(
      nearest(
        draw,
        (c) => -((c.stat === 'ATT' ? 4 : c.stat === 'ARM' ? 3 : 1) + (c.fx && !c.fx.startsWith('-') ? 2 : 0))
      ),
      draw
    )
}
function pickLoot(c, draw = g.offer) {
  g.enemyGear = c
  g.enemyCards.push(c)
  if (!g.setup.human) (g.upgradeNotices ??= []).push(c)
  g.deck = shuffle(g.deck.concat(draw.filter((x) => x !== c)))
  g.offer = null
  if(g.offerResume){g.phase=g.offerResume;delete g.offerResume}
  for (let a of enemies()) {
    cleanup(a)
    if (c.stat === 'HP' && effects(a).includes(c)) {
      a.hp++
      a.max++
    }
  }
  note('The Consul chose ' + c.name + ' for monsters including mini-bosses.')
}
