// Human players review immediate abilities. The actual action still runs through act().
function showSkillPreview(a, name, source, cost, description, detail = '', confirm = 'Use ' + name) {
  const owner =
    '<div class="skillOwner">' +
    art('figure-' + miniatureFor(a)) +
    '<div><small>' +
    source +
    '</small><b>' +
    a.name +
    '</b></div></div>'
  const body = '<div class="skillIntro">' + owner + '<p>' + description + '</p></div>'
  const footer =
    '<div class="skillFoot"><div class="skillCost">' +
    cost +
    '</div><div class="skillButtons">' +
    btn('close', 'Cancel') +
    btn('confirmHit', confirm, 'primary') +
    '</div></div>'
  show(name, '<div class="skillScroll" tabindex="0">' + body + detail + '</div>' + footer)
  modal.classList.add('skillPrompt')
  modal.querySelector('h2').id = 'skillTitle'
  modal.setAttribute('aria-labelledby', 'skillTitle')
}
function stormForecast(a) {
  // Same footprints, line of sight, and status eligibility as Fire Storm resolution.
  const models = area(a, 'storm', a)
  const rank = (t) => (t.id === a.id ? 0 : t.side === a.side ? 1 : 2)
  const targets = models.sort((u, v) => rank(u) - rank(v))
  const groups = new Map()
  let added = 0,
    allies = 0,
    self = false
  for (const t of targets) {
    const state = t.site || immune(t, 'Fire') ? 'Immune' : has(t, 'Fire') ? 'Already on fire' : 'Catches fire'
    const role = t.id === a.id ? 'Caster' : t.side === a.side ? 'Ally' : 'Enemy'
    const key = [t.type, role, state].join('-')
    if (state === 'Catches fire') {
      added++
      if (t.id === a.id) self = true
      else if (t.side === a.side) allies++
    }
    if (!groups.has(key)) groups.set(key, { t, role, state, count: 0 })
    groups.get(key).count++
  }
  const count = allies === 1 ? '1 ally' : allies + ' allies'
  const warning = self ? (allies ? 'You and ' + count : 'You') : allies ? count : null
  const risk = warning && heroesAtRisk(a,'storm',targets).length
    ? 'Dangerous · ' + warning + ' will catch fire.'
    : added + (added===1 ? ' new Fire effect' : ' new Fire effects')
  return (
    '<section class="fireForecast"><div class="fireSummary">' +
    art('status-Fire') +
    '<b>' +
    risk +
    '</b></div>' +
    '<p>Fire deals 1 wound at the start of each activation until cleared.</p>' +
    '<div class="fireRows">' +
    list([...groups.values()], ({ t, role, state, count }) => {
      const fresh = state === 'Catches fire'
      return (
        '<div class="fireRow ' +
        (fresh ? 'burns' : 'safe') +
        '">' +
        art('figure-' + miniatureFor(t)) +
        '<div><small>' +
        role +
        '</small><b>' +
        (count > 1 ? count + ' × ' : '') +
        t.name +
        '</b></div><span>' +
        state +
        '</span></div>'
      )
    }) +
    '</div></section>'
  )
}
function skillDescription(a, k, config=g.setup) {
  const duration = ' until your next activation.'
  const backlash =
    'When your defense beats an attack roll, the attacker takes 1 wound. This does not advance Power.'
  const armor = 'Gain Backlash' + duration + ' ' + backlash
  const protection = 'Clear all your status counters and gain immunity to status effects' + duration
  switch (k) {
    case 'storm':
      return '<b>Dangerous · Wave 2</b> Set every visible model within 2 squares on fire, including yourself and allies. No attack roll.'
    case 'halo':
      return 'You and allies in sight within 3 squares gain 1 blue ARM die. The aura moves with you and lasts until your next activation.'
    case 'briar':
    case 'magmaform':
      return armor
    case 'chitin':
      return 'Gain 1 red ARM die and Backlash' + duration + ' ' + backlash
    case 'shine':
    case 'thick':
      return protection
    case 'rage':
      return (
        'Until this activation ends, move one square at a time. Each step grants a free melee attack. Your base ARM becomes 2 blue dice.' +
        ' You cannot use Berserk this turn.'
      )
    case 'shock':
      return 'Rocktops within 2 squares of the target can enter Shell form.'
    case 'smoke':
      if(!kingRules(config))return 'Choose an ally within 6. That ally and visible allies within 1 square of them gain Stealth'+duration
      return 'Smoke fills the target square and the squares around it. Models inside gain Stealth. Smoke blocks line of sight.'
    case 'soothe':
      return 'Heal a wound or remove a status effect from the selected hero.'
    case 'bam':
      if(!kingRules(config))return 'You and visible allies within 2 squares gain Stealth'+duration+' Roll DEX when targeted to reduce the attacker’s range.'
      return (
        'Fill the area within 2 squares with smoke' +
        duration +
        ' Smoke blocks line of sight. Models inside gain Stealth, which can make ranged attacks fall short.'
      )
    case 'wall':
      return 'You and allies in sight within 1 square gain 1 blue ARM die. The aura moves with you and lasts until your next activation.'
    case 'dragonrage':
      return 'Kobolds in sight within 3 squares gain 1 blue ATT die, including you. The aura moves with you and lasts until your next activation.'
    case 'shadow':
      return 'Kobolds in sight within 5 squares gain Stealth, including you. They can roll DEX to reduce an attacker’s range. The aura follows you until your next activation.'
    case 'ash':
      return 'Heroes in sight within 1 square suffer Choke. They cannot drink potions while affected. The cloud follows you until your next activation.'
    case 'shell':
      return 'Enter your shell. Gain 2 fixed ARM stars and clear your status counters. You are immune to status effects and cannot move or act until your next activation.'
    case 'rockform':
      return 'Gain 1 green ARM die and immunity to all status effects. Remove all current status counters. This form lasts until your next activation.'
    case 'fireform':
      return (
        'Gain 1 green ATT die and inflict Fire on a wound' +
        duration +
        ' This replaces Rock Form and its defenses.'
      )
    case 'stand':
      return 'Remove Knockdown so you can move and act again this activation.'
    case 'open':
      return !g.treasure.length
        ? 'The Treasure deck is empty. Opening this chest will spend 1 AP without a draw.'
        : (a.type === 'rogue' && g.treasure.length >= 2
            ? 'Luck lets you draw two Treasure cards and keep one.'
            : 'Draw a Treasure card from this chest.') + ' Boo Booty can turn the chest into a monster.'
    default:
      return abilityText(k)
  }
}
function confirmSkill(a, k, b, hit) {
  if (k === 'open') {
    staged = { a, k, b, hit }
    show('Open chest', btn('confirmHit','Open chest 1 AP','primary') + btn('close','Cancel'))
    modal.classList.add('openChest')
    modal.querySelector('.title').remove()
    modal.setAttribute('aria-label','Open chest')
    return
  }
  const [name, cost] = actions[k]
  const restored = k === 'rockform' && has(a, 'Poison') ? 1 : 0
  const after = a.left - cost + restored
  const price = '<b>' + cost + ' AP</b><span>' + a.left + ' AP now → ' + after + ' AP left</span>'
  const preview =
    k === 'storm'
      ? stormForecast(a)
      : planned && b !== a
        ? '<div class="leaf">' + targetLabel(b, 'Target · ' + b.name) + '</div>'
        : ''
  staged = { a, k, b, hit }
  showSkillPreview(
    a,
    name,
    actionOrigin(a, k) || (k === 'open' ? 'Treasure' : 'Ability'),
    price,
    (dangerous(k) ? aimEffect(k) : skillDescription(a, k)) + (restored ? ' Clearing Poison restores 1 AP.' : ''),
    preview,
    ['open', 'stand'].includes(k) ? name : 'Use ' + name
  )
}
// Reactions use their own timing and resources, without spending the active model's AP.
function confirmTurtle(b) {
  const q = g.incoming
  if (!q || !guardsFor(q).includes(b)) return
  staged = {
    reaction: () => {
      if (g.incoming === q) defendInShell(b)
    }
  }
  showSkillPreview(
    b,
    'Turtle',
    'Before defense',
    '<b>0 AP</b><span>Free reaction</span>',
    skillDescription(b, 'shell'),
    '',
    'Enter shell'
  )
}
function confirmRedraw() {
  const pending = g.pending[0],
    c = pending?.c
  const a = heroes().find((t) => t.type === 'ruby' && t.pot && !choked(t))
  if (!a || !c || !(c.slot === 'R' ? g.treasure : g.deck).length) return
  staged = {
    reaction: () => {
      if (g.pending[0] !== pending || !a.pot || choked(a)) return
      a.pot--
      g.pending.shift()
      if (c.slot === 'R') treasure({})
      else reward(g.deck.pop())
    }
  }
  showSkillPreview(
    a,
    'Happily Ever After',
    'Potion',
    '<b>1 potion</b><span>' + a.pot + ' → ' + (a.pot - 1) + ' left</span>',
    'Discard <b>' +
      c.name +
      '</b> and draw a replacement from the ' +
      (c.slot === 'R' ? 'Treasure' : 'Loot') +
      ' deck. You give up the current card.',
    '',
    'Discard and redraw'
  )
}
