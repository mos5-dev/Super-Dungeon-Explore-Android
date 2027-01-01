// Forgotten King Upgrade Deck, supplied Collection pp. 88–91 and 109–132.
// Keep the original profiles immutable. The shelf, guest list, table and
// saved game all read the same printing. Older games retain their own cards.
const classicPrints = {}
function classicCard(k,speed,hp,ap,ATT,ARM,WILL,DEX,extra={}){
  classicPrints[k]={speed,hp,ap,ATT,ARM,WILL,DEX,...extra}
}
classicCard('ruby',6,5,3,'BB','BB','BBB','BBR',{healer:true,dodge:false,sidestep:true,abilities:['rubyMagic','favor','token','kissFK']})
classicCard('sapper',6,6,3,'BBR','BBB','BBB','BB',{imm:null})
classicCard('scout',7,5,3,'BBB','BBB','BB','BBB',{cap:2,abilities:['sling','acornFK','boomFK']})
classicCard('celestial',7,5,3,'BB','B','RR','BBB',{abilities:['sling','divineFK','heartFK']})
classicCard('sister',6,5,3,'RR','BBB','RR','BB',{cap:2,healer:true,abilities:['judgeFK','cleanFK']})
classicCard('wilding',6,5,3,'BR','BBB','BBB','BBB',{abilities:['whipFK','crack','shift']})
classicCard('wilder',8,5,3,'BBR','BR','BB','BBB',{vulnerable:null,abilities:['shagFK','shift']})
const elite = {tag:'Elite',cost:2}, minion = {tag:'Minion',cost:1}
classicCard('bomb',5,1,1,'B','1','BBB','B',{...elite,cost:1,abilities:['shell','cannonFK','cannon']})
classicCard('crush',5,4,3,'BBR','1BB','BBB','B',elite)
classicCard('slow',5,1,1,'BBB','1','BBB','B',minion)
classicCard('roller',6,2,2,'RR','1','BBB','BB',elite)
classicCard('beetle',6,3,3,'BBR','1R','BB','BB',{...elite,reach:3})
classicCard('burning',6,1,2,'BBB','0','BBB','BR',{...minion,cost:2,abilities:['splortFK']})
classicCard('hound',8,1,1,'RR','1','BB','BBB',{...elite,cost:1})
classicCard('gel',6,1,1,'BBB','0','BBB','BR',{...minion,insignificant:true,small:true})
classicCard('gut',6,5,3,'1BBBR','BBRR','B','BB',{reach:2})
classicCard('herald',7,5,3,'1RRR','RR','BR','BBR',{reach:2})
classicCard('roxor',6,8,4,'2RR','2RRG','BBR','B',{reach:2})
classicCard('spectre',1,5,3,'B','RR','2G','BBB')
classicCard('vandella',7,5,3,'BR','BB','BBBR','RRR',{cost:4})
classicCard('drakk',8,6,4,'2BBBB','RR','1RR','RRR')
classicCard('nocturne',8,6,4,'2BBRR','BBRR','1RR','BBB')
classicCard('knight',6,2,2,'BBR','1','BB','B',elite)
classicCard('dust',6,1,1,'B','0','BBB','B',{...elite,cost:1})
classicCard('necro',6,3,3,'B','0','RR','BB',elite)
classicCard('bone',6,1,1,'BBB','1','BB','B',minion)
classicCard('rattle',6,1,1,'BB','0','B','B',{tag:'Creep',cost:0})
classicCard('spider',6,3,3,'RR','BBB','BB','RR',elite)
classicCard('witch',8,2,2,'B','0','BBB','BBB',elite)
classicCard('skullbat',6,1,1,'B','0','BR','BB',{...minion,host:false,cost:0,insignificant:true})
for(const k of ['pile','grave','egg','whirl','pumpkin'])
  classicPrints[k]={hp:['pile','grave'].includes(k)?4:3,ARM:'1'}
function spawnPool(k,s){
  return k==='whirl'&&usesConversions(s)?{...packs[k],gel:6}:packs[k]
}

skillDef('kissFK','Maiden’s Kiss',2,null,1,'A friendly model within 1 gains Regenerate.',{friend:true})
skillDef('boomFK','Boomerang',2,null,6,'Hookshot · Pull a chest within 6 to an empty adjacent square.',{hook:true})
skillDef('acornFK','Acorn Bomb',2,'DEX',6,'Dangerous · Burst 1 · Knockdown.',{missile:true,danger:true,fx:'Knockdown',burst:1})
skillDef('divineFK','Divine Arrow',2,'DEX',8,'Lance 8.',{lance:8,missile:true})
skillDef('heartFK','Heart Seeker',2,'DEX',8,'+2 blue DEX · Hookshot ignores line of sight.',{extra:'BB',missile:true,hook:true})
melee('judgeFK','Judgement',2,'Cross 4 · Hex.',{cross:4,fx:'Hex'})
special('cleanFK','Purification',1,'Cross 2 · Heal 1 on yourself and allies.',{cross:2,friend:true})
melee('whipFK','Soul Whip',2,'+1 red Attack · Ice.',{fx:'Ice',extra:'R'})
melee('shagFK','Shag Fest',1,'Dangerous · Sweep 1.',{sweep:1,danger:true})
skillDef('cannonFK','Cannon',1,'DEX',10,'Missile 10 · +2 blue DEX.',{missile:true,extra:'BB'})
skillDef('splortFK','Splort',2,'WILL',3,'Burst 1 · +1 red Will.',{burst:1,extra:'R'})
skillDef('waterFK','Holy Water',0,null,6,'Spend one potion to inflict Bane.',{oil:true})
skillDef('oilFK','Holy Oil',0,'DEX',6,'Spend one potion. Burst 1 · Fire.',{oil:true,fx:'Fire',missile:true,burst:1})
skillDef('bloomFK','Burning Bloom',0,'ATT',1,'Spend one potion. Dangerous · Wave 1 · Fire.',{danger:true,wave:1,fx:'Fire'})
burst.push('acornFK','splortFK','oilFK')
waves.push('bloomFK')
const convertedPotions={
  ruby:[['Dress-up Draught',1,'Choose two heroes to exchange one piece of equipment each.']],
  sapper:[['Burning Bloom',1,'Dangerous · Wave 1 · Fire.']],
  scout:[['Bottled Faerie',1,'Heal 2.'],['Sprite Syrup',1,'Gain one action point.']],
  celestial:[['Halo Extract',1,'Aura 3 · Add one fixed Armor star.']],
  sister:[['Elixir of Light',1,'+1 blue Will die · Remedy · Holy.']],
  wilding:[['Holy Water',1,'Range 6 · Bane.'],['Holy Oil',1,'Range 6 · Burst 1 · Fire.']],
  wilder:[['Lycanthropy',1,'Regenerate.']]
}
function brewsFor(k,s){
  return (usesConversions(s)&&convertedPotions[k])||potionInfo[k]||[]
}
const bloomOwner=()=>heroes().find(h=>h.type==='sapper'&&h.pot>0&&!choked(h))
function offensiveBrew(name){
  const fk=usesConversions(g.setup)
  if(name==='Holy Oil')return fk?'oilFK':'oil'
  if(name==='Holy Water')return fk?'waterFK':'water'
  if(name==='Burning Bloom'&&fk)return 'bloomFK'
}

function brewNote(name,s){
  if(usesConversions(s)){
    const p=Object.values(convertedPotions).flat().find(x=>x[0]===name)
    if(p){
      const offense=['Holy Water','Holy Oil','Burning Bloom'].includes(name)
      return [offense?'Offensive':'Potion',p[2],offense?'Use on the active hero. Choose a target on the board.':['Halo Extract','Elixir of Light'].includes(name)?'Until the recipient activates again.':'Resolve immediately.']
    }
  }
  return potionNotes[name]
}

skillDef('wibbleFK','Wibble',2,'DEX',6,'Missile 6 · Bane.',{missile:true,fx:'Bane'})
melee('harvestFK','Harvest',2,'Sweep 1 · Heal 1 for each model destroyed.',{sweep:1})
melee('backblastFK','Backblast',2,'Dangerous · Wave 2 · Push 2.',{danger:true,wave:2,push:2})
melee('combustFK','Spontaneous Combustion',1,'One use only · Dangerous · Wave 3 · Fire.',{danger:true,wave:3,fx:'Fire',oneUse:true})
special('bileFK','Bile Burst',1,'One use only · Dangerous · Wave 3 · Bane.',{wave:3,danger:true,oneUse:true})
skillDef('winkFK','Playful Wink',2,'WILL',1,'Wave 1 · Ice.',{wave:1,fx:'Ice'})
skillDef('dropFK','Just a Drop',1,null,3,'Heal 1 on a friendly model.',{friend:true})
melee('nomFK','Nom-Nom',2,'Add a green Strength die. If no wounds are dealt, suffer one wound.',{extra:'G'})
special('unlifeFK','Unnatural Life',1,'One use only · Regenerate.',{oneUse:true})
waves.push('combustFK','backblastFK','bileFK','winkFK')

function outfitTrades(){
  const options=[],party=heroes().filter(h=>!choked(h))
  const fitsSlot=(hero,k,item)=>Object.entries(hero.gear).every(([s,c])=>s===k||s!==item.slot&&!(isTreasure(c)&&isTreasure(item)))
  party.forEach((h,i)=>{
    for(const t of party.slice(i+1))for(const [a,x] of Object.entries(h.gear))for(const [b,y] of Object.entries(t.gear))
      if(fitsSlot(h,a,y)&&fitsSlot(t,b,x))options.push({h,t,l:h.id+'-'+a,r:t.id+'-'+b})
  })
  return options
}
function tradeOutfits(b,{h,t,l,r}){
  const a=l.split('-')[1],z=r.split('-')[1],x=h.gear[a],y=t.gear[z]
  delete h.gear[a];delete t.gear[z]
  h.gear[y.slot]=y;t.gear[x.slot]=x
  recalc(h);recalc(t)
  b.pot--
  note('Dress-up Draught · '+h.name+' and '+t.name+' exchanged '+x.name+' and '+y.name+'.')
}
