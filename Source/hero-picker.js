// Role and playstyle introductions accompany the live hero profiles.
const heroGuide = {
  ...travelerGuide,
  celestial:['Flying archer','Fly across rough ground and pick off a target behind cover with Heart Seeker. Keep your distance to use Missile.'],
  sister:['Battle healer','Strike undead in a cross with your hammer, or line allies up for healing and a clean slate.'],
  wilding:['Vampire hunter','Control the fight from two squares away. Weaken enemies with Holy Water before using Holy Oil.'],
  wilder:['Werewolf','Sweep a row of targets with Shag Fest. Watch your allies and beware of Magic.'],
  toad:['Shapeshift','An adjacent ally can spend 1 AP to turn you back.'],
  pal: [
    'Guardian',
    'First through the door, last to leave. Keep allies close for Iron Halo, then knock a dangerous enemy down with Smite.'
  ],
  mage: [
    'Fire mage',
    'A pyromancer with a surprising talent for first aid. Burn a distant target with Magma Strike or punish a crowd that gets too close.'
  ],
  ranger: [
    'Archer',
    'A patient sharpshooter who travels light. Stay out of melee, pick off clustered enemies and clear an ally’s ailments with Herbalist.'
  ],
  druid: [
    'Shapeshifter',
    'A calm keeper of the woods with a short temper. Slow a group with vines, then turn into Angry Bear when the fight gets close.'
  ],
  bear: [
    'Brawler',
    'The Druid’s much less patient side. Take up four squares, knock enemies down and pin them in place with a crushing hug.'
  ],
  fighter: [
    'Defender',
    'A stubborn shield for the front line. Pull monsters away from fragile allies, then cleave through the crowd. Give friends room to duck.'
  ],
  barbarian: [
    'Brawler',
    'Happiest in the thick of a fight. Take a free Berserk swing or commit to Rage and strike as you move from foe to foe.'
  ],
  hex: [
    'Curse caster',
    'A cunning spellcaster who picks enemies apart. Weaken a hard hitter or soften a tough target’s armor before the party attacks.'
  ],
  rogue: [
    'Assassin',
    'A slippery opportunist who makes her own cover. Slip past danger with a teleport or spend a full turn on one devastating Backstab.'
  ],
  ruby: [
    'Support mage',
    'A generous princess with a knack for lucky finds. Strengthen an ally’s sword or spells, patch up wounds and redraw disappointing loot.'
  ],
  sapper: [
    'Heavy hitter',
    'A fearless hammer wielder who likes a little distance. Knock down enemies in a cross or land a heavy blow on a single threat.'
  ],
  scout: [
    'Skirmisher',
    'A resourceful treasure hunter. Fetch a chest with the Boomerang or lob a grenade into a crowd. Keep allies clear of the blast.'
  ]
}

// Translate the shortest printed keywords in the picker for first-time players.
function partySkill(hero, id, config=setup) {
  const effect = mods[id]?.fx
  switch (id) {
    case 'strike':
      return hero.reach ? 'Strike an enemy within ' + hero.reach + ' squares.' : skillDescription(hero, id, config)
    case 'shift':
      if(hero.type==='wilding'||hero.name==='Von Wilding')return 'Change into Von Wilder on an overlapping 2×2 base. Keep equipment and counters.'
      if(hero.type==='wilder'||hero.name==='Von Wilder')return 'Return to Von Wilding on one square of this base. Keep equipment and counters.'
      return 'Switch between the Druid (1×1) and Angry Bear (2×2). The bases must overlap.'
    case 'frozen':
    case 'hobbled':
    case 'broken':
      return 'Add a blue Will die. A wound inflicts ' + effect + '. ' + afflict[effect]
    case 'thorn':
      return 'Burst 1 hits the target and adjacent enemies. Wounded enemies suffer Slow and move at half speed, rounded up.'
    case 'hug':
      return 'A wounded enemy becomes Immobile and Weak. It cannot move and loses its highest Attack die.'
    case 'charge':
      return 'Add a red Attack die. Knock down the target on a wound.'
    case 'curse':
      return 'Roll Attack against the Will of each visible enemy within 3 squares. Pull each one you beat up to 3 squares toward you. This deals no wounds.'
    case 'cleave':
      return 'Sweep the three squares along one side of your base. Allies in the way can be hit too.'
    case 'stab':
    case 'pow':
      return (
        'Add a ' +
        (mods[id].extra === 'G' ? 'green' : 'red') +
        ' Attack die. Massive Damage deals two wounds on a hit.'
      )
    case 'hammer':
      return 'Strike in a cross extending two squares in each direction. Wounded enemies are knocked down.'
    case 'acorn':
      return 'Burst 1 hits the target and adjacent models, including allies. A wound causes Knockdown.'
    case 'rubyMagic':
      return 'Cast a spell at one visible enemy using Will.'
    case 'bow':
      return 'Shoot a visible enemy within range using Dexterity.'
    case 'favor':
    case 'token':
      return 'Give a friendly model one extra blue ' + (id === 'favor' ? 'Attack' : 'Will') + ' die.'
    case 'kiss':
      return 'Restore 1 HP to a friendly model.'
    default:
      return skillDescription(hero, id, config)
  }
}

function partyCard(k, config = setup) {
  const hero = profileFor(k,config),
    [role, baseBlurb] = heroGuide[k]
  const classicBlurb=usesConversions(config)&&({
    ruby:'Strengthen allies, help them recover with Regenerate and exchange gear between two heroes.',
    scout:'Fire an Acorn Bomb at a group or pull a chest within reach with Boomerang. Keep allies clear of the blast.',
    sister:'Attack in a cross with Judgement or heal nearby allies with Purification.',
    wilder:'Sweep enemies in front of your large base. Drink Lycanthropy to recover wounds.'
  })[k]
  const blurb=classicBlurb||baseBlurb
  const form = ['druid','bear','wilding','wilder'].includes(k)
  const line = (label, detail, cost, kind, note, code) =>
    '<button type="button" aria-haspopup="dialog" data-explain="'+code+'" class="pickLine ' +
    kind +
    '"><i>' +
    cost +
    '</i><div><strong>' +
    label +
    '</strong>' +
    (note ? '<em>' + note + '</em>' : '') +
    '<p>' +
    detail +
    '</p></div><span aria-hidden="true" class="studyArrow">›</span></button>'
  const attributes = { ATT: 'Attack', ARM: 'Armor', WILL: 'Will', DEX: 'Dexterity' }
  const skills = list(['strike', ...hero.abilities], (id) => {
    const [name, cost, stat] = actions[id]
    const d = printedReach({ ...hero, buff: [] }, id)
    const note = [stat ? attributes[stat] : '', d ? 'Range ' + d : ''].filter(Boolean).join(' · ')
    const text = partySkill(hero, id, config)
    return line(name, text, cost, stat ? 'attack' : 'support', cost + ' AP' + (note ? ' · ' + note : ''), id)
  })
  const potions = list(brewsFor(k,config), ([name, cost, desc],i) =>
    line(name, usesConversions(config)&&convertedPotions[k]?desc:potionNotes[name]?.[1] || desc, flaskMark, 'elixir', cost + (cost===1?' potion':' potions'),'potion-'+i)
  )
  const perks = traits(k,config).filter((t) => !/^(Magic|Missile) \d/.test(t))
  return (
    '<article class="pickCard" data-form="' +
    k +
    '">' +
    '<div class="pickName"><div><small>' +
    role +
    ' · ' +
    hero.n +
    '×' +
    hero.n +
    ' base · ' + heroBoxName(k) + '</small><h3>' +
    hero.name +
    '</h3></div>' +
    (form
      ? btn(
          'previewHero ' + shiftTarget({type:k}),
          k==='wilding'?'Wolf form':k==='wilder'?'Human form':k === 'bear' ? 'Druid form' : 'Bear form',
          'changeForm'
        )
      : '') +
    '</div><div class="pickArt">' +
    art('figure-' + k, 'pickModel') +
    '<div class="pickStats">' +
    list(stats, (s) => '<div><b>' + attributes[s] + '</b>' + poolView(hero[s]) + '</div>') +
    '</div></div><div class="pickValues"><span>♥ ' +
    hero.hp +
    ' HP</span><span>' +
    hero.speed +
    ' Speed</span><span>' +
    hero.ap +
    ' AP</span><span>' +
    flaskMark +
    ' ' +
    Math.min(config.potions, hero.cap) +
    ' / ' +
    hero.cap +
    '</span></div>'+clanPicker(k)+'<p class="pickIntro">' +
    blurb +
    '</p>' +
    skills +
    potions +
    list(perks, (t,i) =>
      line(
        t,
        (t === 'Fire' || t === hero.inflict ? 'Inflict on a wound. ' : '') + explainTrait(t),
        '◆',
        'passive',
        'Trait','trait-'+i
      )
    ) +
    '</article>'
  )
}

function chooseParty() {
  const available = draftRoster(setup)
  const rosterRow = (k) =>
    '<div class="pickItem" data-key="' +
    k +
    '">' +
    btn(
      'previewHero ' + k,
      (ART['shelf-'+k]||ART['atlas-'+k+'card']?'<i class="portraitCrop">'+art(ART['shelf-'+k]?'shelf-'+k:'atlas-'+k+'card')+'</i>':art('figure-'+k)) + '<span>' + profiles[k].name + '<small>' + heroGuide[k][0] + '</small></span>',
      'pickLook',
      false,
      'Read ' + profiles[k].name
    ) +
    btn('team ' + k, '+', 'pickQuick') +
    '</div>'
  show(
    'Choose your heroes',
    '<div class="pickSetup">' +
      btn('heroLibrary',setup.allHeroes?'Selected sets':'Choose from all','cutGem browseAll') +
      btn(
        'backParty',
        '‹ ' + (kingRules(setup)?size+' heroes':{ 2: '8-Bit', 3: '16-Bit', 5: 'Super!' }[size]),
        'plain gold',
        false,
        'Change size'
      ) +
      btn('changeTeam', 'Change side', 'plain sky') +
      check('speed', 'Fast computer turns', quick) +
      '</div><div class="pickBody"><div class="pickList">' +
      btn('cycleHero -1', '‹', 'cyclePick', false, 'Previous hero') +
      '<div class="partygrid" aria-label="Hero roster">' +
      list(available, rosterRow) +
      '</div>' +
      btn('cycleHero 1', '›', 'cyclePick', false, 'Next hero') +
      '</div><div id="pickDetail" tabindex="0" aria-label="Hero card"></div></div>' +
      '<div class="pickParty"><strong id="pickCount" aria-live="polite"></strong><div id="pickSlots"></div></div>' +
      '<div class="buttons startButtons"><button id="pickToggle"></button>' +
      btn('new', setup.role === 'both' ? 'Consul forces →' : 'Dungeon tiles →', 'primary', true) +
      '</div>',
    true
  )
  modal.classList.add('heroPicker','court')
  modal.querySelector('.title').innerHTML=courtTitle('Choose heroes','rangerart','rogueart')+btn('close','×','exitCourt',false,'Close')
  const library=modal.querySelector('.browseAll')
  library.setAttribute('aria-pressed',String(!!setup.allHeroes))
  library.title=setup.allHeroes?'Return to selected sets. Keep recruited guests.':'Browse every hero. The Consul keeps the selected sets.'
  hydrate(modal.querySelector('.title'))
  modal.onchange = (e) => {
    if (e.target.id === 'speed') quick = e.target.checked
  }
  modal.querySelector('.stack').onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    cycleHero(e.key === 'ArrowRight' ? 1 : -1)
  }
  previewHero(setup.team[0] || available[0])
}

function cycleHero(delta) {
  const k = $('pickDetail').dataset.hero
  const keys = draftRoster(setup)
  previewHero(keys[(keys.indexOf(k) + delta + keys.length) % keys.length])
}
function previewHero(form) {
  const k = form === 'bear' ? 'druid' : form==='wilder'?'wilding':form
  const detail = $('pickDetail')
  if (!detail || (!draftRoster(setup).includes(k) && !setup.team.includes(k))) return
  if (detail.firstElementChild?.dataset.form !== form) {
    detail.dataset.hero = k
    detail.innerHTML = partyCard(form)
    hydrate(detail)
    detail.scrollTop = 0
  }
  const roomFor=key=>profiles[key].n!==2||setup.team.filter(id=>profiles[id].n===2).length<4
  const full = setup.team.length === size,
    included = setup.team.includes(k)
  for (const row of modal.querySelectorAll('.pickItem')) {
    const key = row.dataset.key,
      picked = setup.team.includes(key)
    row.classList.toggle('viewed', key === k)
    row.classList.toggle('inParty', picked)
    row.firstElementChild.setAttribute('aria-pressed', key === k)
    const toggle = row.lastElementChild
    toggle.innerText = picked ? '✓' : '+'
    toggle.disabled = !picked && (full||!roomFor(key))
    toggle.title = (picked ? 'Remove ' : 'Add ') + profiles[key].name
    toggle.setAttribute('aria-label', toggle.title)
    if (key === k) row.scrollIntoView({ block: 'nearest', inline: 'center' })
  }
  $('pickCount').textContent = 'Party  ' + setup.team.length + ' / ' + size
  $('pickSlots').innerHTML = list(
    Array.from({ length: size }, (_, i) => setup.team[i]),
    (key) =>
      key
        ? btn(
            'previewHero ' + key,
            art('figure-' + key, '', profiles[key].name),
            key === k ? 'active' : '',
            false,
            profiles[key].name
          )
        : '<i>◆</i>'
  )
  hydrate($('pickSlots'))
  const toggle = $('pickToggle')
  toggle.dataset.do = 'team ' + k
  toggle.textContent = included
    ? 'Remove from party'
    : !roomFor(k)?'Start area full for large bases':full
      ? 'Party full'
      : form==='wilder'?'Add Von Wilding':form === 'bear'
        ? 'Add Druid'
        : 'Add to party'
  toggle.disabled = (full||!roomFor(k)) && !included
  toggle.className = full ? '' : included ? 'picked' : 'primary'
  modal.querySelector('[data-do="new"]').disabled = !full
}
function toggleParty(k) {
  const detail = $('pickDetail')
  if (!detail || (!draftRoster(setup).includes(k) && !setup.team.includes(k))) return
  if (setup.team.includes(k)) setup.team = setup.team.filter((id) => id !== k)
  else if (setup.team.length < size && (profiles[k].n!==2||setup.team.filter(id=>profiles[id].n===2).length<4)) setup.team.push(k)
  setup.guests=setup.team.filter(id=>!boxPool(setup.boxes).heroes.includes(id))
  fitBoxChoices(setup,size)
  if(!draftRoster(setup).includes(k)&&!setup.team.includes(k))return previewHero(draftRoster(setup)[0])
  previewHero(detail.dataset.hero === k ? detail.firstElementChild.dataset.form : k)
}
