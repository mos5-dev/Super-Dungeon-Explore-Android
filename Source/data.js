// Rows use the orientation of the photos as displayed on the phone.
// # wall, . square, ~ difficult terrain, * lava. Exit lanes are columns/rows 5 and 6.
const rooms = {
  3308: [
    '#####..#####',
    '#####......#',
    '#####......#',
    '#######....#',
    '#....####..#',
    '............',
    '............',
    '#....####..#',
    '#######....#',
    '#####......#',
    '#####......#',
    '#####..#####'
  ],
  3313: [
    '###......###',
    '###......###',
    '#####....###',
    '#..**......#',
    '...*........',
    '...*.*.**...',
    '...**.*.*...',
    '.......*....',
    '#..........#',
    '###....**###',
    '####....*###',
    '####...#####'
  ],
  3320: [
    '#####..#####',
    '####....####',
    '####....####',
    '####....####',
    '#...#..#...#',
    '............',
    '............',
    '#...#..#...#',
    '####....####',
    '####....####',
    '####....####',
    '#####..#####'
  ],
  3325: [
    '#####.....~~',
    '#####..~~..~',
    '#####..~~...',
    '#...#..~~~~.',
    '#......~~~~.',
    '.....~......',
    '.....~......',
    '#......#..##',
    '#...#.......',
    '#####.......',
    '#####..#....',
    '#####..#....'
  ],
  3331: [
    '....#..#....',
    '....#..#....',
    '............',
    '............',
    '....#..#....',
    '....#..#....',
    '....#..#....',
    '....#..#....',
    '............',
    '............',
    '....#..#....',
    '....#..#....'
  ],
  3336: [
    '#*.........#',
    '.**.........',
    '..*.#.....**',
    '....#.....*.',
    '....######..',
    '....####....',
    '....####....',
    '..######....',
    '.......#....',
    '..*....#.**.',
    '**..........',
    '#.........*#'
  ],
  3347: [
    '#####..#####',
    '#..........#',
    '#..........#',
    '#..##..##..#',
    '#..#....#..#',
    '............',
    '............',
    '#..#....#..#',
    '#..##..##..#',
    '#..........#',
    '#..........#',
    '#####..#####'
  ],
  3351: [
    '***....###..',
    '.......###..',
    '..*....###..',
    '...***.#....',
    '#..##.......',
    '....#.......',
    '....#.......',
    '.......*.###',
    '........*...',
    '....#...#*..',
    '....#....*..',
    '....#...*.*.'
  ],
  3357: [
    '............',
    '............',
    '............',
    '............',
    '##..####..##',
    '............',
    '............',
    '##..####..##',
    '............',
    '............',
    '............',
    '............'
  ],
  3402: [
    '....#..#....',
    '....#..#....',
    '............',
    '............',
    '#####..#####',
    '............',
    '............',
    '#####..#####',
    '............',
    '............',
    '....#..#....',
    '....#..#....'
  ]
}
const tiles = [3402, 3325, 3308, 3313, 3320, 3336, 3351, 3331, 3347, 3357]
const tileName = (i) => i>=5064 ? (i>=5070?'Castle ':'Woods ')+(i-(i>=5070?5069:5063)) : 'Tile ' + String(tiles.indexOf(+i) + 1).padStart(2, '0')
const faces = { B: ['h', 0, 0, 1, 1, 2], R: ['p', 0, 1, 1, 2, 3], G: ['hp', 1, 2, 2, 3, 4] }
const marks = [3, 7, 11, 15, 19, 23, 27],
  stats = ['ATT', 'ARM', 'WILL', 'DEX']
const afflict = {
  Bind: 'No special actions.',
  Choke: 'Cannot drink potions.',
  Cold: 'Discard the highest DEX die.',
  Fire: 'Take one wound at activation. No power gain.',
  Fragile: 'Discard the highest ARM die.',
  Immobile: 'Cannot move.',
  Knockdown: 'Spend 1 AP to stand before moving or acting.',
  Pacify: 'No special attacks.',
  Poison: 'Lose 1 AP at activation.',
  Slow: 'Halve Speed, rounding up.',
  Stun: 'Discard the highest WILL die.',
  Weak: 'Discard the highest ATT die.'
}
const template = (name, speed, ap, hp, ATT, ARM, WILL, DEX, extra = {}) => ({
  name,
  speed,
  ap,
  hp,
  ATT,
  ARM,
  WILL,
  DEX,
  n: 1,
  cost: 1,
  side: 'C',
  tag: 'Minion',
  approx: false,
  ...extra
})
const Hero = (name, speed, hp, att, arm, will, dex, list, extra = {}) =>
  template(name, speed, 3, hp, att, arm, will, dex, {
    side: 'H',
    tag: 'Hero',
    cap: 1,
    abilities: list.split(' '),
    ...extra
  })
const site = (name) =>
  template(name, 0, 0, 3, '', '1', '', '', { site: true, tag: 'Spawning point', imm: ['all'] })
const mini = { cost: 4, n: 2, tier: 16, tag: 'Mini-Boss' },
  boss = { cost: 4, n: 2, tag: 'Dungeon Boss' },
  den = { tag: 'Denizen' }
const profiles = {
  pal: Hero('Royal Paladin', 6, 5, 'BBB', 'BR', 'BR', 'BB', 'smite halo', { healer: true }),
  mage: Hero('Ember Mage', 6, 5, 'BB', 'BBB', 'RR', 'BR', 'magic magma wave', { cap: 2, burn: true }),
  ranger: Hero('Glimmerdusk Ranger', 7, 5, 'BR', 'BBB', 'BB', 'RR', 'missile sparkle herbal'),
  druid: Hero('Deeproot Druid', 7, 5, 'BBB', 'BR', 'BR', 'BB', 'thorn briar shift', {
    imm: ['Poison'],
    inflict: 'Poison'
  }),
  fighter: Hero('Hearthsworn Fighter', 6, 6, 'BBR', 'RR', 'BB', 'BB', 'curse cleave', {
    imm: ['Poison', 'Knockdown']
  }),
  barbarian: Hero('Claw Tribe Barbarian', 6, 5, 'RR', 'BBB', 'BB', 'BB', 'rage', { tough: true }),
  hex: Hero('Hexcast Sorceress', 6, 5, 'BB', 'BBB', 'BR', 'BR', 'magic frozen hobbled broken'),
  rogue: Hero('Riftling Rogue', 7, 5, 'BBB', 'BB', 'BR', 'RR', 'bam stab', { dodge: true, stealth: true }),
  ruby: Hero('Princess Ruby', 6, 5, 'BB', 'BBB', 'BBB', 'BBR', 'rubyMagic favor token kiss', { dodge: true }),
  sapper: Hero('Star Guild Sapper', 6, 6, 'BBR', 'BR', 'BB', 'BB', 'hammer pow shine', {
    reach: 2,
    imm: ['Knockdown']
  }),
  bear: Hero('Angry Bear', 6, 5, 'RR', 'RR', 'BR', 'BB', 'charge hug shift', { imm: ['Poison', 'Knockdown'] }),
  scout: Hero('Deeproot Scout', 7, 5, 'BR', 'BBB', 'BB', 'BR', 'boomerang bow acorn'),
  knuckle: template('Knucklehead', 7, 1, 1, 'BBB', '1', 'BB', 'BR', { mob: true }),
  gouger: template('Gouger', 7, 1, 1, 'BB', '0', 'BB', 'BR', { mob: true, reach: 2 }),
  flinger: template('Flinger', 7, 1, 1, 'BB', '0', 'BB', 'BR', {
    mob: true,
    abilities: ['sling', 'hot', 'smoke']
  }),
  iron: template('Ironscale', 7, 2, 1, 'BR', '2', 'BB', 'BR', { mob: true, cost: 2, abilities: ['wall'] }),
  priest: template('Dragon Priest', 7, 3, 3, 'BB', 'BR', 'BR', 'BR', {
    mob: true,
    cost: 3,
    abilities: ['magic', 'dragonrage', 'shadow']
  }),
  hatch: template('Hatchlings', 6, 2, 2, 'BB', '0', 'BB', 'BBB', { ...den, abilities: ['swarm'] }),
  whelp: template('Whelp', 6, 1, 1, 'BBR', '1', 'BBB', 'BBB', { ...den, inflict: 'Knockdown' }),
  wyrm: template('Wyrmling', 6, 2, 2, 'BBR', '1', 'BBB', 'BBB', {
    ...den,
    cost: 2,
    fly: true,
    abilities: ['swarm', 'dive'],
    imm: ['Knockdown'],
    inflict: 'Knockdown'
  }),
  rex: template('Rex', 5, 3, 5, 'BBRR', 'RR', 'BB', 'BB', {
    ...mini,
    mob: true,
    reach: 2,
    abilities: ['smash', 'cuddle', 'thwomp']
  }),
  star: template('Starfire', 6, 4, 8, '1RRG', 'BRG', 'RR', 'RR', {
    ...boss,
    fly: true,
    imm: ['Fire', 'Knockdown'],
    abilities: ['spray', 'tail']
  }),
  tower: site('Kobold Warrens'),
  egg: site('Egg Clutch'),
  whirl: site('Lava Whirl'),
  pile: site('Rock Pile'),
  boo: template('Boo Booty', 3, 1, 2, 'RR', 'RR', 'B', 'B', { tag: 'Trap', backlash: true }),
  herald: template('Herald of Vulcanis', 6, 3, 5, '1RR', 'RR', 'BB', 'BR', {
    ...mini,
    n: 1,
    imm: ['Fire'],
    abilities: ['javelin', 'bash']
  }),
  gut: template('Rock Gut', 6, 3, 4, 'BBBR', '1R', 'B', 'BB', {
    ...mini,
    tough: true,
    imm: ['Fire'],
    burn: true,
    cold: true,
    abilities: ['feast', 'bite']
  }),
  roxor: template('Roxor', 5, 4, 10, '1RR', '2RR', 'RBB', 'BBB', {
    ...boss,
    burrow: true,
    imm: ['Fire', 'Knockdown'],
    abilities: ['magmaform', 'riddle', 'volcano']
  }),
  slow: template('Slowpoke', 5, 1, 1, 'BBB', '0', 'BBB', 'BB', { turtle: true, abilities: ['shell'] }),
  bomb: template('Bombardier', 5, 1, 1, 'BBB', '0', 'BBB', 'BB', {
    turtle: true,
    abilities: ['shell', 'shock', 'cannon']
  }),
  roller: template('Roller', 5, 2, 2, 'BR', '1', 'BBB', 'BB', {
    cost: 2,
    turtle: true,
    abilities: ['shell', 'thwack']
  }),
  crush: template('Crusher', 5, 3, 4, 'BBR', '1R', 'BBB', 'BB', {
    cost: 3,
    n: 2,
    turtle: true,
    abilities: ['quake', 'thick']
  }),
  beetle: template('Blaze Beetle', 6, 3, 3, 'RBB', '2', 'BB', 'BB', {
    ...den,
    cost: 3,
    imm: ['Fire'],
    burrow: true,
    abilities: ['chitin', 'vent']
  }),
  hound: template('Ember Hound', 8, 1, 1, 'RB', '1', 'BB', 'RB', {
    ...den,
    imm: ['Fire'],
    stealth: true,
    abilities: ['ash']
  }),
  burning: template('Burning Gel', 6, 2, 1, 'BBB', '0', 'BB', 'BR', {
    ...den,
    cost: 2,
    imm: ['Fire'],
    burn: true,
    cold: true,
    abilities: ['splish']
  }),
  gel: template('Fire Gel', 6, 1, 1, 'BBB', '0', 'BBB', 'BB', {
    ...den,
    imm: ['Fire'],
    burn: true,
    cold: true
  }),
  celestial: Hero('Celestial Herald', 7, 5, 'BB','BBB','BR','RR','sling arrows seeker', {fly:true, imm:['Knockdown']}),
  sister: Hero('Sister of Light', 6, 5, 'BR','RR','BR','BB','judgement purify', {holy:true}),
  wilding: Hero('Von Wilding', 6, 5, 'BR','BBB','BR','BB','master crack shift', {reach:2, cap:2}),
  wilder: Hero('Von Wilder', 8, 5, 'BR','BBB','BB','BR','shag shift', {tough:true, vulnerable:'Magic', cap:2}),
  toad: Hero('Miserable Toad', 5, 5, 'B','0','BB','BBB','sticky', {dodge:true,small:true}),
  drakk: template('Von Drakk',8,4,6,'2BBBB','RR','1RR','RRR',{...boss,undead:true,blood:true,dodge:true,abilities:['vigor','tide','shift']}),
  nocturne: template('Nocturne',8,4,6,'2BBRR','BBRR','RRR','RR',{...boss,undead:true,blood:true,fly:true,abilities:['screech','shift']}),
  vandella: template('Succubus Vandella',7,4,4,'BR','BB','BBBR','RRR',{
    ...mini,cost:3,demon:true,dodge:true,fly:true,inflict:'Pacify',abilities:['batmagic','alluring','hither']
  }),
  spectre: template('Death Spectre',1,3,4,'B','RR','RR','BB',{...mini,undead:true,abilities:['lifesap','ghost']}),
  pumpkin: site('Pumpkin Patch'),
  spider: template('Crypt Spider',6,3,3,'RR','BBB','BB','BR',{...den,cost:3,surefoot:true,abilities:['enervate','silk']}),
  witch: template('Curse Coven Witch',8,2,2,'BB','BB','BBR','RR',{...den,cost:2,fly:true,cap:1,abilities:['rubyMagic','bolt','transmogrify']}),
  skullbat: template('Skullbat',6,1,1,'B','0','BB','BB',{...den,undead:true,fly:true,host:true,abilities:['batmagic','juxtapose']}),
  grave: site('Shallow Grave'),
  necro: template('Dust Coven Necromancer',6,3,3,'BB','BR','RR','BB',{cost:3,abilities:['rubyMagic','mend','tide','renew']}),
  dust: template('Dust Mage',6,1,1,'BB','0','BR','B',{undead:true,bones:true,inflict:'Bind',abilities:['rubyMagic','mend']}),
  knight: template('Dread Knight',6,2,2,'BR','1','BB','B',{undead:true,cost:2,bones:true,inflict:'Cold',abilities:['cursed']}),
  bone: template('Bone Head',6,1,1,'BBB','1','BB','B',{undead:true,bones:true}),
  rattle: template('Rattle Bone',6,1,1,'BBB','0','BB','B',{undead:true,bones:true,mob:true,risen:true}),
  chest: template('Treasure Chest', 0, 0, 1, '', '', '', '', { side: 'N', tag: 'Treasure' })
}
// Base sizes from the physical miniatures. One base can occupy four squares.
const bigBases = ['wilder','nocturne','spectre','spider','bear', 'star', 'rex', 'roxor', 'gut', 'crush', 'beetle', 'burning']
for (const [k, c] of Object.entries(profiles)) c.n = bigBases.includes(k) ? 2 : 1
const roster = Object.keys(profiles).filter((k) => profiles[k].side === 'H' && !['bear','toad','wilder'].includes(k))
const packs = {
  tower: { knuckle: 3, gouger: 3, iron: 2, flinger: 2, priest: 1 },
  egg: { hatch: 2, whelp: 2, wyrm: 2 },
  whirl: { beetle: 1, hound: 2, burning: 3 },
  pile: { slow: 6, roller: 2, bomb: 2, crush: 1 },
  grave: { necro:1, dust:2, knight:2, bone:6, rattle:4 },
  pumpkin: { spider:1, witch:2, skullbat:4 }
}
const supply = Object.assign({}, ...Object.values(packs), Object.fromEntries(
  Object.keys(profiles).filter(k => profiles[k].tier).map(k => [k, 1])
))
const defaultSetup = () => ({
  autoPlayer: true,
  autoEnemy: true,
  timedDefense: true,
  team: ['pal', 'mage', 'ranger'],
  rooms: [
    { id: 3325, r: 0 },
    { id: 3313, r: 3 },
    { id: 3357, r: 0 },
    { id: 3308, r: 0 },
    { id: 3320, r: 0 }
  ],
  human: false,
  potions: 1,
  layout: false,
  boss: 'star',
  minis: ['rex', 'gut'],
  pair: 'tower',
  pair2: 'pile',
  single: 'egg',
  changes: {},
  all: false
})
const sourceEnemies =
  'whirl pile herald gut slow bomb rex hound beetle gel roller crush burning roxor knuckle whelp tower iron gouger tower2 star wyrm wyrm2 priest hatch priest2 egg rex2 flinger boo hatch2 drakk nocturne spectre pumpkin spider witch skullbat grave necro dust knight bone rattle vandella'.split(
    ' '
  )
const actions = {
  strike: ['Melee', 1, 'ATT', 1, 'Attack an adjacent enemy.'],
  magic: ['Magic', 1, 'WILL', 8, 'Cast at a visible enemy within 8.'],
  missile: ['Missile', 1, 'DEX', 8, 'Shoot within 8 using DEX.'],
  smite: ['Smite', 2, 'ATT', 1, 'Gain a red die. Inflict Knockdown and Fire on a wound.'],
  halo: [
    'Iron Halo',
    1,
    null,
    3,
    'Aura 3 grants allies and yourself a blue ARM die until your next activation.'
  ],
  magma: ['Magma Strike', 2, 'WILL', 8, 'Add three blue dice. Inflict Fire on a wound.'],
  wave: ['Fire Wave', 2, 'WILL', 1, 'Roll once against all adjacent enemies. Hits inflict Fire.'],
  sparkle: ['Sparkle Burst', 2, 'DEX', 8, 'Missile with Burst 1. Hits the target and adjacent enemies.'],
  herbal: ['Herbalist', 1, null, 6, 'Remove all status counters from one friendly model within 6.'],
  spray: ['Dragon Breath', 2, 'ATT', 5, 'Dragon Breath • Spray 5 • Fire.'],
  storm: [
    'Fire Storm',
    1,
    null,
    2,
    'Inflict Fire on every visible model within 2, including yourself and allies.'
  ],
  open: ['Open chest', 1, null, 1, 'Draw treasure from an adjacent chest.'],
  stand: ['Stand up', 1, null, 0, 'Remove Knockdown.'],
  run: ['Run', 0, null, 0, 'Spend your full action allowance to double this turn’s Speed.']
}
const potionInfo = {
  pal: [['Elixir', 1, 'Heal 3 and remove all status effects.']],
  mage: [
    ['Fire Water', 1, 'Gain one blue ATT die and Fire.'],
    ['White Mage', 1, 'Heal 1 on every friendly hero within Wave 5.']
  ],
  ranger: [['Pixie Dust', 1, 'Gain one blue DEX die and Stealth.']]
}
