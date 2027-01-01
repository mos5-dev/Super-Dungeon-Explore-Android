const assert=require('node:assert/strict')
const {readEngine}=require('./bundle.cjs')
function check(){
  let seed=0x10924, count=0, kings=0
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const allHeroes=boxPool(releaseKeys).heroes
  assert.equal(allHeroes.length,39)
  for(const core of [['S012'],['SKing'],baseKeys]){
    for(let mask=0;mask<8;mask++){
      const boxes=selectedBoxes([...core,...levelKeys.filter((key,i)=>mask&(1<<i))])
      const pool=boxPool(boxes), featured=featuredBox(boxes), guest=allHeroes.find(k=>!pool.heroes.includes(k))
      for(const n of gameSizes({boxes}))for(const role of ['both','H','C']){
        const s=setup={...defaultSetup(),boxes,role,layout:true,human:role!=='H',draft:true,rooms:[],team:[],miniCount:4}
        assert.deepEqual(draftRoster(s),pool.heroes)
        s.allHeroes=true
        assert.deepEqual(new Set(draftRoster(s)),new Set(role==='C'?pool.heroes:allHeroes))
        s.allHeroes=false
        s.team=computerParty(boxes,n)
        if(role==='C'&&featured)assert.equal(s.team.filter(t=>featured.heroes.includes(t)).length,Math.min(3,n))
        if(guest&&role!=='C'){
          s.guests=[guest]
          s.team[0]=guest
        }
        defaultForces(s,n)
        if(role==='H')computerForces(s,n)
        assert.ok(validBoxChoices(s,n))
        assert.ok(s.team.every(k=>pool.heroes.includes(k)||s.guests?.includes(k)))
        assert.ok(s.minis.every(k=>!s.team.some(h=>figureKey(h)===figureKey(k))))
        assert.ok(s.sites.every(k=>pool.groups[k]))
        if(featured){
          assert.ok(!featured.bosses.length||featured.bosses.includes(s.boss))
          assert.ok(featured.minis[s.minis[0]])
          assert.equal(armyScore(s.sites,featured),armyScore(armies(n,boxes)[0],featured))
        }
        for(let i=0;i<n;i++)s.rooms.push({id:autoTile(),r:(i+mask)%4,col:i,row:0})
        assert.equal(new Set(s.rooms.map(t=>physical(t.id))).size,n)
        newGame(s)
        let turns=0
        while(g.place!=='ready'){
          const opts=placementOptions()
          assert.ok(opts.length&&++turns<=30*n+1,JSON.stringify([boxes,n,role,s.team,g.place]))
          if(g.muster)assert.ok(s.human&&g.place==='troops'&&!g.start&&g.muster.initial)
          putPiece(pickOne(opts))
          runPlacement()
        }
        assert.equal(heroes().length,n)
        assert.equal(sites().length,n)
        assert.equal(live().filter(a=>a.type==='chest').length,n)
        assert.ok(heroes().every(h=>adjacentStart(h,h)),[s.team,g.start])
        assert.ok(g.startingCards.every(id=>boxes.includes(originByCard.get(id).box)))
        roundStart()
        if(kingRules(s)){
          assert.equal(g.deck.length,36)
          assert.ok(g.treasure.length>=36&&g.treasure.length<=42)
          assert.equal(g.phase,'play')
          assert.equal(g.side,'H')
          assert.equal(g.points,4)
          assert.ok(enemies().length)
          if(kings===0){
            const testHero=heroes()[0], [weapon,armor]=['W','A'].map(s=>relics.find(c=>c.set==='Forest'&&c.slot===s))
            testHero.hp--
            equip(testHero,weapon)
            equip(testHero,armor)
            assert.equal(testHero.gear.A,armor)
            assert.equal(testHero.gear.W,undefined)
            assert.equal(g.discards.at(-1),weapon)
            assert.equal(g.pending[0].kind,'h')
            resolveDrop('heal',testHero)
            assert.equal(testHero.hp,testHero.max)
          }
          assert.ok(enemies().every(a=>s.sites.includes(a.origin)))
          assert.ok(available().some(exploreHero))
          const h=heroes().find(a=>!['druid','wilding'].includes(a.type))||heroes()[0]
          activate(h)
          assert.equal(actor(),h)
          finish()
          if(!actor()){
            assert.equal(g.side,'C')
            if(classicGroups().length){
              const id=classicGroups()[0][0].id
              const group=classicGroups().find(gs=>gs[0].id===id),hp=group.map(s=>s.hp)
              assert.ok(spawnGroup(id))
              if(s.human){
                assert.ok(g.muster&&!g.muster.initial)
                assert.equal(musterDrop({x:-5,y:-5}),false)
                let summons=0
                while(g.muster){
                  assert.deepEqual(group.map(s=>s.hp),hp)
                  assert.ok(++summons<45 && musterDrop(musterOptions()[0]))
                }
                assert.deepEqual(group.map(s=>s.hp),hp.map(v=>v-1))
              }
              assert.equal(g.side,'H')
              assert.ok(g.lastSpawn)
            }
          }
          kings++
        }else assert.equal(g.deck.length,48)
        count++
      }
    }
  }
  console.log(count,'deployments passed,',kings,'Classic. All bases, expansions, sides, guests, party sizes and deck boundaries checked.')
}
new Function('assert',readEngine('setup')+'\n;let setup;('+check.toString()+')()')(assert)
