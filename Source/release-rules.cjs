const assert = require('node:assert/strict')
const { readEngine } = require('./bundle.cjs')
function verify() {
  // Component counts are per base, not per head. Shell markers are not units.
  const figures = new Set()
  const count = (k, n) => {
    assert.ok(profiles[k], k)
    figures.add(k)
    return n
  }
  const totals = {}
  for (const id of releaseKeys) {
    const box = releases[id]
    assert.ok(releaseEras[box.era], id)
    let total = 0
    for (const k of box.heroes || []) {
      assert.ok(roster.includes(k))
      total += count(k, 1)
    }
    for (const k of box.bosses || []) {
      assert.equal(profiles[k].tag, 'Dungeon Boss')
      total += count(k, 1)
    }
    for (const [k, n] of Object.entries(box.minis || {})) {
      assert.equal(profiles[k].tag, 'Mini-Boss')
      total += count(k, n)
    }
    for (const [k, n] of Object.entries(box.extras || {})) total += count(k, n)
    for (const [site, n] of Object.entries(box.groups || {})) {
      total += count(site, n * packPoints[site])
      for (const [k, qty] of Object.entries(packs[site])) total += count(k, n * qty)
    }
    totals[id] = total
  }
  assert.deepEqual(totals, { S012:53, S013:65, S018:35, SKing:93, SNinja:28 })
  assert.deepEqual(figures, new Set(Object.keys(profiles)))
  assert.deepEqual(new Set(boxPool(releaseKeys).heroes), new Set(roster))
  assert.deepEqual(selectedBoxes(['S016','S015','S013']), ['S012','S013'])
  assert.deepEqual(boxPool(['S016']).groups, {tower: 2, egg: 2, pile: 2, whirl: 2})
  assert.deepEqual(armies(5, [coreBox]), [['tower','tower','tower','tower','egg']])
  assert.deepEqual(armies(2, ['S017']), [['tower','tower']])
  assert.deepEqual(armies(3, ['S016'])[0], ['pile','pile','whirl'])
  assert.deepEqual(armies(3, ['S015'])[0], ['pile','pile','whirl'])
  let runs = 0, drafts = 0
  const optional = ['S013','S018']
  for (let mask = 0; mask < (1 << optional.length); mask++) {
    const raw = optional.filter((id,i) => mask & (1 << i))
    const boxes = selectedBoxes(raw), pool = boxPool(boxes)
    const caverns = raw.includes('S013'), herald = caverns, manor = raw.includes('S018')
    assert.equal(pool.heroes.length, 9 + (caverns?3:0) + (manor?3:0))
    assert.deepEqual(new Set(pool.bosses), new Set(['star',...(caverns?['roxor']:[]),...(manor?['drakk']:[])]))
    const featured=raw.length===1?releases[raw[0]]:null
    assert.deepEqual(pool.minis, {rex:2,...(caverns?{gut:1}:{}),...(manor?{spectre:1,vandella:1}:{}),...(herald?{herald:1}:{})})
    assert.deepEqual(pool.groups, {tower:2,egg:1,...(caverns?{pile:2,whirl:2,egg:2}:{}),...(manor?{grave:1,pumpkin:1}:{})})
    for (const n of [2,3,5]) {
      const s = { ...defaultSetup(), layout:true, human:true, boxes, team:pool.heroes.slice(0,n) }
      fitBoxChoices(s,n)
      assert.ok(validBoxChoices(s,n))
      const rows = armies(n,boxes)
      assert.equal(new Set(rows.map(a=>a.join())).size,rows.length)
      assert.ok(rows.length)
      for (const sites of rows) {
        assert.equal(sites.length,n)
        for (const key of new Set(sites)) {
          const used = sites.filter(x=>x===key).length
          assert.ok(used <= pool.groups[key] * packPoints[key])
          assert.equal(used % packPoints[key],0)
        }
        const trial = {...s, sites}
        assert.ok(validBoxChoices(trial,n))
        newGame(trial)
        assert.equal(reserveSize('knuckle'),sites.filter(x=>x==='tower').length*1.5)
        assert.equal(reserveSize('hatch'),sites.filter(x=>x==='egg').length*2)
        assert.equal(reserveSize('bomb'),sites.filter(x=>x==='pile').length)
        assert.equal(reserveSize('hound'),sites.filter(x=>x==='whirl').length*2)
        assert.equal(reserveSize('rattle'),sites.filter(x=>x==='grave').length*2)
        assert.equal(reserveSize('skullbat'),sites.filter(x=>x==='pumpkin').length*4)
        drafts++
      }
      for(let round=0;round<10;round++) {
        computerForces(s,n)
        assert.ok(validBoxChoices(s,n))
        if(featured){
          const expected = caverns ? (n===5?['pile','pile','pile','pile','whirl']:['pile','pile','whirl']) : ['grave','grave','pumpkin']
          assert.deepEqual(s.sites.filter(k=>featured.groups[k]),expected.slice(0,n))
          assert.equal(s.boss,featured.bosses[0])
          assert.ok(featured.minis[s.minis[0]])
          if(n===5)assert.deepEqual([...s.minis].sort(),Object.keys(featured.minis).sort())
          const party=computerParty(boxes,n)
          assert.equal(new Set(party).size,n)
          assert.equal(party.filter(k=>featured.heroes.includes(k)).length,Math.min(n,3))
          const modelOrder=spawnOrder(boxes,Object.keys(supply))
          assert.ok(fromBox(featured,modelOrder[0]) && !fromBox(featured,modelOrder.at(-1)))
        }
        if (n===3 && caverns && !manor) assert.deepEqual(s.sites,['pile','pile','whirl'])
      }
      newGame(s)
      assert.equal(g.deck.length,48)
      assert.equal(g.treasure.length,18+(n>2?6:0)+(s.minis.includes('herald')?1:0)+(s.minis.includes('vandella')?1:0))
      assert.equal(g.treasure.some(c=>c.set==='Vandella'),s.minis.includes('vandella'))
      assert.equal(g.treasure.some(c=>c.set==='Roxor'),n>2 && s.boss==='roxor')
      assert.equal(g.treasure.some(c=>c.set==='Vulcanis'),s.minis.includes('herald'))
      if (featured) {
        // Use actual legal placement, including shared reserve, sight and cost.
        roundStart()
        assert.equal(g.phase,'spawn')
        fill()
        const initial = enemies().map(a=>a.type)
        assert.ok(initial.every(k=>fromBox(featured,k)))
        assert.equal(new Set(initial).size,({2:4,3:6,5:7})[n])
        assert.ok(!initial.includes('rattle'))
        assert.ok(Object.values(g.budget).every(v=>v>=0))
        if (n===5) {
          // Exhaust this box's reserve in an open dungeon. The rest should
          // come from the base groups without taking a second pack.
          g.skulls = 20
          fill()
          const fallback = enemies().filter(a=>!fromBox(featured,a.type))
          assert.ok(caverns?fallback.length===0:fallback.length>0)
          for (const u of fallback) assert.ok(fromBox(releases[coreBox],u.type))
          for (const t of Object.keys(supply)) if (!cards[t].tier) assert.ok(enemies().filter(u=>u.type===t).length<=reserveSize(t))
        }
      }
      runs++
    }
  }
  assert.deepEqual(selectedBoxes(['S019','S016','S018']),['S012','S013','S018'])
  assert.deepEqual(selectedBoxes(['S019']),['S012','S013'])
  for (const boxes of [['S013'],['S018'],releaseKeys]) {
    setup = {boxes, rooms:[]}
    const ids = []
    for(let i=0;i<5;i++){
      const id = autoTile()
      ids.push(id)
      setup.rooms.push({id})
    }
    assert.equal(new Set(ids.map(physical)).size,5)
    if(boxes.length===1 && boxes[0]==='S013')assert.equal(ids.slice(0,3).filter(id=>rooms[id].join('').includes('*')).length,3)
    if(boxes.length===1 && boxes[0]==='S018')assert.ok(ids.every(id=>!/[~*]/.test(rooms[id].join(''))))
  }
  // Both expansions allow every eligible row, including a complete base force.
  const random = Math.random
  try {
    const options=armies(3,releaseKeys)
    for(const [i,sites] of options.entries()){
      Math.random=()=> (i+.5)/options.length
      const s={boxes:releaseKeys}
      computerForces(s,3)
      assert.deepEqual(s.sites,sites)
    }
  } finally { Math.random=random }
  const mixed = {...defaultSetup(), boxes:[coreBox], boss:'roxor', minis:['gut','herald'],
    team:['pal','mage','ruby','scout','sapper'], sites:['pile','pile','egg','egg','whirl']}
  assert.throws(()=>newGame(mixed),/Invalid box selection/)
  fitBoxChoices(mixed,5)
  assert.deepEqual(mixed.team,['pal','mage'])
  assert.deepEqual(mixed.minis,['rex','rex'])
  assert.equal(mixed.boss,'star')
  assert.deepEqual(mixed.sites,armies(5,[coreBox])[0])
  assert.ok(!validBoxChoices({...mixed,team:['pal','mage','pal','mage','fighter']},5))
  console.log('Release shelf passed.', figures.size, 'profiles,', runs, 'box and size combinations,', drafts, 'spawn drafts.')
}
new Function('assert', readEngine('setup') + '\n;let setup;' + '\n;(' + verify.toString() + ')()')(assert)
