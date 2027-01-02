let clash = null,
  closeFight
function recordClash(a, k, r, rolls) {
  if (clash?.k === k && clash.a === a) clash.rolls.push(...rolls.map(([b, d]) => [b, d, r]))
  else clash = { a, k, r, rolls }
}
function stealthRoll(a, b, r) {
  clash = { a, k: 'stealth', r, rolls: [[b, null]] }
}
function executeStrike() {
  if (!modal.open || !staged) return
  const { a, k, b, hit, reaction } = staged
  staged = null
  appLayers.length = 0
  underlay = null
  modal.close()
  $('guideTip').hidden = true
  if (reaction) reaction()
  else if (commitSkill(a, k, b, hit)) {
    skill = null
    undo = null
  }
  render()
}
let heldFight = null
function dismissFight() {
  clearTimeout(closeFight)
  Studio.stopDuel()
  heldFight = null
  $('fight').hidden = true
  $('fight').innerHTML = ''
  document.querySelectorAll('header,main,footer').forEach((el) => (el.inert = false))
  render()
}
function fightFilm(i = 0) {
  const { a, k, rolls, r } = heldFight,
    [b, d, extra] = rolls[i],
    hit = d && (d.resolved?.win ?? (extra || r).total > d.total)
  const style =
    ['spray', 'breath', 'bite', 'vent', 'volcano', 'hot', 'magma', 'wave', 'splish', 'splash'].includes(k) ||
    (a.type === 'mage' && k === 'magic')
      ? 'fire'
      : k === 'frozen'
        ? 'ice'
        : k === 'thorn'
          ? 'poison'
          : actions[k]?.[2] === 'DEX'
            ? 'missile'
            : actions[k]?.[2] === 'WILL' || k === 'curse' || !actions[k] || reach(a, k) > 2
              ? 'magic'
              : 'clash'
  const screen = $('fightFilm')
  screen.innerHTML = art('figure-' + miniatureFor(a)) + art('figure-' + miniatureFor(b))
  hydrate(screen)
  screen.classList.remove('ready')
  Studio.duel(screen, MODELS, miniatureFor(a), miniatureFor(b), style, hit, !d).catch((err) =>
    console.warn('Combat preview', err.message)
  )
}
function clashCounters(u, d) {
  if (!u.hp) return ''
  const newOnTarget = d?.resolved?.added || [],
    blocked = d?.resolved?.resisted || []
  const row = (s, label, state) =>
    '<span class="' + state + '">' + art('status-' + s, 'counterIcon', s) + '<b>' + label + s + '</b></span>'
  const chips = visibleConditions(u)
    .map((s) => (newOnTarget.includes(s) ? row(s, '+ ', 'applied') : row(s, '', 'ongoing')))
    .concat(blocked.map((s) => row(s, 'Immune to ', 'resisted')))
  return chips.length
    ? '<div class="clashCounters" aria-label="Target status">' + chips.join('') + '</div>'
    : ''
}
function presentClash() {
  if (!clash) return !$('fight').hidden
  const replay = (heldFight = clash),
    { a, k, r, rolls } = replay
  clash = null
  const f = $('fight'),
    evade = k === 'stealth',
    ai = !controlledByPlayer(a)
  const autoKey = ai ? 'autoEnemy' : 'autoPlayer',
    many = rolls.length > 1
  const results = rolls.map(([u, d, extra]) => {
    const attack = extra || r,
      hit = !!d && (d.resolved?.win ?? attack.total > d.total),
      tie = d && attack.total === d.total
    const wounds = d?.resolved?.wounds ?? (hit ? 1 : 0)
    return { u, d, attack, hit, wounds, tie }
  })
  const total = results.reduce((n,t) => n + t.wounds,0)
  g.setup[autoKey] ??= true
  f.innerHTML =
    '<div class="battleSheet"><div class="split"><h2>' +
    (evade ? 'Stealth' : actions[k][0]) +
    '</h2><button type="button" role="switch" id="autoFight"><i></i><b></b></button></div>' +
    '<div id="fightFilm" aria-label="Combat replay"></div><div class="combatRolls"></div><div id="verdict"></div>' +
    '<div class="combatFoot"><button id="priorTarget">Previous</button><span id="holdNotice" aria-live="polite"></span>' +
    btn('resolveDone', 'Continue', 'primary') +
    '</div></div>'
  f.classList.toggle('swift', !!(ai && g.setup[autoKey]))
  f.hidden = false
  hydrate(f)
  document.querySelectorAll('header,main,footer').forEach((el) => (el.inert = true))
  const done = f.querySelector('[data-do="resolveDone"]'),
    toggle = $('autoFight')
  const sheet = f.firstElementChild,
    prev = $('priorTarget')
  let current = 0, reviewing = false
  function watch(i) {
    current = i
    sheet.scrollTop = 0
    prev.hidden = !many || i === 0
    done.textContent = i === results.length - 1 ? 'Continue' : 'Next ›'
    const { u, d, attack, hit, wounds, tie } = results[i]
    const title = evade ? 'Evaded' : (tie ? 'Tie · ' : '') + (hit ? 'Attacker wins' : 'Defender wins')
    const detail = evade
      ? 'Stealth put the target out of range.'
      : d.resolved?.effect
        ? u.name + ' · ' + d.resolved.effect
        : wounds
          ? u.name +
            ' takes ' +
            wounds +
            ' wound' +
            (wounds > 1 ? 's' : '') +
            (d.resolved?.exposure ? ' including Cold vulnerability' : '') +
            (u.hp
              ? u.id === g.boss
                ? ' · ' + u.hp + ' / ' + u.max + ' HP left'
                : ''
              : u.id === g.boss
                ? ' · Defeated · Heroes win'
                : ' · Defeated')
          : u.name + ' blocked the attack.'
    const panel = (u, label, pool) =>
      '<section><div class="row">' +
      art('figure-' + miniatureFor(u), 'avatar') +
      '<div><small>' +
      label +
      '</small><h3>' +
      u.name +
      '</h3></div></div>' +
      pool +
      '</section>'
    const stage = f.querySelector('.combatRolls')
    const guard = panel(
      u,
      evade
        ? 'Stealth'
        : d.stat === 'DEX'
          ? 'DEX · Dodge'
          : (d.stat || 'ARM') + (d.dice.length ? ' defense' : ' · Fixed'),
      animatedPool(d || r,'defense')
    )
    if (stage.children.length && many && rolls.every(([, d, q]) => !q || q === r))
      stage.lastElementChild.outerHTML = guard
    else
      stage.innerHTML =
        panel(
          a,
          evade
            ? 'Attack'
            : (attack.stat || actions[k]?.[2] || '') + (many && !rolls[i][2] ? ' · Shared attack' : ' attack'),
          evade ? '<p>Stealth reduced the range.</p>' : animatedPool(attack,'attack')
        ) + guard
    $('verdict').className = hit ? 'wounded' : 'guarded'
    $('verdict').innerHTML =
      '<div><strong>' +
      title +
      '</strong> &nbsp; ' +
      detail +
      (d?.resolved?.push ? ' Choose a push after combat.' : '') +
      (d?.resolved?.backlash
        ? '<strong class="backlashHit">Backlash · ' +
          a.name +
          ' −1 HP' +
          (d.resolved.attackerDefeated ? ' · Defeated' : '') +
          '</strong>'
        : '') +
      clashCounters(u, d) +
      (!evade && !total && !hit && a.side === 'H' && attack.drops
        ? '<small class="noDrop">No wound · no heart or potion reward</small>'
        : '') +
      '</div><button class="plain sky" data-replay="' +
      i +
      '">↻ Replay</button>'

    f.querySelector('[data-replay]').onclick = () => choose(i)
    hydrate(f)
    fightFilm(i)
  }
  function choose(i) {
    // Reviewing a roll pauses this replay without changing future rolls.
    reviewing = true
    watch(i)
    schedule()
  }
  function advancePage() {
    if (heldFight !== replay) return
    if (current === results.length - 1) return dismissFight()
    watch(current + 1)
    schedule()
  }
  function schedule() {
    clearTimeout(closeFight)
    const auto = !reviewing && g.setup[autoKey]
    toggle.setAttribute('aria-checked', String(auto))
    toggle.querySelector('b').textContent = 'Auto ' + (auto ? 'on' : 'off')
    $('holdNotice').textContent = many
      ? 'Target ' + (current + 1) + ' / ' + results.length
      : (ai ? 'Computer' : 'Player') + ' rolls'
    if (auto) closeFight = setTimeout(advancePage, (quick ? 2350 : 3800) / (ai ? 2 : 1))
  }
  done.onclick = (event) => {
    event.stopPropagation()
    advancePage()
  }
  prev.onclick = () => { if (current > 0) choose(current - 1) }
  toggle.onclick = () => {
    g.setup[autoKey] = reviewing || !g.setup[autoKey]
    reviewing = false
    saveTable()
    schedule()
  }
  watch(current)
  schedule()
  done.focus({ preventScroll: true })
  return true
}
