const assert = require('node:assert/strict')
const code = require('./bundle.cjs').readEngine()
const suite = () => {
  // Printed action names and costs from the supplied card fronts, including keyword attacks.
  const print = {
    "candy": "Vending Machine2",
    "emerald": "Missile1|Stinging Shot2|Scope1",
    "quest": "Mighty Throw2|Massive Sword3",
    "hunt": "Lightning Charge2|Trample2",
    "warden": "Crossbow1|Arrest Warrant2|Tax Collector2",
    "fae": "Magic1",
    "berserker": "Sweeping Mace2|Earthshaker2",
    "treant": "Overgrowth2|Uproot1",
    "marie": "Rolling Pin2|Frying Pan2",
    "jack": "Harvest Scythe2|Bumper Crop2",
    "brave": "Soda Detector2|Sugar Dervish2",
    "kunocandy": "Magic1|Pachi-Pachi-Pachi2",
    "ninjacola": "Missile1|Flying Fur1|Super Shuriken2",
    "minstrel": "Jaunty Tune1|Lullaby2",
    "shaman": "Magic1|Outcast Pyre2|Ancestral Will1|Spirit Burn2",
    "twilight": "Piercing Blade1|Gloom Shatter2",
    "wolfrider": "Missile1|Harass2|Wolf Spirit2",
    "tabby": "Puddle Jump1|Refreshing Rain2",
    "exemplar": "Burning Blade2|Hightower2",
    "chevalier": "Silver Star2|Silver Lance2",
    "dragonblade": "Head Chopper2|Dragon Slayer3",
    "templar": "Onslaught2|Chomp! Crunch!2",
    "infiltrator": "Missile1|Crane2|Squid1",
    "master": "Tiger2|Ogre1",
    "mystic": "Magic1|Monkey2|Fox1",
    "fk": "Magic1|Stranglethorn1|Primal Roar1|Forestwalker2",
    "boris": "Sweeping Mace2|Earthshaker2",
    "trent": "Decay2|Overgrowth2|Uproot1",
    "bill": "",
    "frog": "Frogger1|Supremely Skilled Shrieking Squawk Strike2",
    "grobbit": "",
    "sprout": "Rampant Growth1",
    "kingsprout": "Rootdown1|Grasping Vines1",
    "mook": "",
    "turnip": "It’s Medicinal1",
    "wisp": "Magic1|Pollen Dream1",
    "squirrel": "",
    "george": "Static Discharge2|Brilliant2|Electric Jolt2",
    "priestz": "Magic1|Pin Cushion3|Wakey-Wakey1",
    "swamp": "",
    "prowler": "Homunculus1",
    "pudge": "Disgusting1",
    "jackboss": "Harvest Scythe2|Bumper Crop2|Run Birdy1",
    "chunin": "Precision Strike2|Elemental Master1",
    "madoushi": "Magic1|Poisoned Weapons1|Wind Walk2",
    "kunoichi": "Wind in the Forest1",
    "yajiri": "Missile1|Wind of Blades0",
    "kaiken": "Missile1|Back Strike1",
    "oni": "Disaster3|Devour2|Deceive1",
    "golem": "Shield Wall1|Sword Toss2|Hard Hit2",
    "bramble": "",
    "hollow": "",
    "grabby": "",
    "shrine": "",
    "candyninja": "Pachi-Pachi-Pachi2|Ninja Assassin3",
    "colaninja": "Flying Fur1|Super Shuriken2|Frosty Soda Bomb2",
    "snapjaw": "Blazing Blade2|Rally Cry2|Hightower2",
    "sharpclaw": "Onslaught2|Chomp! Crunch!2",
    "fuzzy": "Happy Cat1",
    "colonel": "Tactical Strike1",
    "gruff": "Grump1",
    "hilde": "Soprano1",
    "snorts": "Stink Beard Bark1",
    "chompers": "Poof!1"
,

    druid: 'Stranglethorn2|Briar Armor1|Shapeshift1',
    fighter: 'Dwarven Curse2|Cleave1',
    barbarian: 'Rage3',
    mage: 'Magic1|Fire Wave2|Magma Strike2',
    hex: 'Magic1|Frozen Feet1|Hobbled Hands1|Broken Bones1',
    rogue: 'Bamf!1|Backstab3',
    pal: 'Iron Halo1|Smite2',
    ranger: 'Missile1|Herbalist1|Sparkle Burst2',
    ruby: 'Magic1|Maiden’s Favor1|Maiden’s Token1|Maiden’s Kiss1',
    sapper: 'Astral Hammer2|POW!2|Star Shine1',
    bear: 'Bear Charge2|Bear Hug2|Shapeshift1',
    scout: 'Boomerang1|Bow1|Acorn Grenade2',
    herald: 'Javelin1|Shield Bash2',
    gut: 'Feast2|Burning Bile2',
    slow: 'Turtle Power1',
    bomb: 'Turtle Power1|Shell Shock1|Turtle Cannon1',
    rex: 'Rex Smash3|Rex Cuddle2|Thwomp1',
    hound: 'Ash Cloud1',
    beetle: 'Burning Chitin1|Furnace Vent3',
    gel: '',
    roller: 'Thwack!1|Turtle Power1',
    crush: 'Turtle Tremor2|Thick Shell1',
    burning: 'Splash2',
    roxor: 'Magma1|Riddle of Steel2|Volcano2',
    knuckle: '',
    whelp: '',
    iron: 'Shieldwall1',
    gouger: '',
    star: 'Dragon Breath2|Tail Sweep2',
    wyrm: 'Swarm1|Dive Bomb2',
    priest: 'Magic1|Dragon Rage1|Shadow Breath2',
    hatch: 'Swarm1',
    flinger: 'Missile1|Hot Pot1|Smoke Pot1',
    boo: '',
    tower: '',
    egg: '',
    whirl: '',
    pile: '',
    celestial:'Missile1|Arrow Storm2|Heart Seeker2',sister:'Hammer of Judgement1|Purification1',
    wilding:'Whip Master2|Crack the Whip1|Shapeshift1',wilder:'Shag Fest1|Shapeshift1',
    toad:'Sticky Tongue1',drakk:'Shapeshift1|Ghastly Vigor1|Tide of Bones2',
    nocturne:'Terrifying Screech2|Shapeshift1',spectre:'Lifesap1|Ghost Form1',
    vandella:'Magic1|Alluring2|Come Hither2',
    pumpkin:'',grave:'',spider:'Enervating Bite2|Silk Spinner1',witch:'Magic1|Shocking Bolt2|Transmogrify0',
    skullbat:'Magic1|Juxtapose1',necro:'Magic1|Mend Bones1|Tide of Bones2|Renewed Vigor2',
    dust:'Magic1|Mend Bones1',knight:'Cursed Blade2',bone:'',rattle:''
  }
  const printedPotions = {
    "candy": "Soothing Soda|Sugar Rush",
    "emerald": "Hunter’s Rations",
    "quest": "Magic Armor",
    "hunt": "Distilled Stampede",
    "warden": "Bound by Law",
    "fae": "Experimental Concoction|Secret Ingredient|Waldmeister Syrup",
    "berserker": "Rager Root",
    "treant": "Deadwood Dynamite",
    "marie": "Hearty Grog",
    "jack": "Pumpkin Bomb",
    "brave": "Soothing Soda|Sour Soda Splash",
    "kunocandy": "Ninja Pop",
    "ninjacola": "Fizzy Beverage",
    "minstrel": "Powdered Power Chord",
    "shaman": "Troll Heart",
    "twilight": "Lamplight",
    "wolfrider": "Glimmerberry Juice",
    "tabby": "Volcanic Spring|Arctic Spring",
    "exemplar": "Portcullis Potion",
    "chevalier": "Quicksilver Elixir",
    "dragonblade": "Bottled Dragon Breath",
    "templar": "Dragon Dung Confetti",
    "infiltrator": "Benevolence",
    "master": "Valor",
    "mystic": "Wisdom"
,

    druid: 'Nourishing Berries',
    fighter: 'Hero’s Balm',
    barbarian: 'Fury’s Blood',
    mage: 'White Mage|Fire Water',
    hex: 'Wizard Wings',
    rogue: 'Dimensional Draught',
    pal: 'Elixir',
    ranger: 'Pixie Dust',
    ruby: 'Happily Ever After',
    sapper: 'Burning Bloom',
    bear: 'Nourishing Berries',
    scout: 'Sprite Syrup',celestial:'Halo Extract',sister:'Elixir of Light',wilding:'Holy Water|Holy Oil',wilder:'',toad:''
  }
  const nameCost = (k) => actions[k][0] + actions[k][1]
  assert.deepEqual(
    Object.keys(print).sort(),
    Object.keys(profiles)
      .filter((k) => k !== 'chest')
      .sort()
  )
  assert.deepEqual(Object.keys(potionInfo).sort(), Object.keys(printedPotions).sort())
  g = { setup: defaultSetup(), seq: 0, units: [], enemyCards: [], log: [] }
  cards = profiles
  for (const [k, v] of Object.entries(print)) {
    const q = add(k, 0, 0)
    assert.deepEqual((q.abilities || []).map(nameCost).sort(), v ? v.split('|').sort() : [], q.name)
    if(q.side==='H'&&q.tag!=='Pet') {
      const names = printedPotions[k].split('|').filter(Boolean).sort()
      assert.deepEqual(potionInfo[k].map((row) => row[0]).sort(), names, q.name)
      assert.deepEqual(potionInfo[k].map(row=>row[1]),k==='shaman'?[2]:k==='candy'?[1,3]:names.map(()=>1),k)
      assert.equal(q.pot, 1)
      assert.equal(q.cap, ['candy','fae'].includes(k)?3:['mage','wilding','wilder','marie','brave','ninjacola','shaman','tabby'].includes(k) ? 2 : 1)
      for (const boss of ['star', 'roxor']) {
        g.setup.boss = boss
        assert.deepEqual(
          recipes(q)
            .map((row) => row[0])
            .sort(),
          (boss === 'star' ? [...names, 'Dragon’s Blood'] : names).sort(),
          k
        )
      }
      g.setup.boss = 'star'
    } else assert.deepEqual(recipes(q), [])
  }
  for (const [id, d] of Object.entries({ magic: 8, missile: 8, rubyMagic: 6, sling: 6 }))
    assert.equal(actions[id][3], d)
  assert.deepEqual(Object.fromEntries(relics.filter((r) => r.skill&&!originByCard.get(r.img).conversion).map((r) => [r.name, nameCost(r.skill)])), {

    "Divine Vestments": "Soothe1",
    "Guttering Candle": "Flicker1",
    "Hero’s Blade": "Tremor Strike2",
    "Pixelated Pendant": "Pixel Crush1",
    "Sceptre of the Archmage": "Force of Will2",
    "Shadow Crown": "Shadows1",
    "Lost Love Pendant": "Heart Broken1",
    "Regal Portrait": "Hold That Pose2",
    "Bramble Bracers": "Stranglethorn2",
    "Harvest Scythe": "Thresher2",
    "Brain Soufflé": "Stitch1",
    "The Whirling Doom": "Disaster3",
    "Drake Kabob": "Onslaught2"
,
    'Fire Gel Goo': 'Splash2',
    'Dragon Lance': 'Coup de Grace3',
    'Rumble & Ruckus': 'Tremor Strike2',
    'Vulcanis’ Maul': 'Backblast1',
    'Dragon Bow': 'Solar Flare2',
    'Wobbling Stalactite': 'Wibble1',
    'Glittering Candle': 'Flicker1',
    'Burning Horn': 'Dragon’s Breath2',
    'Wyrm Scale': 'Fire Storm1',
    'Priest’s Vestments': 'Soothe1','Mournful Vial':'Just a Drop1','Possessed Cloak':'Confuse2','Withered Ring':'Second Chance1','Temptress Perfume':'Wink2'
  })
  console.log(
    'Printed ability lists and AP, potion names and capacity, Starfire and all relic action sources passed for ' +
      Object.keys(print).length +
      ' profiles.'
  )
}
new Function('assert', code + '\n;(' + suite.toString() + ')()')(assert)
