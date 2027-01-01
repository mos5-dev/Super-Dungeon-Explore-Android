// Regression cases for the two different Insignificant rules, bones and the Vial.
const assert = require('node:assert/strict')
const {readEngine} = require('./bundle.cjs')
function check() {
  function encounter(type,classic=false,attacker='pal') {
    const boxes = [classic ? 'SKing':'S012','S013','S018']
    const config={...defaultSetup(),boxes,layout:true,human:true,role:'both',team:classic?['quest','emerald','fae']:['pal','mage','ranger'],
      boss:'drakk',minis:['spectre'],sites:['grave','pumpkin','whirl']}
    fitBoxChoices(config,3)
    newGame(config)
    Object.assign(g,{round:2,units:[],seq:0,phase:'play',side:'H',points:4})
    field=Array.from({length:12},()=>Array(36).fill('.'))
    viewCache.clear()
    const a=add(attacker,5,5),b=add(type,5,6),near=add('knuckle',6,5),far=add('knuckle',10,5)
    add('grave',10,8)
    activate(a)
    return {a,b,near,far}
  }
  const normal=test
  test=(u,...args)=>({...normal(u,...args),total:u.side==='H'?9:0,drops:''})
  for(const classic of [false,true]){
    for(const type of ['bone','rattle','skullbat','gel']){
      const {a,b,near,far}=encounter(type,classic)
      assert.ok(act(a,'strike',b),type+' attack')
      assert.equal(b.hp,0)
      const free=!classic&&['skullbat','gel'].includes(type)
      assert.equal(lineup(a).includes('again'),free,type+' free strike')
      if(!classic)assert.equal(!!boneUnder(b),['bone','rattle'].includes(type))
      const ap=a.left
      assert.ok(!act(a,'again',far))
      if(free){
        assert.equal(a.followSources[0],b.name)
        assert.deepEqual(targets(a,'again'),[near])
        assert.ok(act(a,'again',near))
        assert.ok(!lineup(a).includes('again'))
      }else assert.ok(!act(a,'again',near))
      assert.equal(a.left,ap)
    }
  }
  {
    const {a,b}=encounter('skullbat',false,'mage')
    assert.ok(act(a,'magic',b))
    assert.ok(!a.followUp)
  }
  {
    const {a,b,near}=encounter('skullbat')
    near.x=9
    assert.ok(act(a,'strike',b))
    assert.equal(a.followUp,1)
    assert.ok(!lineup(a).includes('again'))
    moveUnit(a,paths(a).get(key(6,5)))
    assert.ok(!a.followUp&&!a.followSources)
    grantMelee(a,'Rager Root')
    assert.equal(a.followSources[0],'Rager Root')
    // A save from before this release has a count but no source.
    delete a.followSources
    grantMelee(a,'Skullbat')
    assert.deepEqual(a.followSources,['Free strike','Skullbat'])
  }
  {
    const {a}=encounter('bone')
    equip(a,relics.find(c=>c.skill==='drop'))
    addCondition(a,'Slow')
    const left=a.left
    assert.ok(act(a,'drop',a))
    assert.equal(a.left,left-1)
    assert.deepEqual(a.bad,[])
    addCondition(a,'Fire')
    assert.ok(!has(a,'Fire'))
    g.active=null
    a.uses=0
    activate(a)
    addCondition(a,'Fire')
    assert.ok(has(a,'Fire'))
    assert.ok(relics.some(c=>c.name==='Mournful Vial'&&c.skill==='dropFK'&&c.stat==='ARM'))
  }
  console.log('Bone Head, Rattle Bone, Skullbat and Fire Gel in both editions, free strike eligibility, old saves and Just a Drop passed.')
}
new Function('assert',readEngine() + '\n;('+check.toString()+')()')(assert)
