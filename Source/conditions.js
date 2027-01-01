// Positive effects and counters have the same descriptions everywhere.
const boonSymbols = {
  Backlash: 'M16 1l3 9 8-5-4 9 8 2-8 3 4 9-8-5-3 8-3-8-8 5 4-9-8-3 8-2-4-9 8 5z M16 10l-6 6 6 6 6-6z',
  'Iron Halo': 'M16 2L29 7V15Q28 25 16 31Q4 25 3 15V7ZM16 6V26Q25 21 25 14V10Z',
  Rage: 'M3 17L16 2L29 17H21V30H11V17Z',
  Healer: 'M16 29L4 17C-5 5 9 -3 16 7C23 -3 37 5 28 17Z'
}
const boonText = {
  'Iron Halo': 'Visible heroes within 3 squares gain a blue ARM die.',
  Rage: 'ARM becomes two blue dice. Each square moved grants one immediate melee attack.',
  'Maiden’s Favor': 'Add one blue ATT die.',
  'Maiden’s Token': 'Add one blue WILL die.',
  'Star Shine': 'Immune to status effects.',
  'Just a Drop': 'Immune to status effects until this hero’s next activation begins.',
  'Burning Chitin': 'Add one red ARM die and gain Backlash.',
  Shell: 'Gain armor and status immunity. Cannot move or attack.',
  'Dragon Rage': 'Kobolds within Aura 3 gain one blue ATT die.',
  Shieldwall: 'Aura 1 grants one extra blue ARM die.',
  'Shadow Breath': 'Kobolds in Aura 5 gain Stealth.',
  'Ash Cloud': 'Aura 1 inflicts Choke.'
}
function boonTag(name, source) {
  const desc = boonText[name] || how(name) || potionNotes[name]?.[1] || name
  const icon = boonSymbols[name] || 'M16 1L20 12L31 16L20 20L16 31L12 20L1 16L12 12Z'
  const help = [name, desc, source || 'Until this model’s next activation begins.'].join('\n')
  return (
    '<button type="button" class="tag boon"' +
    markup(help) +
    '><svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" fill="currentColor" d="' +
    icon +
    '"/></svg>' +
    name +
    '</button>'
  )
}
function tags(a) {
  const labels = new Set(a.buff)
  if (hasBacklash(a)) labels.add('Backlash')
  if (a.healer || hasFx(a, 'healer')) labels.add('Healer')
  const extra = (name) => {
    if (name === 'Rage') return 'Ends with this activation.'
    const gear = effects(a).find((c) => c.fx === name.toLowerCase())
    if (gear) return 'From ' + gear.name
    if ((name === 'Backlash' && a.backlash) || (name === 'Healer' && a.healer)) return 'Printed trait'
  }
  return [...a.bad.map(statusTag), ...[...labels].map((s) => boonTag(s, extra(s)))].join(' ')
}
function counterIcon(s) {
  return (
    '<img class="counterIcon" data-art="status-' + s + '" alt="' + s + '"' + markup(s + '\n' + afflict[s]) + '>'
  )
}
function clearButton(t, s, reward) {
  const label = counterIcon(s) + (reward ? ' Remove ' : ' Clear ') + s
  return (
    '<button class="' +
    (reward ? '' : 'targetChoice') +
    '" data-do="drop clear ' +
    t.id +
    ' ' +
    s +
    '"' +
    markup(s + '\n' + afflict[s]) +
    '>' +
    (reward ? label : targetLabel(t, t.name + ' · ' + label)) +
    '</button>'
  )
}
function healLabel(a, n = 1) {
  return '<span class="hpLabel"><span>Heal ' + n + '</span><b>♥ ' + a.hp + '/' + a.max + '</b></span>'
}
document.addEventListener('click', (e) => {
  if (e.target.closest('.boon,#popup .ability:not([data-do])')) hoverRule(e)
})
