// Check physical identities as well as counts. A matched total alone would
// let a wrong boss set or a missing duplicate slip through.
const assert = require('node:assert/strict')
const { readEngine } = require('./bundle.cjs')
function verify() {
  const groups = {
    Gold: [1,2,3,6,7,8,9,14,16,17,19,20,21,22,24,25,28,30],
    Starfire: [5,12,18,23,27,29],
    Roxor: [0,4,10,13,15,26],
    Vulcanis: [11],Manor:[31,32,33,34,35,36],Vandella:[37]
  }
  const baseLoot = Array.from({length:48}, (_,i) => 'card' + i)
  const ids = pile => pile.map(c => c.img).sort()
  assert.equal(originByCard.size, 191)
  assert.equal(loot.length + relics.length, 191)
  assert.deepEqual(rewardSets.filter(t=>!t.conversion&&releases[t.box].era==='first').map(s => [s.box, s.deck, s.key, s.items.length]), [
    ['S012','Loot','CoreLoot',48], ['S012','Treasure','Gold',18],
    ['S012','Treasure','Starfire',6], ['S013','Treasure','Roxor',6],
    ['S013','Treasure','Vulcanis',1],['S018','Treasure','Von Drakk',6],['S018','Treasure','Vandella',1]
  ])
  assert.deepEqual(loot.filter(c=>c.set==='CoreLoot').map(c => c.img),baseLoot)
  assert.equal(loot.filter(c => c.stat === 'revive').length,2)
  assert.equal(relics.filter(c => c.fx === 'boo' && c.set === 'Gold').length,2)
  let tested = 0
  const distinct = new Set()
  for (let mask=0; mask < (1 << (2)); mask++) {
    const boxes = selectedBoxes(['S013','S018'].filter((_, i) => mask & (1<<i)))
    if (distinct.has(boxes.join())) continue
    distinct.add(boxes.join())
    const pool = boxPool(boxes)
    for (const n of [2,3,5]) for (const boss of pool.bosses) {
      for (const first of availableMinis(pool)) {
        for (const second of n===5 ? availableMinis(pool,[first]) : [null]) {
          const minis = second ? [first,second] : [first]
          const s = {...defaultSetup(), boxes, team:pool.heroes.slice(0,n), layout:true,
            sites:armies(n,boxes)[0], boss, minis}
          newGame(s)
          const expected = [...groups.Gold, ...(n===2 || boss==='drakk' ? [] : boss==='star' ? groups.Starfire : groups.Roxor),
            ...(minis.includes('herald') ? groups.Vulcanis : []), ...(n>2 && boss==='drakk' ? groups.Manor : []),
            ...(minis.includes('vandella') ? groups.Vandella : [])].map(id => 'relic' + id)
          assert.deepEqual(ids(g.deck),baseLoot.slice().sort())
          assert.deepEqual(ids(g.treasure),expected.slice().sort())
          assert.deepEqual(g.startingCards, baseLoot.concat(expected))
          const stored = JSON.stringify(g.startingCards)
          g.deck.pop()
          g.treasure.pop()
          const snapshot = JSON.stringify(g)
          g = JSON.parse(snapshot)
          assert.equal(JSON.stringify([...tableCardIds()]), stored)
          assert.equal(JSON.stringify(g), snapshot)
          delete g.startingCards
          assert.equal(JSON.stringify([...tableCardIds()]),stored)
          tested++
        }
      }
    }
  }
  const two = {...defaultSetup(), team:['pal','mage'], boss:'roxor', minis:['rex','herald']}
  assert.equal(setupDecks(two).treasure.length,18)
  assert.equal(setupDecks({...two,all:true}).treasure.length,38)
  assert.equal(setupDecks({...two,all:true,boxes:['S012']}).treasure.length,18)
  // A release with bonus Loot can be added without changing the assembling code.
  const extra = {key:'test',box:'S013',deck:'Loot',site:'pile',items:[{img:'demo'}]}
  rewardSets.push(extra)
  assert.equal(setupDecks({...two,boxes:['S013'],sites:['tower','tower']}).deck.length,48)
  assert.equal(setupDecks({...two,boxes:['S013'],sites:['pile','pile']}).deck.length,49)
  rewardSets.pop()
  console.log('Deck contents and saves passed for', tested, 'lineups across', distinct.size, 'distinct shelves. All 86 original cards verified and 105 additional card IDs accounted for.')
}
new Function('assert',readEngine() + '\n;(' + verify.toString() + ')()')(assert)
