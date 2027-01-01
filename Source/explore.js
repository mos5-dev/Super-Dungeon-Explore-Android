// Forgotten King Collection, pp. 26, 57–58 and 106–107. Each row represents a distinct
// face. Keep the draw pile and revealed rooms in the save, including duplicates.
const exploreFaces = [
  [57,0,'armory','Armory',1,3,'Destroy the spawn to draw one Loot per hero.'],
  [57,1,'blue','Blue Button Stuck',1,2,'Unique support actions are disabled here.'],
  [57,2,'choke','Choking Cloud',2,0,'No drinking potions through the next activation.','area',2],
  [57,3,'factory','Creep Factory',2,6,'The woods stir.'],
  [57,4,'tentacles','Grasping Tentacles',2,0,'The marked squares and their neighbors are difficult terrain.','scatter',2],
  [57,5,'jam','Jammed Coin Slot',1,1,'The party cannot spend coins while a hero is here.'],
  [57,6,'locked','Locked Doors',2,2,'Spend a key or destroy the spawn before leaving.'],
  [57,7,'path','Pathing Error',1,1,'Move through interior walls. They still block sight.'],
  [57,8,'stash','Potion Stash',1,3,'Scavenge potions near the spawn.'],
  [58,0,'red','Red Button Stuck',1,2,'Unique offensive actions are disabled here.'],
  [58,1,'save','Save Point',1,0,'Destroy the spawn to clear hero conditions.'],
  [58,2,'code','Secret Code',2,3,'The party gains a Princess Coin.'],
  [58,3,'spikes','Spiked Floor',2,0,'STR 3 · Slow.','scatter',1,3,'Slow'],
  [58,4,'merchant','Traveling Merchant',1,1,'Trade up to three pieces of Loot for fresh draws.'],
  [58,5,'vault','Treasure Vault',1,3,'Defeat this spawn’s mini-boss for one Treasure per hero.'],
  [58,6,'turbo','Turbo Button',1,1,'Heroes here gain one movement and one action point.'],
  [58,7,'fire','Wall of Fire',2,0,'STR 3 · Fire.','line',2,3,'Fire'],
  [106,0,'up','1-Up',1,2,'Add a Princess Coin to the Backpack.'],
  [106,1,'dusty','Dusty Cartridge',1,1,'Choose a hero. Monsters within 3 of that hero suffer Knockdown.'],
  [106,2,'flowers','Fire Flowers',2,0,'Fire.','scatter',1,0,'Fire'],
  [106,3,'costumes','Funny Costumes',2,3,'Heroes entering this room may borrow a Treasure until they leave.'],
  [106,4,'princess','Heroic Princess',1,1,'Defeat this room’s mini-boss to earn a Princess Coin.'],
  [106,5,'pixel','Pixelated',1,2,'Heroes cannot move diagonally in this room.'],
  [106,6,'pow','Pow!',2,0,'Knockdown.','area',3,0,'Knockdown'],
  [106,7,'stoneWall','Stone Wall',2,0,'These squares block movement and sight until disarmed.','line',5],
  [107,0,'rot','Bone Rot',2,0,'Bane.','area',2,0,'Bane'],
  [107,1,'cackle','Cackling Laughter',1,2,'Cackle to add one blue die to offense rolls in this room.'],
  [107,2,'ghost','Ghost Well',1,2,'Ignore walls and structures for movement and sight in this room.'],
  [107,3,'lever','Hidden Lever',2,0,'Rotate this tile clockwise.'],
  [107,4,'passage','Secret Passage',2,1,'Place a crystal here and a second crystal in another room.'],
  [107,5,'sore','Sore Thumbs',1,1,'Models in this room cannot use unique actions.'],
  [107,6,'soul','Soul Spike',1,3,'The spawning point in this room gains Backlash.'],
  [107,7,'webs','Webs',2,0,'Stop moving for this activation or the next. The web then vanishes.','scatter',1],
  [26,0,'thorn','Bramble Wall',2,0,'STR 3 · Poison.','line',2,3,'Poison'],
  [26,1,'tree','Corrupted Tree',2,0,'STR 4.','area',3,4],
  [26,2,'light','Dancing Light',2,0,'End closer to a light. Adjacent lights vanish at the end of your activation.','scatter',0],
  [26,3,'pool','Faerie Pool',1,1,'Destroy the spawn to heal one wound on each hero.'],
  [26,4,'friend','Friendly Chimera',1,3,'Local creeps fight for the party on hero turns.'],
  [26,5,'gypsy','Gypsy Princess',1,2,'Humans, Freyjans and Demons gain a star on offense.'],
  [26,6,'unicorn','Lost Unicorn',1,1,'Elves, Celestians, Dwarves and Gnomes gain a star on defense.'],
  [26,7,'fog','Mistmourn Fog',2,3,'Reduce all ranges by three, to a minimum of one.']
].map(([page,i,id,name,copies,creeps,text,shape,def,str,effect])=>
  ({page,img:'atlas-'+page+'-'+i,id,name,copies,creeps,text,shape,def,str,effect}))
const exploreGallery=exploreFaces.map(c=>[c.name,c.img,'explore'])
function makeExplore(setup){
  const page=usesConversions(setup)?({fk:26,roxor:106,drakk:107})[setup.boss]:setup.boss==='fk'?26:null
  return shuffle(exploreFaces.filter(c=>c.page===57||c.page===58||c.page===page)
    .flatMap(c=>Array.from({length:c.copies},()=>({...c}))))
}
const exploreRoom=(i,id)=>!!g.roomCards?.[i]?.some(c=>c.id===id)
const exploredBy=(a,id)=>!!g.roomCards&&footprint(a).some(p=>exploreRoom(roomOf(p),id))
const exploreHero=a=>a?.side==='H'&&!a.master&&a.tag!=='Creep'
const exploreRange=(a,r)=>r>1&&exploredBy(a,'fog')?Math.max(1,r-3):r
const exploreJammed=()=>heroes().some(h=>exploredBy(h,'jam'))
const explorePathing=p=>exploreRoom(roomOf(p),'path')||exploreRoom(roomOf(p),'ghost')
const exploreTurbo=a=>exploreHero(a)&&exploredBy(a,'turbo')?1:0
const exploreSlow=(x,y)=>g.traps?.some(t=>t.kind==='tentacles'&&roomIndex(x,y)===t.room&&trapNear(t,{x,y}))
const exploreChoked=a=>!!a.cloudChoke&&!immune(a,'Choke')
const exploreBasic=new Set('strike magic rubyMagic missile sling run open stand basicVigor scavenge unlock picklock conjure extraExplore disarmTrap openDoors bandage'.split(' '))
function exploreLegal(a,k){
  if(!g.roomCards||exploreBasic.has(k)||mods[k]?.ordinary)return true
  if(exploredBy(a,'sore'))return false
  return !exploredBy(a,actions[k][2]?'red':'blue')
}
const exploreKin=[
  new Set('fighter ranger druid bear scout sapper celestial fae minstrel wolfrider dragonblade'.split(' ')),
  new Set('pal mage barbarian hex rogue ruby wilding sister candy brave kunocandy emerald quest warden marie tabby twilight chevalier infiltrator master mystic'.split(' '))
]
function exploreStars(a,offense){
  if(!g.roomCards||!exploreHero(a))return 0
  const kind=offense?'gypsy':'unicorn'
  return exploreKin[+offense].has(a.type)&&exploredBy(a,kind)?1:0
}
function closedExplore(i){
  return exploreRoom(i,'locked')&&!g.unlocked?.includes(i)&&sites().some(t=>roomOf(t)===i)
}
function exploreLocked(a,p,from=a){
  if(!g.roomCards)return false
  // The pathfinder checks each edge many times. Only consult room effects
  // when some part of the base actually crosses a tile boundary.
  const n=(a.n||1)-1
  if(Math.floor(from.x/12)===Math.floor(p.x/12)&&Math.floor(from.y/12)===Math.floor(p.y/12)&&
    Math.floor((from.x+n)/12)===Math.floor((p.x+n)/12)&&Math.floor((from.y+n)/12)===Math.floor((p.y+n)/12))return false
  const start=footprint(a,from.x,from.y)
  return start.some(t=>roomIndex(t.x+p.x-from.x,t.y+p.y-from.y)!==roomOf(t)&&closedExplore(roomOf(t)))
}
function unlockExplore(a){
  const i=footprint(a).map(roomOf).find(closedExplore)
  if(i==null||!g.keys)return false
  ;(g.unlocked??=[]).push(i)
  g.keys--
  note('Room '+(i+1)+' unlocked for one dungeon key.')
  return true
}
function exploreSiteDown(b){
  for(const c of g.roomCards?.[roomOf(b)]||[]){
    if(c.id==='armory'){
      for(const _ of g.setup.team)reward(recycleDeck(g.deck).pop(),c.name)
      note('Armory · One Loot per hero.')
    }
    if(c.id==='save'){
      for(const h of heroes()){h.bad=[];delete h.cloudChoke}
      note('Save Point · Hero conditions cleared.')
    }
    if(c.id==='pool'){
      for(const h of heroes())h.hp=Math.min(h.max,h.hp+1)
      note('Faerie Pool · Heroes healed one wound each.')
    }
  }
}
function exploreMiniDown(t){
  if(exploreRoom(t.fromRoom??roomOf(t),'princess')){g.coins++;note('Heroic Princess · One Princess Coin.')}
  if(!exploreRoom(t.fromRoom??roomOf(t),'vault'))return false
  for(const _ of g.setup.team)treasure(t)
  note('Treasure Vault · One Treasure per hero.')
  return true
}
function exploreCreeps(room,point,n){
  if(!point||!n)return 0
  const opts=shuffle(closeSpaces(cards.squirrel,[point],2).filter(p=>roomOf(p)===room))
  const count=Math.min(opts.length,n,Math.max(0,6-live().filter(a=>a.type==='squirrel').length))
  for(const p of opts.slice(0,count))add('squirrel',p.x,p.y,{insignificant:true})
  for(const t of live())if(t.tag==='Creep'&&roomOf(t)===room&&exploreRoom(room,'friend'))t.side='H'
  return count
}
function exploreStash(point){
  if(!point)return
  for(const dx of [-1,point.n])for(const dy of [-1,point.n]){
    const x=point.x+dx,y=point.y+dy
    if(floor(x,y)&&roomIndex(x,y)===roomOf(point))g.tokens.push({type:'potion',x,y})
  }
}
function explorePotions(a){
  return (g.tokens||[]).filter(p=>p.type==='potion'&&a.pot<a.cap&&range(a,p)<=1)
}
function exploreScavenge(a,p){
  if(!explorePotions(a).includes(p))return false
  a.pot++
  g.tokens.splice(g.tokens.indexOf(p),1)
  return true
}
function merchantItems(){
  const goods=[]
  for(const h of heroes())for(const [slot,c] of Object.entries(h.gear)){
    if(c.img?.startsWith('card'))goods.push({code:'h'+h.id+'-'+slot,label:h.name+' · '+c.name,h,slot,c})
  }
  for(const [i,q] of g.backpack.entries()){
    if(q.c?.img?.startsWith('card')&&q.reason!=='Traveling Merchant')goods.push({code:'b'+i,label:'Backpack · '+q.c.name,i,c:q.c})
  }
  return goods
}
function exploreChoices(e){
  if(e.c.id==='dusty')return heroes().map(h=>[String(h.id),h.name])
  if(e.c.id==='cackle')return [['yes','Cackle · Add one blue die'],['ok','Play quietly']]
  if(e.c.id==='costumes'&&e.who)return [['yes','Borrow a Treasure'],['ok','Pass']]
  if(e.c.id==='passage')return layoutRooms().flatMap((t,i)=>i===e.room?[]:[[String(i),'Connect to room '+(i+1)]])
  if(e.c.id==='merchant'&&(e.trades||0)<3){
    const opts=merchantItems().map(it=>[it.code,it.label])
    if(opts.length)return [...opts,['ok','Finish trading']]
  }
  if(e.disarm)return e.disarm.map(t=>[String(t.id),t.name+' · '+trapLocation(t)+' · DEF '+t.def])
  return []
}
function takeExploreChoice(code,e){
  if(e.c.id==='dusty'){
    const h=heroes().find(t=>t.id===+code)||heroes()[0]
    if(h)for(const t of enemies())if(!t.site&&range(h,t)<=3)addCondition(t,'Knockdown')
    return
  }
  if(e.c.id==='cackle'){e.c.enabled=code==='yes';for(const card of g.roomCards[e.room])if(card.id==='cackle')card.enabled=e.c.enabled;return}
  if(e.c.id==='costumes'){
    const h=$id(e.who)
    if(h&&code==='yes'&&!h.costume){
      const item=recycleDeck(g.treasure).pop()
      if(item?.fx==='boo')discardClassic(item)
      else if(item){h.costume=item;recalc(h);note(h.name+' borrowed '+item.name+'.')}
    }
    return
  }
  if(e.c.id==='passage'){
    const i=+code===e.room||!layoutRooms()[+code]?layoutRooms().findIndex((t,j)=>j!==e.room):+code
    const pair=[e.room,i].map(n=>nearest(squares({n:1},n),p=>Math.abs(p.x%12-5)+Math.abs(p.y%12-5)))
    if(pair.every(Boolean))(g.passages??=[]).push(pair)
    return
  }
  if(e.disarm)return disarmExplore($id(e.who),e.disarm.find(t=>t.id===+code))
  if(e.c.id!=='merchant'||code==='ok'||e.trades>=3)return
  const it=merchantItems().find(t=>t.code===code)
  if(!it)return
  if(it.h){delete it.h.gear[it.slot];recalc(it.h)}
  else g.backpack.splice(it.i,1)
  discardClassic(it.c)
  reward(recycleDeck(g.deck).pop(),e.c.name)
  note('Traded '+it.c.name+' for a new Loot card.')
  e.trades=(e.trades||0)+1
  e.reason='Traded '+e.trades+' of 3. New cards are equipped during Power-Up.'
  if(!g.winner&&exploreChoices(e).length)g.pending.unshift(e)
}

const trapNear=(t,a,r=1)=>t.cells.some(p=>range(p,a)<=r)
const trapLocation=t=>'('+(t.cells[0].x%12+1)+', '+(t.cells[0].y%12+1)+')'
const reachableTraps=a=>(g.traps||[]).filter(t=>t.cells.some(p=>range(a,p)<=exploreRange(a,2)&&sight(a,p)))
function removeExploreTrap(t){
  g.traps=g.traps.filter(q=>q.id!==t.id)
  viewCache.clear()
}
function disarmExplore(a,t){
  const found=a?.hp&&reachableTraps(a).find(q=>q.id===t?.id)
  if(!found)return false
  const r=test(a,'DEX'),ok=r.total>found.def
  if(ok)removeExploreTrap(found)
  note(a.name+' · '+found.name+(ok?' disarmed.':' still active.'),r)
  return ok
}
function exploreDisarmChoice(a){
  const opts=reachableTraps(a)
  if(opts.length<2||g.setup.role==='C')return disarmExplore(a,opts[0])
  g.pending.push({kind:'explore',c:{name:'Disarm Trap',img:opts[0].img},who:a.id,disarm:opts,reason:'Choose a template. Your Dexterity roll must exceed its defense.'})
}
// Templates must fit inside one printed room. Check every crossed wall segment,
// including the two internal edges of each row and column of an area template.
function trapOptions(room,shape){
  const {col,row}=roomPos(room),opts=[]
  const sizes=shape==='line'?[[4,1],[1,4]]:shape==='area'?[[2,2]]:[[1,1]]
  for(const [w,h] of sizes)for(let x=col*12;x+w<=col*12+12;x++)for(let y=row*12;y+h<=row*12+12;y++){
    const cells=[]
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
      if(!floor(i,j)||i>x&&!edge(i-1,j,i,j)||j>y&&!edge(i,j-1,i,j))continue
      cells.push({x:i,y:j})
    }
    if(cells.length===w*h)opts.push(cells)
  }
  return opts
}
function exploreTemplates(c,room,a){
  const opts=shuffle(trapOptions(room,c.shape)),traps=[]
  const targets=live().filter(t=>t.side!=='N'&&!t.site&&roomOf(t)===room)
  const count=c.shape==='scatter'?4:1
  // Place a hazard close to the discoverer, spread scatter markers over
  // different approaches. Favor party targets while sparing nearby allies.
  for(let i=0;i<count&&opts.length;i++){
    const score=cells=>{
      const t={cells}
      const overlap=traps.some(u=>trapNear(u,cells[0],2))
      const targetsHit=targets.reduce((s,m)=>s+(!trapNear(t,m)?0:m.side==='H'?-2:2),0)
      const dist=Math.min(...cells.map(p=>range(a,p)))
      return (overlap?15:0)+targetsHit+(c.id==='light'?Math.abs(4-dist):dist)
    }
    const cells=nearest(opts,score)
    opts.splice(opts.indexOf(cells),1)
    if(c.id==='stoneWall'&&cells.some(p=>at(p.x,p.y))){i--;continue}
    const {name,def,str,effect,img}=c
    traps.push({name,room,def,str,effect,img,cells,kind:c.id,id:++g.seq})
  }
  ;(g.traps??=[]).push(...traps)
  viewCache.clear()
  return traps.map(trapLocation).join(' · ')
}
function triggerExploreTrap(a,t){
  if(!a.hp||g.winner||!trapNear(t,a)||t.kind==='light'||t.kind==='stoneWall'||t.kind==='tentacles')return
  const used=a.tripped??=[]
  if(used.includes(t.id))return
  used.push(t.id)
  for(const b of live().filter(b=>b.side!=='N'&&!b.site&&trapNear(t,b)&&footprint(b).some(p=>roomOf(p)===t.room))){
    if(t.kind==='webs'){
      if(b===actor())b.move=0
      b.webbed=true
      removeExploreTrap(t)
      continue
    }
    if(t.str===0&&t.effect){addCondition(b,t.effect);continue}
    if(t.kind==='choke'){
      if(!immune(b,'Choke')){
        b.cloudChoke=b===actor()?2:1
        note(b.name+' cannot drink until the end of their next activation.')
      }
      continue
    }
    const d=test(b,defenseStat(b,'trap'),'',null,undefined,undefined,false)
    const hit=d.total<t.str
    note(b.name+' · '+t.name+' · STR '+t.str+(hit?' · 1 wound':' · blocked'),d)
    if(hit){
      hurt(b,null)
      if(t.effect&&b.hp)addCondition(b,t.effect)
      if(g.winner)return
    }
  }
}
function drawExplore(a,room){
  const c=g.explore?.pop()
  if(!c||room<0)return false
  g.roomCards??={}
  ;(g.roomCards[room]??=[]).push(c)
  const site=sites().find(s=>roomOf(s)===room)
  let reason='Room '+(room+1)+' · '+c.text
  if(c.id==='code'||c.id==='up')g.coins++
  if(c.id==='soul'&&site)site.backlash=true
  if(c.id==='ghost')viewCache.clear()
  if(c.id==='lever'&&site){
    const n=g.levers?.length||0
    hiddenLever(site)
    if(g.levers?.length>n)turnManor(1)
  }
  if(c.id==='costumes')a.costumeRoom=room
  if(c.id==='stash')exploreStash(site)
  if(c.creeps){
    const n=exploreCreeps(room,site,c.creeps)
    reason+=' '+n+(n===1?' creep entered.':' creeps entered.')
  }
  if(c.shape){
    const placed=exploreTemplates(c,room,a)
    reason+=placed?' DEF '+c.def+' · '+placed+'.':' No room for a trap.'
  }
  note(c.name+' · '+reason)
  g.pending.push({kind:'explore',c,reason,room,who:a.id})
  return true
}
function discoverRoom(a,room){
  if(!exploreHero(a)||room<0||!g.visited||g.visited.includes(room))return false
  g.visited.push(room)
  if(g.setup.role==='C')a.marched=false
  return drawExplore(a,room)
}
function exploreExtra(a){
  const i=roomOf(a)
  if(!exploreHero(a)||g.extraRooms?.includes(i)||!drawExplore(a,i))return false
  ;(g.extraRooms??=[]).push(i)
  exploreStep(a)
  return true
}
function exploreEnterTurn(a){
  a.tripped=[]
  a.exploreStart={x:a.x,y:a.y,n:a.n}
  a.turbo=exploreTurbo(a)
  a.turboDebt=a.turboMoveDebt=0
}
function exploreStep(a){
  if(!g.explore||!a.hp)return
  if(exploreHero(a)){
    if(!vacant(a,a.x,a.y)&&!g.visited.includes(roomOf(a)))return
    for(const i of new Set(footprint(a).map(roomOf)))discoverRoom(a,i)
    if(a.costumeRoom!==undefined&&!exploreRoom(roomOf(a),'costumes')){
      if(a.costume){discardClassic(a.costume);delete a.costume;recalc(a)}
      delete a.costumeRoom
    }
    if(a.costumeRoom==null&&exploredBy(a,'costumes')){
      a.costumeRoom=roomOf(a)
      const c=exploreFaces.find(f=>f.id==='costumes')
      g.pending.push({kind:'explore',c,room:a.costumeRoom,who:a.id,reason:a.name+' · '+c.text})
    }
    if(a===actor()){
      const turbo=exploreTurbo(a),delta=turbo-(a.turbo||0)
      if(delta){
        a.turbo=turbo
        // Keep deficits across exits. Re-entering the room must never restore
        // action points that the player already spent during this activation.
        const move=a.move+delta-(a.turboMoveDebt||0)
        a.turboMoveDebt=Math.max(0,-move)
        a.move=Math.max(0,move)
        a.pace=Math.max(0,a.pace+delta)
        if(!a.ran){
          const left=a.left+delta-(a.turboDebt||0)
          a.turboDebt=Math.max(0,-left)
          a.left=Math.max(0,left);a.allowance+=delta
        }
      }
    }
  }
  if(a.tag==='Creep')a.side=exploreRoom(roomOf(a),'friend')?'H':'C'
  else if(a.side==='H')for(const t of g.traps||[]){
    if(footprint(a).some(p=>roomOf(p)===t.room))triggerExploreTrap(a,t)
  }
  if(!a.hp&&actor()===a&&!g.winner)finish()
}
function exploreFinish(a){
  if(!a)return
  delete a.webbed
  if(a.cloudChoke&&!--a.cloudChoke)delete a.cloudChoke
  a.tripped=[]
  if(!exploreHero(a)||!a.hp)return
  const lights=(g.traps||[]).filter(t=>t.kind==='light'&&t.room===roomOf(a))
  if(!lights.length)return
  const start=a.exploreStart||a
  const closer=p=>lights.some(t=>trapNear(t,p)||range(p,t.cells[0])<range(start,t.cells[0]))
  if(!closer(a)&&a.move>0){
    const choices=[...paths(a).values()].filter(p=>roomOf(p)===roomOf(a)&&closer({...p,n:a.n}))
    const p=nearest(choices,p=>p.cost)
    if(p){note('Dancing Light draws '+a.name+' closer.');moveUnit(a,p)}
  }
  for(const t of lights)if(trapNear(t,a))removeExploreTrap(t)
}
function exploreLineup(a,v){
  if(!exploreHero(a))return
  if(g.explore?.length&&!g.extraRooms?.includes(roomOf(a)))v.push('extraExplore')
  if(reachableTraps(a).length)v.push('disarmTrap')
  if(g.keys&&footprint(a).some(p=>closedExplore(roomOf(p))))v.push('openDoors')
}
special('extraExplore','Explore',2,'Draw one more Explore card here. The party can do this once per room.',{ordinary:true})
special('disarmTrap','Disarm Trap',1,'Roll more Dexterity stars than the defense of a visible trap within two squares.',{ordinary:true})
special('openDoors','Open Doors',0,'Spend one dungeon key to release the lock on this room.',{ordinary:true})
