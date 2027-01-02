// All table art is drawn here or rendered from the Blender miniatures.
const svg = (w, h, s) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '" viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '">' +
      s +
      '</svg>'
  )
const inkText = (x, y, n, label, color = '#fff', border = 'none') =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" text-anchor="middle" fill="' +
  color +
  '" stroke="' +
  border +
  '" stroke-width="2" paint-order="stroke" font-family="Segoe UI, Arial" font-size="' +
  n +
  '" font-weight="900">' +
  label +
  '</text>'
const heartPath = 'M50 90 Q-9 50 10 23 Q27 2 50 22 Q73 2 90 23 Q109 50 50 90'
const bottlePath = 'M35 6 H65 V17 H60 V31 C102 49 89 95 50 95 C11 95 -2 49 40 31 V17 H35 Z'
const palette = { B: '#216acb', R: '#ca3c37', G: '#29915c' }
function dieFace(col, v) {
  let s =
    '<defs><linearGradient x2="0.25" y2="1" id="m"><stop stop-color="' +
    palette[col] +
    '"/><stop offset="1" stop-color="' +
    palette[col] +
    '" stop-opacity=".46"/></linearGradient></defs><rect width="100" height="100" rx="19" fill="#050d21"/><rect x="3" y="3" width="94" height="94" rx="16" stroke="' +
    palette[col] +
    '" stroke-width="6" fill="url(#m)"/><path d="M12 21Q13 9 27 9 H80" fill="none" stroke="white" opacity=".48" stroke-width="4"/>'
  if (typeof v === 'string') {
    for (let i = 0; i < v.length; i++) {
      s +=
        '<path transform="translate(' +
        (v.length === 1 ? '12 11' : i * 42 + 4 + ' 25') +
        ') scale(' +
        (v.length === 1 ? 0.76 : 0.5) +
        ')" d="' +
        (v[i] === 'h' ? heartPath : bottlePath) +
        '" fill="' +
        (v[i] === 'h' ? '#ff4673' : '#f166ff') +
        '" stroke="white" stroke-width="5"/>'
    }
  } else
    for (const [x, y] of [
      [],
      [[50, 50]],
      [
        [30, 32],
        [69, 67]
      ],
      [
        [50, 28],
        [29, 68],
        [72, 68]
      ],
      [
        [29, 29],
        [70, 29],
        [29, 71],
        [70, 71]
      ]
    ][v]) {
      s +=
        '<path transform="translate(' +
        x +
        ' ' +
        y +
        ') scale(' +
        (v === 1 ? 1.5 : 0.88) +
        ')" d="M0 -23 6 -7 22 -7 10 4 14 21 0 12 -14 21 -10 4 -22 -7 -6 -7 Z" fill="#fffdf0"/>'
    }
  return svg(100, 100, s)
}
function makeArt() {
  // Three Classic counters. Broken shield, cursed blade and ice crystal.
  for(const [name,bg,shape] of [
    ['Bane','#862249','M50 16 78 25 73 55 56 76 60 54 49 51 61 31 43 51 52 58 45 78 26 56 21 25Z'],
    ['Hex','#663287','M73 14 84 13 78 32 48 60 58 71 52 77 42 67 26 84 17 75 34 59 22 47 29 41 40 52 60 24ZM18 19 25 23 33 17 31 28 38 33 27 33 21 40 22 30 15 26Z'],
    ['Ice','#23639b','M50 12 74 42 54 83 55 42ZM46 16 45 39 48 79 24 42ZM21 48 39 75 19 60ZM79 48 62 75 82 60Z']
  ])ART['status-'+name]=svg(100,100,'<path d="M50 3 95 28 88 72 50 97 12 72 5 28Z" fill="'+bg+'" stroke="#f2d791" stroke-width="5"/><path fill="#fff7da" d="'+shape+'"/>')
  for(const [i,name] of ['Vulnerable-Magic','Vulnerable-Holy'].entries())
    ART['status-'+name]=svg(100,100,'<path d="M50 2 96 28 88 71 50 98 12 71 4 28Z" fill="'+(i?'#aa5d16':'#533483')+'" stroke="#f2d791" stroke-width="5"/>'+inkText(50,68,52,i?'H':'M'))
  for (const [alias,key] of Object.entries(sharedCast)) ART['figure-'+alias]=ART['figure-'+key]
  for (const k in profiles) {
    ART[k] = ART['figure-' + k]
    for(const face of ['card','back'])if(ART['atlas-'+k+face])ART[k+face]=ART['atlas-'+k+face]
  }
  for(const c of [...loot,...relics])if(c.scan)ART[c.img]=ART['atlas-'+c.scan]
  for (const t of tiles) ART[t] = forestTiles.includes(t)? ART['atlas-'+(t-5000)+'-0']: floorArt(t).toDataURL('image/webp', 0.92)
  for (const [i, k] of Object.keys(palette).entries())
    faces[k].forEach((v, j) => (ART['d' + (i * 6 + j)] = dieFace(k, v)))
  for (const [i, k] of Object.keys(afflict).entries()) ART['status' + i] = ART['status-' + k]
  ART.crest = svg(
    320,
    150,
    '<path fill="#122858" stroke="#f7af52" stroke-width="4" d="M22 35 160 7 298 35 284 111 160 143 36 111Z"/>' +
      inkText(160, 46, 36, 'SUPER', '#ffe59b', '#12101a') +
      inkText(160, 89, 53, 'DUNGEON', '#fff6d4', '#080d1d') +
      inkText(160, 125, 40, 'EXPLORE', '#ffab4d', '#0e1127')
  )
  ART.cover = ART['figure-pal']
  for (let [key, name, color] of [
    ['loot', 'LOOT', '#22539b'],
    ['treasure', 'TREASURE', '#b73d24'],
    ['terrain', 'TERRAIN', '#066965']
  ]) {
    let detail = ''
    for (let i = 0; i < 16; i++)
      detail +=
        '<path d="M100 118 78 9 121 9Z" fill="#ffe394" opacity=".12" transform="rotate(' +
        i * 22.5 +
        ' 100 118)"/>'
    if (key !== 'terrain') {
      continue
    }
    ART[key] = svg(
      200,
      284,
      '<rect x="3" y="3" width="194" height="278" rx="12" stroke="#e9b15c" stroke-width="6" fill="' +
        color +
        '"/><rect x="12" y="12" width="176" height="260" rx="6" stroke="#e7b979" stroke-width="2" fill="none"/>' +
        detail +
        '<path d="M100 40 162 106 100 188 38 106Z" fill="#152040" stroke="#ffda80" stroke-width="4"/><path d="M100 57 137 108 100 168 63 108Z" fill="' +
        color +
        '" stroke="#ffe6a5" stroke-width="3"/>' +
        inkText(100, 123, 48, '✦', '#ffecb1') +
        inkText(100, 236, name.length > 6 ? 27 : 40, name, '#fff2c1', '#110f26')
    )
  }
}
makeArt()
const ruleText = {
  'Bone Pile':'On destruction leave a counter. Stomp one under your base for 2 Speed or Raise it as a Rattle Bone.',
  'Risen':'Only enters play through Raise.',
  'Host':'Spawn a second adjacent Skullbat for free. Activate two for one skull, one at a time.',
  'Undead':'Subject to Holy and Ghastly Vigor.',
  'Blood Drinker':'Each heart on a successful attack heals one wound.',
  'Small':'Only melee attacks can target this model.',
  'Surefoot':'Ignore difficult terrain.',
  'Smooches':'An adjacent ally can spend one action point to restore this hero.',
  'Potion 1':'Starts with a single potion that only this Witch can use.',
  'Vulnerable to Magic':'Discard the highest defense die against Magic.',
  Augment: 'Affects friendly models, including the user. Pick a friendly target if the ability asks for one.',
  Aura: 'An ongoing area centered on the user. It moves with the user and expires at their next activation. Identical auras do not stack.',
  Burst:
    'Affects the target and models within the listed distance of it. Roll one attack and defend separately for each affected model.',
  Wave: 'Affects the area around the user out to the stated distance.',
  Cross: 'Extends in straight lines along rows and columns, excluding diagonals.',
  Lance: 'Extends in a straight line away from the user, as wide as its base.',
  Spray: 'Widens in a V as it travels away from the user.',
  Sweep: 'Choose a side. Hit X rows out from that edge, extending one square past each end.',
  Dangerous: 'Friendly models in the area can also take damage.',
  Knockdown: afflict.Knockdown,
  Fire: afflict.Fire,
  Remedy: 'Remove every status effect counter.',
  Healer:
    'When this hero wounds an enemy, each heart they roll gives the party two hearts. Sacrificing gear still gives one benefit.',
  Holy: 'Reroll a single attack die against undead or demons.',
  Mob: 'Gain a blue melee ATT die for each other Mob model in melee with the target, up to three.',
  Tough: 'At the beginning of activation recover one wound before applying status effects.',
  Berserk: 'One free melee attack during activation. Cannot combine it with Rage.',
  Dodge: 'May defend with DEX unless suffering Knockdown, Immobile or Slow.',
  Luck: 'Swap a heart or potion reward, or choose one of two Treasure cards.',
  Stealth: 'When targeted at range, roll DEX and reduce the attack range by the result.',
  Fly: 'May move through enemies and ignores tile effects and difficult terrain.',
  Backlash: 'If the defense beats the attack, the attacker takes one wound without advancing Power.',
  Turtle:
    'Enter Shell before defense for two fixed armor stars and status immunity. Movement and actions resume at the next activation.',
  Burrow: 'Replace movement with a jump of up to six squares and remove status effects.',
  'Massive Damage': 'Deal two wounds on a successful attack.',
  Missile: 'Roll DEX against a visible enemy within range.',
  Magic: 'Roll WILL against a visible target within range.',
  ...afflict
}
const how = (k) => ruleText[k] || ''
// Basic attacks from printed keywords become buttons only when playing the model.
const basicRanged = ['batmagic','magic', 'rubyMagic', 'sling', 'missile']
function traits(k,config=g?.setup) {
  const q = profileFor(k,config),
    ar = ['healer', 'mob', 'tough', 'fly', 'stealth', 'dodge', 'turtle', 'burrow', 'backlash']
      .filter((t) => q[t])
      .map((t) => t[0].toUpperCase() + t.slice(1))
  for (const id of q.abilities || [])
    if (basicRanged.includes(id)) ar.push(actions[id][0] + ' ' + actions[id][3])
  if (k === 'pal'||q.holy) ar.push('Holy')
  if(q.undead)ar.push('Undead')
  if(q.demon)ar.push('Demon')
  if(q.bones)ar.push('Bone Pile')
  if(q.blood)ar.push('Blood Drinker')
  if(q.surefoot)ar.push('Surefoot')
  if(q.host)ar.push('Host','Insignificant')
  if(q.risen)ar.push('Risen')
  if(q.small)ar.push('Small',...(k==='gel'?[]:['Smooches']))
  if(q.insignificant&&!q.host)ar.push('Insignificant')
  if(q.sidestep)ar.push('Sidestep')
  if(k==='wilding'&&usesConversions(config))ar.push('Potion Master')
  if(q.vulnerable)ar.push('Vulnerable to '+q.vulnerable)
  if(k==='witch')ar.push('Potion 1')
  if(k==='nocturne')ar.push('Berserk')
  if (k === 'rogue'||q.lucky) ar.push('Luck')
  if (k === 'barbarian') ar.push('Berserk')
  if (q.reach) ar.push('Reach ' + q.reach)
  if (q.burn) ar.push('Fire')
  if (q.inflict) ar.push(q.inflict)
  if (q.imm) ar.push('Immune to ' + q.imm.map((i) => (i === 'all' ? 'status effects' : i)).join(' and '))
  if (q.cold) ar.push('Vulnerable to Cold')
  return ar
}
const insignificantHelp = () => kingRules(g.setup)
  ? 'Can activate for free on a tile with a hero. Defeating this model gives no Loot.'
  : 'A melee wound against this model grants a free melee attack. Its wounds do not advance Power.'
const explainTrait = (t) =>
  t==='Insignificant'?insignificantHelp():
  t==='Sidestep'?'After winning a defense roll, you may move one square immediately.':
  t==='Potion Master'?'You may use one additional potion during your activation.':
  how(t) ||
  (t.startsWith('Magic ')
    ? 'Basic ranged attack using WILL (page 31).'
    : t.startsWith('Missile ')
      ? 'Basic ranged attack using DEX against a visible enemy (page 31).'
      : t.startsWith('Immune')
        ? 'Ignore the listed effects.'
        : t.startsWith('Reach')
          ? 'Make melee attacks up to the printed distance.'
          : 'Cold deals an additional wound.')
const gearEffect = (c) =>
  c.fx?.startsWith('-')
    ? 'Immune to ' + (c.fx === '-all' ? 'status effects' : c.fx.slice(1).split(',').join(', '))
    : afflict[c.fx]
      ? 'Inflicts ' + c.fx + ' on a wound'
      : {
          batKey: 'Luck and Fly. Swap hearts and potions, and choose one of two chest draws.',
          bewitched: 'Inflict Cold. Discard your highest defense die against Fire.',
          talisman: 'Equip immediately. Cannot be discarded. Discard the highest ATT die.',
          healer: how('Healer'),
          stealth: how('Stealth'),
          backlash: how('Backlash'),
          fly: '<b>Fly</b> · ' + how('Fly'),
          greed: 'Equip up to two weapons, two suits of armor and two items.',
          gold: 'The wearer draws 1 Loot after each activation. On every WILL roll, the wearer loses their highest die, even on initiative.',
          boo: c.scan?'Replace the chest with this monster. Discard other draws.':'The chest becomes Boo Booty. Defeat it in melee to draw again.'
        }[c.fx] || ''
function gearPassive(c) {
  const base = c.stat === 'revive'
    ? 'At round start, attempt to revive one fallen hero. Single use.'
    : c.stat ? c.stat + ' +' + (['AP','HP','SPD','POT'].includes(c.stat) ? c.die : poolView(c.die)) : ''
  const extras = Object.entries(c.extra || {}).map(([s,v]) =>
    s + ' +' + (['AP','HP','SPD','POT'].includes(s) ? v : poolView(v)))
  return [base, ...extras, c.fx === 'healer' ? '<b>Healer</b> · ' + gearEffect(c) : gearEffect(c)]
    .filter(Boolean).join(' · ')
}
function abilityCost(k) {
  return k==='stomp' ? '2 Speed' : mods[k]?.oil || k==='transmogrify' ? '1 potion' : actions[k][1] + ' AP'
}
// Both a printed card and its usable action should explain the same targeting rule.
function grantedHelp(k) {
  const [, ,stat,dist]=actions[k]
  const target = k==='second' ? 'One fallen hero' : k==='flicker' ? 'Unoccupied square' :
    k==='soothe' || mods[k]?.friend ? 'Friendly model' :
    k==='storm' || waves.includes(k) || mods[k]?.cross ? 'Centered on you' :
    mods[k]?.self ? 'Self' : stat ? 'Enemy' : ''
  const rangeText = dist && target && target!=='Centered on you' ? ' · Range '+dist : ''
  return (target ? target+rangeText+'\n' : '') + describe(k)
}
function grantedSkill(k) {
  const [title,cost,stat] = actions[k]
  return '<span class="grantedSkill' + (stat ? ' offense' : '') + '" data-cost="' + abilityCost(k) + '"' +
    markup(grantedHelp(k)) + '><i>' + cost + '</i><span><b>' + title + '</b> ' + abilityText(k) + '</span></span>'
}
function gearLine(c) {
  return gearPassive(c) + (c.skill ? grantedSkill(c.skill) : '')
}
function abilityText(k) {
  const d = actions[k][4],
    augment = [
      'halo',
      'herbal',
      'favor',
      'token',
      'kiss',
      'shine',
      'soothe',
      'wall',
      'dragonrage',
      'shadow',
      'shock',
      'thick'
    ].includes(k)
  return (augment ? 'Augment · ' : '') + d
}
function describe(k) {
  if (k === 'halo')
    return 'You and allies in sight within 3 squares gain a blue ARM die until your next activation.\nAura — Follows you as you move. Identical auras do not stack.'
  const line = abilityText(k)
  return [
    line,
    ...Object.keys(ruleText)
      .filter((t) => line.includes(t))
      .map((t) => t + ' — ' + how(t))
  ].join('\n')
}
function markup(desc) {
  return ' data-help="' + desc.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"'
}
function badge(kind, value, base, help) {
  const path = kind === 'HP' ? heartPath : bottlePath
  return (
    '<span class="countIcon ' +
    kind +
    '"' +
    markup(help) +
    '><svg viewBox="0 0 100 100"><path d="' +
    path +
    '"/></svg><b class="' +
    (value < base ? 'down' : value > base ? 'up' : '') +
    '">' +
    value +
    '</b></span>'
  )
}
function current(a) {
  const started = a === actor() || (g.phase === 'play' && a.uses && a.left != null)
  return {
    ap: started ? a.left : activationAP(a),
    speed: started ? a.move : has(a, 'Immobile') ? 0 : Math.ceil(a.speed / (has(a, 'Slow') ? 2 : 1))
  }
}
function pips(a, s) {
  const raw = cards[a.type][s],
    full = a.id === -1 ? raw : pool(a, s),
    minus =
      has(a, { ATT: 'Weak', ARM: 'Fragile', DEX: 'Cold', WILL: 'Stun' }[s]) ||
      (s === 'WILL' && hasFx(a, 'gold'))
  const detail = {
    ATT: 'Attack · Melee dice',
    ARM: 'Armor · Defense dice and fixed stars',
    WILL: 'Will · Magic and initiative',
    DEX: 'Dexterity · Missile attacks and Dodge'
  }[s]
  return (
    '<span class="attr"' +
    markup(
      detail +
        '\nPrinted ' +
        poolWords(raw) +
        ' · Current ' +
        poolWords(full) +
        (minus
          ? '\n' +
            (s === 'WILL' && hasFx(a, 'gold') ? a.name + '’s Fool’s Gold' : 'Status effect') +
            ' discards the highest die.'
          : '')
    ) +
    '>' +
    s +
    '<span>' +
    poolView(full.slice(0, raw.length)) +
    (full.length > raw.length
      ? '<span class="extraDice">' + poolView(full.slice(raw.length)) + '</span>'
      : '') +
    (minus ? ' ↓' : '') +
    '</span></span>'
  )
}
function gearSlots(a) {
  if (a.side !== 'H') return list(effects(a), (c) => btn('photo ' + c.img, 'Consul · ' + c.name))
  return (
    '<div class="loadout">' +
    mountedGear(a) +
    btn('rack ' + a.id, 'Equipment · ' + Object.keys(a.gear).length + ' equipped ›', 'rackLink') +
    '</div>'
  )
}
function availableReason(a, k,choices) {
  if (missileBlocked(a, k))
    return 'An enemy is adjacent. Move out of melee to use Missile (p. 31). Figures farther away do not block sight (p. 23).'
  if (!legal(a,k) && k!=='stand' && has(a,'Knockdown'))return 'Stand up before acting.'
  if (!legal(a,k) && a.ran && !kingRules(g.setup))return 'Running used all action points.'
  if (!legal(a, k))
    return actions[k][1] > a.left
      ? 'Needs ' + actions[k][1] + ' AP. You have ' + a.left + '.'
      : k === 'shift'
        ? 'Make space for the other base first.'
        : k === 'halo'
          ? 'This aura is already active.'
          : has(a,'Ice') ? 'Ice restricts special actions.'
          : has(a,'Pacify') && actions[k][2] ? 'Pacify prevents special attacks.'
          : has(a,'Bind') && !actions[k][2] ? 'Bind prevents special actions.'
          : 'Unavailable with your current status or position.'
  if (!(choices || targets(a, k)).length && !canAim(a, k))
    return k === 'strike'
      ? 'Move within ' +
          reach(a, k) +
          ' square' +
          (reach(a, k) === 1 ? '' : 's') +
          ' of an enemy with clear sight.'
      : 'No legal target in range and line of sight.'
  return ''
}
function actionOrigin(a, k) {
  if (k === 'strike' || basicRanged.includes(k)) return ''
  const source = [a.costume,...Object.values(a.gear)].find(c => c?.skill === k)
  if (source) return source.name
  return (
    {
      again: a.followSources?.[0] || 'Free strike',
      stand: 'Knockdown',
      berserk: 'Trait',
      fury: 'Rage',
      burrow: 'Movement',
      fireform: 'Molten Core',
      rockform: 'Molten Core'
    }[k] || ''
  )
}
function skillRow(a, k, enabled) {
  const [title, cost, stat] = actions[k],
    choices = enabled ? targets(a,k) : null,
    reason = enabled ? availableReason(a, k,choices) : '',
    previewOnly = enabled && !choices.length && !reason && canAim(a,k),
    active = enabled && skill === k
  const restricted = enabled && missileBlocked(a, k),
    origin = enabled ? actionOrigin(a, k) : ''
  const tag = enabled ? 'button' : 'span',
    cmd = enabled ? ' data-do="action ' + k + '"' : ''
  return (
    '<' +
    tag +
    cmd +
    ' class="ability ' +
    (active ? 'active ' : '') +
    (previewOnly ? 'previewOnly ' : '') +
    (stat ? 'attack' : '') +
    '" ' +
    'data-cost="' + abilityCost(k) + '" ' + (reason ? 'aria-disabled="true" ' : '') +
    markup((reason ? reason+'\n' : previewOnly ? 'Range preview only. No valid target in sight.\n' : '') +
      (origin ? origin + ' · ' : '') + (origin && Object.values(a.gear).some(item=>item?.skill===k) ? grantedHelp(k) : describe(k)) + safetyHint(a, k)) +
    '><i>' +
    (k === 'run' ? 'All' : k === 'stomp' ? '2' : mods[k]?.oil || k==='transmogrify' ? '1P' : cost) +
    '</i><b>' +
    title +
    (k === 'stomp' ? '<small class="granted">Speed · 0 AP</small>' : origin ? '<small class="granted">' + origin + '</small>' : '') +
    (previewOnly ? '<small class="actionState">Preview only</small>' : '') +
    '</b><span>' +
    (restricted
      ? 'In melee'
      : stat
        ? stat + ' · ' + (mapSkill(a, k) && aimShape(k) !== 'Single target' ? aimShape(k) : reach(a, k))
        : abilityText(k).split(' · ')[0]) +
    '</span></' +
    tag +
    '>'
  )
}
// Inspection never borrows the active model's action buttons. Off-turn potions
// are separate and use the same timing rules as the party potion picker.
function heroActions(a, playing = false) {
  const ready = playing || turnState(a) === 'ready'
  const attacks = ready
    ? lineup(a).filter(k => k !== 'run' && k !== 'open')
    : []
  const pots = mayBrew(a) ? recipes(a) : []
  const order = pots.map((_, i) => i)
  if (a.type === 'mage' && order.length > 1) [order[0],order[1]] = [1,0]
  const body = list(attacks, k => skillRow(a,k,playing)) +
    list(order, i => (playing && a.type==='wilding' && i<2 && attacks.includes(i?'oil':'water')) || (!playing && potionBlock(a,i)) ? '' : recipeLine(a,pots[i][0],pots[i][1],i,true))
  const empty = !a.hp ? 'Fallen' : 'Activated this round'
  return body ? '<section class="heroActions" aria-label="Abilities">' + body + '</section>' : '<small>' + empty + '</small>'
}
function cardBody(a, flip = false, enabled = false, canBrew = false, plain = false, review = false) {
  const k = a.type,
    q = cards[k],
    human = a.side === 'H',
    values = current(a),
    perks = traits(k)
  let front =
    '<div class="cardName"><b>' +
    q.name +
    '</b><span' +
    markup('Remaining Speed · Printed ' + q.speed) +
    '>' +
    values.speed +
    ' SPD</span><span' +
    markup('Remaining actions · Printed ' + q.ap + ' AP · Equipment +' + sumBonus(a, 'AP')) +
    '>' +
    values.ap +
    ' AP</span></div>'
  const pots = human && a.id !== -1 && !plain && (canBrew || review) ? recipes(a) : brewsFor(k,g.setup)
  const skills =
    review && !a.site && k !== 'chest'
      ? [...new Set(['strike', ...(a.abilities || []), ...Object.values(a.gear || {}).map(c => c?.skill), a.costume?.skill].filter(Boolean))]
      : enabled
        ? lineup(a).filter((s) => s !== 'run' && s !== 'open')
        : a.site || k === 'chest'
          ? []
          : (q.abilities || []).filter((id) => !basicRanged.includes(id))
  const lines = perks
    .map((t) => [t, explainTrait(t)])
    .concat(
      skills.map((s) => [actions[s][0] + ' · ' + (s==='transmogrify'||mods[s]?.oil ? '1 potion' : s==='stomp'?'2 SPD':actions[s][1] + ' AP'), abilityText(s)]),
      pots.map(([name, c, d]) => [name + ' · Potion', d])
    )
  if (k === 'chest') lines.push(['Open chest', 'Spend 1 AP next to the chest to draw Treasure.'])
  if (a.site)
    lines.push([
      'Reinforcements',
      packPoints[k] +
        ' × ' +
        q.name +
        ' supply ' +
        Object.entries(spawnPool(k,g.setup))
          .map(([type, n]) => n + ' × ' + profiles[type].name)
          .join(' · ')
    ])
  if (k === 'burning') lines.push(['Splurt', 'Place two Fire Gels in vacant adjacent squares when destroyed.'])
  if (k === 'gel' && !perks.includes('Insignificant')) lines.push(['Insignificant',insignificantHelp()])
  if (k === 'boo' && !kingRules(g?.setup)) lines.push(['Sturdy', 'Only takes damage from melee attacks.'])
  if (flip)
    front +=
      '<div class="backRules">' +
      list(lines, ([title, d]) => '<p><b>' + title + '</b> ' + d + '</p>') +
      '</div>'
  else {
    front +=
      '<div class="illustration">' +
      art('figure-' + miniatureFor(a), 'miniArt') +
      '<div class="attributes">' +
      list(stats, (s) => (a[s] ? pips(a, s) : '')) +
      '</div><div class="vitals">' +
      badge('HP', a.hp, q.hp, 'Health · ' + a.hp + ' of ' + a.max + ' · Printed ' + q.hp) +
      (human
        ? badge(
            'POT',
            a.pot,
            a.id === -1 ? q.cap : Math.min(a.cap, g.setup.potions),
            'Potions · ' + a.pot + ' of ' + a.cap
          )
        : a.site || k === 'chest'
          ? ''
          : '<b>' + a.cost + ' ☠</b>') +
      '</div></div>'
    front +=
      '<div class="traits">' +
      (perks.length ? list(perks, (t) => '<span' + markup(explainTrait(t)) + '>' + t + '</span>') : a.tag) +
      '</div>'
    front += counterIcons(a) + list(skills, (s) => skillRow(a, s, enabled))
    const order = pots.map((_, i) => i)
    if (k === 'mage') [order[0], order[1]] = [1, 0]
    front += list(order, (i) => enabled && k==='wilding' && i<2 && skills.includes(i?'oil':'water') ? '' : recipeLine(a, pots[i][0], pots[i][1], i, canBrew))
    if (a.site || k === 'chest') front += '<p>' + lines.at(-1)[1] + '</p>'
  }
  const done = a.id > 0 && turnState(a) === 'spent'
  const card =
    '<section class="statCard ' +
    (done ? 'turnDone ' : '') +
    (human ? 'heroCard' : 'enemyCard') +
    '">' +
    (done ? '<div class="turnDoneText">✓ Activated this round</div>' : '') +
    front +
    '</section>'
  return human && !flip && !plain ? equipmentFrame(a, card) : card
}
function blankUnit(k) {
  return {
    ...cards[k],
    type: k,
    bad: [],
    buff: [],
    gear: {},
    max: cards[k].hp,
    pot: cards[k].cap,
    x: -100,
    y: -100,
    id: -1
  }
}
function detailCard(id) {
  const s = String(id),
    k = sculptFor(id),
    c = [...loot, ...relics].find((t) => t.img === s)
  if(usesConversions(homeOpen?setup:g?.setup)&&ART['atlas-fk'+s])return '<div class="manorPrint">'+art('atlas-fk'+s,'',profiles[k]?.name||'Classic card')+'</div>'
  if(s.startsWith('atlas-') || ART['atlas-'+s] || c?.scan)return '<div class="manorPrint">'+art(s,'',c?.name||profiles[k]?.name||'Reference')+'</div>'+(c?.skill ? grantedSkill(c.skill) : '')
  if(k==='drakk' && /fx(back|card)$/.test(s))return manorPrint(24,s.endsWith('card'))
  if (/fx(back|card)$/.test(s))
    return (
      '<section class="paper">' +
      art('figure-' + k, 'miniArt') +
      '<h2>' +
      cards[k].name +
      ' · Adventure Effects</h2>' +
      (k === 'star'
        ? '<p>Entering a square adjacent to a spawning point causes Fire. Dragon’s Blood trades one wound for a red ATT die and Fire.</p><p>On arrival, all heroes suffer Fire. Minions and denizens gain Fire. At 4 wounds Starfire clears statuses and moves. Adjacent models suffer Fire. Summon 2 Wyrmlings, 2 Whelps and 2 Hatchlings on or beside the old base. Move existing copies there.</p>'
        : '<p>Squares beside spawning points cost heroes 2 Speed. Once per round trade two unequipped Loot cards for a fresh draw.</p><p>Roxor enters in Rock Form and inflicts Slow. Choose Rock or Fire each activation. At 5 wounds Roxor clears statuses and moves. All heroes suffer Knockdown. Summon 1 Blaze Beetle, 2 Ember Hounds and 3 Burning Gels on or beside the old base. Move existing copies there.</p>') +
      '</section>'
    )
  if (c) return gearBadge(c)
  if (profiles[k]) return cardBody(blankUnit(k), s.endsWith('back'))
  if (['lava', 'difficult'].includes(k))
    return (
      '<section class="paper">' +
      art('figure-' + k, 'miniArt') +
      '<h2>' +
      MODELS[k][0] +
      '</h2><p>Costs 2 Speed per square.' +
      (k === 'lava' ? ' Entering a lava square also causes Fire.' : '') +
      '</p></section>'
    )
  if (s === 'dice')
    return (
      list(
        ['B', 'R', 'G'],
        (col, i) => '<div class="diceGuide">' + list(faces[col], (_, n) => art('d' + (i * 6 + n))) + '</div>'
      ) +
      '<p>Count stars. A heart heals a wound or clears a status. A bottle restores a potion. Only successful hero attacks award these symbols.</p>'
    )
  return art(id, 'card large')
}
