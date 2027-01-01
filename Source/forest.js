// Fae Woods and Overgrown Castle use the printed numbers on the faces.
// The scans have a 12 by 12 grid. Thick black seams are walls *between*
// squares. Keep both adjacent squares available when placing a model.
const woodPairs = Array.from({length:6},(_,j)=>[5064+j,5070+j])
const oldTiles = tiles.slice(), forestTiles = woodPairs.flat()
const forestWalls = {
  5064:[[6,3,6,9],[3,6,9,6]],
  5067:[[2,3,2,11],[5,0,5,9],[7,3,7,12],[10,1,10,9]],
  5068:[[5,0,5,3],[5,3,9,3],[9,3,9,8],[7,8,9,8],[7,8,7,9],[4,9,7,9],[4,8,4,9],[3,8,4,8],[3,5,3,8],[3,5,6,5]],
  5070:[[5,2,5,5],[3,5,5,5],[8,0,8,1],[10,4,12,4],[8,8,10,8],[8,8,8,12]],
  5072:[[7,3,11,3],[4,6,4,7],[4,10,4,11]],
  5073:[[2,8,2,12],[2,8,4,8],[4,3,4,8],[9,3,9,9],[4,3,5,3],[8,3,9,3]],
  5074:[[0,3,7,3],[9,10,9,12]],
  5075:[[3,3,4,3],[3,3,3,8],[4,9,8,9],[9,3,9,8],[8,3,9,3],[3,11,3,12]]
}
// Collection pp. 61–75. Coordinate pairs are column, row in hex, starting
// at top left. Each icon applies to the entire area inside its hatched edge.
// The dark corners inside Castle 6 have no squares. Neither is a chasm.
const forestTerrain = {
  5064: {
    S:'00 b0 11 b1 a2 55 69 3a 2b ab bb',
    B:'40 70 80 52 53 63 64 35 65 75 36 46 56 66 76 57 67', P:'98'
  },
  5065: {
    S:'00 10 01 11 82 92 83 93 b3 55 28 a8 b8 39 99 a9 b9',
    B:'a0 b0', P:'33'
  },
  5066: {
    S:'b0 22 92 33 43 04 34 44 37 b7 7a 8a 7b 8b',
    B:'98 89 99 1a 2a', P:'29'
  },
  5067: {
    B:'80 90 a0 b0 91 a1 b1 29 1a 2a 3a 0b 1b 2b 3b 4b', P:'22'
  },
  5068: {
    S:'00 b0 83 38 78',
    B:'10 01 11 90 a0 a1 b1 b2 b3 35 45 36 37 88 98 a8 69 79 89 0a 0b 1b 2b 3b', P:'58'
  },
  5069: {
    S:'00 92 95 28 88 98 89 99', B:'40 70 80 23 33 43 24 67 77 87 68 78 69 79',
    '~':'72 82 53 63 73 83 93 34 44 54 64 74 84 94 a4 15 25 35 45 55 65 75 85 16 26 36 46 56 66 76 86 17 27 37 47 57 38 48 58',
    P:'29'
  },
  5070: {
    S:'00 a1 44 3a 4b',
    B:'10 20 21 33 43 34 38 29 39 2a 2b 3b 4a 5a 5b b9 aa ba ab bb', P:'83'
  },
  5071: {
    S:'22 32 23 33 82 92 83 93 28 38 29 39 88 98 89 99',
    B:'00 10 01 11 21 31 12 a2 a3 73 74 84 49 3a 4a 5a 4b 5b 6b 7b', '~':'a0 b0', P:'56'
  },
  5072: {
    S:'00 43 53 63 44 54 64 45 55 65 73 75 b3 ba 3b',
    B:'30 31 41 a0 b0 b1 b2 b6 b7 08 18 19 2a 3a 2b ab bb',
    '~':'46 56 66 47 57', G:'74', P:'89'
  },
  5073: {
    S:'32 92 35 95 17 1b 79 89 99 7a 8a 9a 7b 8b 9b',
    B:'60 70 51 b6 b7 08 18 19', '~':'40 50 41 43 53 44 54 73 83 74 84', P:'59'
  },
  5074: {
    S:'32 03 73 96 bb', B:'4b 5b',
    '~':'64 74 84 75 85 76 86 77 87 78 88 98 79 89 99 46 56 47 57 48 58',
    C:'33 43 34 44', P:'29'
  },
  5075: {
    '#':'38 88', T:'43 73', B:'b4 b5 37 47 57 58 5a 6b 7b 8b', P:'65'
  }
}
const forestEffects = {
  B:['Brambles · 2 Speed · Poison','atlas-61-0'],
  C:['Champion · +1 star on adjacent offense rolls','atlas-61-1'],
  G:['Goddess · Recover 1 wound when ending adjacent','atlas-62-0'],
  T:['Sentinel · +1 star on adjacent defense rolls','atlas-62-2'],
  P:['Spawn location · Arcade mode','atlas-62-3'],
  S:['Structure · Blocks movement and sight','atlas-62-4']
}
for(const id of forestTiles){
  const rows=Array.from({length:12},()=>Array(12).fill('.'))
  for(const [kind,cells] of Object.entries(forestTerrain[id]))
    for(const xy of cells.split(' '))rows[parseInt(xy[1],16)][parseInt(xy[0],16)]=kind
  rooms[id]=rows.map(row=>row.join(''))
}
// Each printed blessing applies once per roll regardless of how many of
// its squares touch the model. It cannot reach through a wall or doorway.
function nearBlessing(a,kind){
  if(!hasForest || !['Hero','Elite','Minion','Denizen'].includes(a.tag))return false
  for(const {x,y} of footprint(a)){
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
      if(tileAt(i,j)!==kind || range(a,{x:i,y:j})!==1)continue
      if(Math.floor(x/12)===Math.floor(i/12)&&Math.floor(y/12)===Math.floor(j/12)&&!seam(x,y,i,j))return true
    }
  }
  return false
}
function crossesBramble(a, path){
  if(!hasForest || !a || flying(a) || surefooted(a) || has(a,'Poison') || immune(a,'Poison'))return false
  let from=a
  for(const {x,y} of path){
    if(footprint(a,x,y).some(t=>tileAt(t.x,t.y)==='B'&&range(from,t)>0))return true
    from={x,y,n:a.n}
  }
  return false
}
function goddessRest(a){
  if(a?.hp>0 && a.hp<a.max && nearBlessing(a,'G')){
    a.hp++
    note(a.name+' healed one wound next to the Goddess.')
  }
}
let hasForest=false
tiles.push(...forestTiles)
function tileSupply(boxes){
  const ids=selectedBoxes(boxes)
  return [...(ids.includes('S012')?oldTiles:[]),...(ids.includes('SKing')?forestTiles:[])]
}
let gates = new Set()
function laySeams(map){
  hasForest=map.some(t=>forestTiles.includes(t.id))
  gates=new Set()
  for(const [i,t] of map.entries()){
    const offset=roomPos(i)
    const rotate=(x,y)=>{
      for(let k=0;k<t.r;k++) [x,y]=[11-y,x]
      return (x+12*offset.col)+72*(y+12*offset.row)
    }
    for(const [x,y,u,v] of forestWalls[t.id]||[]){
      for(let j=0;j<Math.abs(x-u)+Math.abs(y-v);j++){
        const X=x+(y===v?j:0),Y=y+(x===u?j:0)
        const a=rotate(X,Y),b=rotate(X-(x===u?1:0),Y-(y===v?1:0))
        gates.add(a*8192+b);gates.add(b*8192+a)
      }
    }
  }
}
function seam(x,y,u,v){
  if(!gates.size)return false
  const a=x+72*y,b=u+72*v
  if(x===u||y===v)return gates.has(a*8192+b)
  const l=x+72*v,r=u+72*y
  return (gates.has(a*8192+l)||gates.has(b*8192+l))&&(gates.has(a*8192+r)||gates.has(b*8192+r))
}
