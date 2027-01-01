const assert = require('node:assert/strict')
const {readEngine} = require('./bundle.cjs')

function verify() {
  const load = (id, r = 0) => {
    g = {setup:{rooms:[{id,r}],team:['pal','mage'],boxes:['SKing'],changes:{},potions:1}, units:[], enemyCards:[], seq:0, log:[]}
    buildBoard()
  }
  let checked = 0
  for(const id of forestTiles) {
    const cells = new Set()
    for(const region of Object.values(forestTerrain[id])) for(const xy of region.split(' ')) {
      assert.match(xy, /^[\dab]{2}$/)
      assert(!cells.has(xy), id+' overlap at '+xy)
      cells.add(xy)
    }
    for(let r=0;r<4;r++) {
      load(id,r)
      assert.equal(field.flat().filter(c => c==='P').length, 1)
      const start = field.flat().indexOf('P')
      const a = add('pal', start%12, Math.floor(start/12))
      const available = paths(a,100)
      for(const p of [[0,5],[11,5],[5,0],[5,11]]) {
        assert(available.has(key(...p)), id+' rotation '+r+' inaccessible exit '+p)
      }
      for(const p of available.values()) assert(floor(p.x,p.y))
      g.units=[]
      const big=add('boris',0,5)
      const broad=paths(big,100)
      for(const p of [[10,5],[5,0],[5,10]]) {
        assert(broad.has(key(...p)), id+' rotation '+r+' inaccessible large exit '+p)
      }
      checked++
    }
  }
  load(5065)
  const a = add('pal', 7,2), b = add('bill',10,2)
  assert(!fits(a,8,2))
  assert(!sight(a,b))
  b.fly=true
  assert(sight(a,b) && sight(a,{x:b.x,y:b.y}))
  assert(fits(b,8,2))
  b.x=8
  assert(targetFloor(8,2))
  assert(!targetFloor(9,2))
  b.x=10
  b.fly=false
  assert(!sight(a,b))
  load(5067)
  assert(!sight({x:4,y:2,fly:true},{x:5,y:2}))
  const c=add('bill',8,1)
  assert.equal(paths(c,2).get(key(8,0)).cost,2)
  assert(crossesBramble(c,[{x:8,y:0}]))
  enterTile(c,{x:8,y:0})
  assert.deepEqual(c.bad,['Poison'])
  assert.equal(activationAP(c),1)
  c.bad=[]
  c.surefoot=true
  assert.equal(paths(c,2).get(key(8,0)).cost,1)
  enterTile(c,{x:8,y:0})
  assert.deepEqual(c.bad,[])
  c.surefoot=false
  c.fly=true
  assert.equal(paths(c,2).get(key(8,0)).cost,1)
  enterTile(c,{x:8,y:0})
  assert.deepEqual(c.bad,[])
  c.fly=false
  c.imm=['Poison']
  assert(!crossesBramble(c,[{x:8,y:0}]))
  enterTile(c,{x:8,y:0})
  assert.deepEqual(c.bad,[])

  load(5074)
  const d=add('pal',3,5)
  assert(!fits(d,3,4))
  assert(nearBlessing(d,'C'))
  assert.equal(pool(d,'ATT','',null,true),'BBB1')
  assert.equal(pool(d,'ATT'),'BBB')
  assert.equal(pool(d,'ARM','',null,false),'BR')
  assert(!nearBlessing({...d,tag:'Dungeon Boss'},'C'))
  assert(!nearBlessing({...d,x:4,y:2},'C'))
  load(5075)
  const e=add('bill',4,4)
  assert.equal(pool(e,'ARM','',null,false),'11')
  assert.equal(pool(e,'ATT','',null,true),'BBB')
  assert(!fits({...e,fly:true},3,8))
  load(5072)
  const f=add('mage',8,4)
  f.hp=2
  goddessRest(f)
  assert.equal(f.hp,3)
  console.log('Forest terrain passed for '+checked+' tile rotations, sight, movement, status and blessings.')
}

new Function('assert', readEngine()+'\n;('+verify.toString()+')()')(assert)
