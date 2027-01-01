// The printed STR pool maps to ATT in the shared combat engine. Profile keys and
// physical model keys differ where one sculpt can be fielded on either side.
const sharedCast = { berserker:'boris', treant:'trent', jackboss:'jack', candyninja:'kunocandy',
  colaninja:'ninjacola', exemplar:'snapjaw', templar:'sharpclaw' }
const figureKey = k => sharedCast[k] || k
const travelerGuide = {}
const kingParty = [], shrineParty = []
function travel(k, name, stats, skills, role, tip, opt={}, group=kingParty) {
  const [speed,hp,a,b,w,d]=stats.split(' ')
  const o=Hero(name,+speed,+hp,a,b,w,d,skills,opt)
  o.abilities = o.abilities.filter(Boolean)
  profiles[k]=o
  roster.push(k)
  if(group)group.push(k)
  travelerGuide[k]=[role,tip]
  potionInfo[k]=[]
}
travel('candy','Candy & Cola','6 5 BB BB BB BR','vending','Potion vendor','Roll for Cola each activation. Pass a potion to a nearby ally or save three for Sugar Rush.',{cap:3,lucky:true},null)
travel('emerald','Princess Emerald','6 5 BB BBB BR BBR','missile stinging scope','Sharpshooter','Keep a clear firing lane. Use Scope to weaken a rival before taking a Stinging Shot.')
travel('quest','Questing Knight','6 5 BB BBR BB BB','mighty massiveSword','Knight','Line up enemies for a thrown sword. Spend all three actions on a single heavy blow once the enemy closes.',{reach:2})
travel('hunt','Thundervale Huntress','8 5 BBR BBB BBB BB','lightning trample','Centaur','Charge through rough ground, push a foe away or knock down the crowd around you.',{n:2,reach:2,surefoot:true})
travel('warden','Royal Warden','6 5 BBB BBB BR BB','crossbow arrest tax','Bounty hunter','Drag a target into reach with Arrest Warrant, then swing for Loot with Tax Collector.',{tough:true})
travel('fae','Fae Alchemist','7 5 BB BBB RR BBB','rubyMagic','Alchemist','Save three different potions for your party. Boost a crucial roll with Secret Ingredient.',{cap:3})
travel('berserker','Bearstruck Berserker','6 5 BBR RR B BB','sweeping earthshaker','Berserker','Sweep a line with your mace, slow the survivors and follow up with a free melee swing.',{n:2,berserk:true})
travel('treant','Deeproot Treant','6 6 BR 1RR BBB B','overgrowth uproot','Treant','Draw enemies closer and poison a cluster. Tough heals a wound at upkeep.',{n:2,tough:true,imm:['Poison']})
travel('marie','Survivor Marie-Claude','6 5 BBB RR BB BBB','rollingpan frying','Survivor','Sweep enemies aside with the rolling pin. Drink Hearty Grog to mend a wound and clear conditions.',{tough:true,cap:2})
travel('jack','Jack Scarecrow','6 5 BBR BB RR B','harvest bumper','Construct','Scythe through a line of foes or gather allies close for Bumper Crop.')
travel('brave','Brave-Mode Candy','6 5 BB BBB BB BR','sodahit dervish','Duelist','Cut through a crowd with Sugar Dervish. Use Soda Detector up close for two extra red dice.',{cap:2})
travel('kunocandy','Kunoichi Candy','6 5 BB BB RR RR','rubyMagic pachi','Ninja','Rush into the fray and hit every adjacent enemy with Pachi-Pachi-Pachi.')
travel('ninjacola','Ninja Cola','7 4 BBB BB BR BBR','sling furycat shuriken','Kitsune','Switch from a shuriken throw to a close strike with Flying Fur.',{cap:2,dodge:true})
travel('minstrel','Wandering Minstrel','7 5 BR BB BBB RR','tune lullaby','Minstrel','Play Jaunty Tune near your companions to improve their attacks.',{dodge:true})
travel('shaman','Mistmourn Shaman','6 5 BR RR BBB BB','rubyMagic pyre ancestral spiritburn','Shaman','Spread fire through a crowd and push enemies back with Ancestral Will.',{tough:true,cap:2})
travel('twilight','Twilight Knight','6 5 BR RR BBB BBB','pierce gloom','Duelist','Line up a Piercing Blade attack in a narrow corridor.')
travel('wolfrider','Deeproot Wolf Rider','8 6 BBR BBB BBB BBB','sling harass wolfspirit','Mounted scout','Cover ground quickly and slow pursuers with Harass.',{n:2,surefoot:true})
travel('tabby','Tabbybrook Mage','6 5 BB BB BBB BBB','puddle refreshing','Water mage','Make room with Puddle Jump, then gather the party under Refreshing Rain.',{cap:2})
travel('exemplar','Wyrm Claw Exemplar','7 5 BBB BBR BR BR','burnblade hightower','Kobold champion','Keep allies close to protect them. Ignite a line of enemies with Burning Blade.',{mob:true,imm:['Knockdown']})
travel('chevalier','Silver Chevalier','6 5 BBR BBB BBB BB','silverstar silverlance','Lancer','Use Silver Star at an intersection to strike in all four directions.')
travel('dragonblade','Dragon Blade','6 5 BBB BBR BBB BBB','headchop dragonslay','Dragon hunter','Save your full activation for Dragon Slayer against a heavily armored target.')
travel('templar','Wyrm Claw Templar','8 6 BBR RR BR BR','onslaught chomp','Kobold knight','Charge down a lane with Onslaught and push the opposition back.',{surefoot:true,n:2})
travel('infiltrator','Hidden Shrine Infiltrator','6 5 BB BBB RR RR','sling crane squid','Ninja scout','Pull a line of enemies closer, then veil nearby friends with Squid.',{},shrineParty)
travel('master','Hidden Shrine Master','7 5 BB BBB BBB BBB','tiger ogre','Ninja master','Strike with Tiger in close combat. Use Ogre to shove adjacent enemies away.',{},shrineParty)
travel('mystic','Hidden Shrine Mystic','6 5 BB BBB BBR BBB','rubyMagic monkey fox','Ninja mystic','Knock down nearby enemies or compel a single distant foe with Fox.',{},shrineParty)
function denizen(k,name,s,skills='',options={}) {
  const [sp,ap,hp,att,arm,will,dex,cost]=s.split(' ')
  profiles[k]=template(name,+sp,+ap,+hp,att,arm,will,dex,{cost:+cost,
    tag:+cost>1?'Elite':'Minion',abilities:skills.split(' ').filter(Boolean), ...options})
  sourceEnemies.push(k)
}
const fkmini = {...mini,n:1}
denizen('fk','The Forgotten King','6 4 8 RRG BBG BBBRR BBB 4','rubyMagic vine roar walkwood',{...boss,surefoot:true,imm:['Poison']})
denizen('boris','Bashful Boris','6 3 5 BBBRR BBB BR BB 4','sweeping earthshaker',{...mini,berserk:true,imm:['Knockdown']})
denizen('trent','Trent','6 3 6 1RR 1RR RR B 4','decay rotwood uproot',{...mini,tough:true,imm:['Poison']})
denizen('bill','Billmen','6 1 1 BBB 1 BB BR 1','',{inflict:'Slow'})
denizen('frog','Frog Knight','8 2 1 BBR 2 BB BR 2','frogger squawk',{surefoot:true})
denizen('grobbit','Grobbit Executioner','6 2 3 BBBR BR B BBB 3','',{n:2,massive:true})
denizen('sprout','Sprout','6 1 2 B RR BBB BR 3','growth',{...den})
denizen('kingsprout','King Sprout','0 3 4 BBRR RR BBB B 3','rootdown vines',{...den,n:2,inflict:'Poison',imm:['Poison']})
denizen('mook','Mook','6 1 1 BBB 1 BBB BB 1','',{...den,imm:['Poison'],inflict:'Poison'})
denizen('turnip','Turniphead','6 1 1 BB 0 BBB BBR 1','medicinal',{imm:['Poison']})
denizen('wisp','Wisp','6 2 2 B 1 BBR BBB 2','rubyMagic pollen',{imm:['Poison']})
denizen('squirrel','Rabid Squirrel','7 1 1 B 0 B RR 1','',{tag:'Creep'})
denizen('george','Gruesome George','6 3 6 RR BB B B 4','static brilliant jolt',{...mini,undead:true,mob:true,tough:true,imm:['Knockdown']})
denizen('priestz','Shamble Priest','6 3 3 BB BBB RR BR 2','rubyMagic cushion wakey')
const zombie={mob:true,undead:true}
denizen('swamp','Swampie','5 1 1 BB 1 B B 1','',zombie)
denizen('prowler','Prowler','8 2 1 BBB 1 B BBB 1','homunculus',{...zombie,stealth:true})
denizen('pudge','Pudge','5 1 2 BB 1 B B 2','disgust',zombie)
denizen('jackboss','Jack Scarecrow','6 3 6 BBRR BBB 1RR B 4','harvest smallcrop scare',fkmini)
const ninja={stealth:true,ninja:true}
denizen('chunin','Chunin','6 2 3 BBR BBB BBB BBB 2','precision element',ninja)
denizen('madoushi','Madoushi','6 2 2 BB 1 RR BBB 2','rubyMagic poisoned windwalk',ninja)
denizen('kunoichi','Kunoichi','8 1 1 BBB 0 BR RR 1','forestwind',{...ninja,dodge:true,tag:'Elite'})
denizen('yajiri','Yajiri','6 1 1 BB 0 BB BBB 1','sling bladeswind',ninja)
denizen('kaiken','Kaiken','6 1 1 BBB 1 BB BBB 1','knife3 backstrike',ninja)
denizen('oni','Oni','6 3 6 RRR RR BBB BB 4','disaster devour deceive',{...mini,reach:2})
denizen('golem','Iron Golem','6 3 6 2RR RRR B B 4','ironwall swordtoss hardhit',{...mini,reach:2})
for(const [k,name,hp] of [['bramble','Bramble Knight',3],['hollow','Old-Growth Hollow',4],['grabby','Grabby House',4],['shrine','Elemental Shrine',4]]){
  profiles[k]={...site(name),hp,stealth:k==='shrine'}
  sourceEnemies.push(k)
}
Object.assign(packs,{
  bramble:{grobbit:1,frog:2,bill:4},hollow:{sprout:1,wisp:2,turnip:2,mook:6},
  grabby:{priestz:1,prowler:2,pudge:2,swamp:6},
  shrine:{chunin:1,madoushi:1,kunoichi:2,yajiri:2,kaiken:3}
})
for(const [k,p] of Object.entries(profiles)) {
  if(p.n===2&&!bigBases.includes(k)) bigBases.push(k)
  if(p.tier) supply[k] = 1
}
Object.assign(supply,...Object.values(packs))

denizen('candyninja','Kunoichi Candy','6 3 5 BB BB BBRR RR 1','pachiwave assassin',{...fkmini,cost:1,stealth:true})
denizen('colaninja','Ninja Cola','7 3 5 BBB BB BR BBRR 1','furycat shuriken frostbomb',{...fkmini,cost:1,dodge:true})
denizen('snapjaw','Ser Snapjaw','7 3 5 BBR BBB BR BR 4','blaze rally hightower',{...fkmini,mob:true,imm:['Knockdown']})
denizen('sharpclaw','Ser Sharpclaw','8 3 5 1RRR 1RR BR BR 4','onslaught chomp',{...mini,surefoot:true})
for (const k of ['candyninja','colaninja','snapjaw','sharpclaw']) supply[k]=1
