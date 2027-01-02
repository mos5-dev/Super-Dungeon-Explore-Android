// v1.5 pp.24-26 and Forgotten King Classic pp.26-28.
// Expected coordinates are constructed independently of the in-game mask.
const assert = require('node:assert/strict')
const {readEngine}=require('./bundle.cjs')
function check() {
  const base=defaultSetup()
  newGame({...base,layout:true})
  g.units=[];g.phase='play';g.side='H';g.round=1;g.points=4;g.seq=0
  field=Array.from({length:36},()=>Array(36).fill('.'))
  viewCache.clear()
  const cells=arr=>arr.map(p=>p.x+','+p.y).sort()
  for(const n of [1,2]){
    const a={x:5,y:5,n,buff:[],bad:[]}
    for(const [side,xdir,ydir] of [['N',0,-1],['W',-1,0],['S',0,1],['E',1,0]]) {
      a.x=5-xdir; a.y=5-ydir
      const edge={x:a.x+(xdir>0?n-1:0),y:a.y+(ydir>0?n-1:0)}
      const atOffset=(d,t)=>({x:edge.x+d*xdir+(ydir?t:0),y:edge.y+d*ydir+(xdir?t:0)})
      for(const [k,d] of [['cleave',1],['tail',2],['scythe',3]]) {
        const actual=templateCells(a,k,atOffset(1,0)), expected=[]
        for(let i=1;i<=d;i++)for(let j=-1;j<=n;j++)expected.push(atOffset(i,j))
        assert.deepEqual(cells(actual),cells(expected),side+' '+k+' base '+n)
        assert.equal(lanePattern(a,{sweep:d},atOffset(1,0),d)(atOffset(d+1,0)),false)
      }
      assert.equal(templateCells(a,'bite',atOffset(1,0)).length,6*n)
      const spray=templateCells(a,'spray',atOffset(1,0))
      for(let i=1;i<=5;i++)assert.equal(spray.filter(q=>range(a,q)===i).length,n+2*(i-1))
    }
    assert.equal(templateCells(a,'vent',a).length,n*n+4*n*mods.vent.cross)
    assert.equal(templateCells(a,'wave',a).length,(n+2*effectRadius('wave'))**2)
    assert.equal(templateCells(a,'sparkle',{x:4,y:4}).length,9)
  }
  const a=add('beetle',4,4),side=add('pal',7,4),corner=add('mage',6,6),
    south=add('ranger',5,7),far=add('ruby',7,7),wide=add('rex',7,5)
  g.side='C';activate(a)
  assert.equal(a.n,2)
  const hit=sweepFocus(a,'tail',corner,'S'),east=sweepFocus(a,'tail',corner,'E')
  assert.deepEqual(area(a,'tail',corner,hit),[corner,south])
  assert.deepEqual(area(a,'tail',corner,east),[side,corner])
  assert.ok(!targets(a,'tail').includes(far))
  assert.ok(!sweepFocus(a,'tail',corner,'N'))
  assert.equal(offenseOptions(a,'tail').length,2)
  wide.side='H'
  assert.deepEqual(area(a,'tail',side),[side,corner,wide])
  field[4][6]='#';field[5][6]='#';viewCache.clear()
  assert.ok(!targets(a,'tail').includes(side))
  assert.ok(!templateCells(a,'tail',east).some(p=>p.x===7&&p.y===4))
  console.log('Passed Sweep 1/2/3 on all four sides and both bases, ambiguous corners, AI, walls, allies, large targets, Cross, Lance, Spray, Wave and Burst')
}
new Function('assert',readEngine()+'\n;('+check.toString()+')()')(assert)
