// Collector guide pp. 2–4, 20. IDs name physical releases, not rules profiles.
// Each entry in groups counts a COMPLETE spawn card. Four Warrens = two groups.
// Extra pieces (e.g. Fire Gels from Splurt) are never normal spawn choices.
const packPoints = { tower: 2, pile: 2, egg: 1, whirl: 1, grave: 2, pumpkin: 1, bramble:1, hollow:2, grabby:2, shrine:2 }
const releaseEras = { first: 'First edition', second:'Forgotten King era' }
const releases = {
  S012: {
    era: 'first', year: 2011, kind: 'Core box', name: 'Base Game',
    cast: ['star', 'pal', 'mage'], color: '#276bb1',
    caption: '9 heroes including Candy & Cola, Starfire, Rex, kobolds and dragons.',
    heroes: ['pal', 'mage', 'ranger', 'druid', 'fighter', 'barbarian', 'hex', 'rogue', 'candy'],
    bosses: ['star'], minis: { rex: 2 }, groups: { tower: 2, egg: 1 },
    extras: { bear: 1, boo: 2, chest: 5 },
    cardSets: [
      { key: 'CoreLoot', deck: 'Loot' },
      { key: 'Gold', deck: 'Treasure' },
      { key: 'Starfire', deck: 'Treasure', boss: 'star' }
    ]
  },
  SKing: {
    era:'second', year:2015, kind:'Core box', name:'Forgotten King',
    cast:['fk','emerald','quest'], color:'#147657',
    caption:'Fae Woods, Overgrown Castle, Stilt Town Zombies and companion heroes.',
    heroes:kingParty,bosses:['fk'], minis:{boris:1,trent:1,george:1,jackboss:1,candyninja:1,colaninja:1,snapjaw:1,sharpclaw:1},
    groups:{bramble:2,hollow:1,grabby:1},extras:{kingsprout:1,squirrel:6,boo:3,chest:5,fuzzy:1,colonel:1,gruff:1,hilde:1,snorts:1,chompers:1},
    markers:'Figures with a Hero and a Mini-Boss card can take one role per game.',
    cardSets:[{key:'ForestLoot',deck:'Loot'},{key:'Forest',deck:'Treasure'},{key:'Wonders',deck:'Treasure'},
      {key:'Forgotten King',deck:'Treasure',boss:'fk'},
      ...['boris','trent','george','jackboss','candyninja','colaninja','snapjaw','sharpclaw'].map(mini=>({key:mini,mini,deck:'Treasure'}))]
  },
  SNinja:{
    era:'second',year:2016,kind:'Warband',name:'Super Ninja Ambush!',
    cast:['oni','infiltrator','master'],color:'#903546',caption:'Hidden Shrine heroes, two ninja clans, two Oni and the Iron Golem.',
    heroes:shrineParty,bosses:[],minis:{oni:2,golem:1},groups:{shrine:2},
    cardSets:[{key:'Golem',deck:'Treasure',mini:'golem'}]
  },
  S013: {
    era: 'first', year: 2012, kind: 'Level box', name: 'Caverns of Roxor',
    cast: ['roxor', 'ruby', 'sapper'], color: '#b03d2f',
    caption: '3 heroes, Roxor, Rock Gut, Herald of Vulcanis, Rock Tops and Fireflow.',
    heroes: ['ruby', 'sapper', 'scout'], bosses: ['roxor'], minis: { gut: 1, herald: 1 },
    groups: { pile: 2, whirl: 2, egg: 1 }, extras: { gel: 12 }, markers: '12 Turtle Shell markers · Metal Princess Ruby shares the original card.',
    cardSets: [
      { key: 'Roxor', deck: 'Treasure', boss: 'roxor' },
      { key: 'Vulcanis', deck: 'Treasure', mini: 'herald' }
    ]
  },
  S018: {
    era: 'first', year: 2013, kind: 'Level box', name: 'Von Drakk Manor',
    cast: ['drakk', 'celestial', 'wilding'], color: '#624095',
    caption: '3 heroes, Von Drakk, Death Spectre, Vandella, Shallow Graves and Pumpkin Patch.',
    heroes: ['celestial', 'sister', 'wilding'], bosses: ['drakk'], minis: { spectre: 1, vandella: 1 },
    groups: { grave: 1, pumpkin: 1 }, extras: { wilder: 1, nocturne: 1, toad: 2 },
    markers: 'Bone Pile counters',
    cardSets: [
      { key: 'Von Drakk', deck: 'Treasure', boss: 'drakk' },
      { key: 'Vandella', deck: 'Treasure', mini: 'vandella' }
    ]
  }
}
const coreBox = 'S012'
const baseKeys = ['S012','SKing']
const levelKeys = ['S013','S018','SNinja']
const releaseKeys = baseKeys.concat(levelKeys)
const kingRules = s => !!s?.boxes?.includes('SKing')
// Only new adventures use this compatibility filter. A saved lineup keeps its cards.
function shelfBoxes(ids,base=ids?.includes('SKing')?'SKing':coreBox){
  return [base,...levelKeys.filter(k=>selectedBoxes(ids).includes(k)&&boxFits(k,base))]
}
const boxFits=(k,base)=>levelKeys.includes(k)&&(base==='SKing'||releases[k].era==='first')
const gameSizes = s => kingRules(s) ? [3,4,5] : [2,3,5]
const draftRoster = s => s.allHeroes && s.role !== 'C' ? boxPool(releaseKeys).heroes : boxPool(s.boxes).heroes
function forcePool(s) {
  const pool=boxPool(s.boxes)
  const heroesUsed = new Set((s.team||[]).map(figureKey))
  for(const k of Object.keys(pool.minis)) if(heroesUsed.has(figureKey(k))) delete pool.minis[k]
  return pool
}
// Adapt catalog IDs on the shelf. A saved game's actual decks and forces stay intact.
function selectedBoxes(ids = []) {
  const caverns = ['S015', 'S016', 'S019'].some(id => ids.includes(id))
  return releaseKeys.filter(id => (id === coreBox && !ids.includes('SKing')) || ids.includes(id) || (id === 'S013' && caverns))
}
function featuredBox(ids) {
  const boxes = selectedBoxes(ids).filter(k=>levelKeys.includes(k))
  return boxes.length === 1 ? releases[boxes[0]] : null
}
function boxPool(ids) {
  const active = selectedBoxes(ids).map(id => releases[id])
  // Put the featured set first on the hero picker and in each Consul selector.
  const featured=featuredBox(ids)
  if (featured) active.sort((a,b)=>Number(b===featured)-Number(a===featured))
  const totals = field => {
    const result = {}
    for (const box of active) {
      for (const [k, n] of Object.entries(box[field] || {})) result[k] = (result[k] || 0) + n
    }
    return result
  }
  const unique = field => [...new Set(active.flatMap(box => box[field] || []))]
  return { heroes: unique('heroes'), bosses: unique('bosses'), minis: totals('minis'), groups: totals('groups') }
}
// Enumerate complete cards within the selected boxes' physical quantities.
// Keep row keys stable so selecting a legal alternative always survives validation.
function armies(n, ids = releaseKeys) {
  const stock = boxPool(ids).groups
  let rows = [[]]
  for (const [key, points] of Object.entries(packPoints)) {
    if (!stock[key]) continue
    rows = rows.flatMap(row => {
      const count = Math.min(stock[key], Math.floor((n - row.length) / points))
      return Array.from({ length: count + 1 }, (_, i) => row.concat(Array(i * points).fill(key)))
    })
  }
  const box = featuredBox(ids)
  return rows.filter(row => row.length === n).sort((a, b) => armyScore(b, box) - armyScore(a, box))
}
function armyScore(row, box) {
  // A complete pair beats a single featured site plus a base filler in 8-Bit.
  return box ? row.reduce((n,k)=>n+(!box.groups[k]?0:k==='egg'?1:10),0)+(row.includes('pile')&&row.includes('whirl')?2:0)+(row.includes('pile')?1:0) : 0
}
const miniSlots = (n,s) => kingRules(s) ? Math.min(Object.values(forcePool(s).minis).reduce((a,b)=>a+b,0),Math.max(2,Math.min(n-1,s.miniCount || 2))) : n === 5 ? 2 : 1
function availableMinis(pool, picked = []) {
  return Object.keys(pool.minis).filter(k => picked.filter(t => t === k).length < pool.minis[k])
}
function defaultForces(s, n) {
  s.boss = null
  s.minis = []
  s.sites = null
  fitBoxChoices(s, n)
}
// Retain manual choices when changing a selector or returning to the draft.
function fitBoxChoices(s, n) {
  const legal = draftRoster(s)
  s.team = [...new Set(s.team)].filter(k => legal.includes(k) || (s.role!=='C' && s.guests?.includes(k) && roster.includes(k))).slice(0, n)
  const pool=forcePool(s)
  if (!pool.bosses.includes(s.boss)) s.boss = pool.bosses[0]
  const chosen = []
  while (chosen.length < miniSlots(n,s)) {
    const options = availableMinis(pool, chosen)
    const key = s.minis[chosen.length]
    chosen.push(options.includes(key) ? key : options.find(k => !chosen.includes(k)) || options[0])
  }
  s.minis = chosen
  const rows = armies(n, s.boxes)
  if (!rows.some(row => row.join() === s.sites?.join())) s.sites = rows[0]
}
const pickOne = xs => xs[Math.floor(Math.random() * xs.length)]
function computerParty(ids, n) {
  const heroes = shuffle(boxPool(ids).heroes)
  const box = featuredBox(ids)
  if (box) heroes.sort((a,b) => Number(box.heroes.includes(b)) - Number(box.heroes.includes(a)))
  if(n===5&&heroes.slice(0,5).every(k=>profiles[k].n===2))heroes[4]=heroes.find(k=>profiles[k].n!==2)
  return heroes.slice(0, n)
}
function computerForces(s, n) {
  const pool = forcePool(s), box = featuredBox(s.boxes)
  const options = armies(n, s.boxes)
  const best = armyScore(options[0], box)
  s.sites = pickOne(options.filter(row => armyScore(row, box) === best))
  s.boss = pickOne(box?.bosses?.length ? box.bosses : pool.bosses)
  s.minis = []
  while (s.minis.length < miniSlots(n,s)) {
    const available = availableMinis(pool, s.minis)
    const preferred = available.filter(k => box?.minis?.[k])
    s.minis.push(pickOne(preferred.length ? preferred : available))
  }
}
function validBoxChoices(s, n) {
  if (!gameSizes(s).includes(n) || !Array.isArray(s.boxes) || selectedBoxes(s.boxes).join() !== s.boxes.join())
    return false
  const normalized = { ...s }
  fitBoxChoices(normalized, n)
  return s.team.length === n && s.boss === normalized.boss &&
    ['team', 'minis', 'sites'].every(k => s[k]?.join() === normalized[k].join())
}
function fromBox(box, type) {
  return !!box && !!(box.minis?.[type] || Object.keys(box.groups).some(k => packs[k][type]))
}
function spawnOrder(ids, types) {
  const box = featuredBox(ids)
  return box ? types.sort((a, b) => Number(fromBox(box, b)) - Number(fromBox(box, a))) : types
}

function usesConversions(s) {
  return kingRules(s)&&!s.boxes.includes('S012')&&s.conversions!==false
}
function profileFor(k,s) {
  return usesConversions(s)&&classicPrints[k]?{...profiles[k],...classicPrints[k]}:profiles[k]
}
