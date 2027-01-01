// A reproducible 8-Bit match. Each lesson operates on the same rules, dice,
// inventory, map and movement paths as a normal game. Chapter jumps replay
// commands, never snapshots of the player's own game.
function practiceMatch(role="both") {
  const lessons = [],
    chapters = []
  const unit = (type) => live().find((t) => t.type === type)
  const pal = () => unit('pal'),
    ranger = () => unit('ranger')
  const rex = () => unit('rex'),
    enemy = () => unit('knuckle')
  const pos = (x, y, n = 1) => ({ x, y, n })
  const exact = (points, x, y) => points.find((q) => q.x === x && q.y === y)
  function insist(value, reason) {
    if (!value) throw Error('Tutorial step unavailable · ' + reason)
    return value
  }
  function deal(deck, name) {
    const i = deck.findIndex((c) => c.name === name)
    insist(i >= 0, name)
    deck.push(deck.splice(i, 1)[0])
  }
  function reset() {
    newGame({
      ...defaultSetup(),
      team: ['pal', 'ranger'],
      role: 'both',
      human: true,
      layout: true,
      draft: true,
      react: true,
      rooms: [
        { id: 3320, r: 0 },
        { id: 3331, r: 0 }
      ],
      sites: ['tower', 'tower'],
      minis: ['rex']
    })
    deal(g.deck, 'Rune of Defense')
    deal(g.treasure, 'Hero’s Regalia')
    deal(g.deck, 'Rune of the Stray')
  }
  // Indices select faces, not arbitrary star totals. Regular dice never read this sequence.
  function example(sequence, fn) {
    let i = 0
    try {
      practiceFace = () => sequence[i++] ?? 1
      return fn()
    } finally {
      practiceFace = null
    }
  }
  function placeAt(x, y) {
    putPiece(insist(exact(placementOptions(), x, y), 'place at ' + x + ',' + y))
  }
  function summon(k, x, y) {
    insist(spawn(exact(spawns(k), x, y)), 'spawn ' + k)
  }
  function begin(b) {
    activate(b)
    insist(actor() === b && b, 'activation')
  }
  function walk(x, y) {
    insist(moveUnit(actor(), paths(actor()).get(key(x, y))), 'move to ' + x + ',' + y)
  }
  function use(k, b, faces = [], hit) {
    insist(
      example(faces, () => act(actor(), k, b, hit)),
      k
    )
  }
  function assign(kind, hero) {
    insist(g.pending[0]?.kind === kind, 'expected ' + kind)
    resolveDrop(kind === 'h' ? 'heal' : kind === 'p' ? 'potion' : 'equip', hero)
  }
  function end() {
    finish()
    insist(!g.active, 'resolve outstanding choice before ending')
  }
  function readyForCombat() {
    g.incoming = null
    g.meter = 0
    g.held = []
    g.pending = []
    g.nextSkulls = 0
    g.active = null
    for (const t of live()) {
      t.uses = 0
      t.bad = []
      t.buff = []
    }
    viewCache.clear()
  }
  function chapter(title, icon, view) {
    chapters.push({ title, icon, view, index: lessons.length })
  }
  function step(title, body, action, run, config = {}) {
    lessons.push({ title, body, action, run, chapter: chapters.length - 1, ...config })
  }
  const fieldView = [4.45, 5.25, 9]
  const close = [5.5, 5.2, 6.8]
  const lair = [16, 2.5, 8]
  const map = [11.5, 5.5, 27]
  const pathsToWalk = () => [...paths(actor()).values()]
  const opponents = (k) => () => targets(actor(), k)
  const placeSpots = () => placementOptions().filter((p) => p.x < 12)
  const roll = (h = pal()) => {
    startInit()
    example([5, 3, 3, 1], () => initiative(h, enemy() || rex()))
  }
  const endLabel = 'End activation'
  const diceWin = [5, 4, 3, 1]

  chapter('Enter the dungeon', 'pal', fieldView)
  step(
    'Two heroes. Two rooms.',
    'Lead a Paladin and a Ranger against the Kobold Warrens. You’ll also play the Consul. This guided match uses preset rolls and cards, with shortcuts between battles. Your regular save stays separate.',
    'Meet the party',
    null,
    { view: map, display: 'party' }
  )
  step(
    'Read a hero card',
    'The Paladin holds the front line. The Ranger shoots from safety. Open either card to compare their dice, skills and potions. In a match, use Expand for this view.',
    'Place the dungeon', null, { display: 'cards', view: map }
  )
  for (const [room,x] of [[1,7],[2,17]]) step(
    'Place the Warrens · room ' + room,
    'The Consul and Heroes each placed one tile. Add one spawning point per room. Tap the gold square to place this room’s Warrens.',
    'Place the Warrens', () => placeAt(x,5),
    { target: () => pos(x,5), tiles: placementOptions, view: [x,5,8], icon: 'tower' }
  )
  step(
    'Choose the entrance',
    'The Consul and Heroes each placed one tile and the Consul added one spawning point per room. Put START up to four squares from an open hallway. Try the gold square on the west side.',
    'Place START',
    () => placeAt(1, 5),
    { target: () => pos(1, 5), tiles: placeSpots }
  )
  step(
    'Guard the entrance',
    'Deploy both heroes beside START. Put the Paladin on the gold square toward the Warrens. The Ranger will take the other flank.',
    'Place the Paladin', () => placeAt(2,5),
    { target: () => pos(2,5), tiles: placeSpots, icon: 'pal' }
  )
  step('Cover the other flank', 'Place the Ranger next to START. She can shoot past the Paladin once he advances.',
    'Place the Ranger', () => placeAt(1,6), {target:()=>pos(1,6), tiles:placeSpots, icon:'ranger'})
  for (const [room,x] of [[1,5],[2,21]]) step(
    'Place a chest · room ' + room, 'The Consul places one treasure chest on a legal floor square in each room. Leave a clear approach for the heroes.',
    'Place the chest', () => { placeAt(x,6); if(room===2)roundStart() },
    { target:()=>pos(x,6), tiles:placementOptions, view:[x,6,8], icon:'chest' }
  )
  step(
    'Explore the board',
    'The Consul added one chest per room. Drag to pan and pinch or scroll to zoom. Try the room buttons, then find the square gold frame around the first Warrens. Towers stay put.',
    'Find the Warrens',
    null,
    { target: () => unit('tower'), icon: 'tower' }
  )

  chapter('Summon and roll', 'knuckle', close)
  step(
    'Spend skulls to spawn',
    'Heroes are on the map. Before anyone takes a turn, the Consul can spawn up to four skulls of 8-Bit monsters per point. Then roll initiative to see who chooses which side acts first.',
    'Knucklehead · 1 skull',
    null,
    { display: 'summon', icon: 'tower' }
  )
  step(
    'Place a Knucklehead',
    'A monster must fit beside its spawning point in sight. Blue shows the legal squares. Place it on the gold one to block the Paladin’s path.',
    'Spawn here',
    () => summon('knuckle', 6, 5),
    { tiles: () => spawns('knuckle'), target: () => pos(6, 5) }
  )
  step(
    'Spend the last three',
    'Add a two-skull Ironscale and a second Knucklehead. That uses all four skulls here. We’ll leave the second room quiet. Destroyed minions can return in later rounds while towers stand.',
    'Ironscale · 2 skulls', () => summon('iron',6,6),
    { icon:'iron', display:'budget', target:()=>pos(6,6), tiles:()=>spawns('iron') }
  )
  step(
    'One skull left', 'Place a second Knucklehead by the Warrens. This uses the last skull here. Leave the other room quiet for now.',
    'Knucklehead · 1 skull', () => { summon('knuckle',6,4); startInit() },
    { display:'budget', target:()=>pos(6,4), tiles:()=>spawns('knuckle') }
  )
  step(
    'Roll for initiative',
    'Roll WILL against the Knucklehead. Most stars wins. Heroes win ties. The Paladin has the edge here. His red die shows stars on four faces, while each blue die has stars on three. Green is strongest, with stars on five faces.',
    'Royal Paladin',
    (choice) => roll(choice ? ranger() : pal()),
    { display: 'initiative', alternative: 'Ranger', view: fieldView }
  )
  step(
    'Who goes first?',
    'The winner chooses which side starts. One hero takes a turn, then the Consul gets a group of monsters. Choose Heroes to secure the chest.',
    'Heroes first',
    () => {
      insist(g.lastRoll.win === 'H', 'initiative')
      first('H')
    },
    { display: 'initResult', icon: 'pal' }
  )

  chapter('Move and strike', 'pal', fieldView)
  step(
    'Select the Paladin',
    'You can switch heroes while you preview moves and targets. Your first move or action starts the activation. A gray portrait with a check means that hero has finished for the round.',
    'Select Royal Paladin',
    null,
    { target: pal }
  )
  step(
    'Step beside the chest',
    'Blue squares show legal moves. Take two steps toward the chest. Movement spends Speed, leaving your action points (AP) for skills. Run trades all AP for double Speed.',
    'Move here',
    () => { begin(pal()); walk(4, 5) },
    { target: () => pos(4, 5), tiles: () => [...paths(pal(), pal().speed).values()] }
  )
  step(
    'Open treasure',
    'An adjacent chest costs 1 AP to open. You can undo a move before taking another action. Opening a chest commits the move. Watch out for Boo Booty traps in other matches.',
    'Open chest · 1 AP',
    () => use('open', unit('chest')),
    { target: () => unit('chest'), icon: 'chest' }
  )
  step(
    'Equip Hero’s Regalia',
    'This relic adds one red Attack die and one red Armor die. It fits above the hero card. Weapons go left, armor right and items below. Equipping in a filled slot replaces the old card.',
    'Equip on Paladin',
    () => assign('card', pal()),
    { display: 'loot', target: pal }
  )
  step(
    'Raise Iron Halo',
    'The Paladin and allies within three visible squares gain a blue Armor die. The pale blue area moves with him until his next activation. Instant skills show their effects before you confirm.',
    'Use Iron Halo · 1 AP',
    () => use('halo', pal()),
    { display: 'halo' }
  )
  step(
    'Close the gap',
    'You can move between actions. Step onto the gold square next to the swordsman. Lava costs extra movement and can set you on Fire. Flying ignores terrain while crossing it.',
    'Move into melee',
    () => walk(5, 5),
    { tiles: pathsToWalk, target: () => pos(5, 5), view: close }
  )
  step(
    'Pick a melee target',
    'Melee normally reaches an adjacent square, including diagonals. Select the Knucklehead directly to your right. Back lets you redo this choice.',
    'Target Knucklehead',
    null,
    { target: enemy, targets: opponents('strike'), view: close }
  )
  step(
    'Compare dice',
    'Roll Attack against Armor. Back cancels this preview. Blue, red and green dice have different faces. A plain star is fixed. You must beat the defense to wound. Ties go to the defender.',
    'Confirm melee · 1 AP',
    () => use('strike', enemy(), diceWin),
    { versus: () => [pal(), enemy(), 'ATT'], view: close }
  )
  step(
    'One wound is enough',
    'A normal hit deals one wound, even if you win by several stars. This minion had just one HP. The wound advanced both Power and Loot. End the Paladin’s activation.',
    endLabel,
    end,
    { display: 'result', view: close }
  )

  chapter('Play the Consul', 'iron', close)
  step(
    'A fresh skull budget',
    'The Consul can activate up to four skulls of monsters this turn, across the whole dungeon. This is separate from spawning. Activate the Ironscale for two skulls.',
    'Activate Ironscale',
    () => begin(unit('iron')),
    { target: () => unit('iron') }
  )
  step(
    'Let the mob help',
    'The other Knucklehead can also reach the Paladin. Mob adds one blue die per other Mob model in melee with that target, up to three. Attack the Paladin.',
    'Melee · 1 AP',
    () => use('strike', pal(), [5, 4, 4]),
    { target: pal, versus: () => [actor(), pal(), 'ATT'] }
  )
  step(
    'Defend a hero',
    'Pause before defense to use a potion, or roll Armor now. Let this attack through to see how healing works. Iron Halo is still protecting the Paladin.',
    'Roll defense',
    () => example([3, 1, 1, 1], resolveAttack),
    { display: 'incoming', icon: 'pal' }
  )
  step(
    'Try a second attack',
    'The Ironscale has another AP. Attack again, then give the Paladin a chance to react. Monster wounds on heroes advance Power without advancing Loot.',
    'Melee · 1 AP',
    () => use('strike', pal(), [4, 4, 3]),
    { display: 'result', target: pal }
  )
  step(
    'Drink before defense',
    'The Paladin has already acted, but he can still spend his potion. Elixir restores up to three HP and removes all ailments. Select the wounded Paladin as the recipient.',
    'Elixir on Paladin',
    () => drink(pal(), 0, pal()),
    { display: 'heal', target: pal, icon: 'pal' }
  )
  step(
    'Keep the attack roll',
    'The potion costs one bottle and no AP. Resolve the attack that was already rolled. A spent hero can still defend.',
    'Roll defense',
    () => {
      example([1, 3, 1, 1], resolveAttack)
      end()
    },
    { display: 'incoming', icon: 'pal' }
  )
  step(
    'Use the remaining skulls',
    'The Ironscale is gray. Two skulls remain. The last Knucklehead costs one. Bring it in front of the Paladin. Even an ally that already acted can help Mob.',
    'Activate Knucklehead', () => begin(enemy()),
    { target: enemy, icon: 'knuckle' }
  )
  step(
    'Move the Knucklehead', 'Move one square to face the Paladin. The Ironscale can help with Mob even though it has finished acting.',
    'Move one square', () => walk(6,5), {target:()=>pos(6,5),tiles:pathsToWalk, icon:'knuckle'}
  )
  step(
    'A tie blocks the hit',
    'Try one final melee attack. Both sides will roll two stars in this example. Once every monster has acted, play returns to the remaining hero.',
    'Attack and end turn',
    () => {
      use('strike', pal(), [3, 3, 1, 1])
      example([3, 3, 1, 1], resolveAttack)
      end()
    },
    { target: pal, versus: () => [actor(), pal(), 'ATT'], icon: 'knuckle' }
  )
  chapter('Aim and recover', 'ranger', fieldView)
  step(
    'Check range before acting',
    'The Ranger is the last ready hero. Check her range from this square. It costs nothing and never includes possible moves.',
    'Show attack range',
    null,
    { target: ranger }
  )
  step(
    'Find a clear shot',
    'Gold squares show Missile range and sight. Walls block shots. Figures do not. Checking range leaves the Ranger ready.',
    'Close range preview',
    null,
    { reach: true }
  )
  step(
    'Boost Dexterity',
    'Use the Ranger’s Pixie Dust on herself. It adds a blue Dexterity die and grants Stealth. In a regular match, choose any eligible hero’s potion from Menu or from their abilities.',
    'Drink Pixie Dust',
    () => { begin(ranger()); drink(ranger(), 0, ranger()) },
    { target: ranger }
  )
  step(
    'Aim Sparkle Burst',
    'Choose the swordsman directly in front of the Paladin. A Burst spreads from the target. Basic missiles use Dexterity and spells usually use Will. Both normally face Armor.',
    'Aim at Knucklehead',
    () => {
      g.lessonAim = pos(6, 5)
    },
    { target: enemy, targets: opponents('sparkle') }
  )
  step(
    'Read the blast area',
    'Burst 1 covers the target and adjacent squares in sight. This attack spares allies. Dangerous attacks can also hit allies and yourself. In a match, use Adjust aim or Cancel before spending AP.',
    'Confirm Sparkle Burst · 2 AP',
    () => use('sparkle', enemy(), [0, 5, 0], g.lessonAim),
    { burst: true, view: close }
  )
  step(
    'Three targets, one roll',
    'The Ranger rolled once. Each target defended separately. Three stars beat all three defenses. Both monsters fell and the Warrens lost one HP. Combat plays each result in turn. Switch Auto off to step through them yourself.',
    'Resolve the rewards',
    null,
    { display: 'result', view: close }
  )
  step(
    'Refill a bottle',
    'A potion symbol on a wounding hero attack restores one bottle to an eligible hero. Give it to the Paladin. His Elixir will be available again.',
    'Refill Paladin',
    () => assign('p', pal()),
    { target: pal, icon: 'pal' }
  )
  step(
    'Spend a heart',
    'Use a heart to heal one wound or remove one status effect. The hero who rolled it determines whether Healer doubles it. Restore the Paladin’s missing HP.',
    'Heal 1',
    () => assign('h', pal()),
    { target: pal, display: 'heal', icon: 'pal' }
  )
  step(
    'Use the Loot reward',
    'The heroes’ third wound earned Loot. Give the Ranger a blue Dexterity die now or hold it for round end. A new card can also heal or clear a status. Only a relic can refill a potion.',
    'Equip rune',
    (i) => (i ? resolveDrop('hold') : assign('card', ranger())),
    { display: 'loot', target: ranger, alternative: 'Hold rune' }
  )
  step(
    'Finish round one',
    'You can leave an AP unused. Both sides have now acted. End the Ranger’s activation to finish the round. If you held the rune, equip it at round end.',
    endLabel,
    end
  )
  step(
    'Start a new round',
    'Ready marks reset and Loot returns to zero. Power carries over. Skull spaces on the Power track grant extra spawning skulls next round. Surviving towers can summon again.',
    'Begin round 2',
    () => {
      if (g.pending.length) assign('card', ranger())
      endRound()
    },
    { icon: 'tower', target:()=>g.pending.length?ranger():null,
      prompt:()=>g.pending.length?'Tap the Ranger to equip the held rune. This resolves your last reward and starts round two.':null }
  )
  step(
    'Stop reinforcements',
    'Each remaining tower has another four skulls. Removing one stops spawns there, but the others keep working. We’ll skip several turns to the final, damaged Warrens.',
    'Jump to the last tower',
    () => {
      insist(g.phase === 'spawn' && sites().length === 2, 'reinforcements')
      // A later checkpoint, not a new rule or an automatic attack.
      readyForCombat()
      g.round = 4
      g.power = 14
      sites()[1].hp = 0
      sites()[0].hp = 1
      pal().x = 6
      pal().y = 5
      first('H')
      begin(pal())
    },
    { icon: 'tower', display: 'budget' }
  )

  chapter('Defeat Rex', 'rex', lair)
  step(
    'Break the last tower',
    'Only one tower remains. It has one HP. Destroying the last site or reaching 15 Power brings in the mini-boss next round. This attack can do both.',
    'Attack Warrens · 1 AP',
    () => {
      use('strike', unit('tower'), diceWin)
      end()
      begin(ranger())
      end()
      endRound()
      insist(g.phase === 'bossPlace', 'boss arrival')
    },
    { target: () => unit('tower'), view: close, icon: 'pal' }
  )
  step(
    'Bring in the boss',
    'In this two-hero adventure the mini-boss is the final foe. Place Rex in the second room at least ten squares from both heroes. Normal spawning ends once the boss arrives.',
    'Place Rex',
    () => {
      deployBoss('rex', insist(exact(bossSquares(cards.rex), 17, 2), 'Rex base'))
      startInit()
    },
    { target: () => pos(17, 2, 2), view: [17.5, 3, 10] }
  )
  step(
    'Rally in the second room',
    'Rex covers four squares and has Reach 2. Skip the march through the hallway to practice a boss attack. The Consul will spend its four skulls to activate Rex.',
    'Jump to combat',
    () => {
      readyForCombat()
      g.round = 6
      Object.assign(pal(), pos(16, 3))
      Object.assign(ranger(), pos(13, 2))
      if(role==='C') { pal().hp=2; ranger().hp=1 }
      first('C')
      if(role!=='C')begin(rex())
    }
  )
  if(role==='C')step('Activate Rex','In this late battle the Paladin has 2 HP and the Ranger has 1 HP. Spend your four skulls to activate Rex. His large base covers four squares.','Activate Rex',()=>begin(rex()),{target:rex})
  step(
    'Thwomp the Paladin',
    'Rex can use Thwomp to push a target up to five squares on a wound. Try it on the Paladin. This example skips drinking a potion before defense.',
    'Thwomp · 1 AP',
    () => {
      use('thwomp', pal(), [5, 4, 3, 3])
      if (g.incoming) example([1, 1, 1], resolveAttack)
      insist(currentControl(), 'push')
    },
    { target: pal }
  )
  step(
    'Choose a push',
    'The attacking player picks the landing square. A Push moves the target farther away. A Pull brings it closer. Pick the gold landing square. In regular play you can also choose to stay.',
    'Push one square',
    () => {
      chooseControl(insist(exact(controlSpots(currentControl()), 15, 3), 'landing square'))
      if(role!=='C'){end();begin(pal())}
    },
    { target: () => pos(15, 3), tiles: () => controlSpots(currentControl()) }
  )
  step(
    'Get back in reach', 'Rex pushed you out of melee. Spend one Speed to step beside him again.',
    'Move to Rex', () => walk(16,3), { target:()=>pos(16,3),tiles:pathsToWalk,icon:'pal' }
  )
  step(
    'Target a large model',
    'The Paladin has stepped back into melee. Smite costs 2 AP. Only the near edge of Rex is in reach. Tap any of his four squares to select him. A legal square is used for the hit.',
    'Select Rex',
    (_, p) => {
      g.lessonAim = insist(focusSquare(pal(), 'smite', rex(), p), 'legal melee square')
    },
    { target: rex, icon: 'pal' }
  )
  step(
    'Smite the boss',
    'Smite adds a red Attack die. A wound applies Fire and Knockdown together. The far side of Rex is outside melee range, so the strike lands on the visible near edge.',
    'Confirm Smite · 2 AP',
    () => use('smite', rex(), [5, 4, 3, 3, 3], g.lessonAim),
    { icon: 'pal', attack: 'smite', versus: () => [pal(), rex(), 'ATT'] }
  )
  step(
    'Read both status icons',
    'Fire deals a wound at activation. Knockdown costs 1 AP to stand before moving or acting. Hold an icon in a match to read the effect. Spend the last AP on another hit.',
    'Melee and end activation',
    () => {
      use('strike', rex(), diceWin)
      end()
    },
    { display: 'status', target: rex, icon: 'pal' }
  )
  step(
    'Ready the Ranger', 'The Consul is out of ready models. Select the Ranger for your last activation.',
    'Select the Ranger', null, {target:ranger, icon:'ranger'}
  )
  step(
    'Bring Rex below half',
    'Rex has three of five HP left. With the Consul out of ready models, the Ranger acts. Shoot Rex to bring him below half health.',
    'Missile · 1 AP',
    () => {
      begin(ranger())
      use('missile', rex(), [5, 4, 3])
      insist(!g.relocate&&!g.timeout&&rex().hp===2, 'Delve health')
    },
    { target: rex, icon: 'ranger' }
  )
  step(
    'A reward for the third wound', 'Give your new Loot to the Paladin. Equipping an item costs no AP.',
    'Equip on Paladin', () => assign('card',pal()), { target:pal, display:'loot', icon:'pal' }
  )
  step(
    'The Delve boss stays put',
    'Rex is the mini-boss in this two-hero Delve. He has no Timeout, so he stays here with two HP and keeps his status counters. Your third wound also earned Loot. The Paladin equipped it.',
    'Check remaining AP',
    () => {
      insist(actor()===ranger()&&ranger().left===2, 'remaining shots')
    },
    { display: 'result' }
  )
  step(
    'Plan your last two shots',
    'The Ranger still has two AP. A Missile costs one AP, so two hits can end the fight now. If every hero falls first, the Consul wins.',
    'Check the firing line',
    () => {
      insist(targets(ranger(),'missile').includes(rex()),'Rex in range')
    },
    { view: [15.5, 3, 9] }
  )
  step(
    'Take the shot',
    'Shoot from the far side of the room. The Paladin does not block the shot. Although four squares belong to Rex, a single attack only resolves against him once.',
    'Fire Missile · 1 AP',
    () => use('missile', rex(), [5, 4, 3]),
    { view: [15.5, 3, 9], icon: 'ranger', target: rex }
  )
  step(
    'One wound left',
    'Take the final shot. A lethal hit ends the match immediately. There is no second boss or extra wave after victory.',
    'Defeat Rex',
    () => {
      use('missile', rex(), [5, 4, 3])
      insist(g.winner === 'Heroes', 'victory')
    },
    { view: [15.5, 3, 9], icon: 'ranger', target: rex, display: 'result' }
  )
  step(
    'Victory!',
    'You guided both sides through an 8-Bit match. In a three- or five-hero game, check the Dungeon Boss’s Adventure Effects for dungeon hazards, entry effects and Timeout summons. Use the Rulebook on the title screen for diagrams and exceptions.',
    'Back to main menu',
    null,
    { display: 'victory', view: [15.5, 3, 9], icon: 'pal' }
  )
  // The other side uses the same legal moves and fixed dice as the full match.
  // Apply them on entering a recap so Back, replay and chapter selection agree.
  function section(title){
    const i=lessons.findIndex(l=>l.title===title)
    insist(i>=0,'missing section '+title)
    return i
  }
  function recap(from,to,title,body,icon,view,display){
    const i=section(from), list=lessons.slice(i,section(to)+1)
    insist(list.length&&list.every(l=>l.chapter===list[0].chapter),'recap '+from)
    const observe=()=>{
      for(const l of list){
        const p=l.target?.()
        l.run?.(0,p&&{x:p.x,y:p.y})
      }
    }
    lessons.splice(i,list.length,{chapter:list[0].chapter,title,body,icon,view,display,action:'Continue',observe})
  }
  if(role==='H'){
    chapters[3].title='Defend the party'
    lessons[0].body='Lead the Paladin and Ranger. You make the hero moves. Watch the Consul between turns. This 2011 practice match uses preset rolls and keeps your regular save separate.'
    recap('Place the Warrens · room 1','Place the Warrens · room 2','The Consul sets up','One spawning point now stands in each room. These Warrens can bring in reinforcements every round until you destroy them. You choose where the party enters.','tower',map)
    recap('Place a chest · room 1','Place a chest · room 2','Two chests appear','The Consul placed a chest in each room after the heroes entered. Look for the chest just ahead of the Paladin.','chest',fieldView)
    recap('Spend skulls to spawn','One skull left','Monsters before initiative','Your party entered first. Before either side takes a turn, the Consul can spawn up to four skulls of 8-Bit monsters per point. Here one Ironscale and two Knuckleheads used four. Now roll initiative.','tower',close,'budget')
    recap('A fresh skull budget','Let the mob help','Ironscale attacks','The Consul spent two of four activation skulls on the Ironscale. Mob adds a blue die because the Knucklehead can also reach your Paladin. Now defend.','iron',close,'incoming')
    recap('Try a second attack','Try a second attack','Another swing','The Ironscale spent its last AP to strike again. You can drink a potion before rolling defense, even after your hero has acted.','iron',close,'incoming')
    recap('Use the remaining skulls','A tie blocks the hit','The Paladin holds','The Consul spent one more skull on a Knucklehead. It moved and attacked. Both sides rolled two stars. A tie blocks the hit.','knuckle',close,'result')
    recap('Bring in the boss','Bring in the boss','Rex arrives','The Consul placed Rex at least ten squares from both heroes. With two heroes the mini-boss is your final foe. Normal spawning ends here.','rex',[17.5,3,10])
    recap('Thwomp the Paladin','Choose a push','Rex pushes you back','Thwomp wounded the Paladin. The Consul chose to push him one square away. The Paladin is up next. Step back within melee reach before you attack.','rex',lair,'result')
    lessons.at(-1).body='Your party defeated Rex. In a larger game check the Dungeon Boss’s Adventure Effects for hazards, entry effects and Timeout summons. Try the Consul tutorial to command the monsters.'
  }
  if(role==='C'){
    Object.assign(lessons[0],{title:'Guard the dungeon',body:'Command the Kobolds and Rex against two heroes. You make the Consul moves. The heroes follow a scripted turn. This 2011 practice match uses preset rolls and leaves your save untouched.',action:'Meet the Kobolds',icon:'rex'})
    Object.assign(lessons[1],{title:'Read a monster card',body:'Open either monster card. A Knucklehead costs one skull and an Ironscale costs two. Compare their Attack and Armor dice before placing your Warrens.',action:'Place the Warrens',icon:'iron'})
    recap('Choose the entrance','Cover the other flank','The heroes enter','The party chose START within four squares of an open hallway. The heroes took adjacent squares. Now place the treasure before spawning monsters.','ranger',fieldView)
    Object.assign(lessons[section('Roll for initiative')],{target:enemy,alternative:null,action:'Roll for the Consul',body:'Pick the gold Knucklehead to roll WILL against the Paladin. Each blue die has stars on three faces, red on four and green on five. The Paladin’s red die gives him an edge over your two blue dice. The heroes win ties.'})
    recap('Who goes first?','Who goes first?','The heroes choose','The heroes won initiative and chose to act first. Each hero turn activates one model. Your turn activates up to four skulls of monsters.','pal',fieldView,'initResult')
    recap('Select the Paladin','Raise Iron Halo','The Paladin opens a chest','The Paladin moved, spent 1 AP on the chest, equipped Hero’s Regalia and spent another AP on Iron Halo. The aura adds a blue Armor die to nearby allies.','pal',fieldView)
    recap('Close the gap','One wound is enough','One Kobold falls','The Paladin closed in and hit a Knucklehead. That wound advanced Power and Loot. Your other Knucklehead can still help the Ironscale attack.','knuckle',close,'result')
    recap('Defend a hero','Defend a hero','The attack lands','The Paladin rolled fewer stars and took a wound. Wounds to heroes advance Power, but only wounded monsters advance Loot.','iron',close,'result')
    recap('Drink before defense','Keep the attack roll','Elixir before defense','The Paladin drank Elixir before rolling Armor. It healed the first wound. Your second attack still landed. The Ironscale has spent both AP.','pal',close,'result')
    recap('Check range before acting','Three targets, one roll','The Ranger fires','The Ranger used Pixie Dust and Sparkle Burst. All three targets defended separately. Both Kobolds fell and the Warrens took a wound. Spreading out can limit the damage.','ranger',fieldView,'result')
    recap('Refill a bottle','Finish round one','The heroes collect Loot','A potion and a heart restored the Paladin. The Ranger equipped a Rune. Next round you can replace defeated monsters while your Warrens still stand.','ranger',fieldView)
    recap('Break the last tower','Break the last tower','The last Warrens falls','The Paladin destroyed the final spawning point. In a two-hero game this summons your mini-boss next round. Place Rex to defend the dungeon.','tower',close)
    lessons.splice(section('Get back in reach'))
    function hitHero(t){
      use('strike',t,[5,5,5,5])
      if(g.incoming)example([1,1,1,1],resolveAttack)
      insist(!t.hp,'hero defeated')
    }
    step('Use Reach 2','You pushed the Paladin one square. Rex can still reach him from two squares away. Spend 1 AP to take his last HP.','Attack the Paladin',()=>hitHero(pal()),{target:pal,targets:opponents('strike')})
    step('Move the large base','Rex still has Speed and one AP. Move his entire base two squares toward the Ranger. All four squares must fit.','Move Rex',()=>walk(15,2),{target:()=>pos(15,2,2),tiles:pathsToWalk,view:[15.5,3,9]})
    step('Finish the battle','The Ranger has one HP. A melee attack in Reach ignores the protection her Stealth grants against distant shots. Spend your final AP.','Attack the Ranger',()=>{hitHero(ranger());insist(g.winner==='Consul','consul victory')},{target:ranger,targets:opponents('strike'),view:[15.5,3,9]})
    step('Dungeon defended!','Rex defeated both heroes. Try the Heroes tutorial to learn how to open chests, use powers and break through the Kobolds.','Back to main menu',null,{display:'victory',view:[15.5,3,9],icon:'rex'})
    chapters[2].title='The heroes strike'
    chapters[4].title='Reinforcements'
    chapters.at(-1).title='Command Rex'
  }
  chapters.forEach((c,i)=>c.index=lessons.findIndex(l=>l.chapter===i))
  return { lessons, chapters, reset }
}
