// The paired Hidden Shrines share this choice. Each Hero and Oni has a separate crest.
// Symbols follow the retail affinity reference. Its Air boon is Fly.
const clanOwners = {
  infiltrator: 'Infiltrator', master: 'Master', mystic: 'Mystic',
  brown: 'Brown shrines', jade: 'Jade shrines', oni: 'Brown Oni', oni2: 'Jade Oni', golem: 'Iron Golem'
}
const clanCrests = {
  Earth: ['Status immunity', 'M2 20 8 10 11 15 M7 25 16 7 25 25 M21 15 24 10 30 20'],
  Air: ['Fly', 'M16 16c-11-3-5-15 1-13 5 2 4 8 0 8-3 0-3-3-1-4'],
  Water: ['Slow', 'M3 24Q11 3 27 8C18 9 15 22 27 24C17 28 13 18 3 24Z'],
  Fire: ['Inflict Fire', 'M16 29Q1 22 12 12Q18 7 16 3Q25 9 20 16L25 12Q28 19 21 23Q16 26 16 29Z M16 29Q8 21 16 16L22 11'],
  Spirit: ['Feint', 'M3 12A13 13 0 1 0 29 12A13.6 13.6 0 0 1 3 12 M8 8A8 8 0 1 0 24 8A8.6 8.6 0 0 1 8 8 M13 5A3 3 0 1 0 19 5A3.5 3.5 0 0 1 13 5'],
  Void: ['Predator', 'M16 2 22 8 16 14 10 8Z M8 11 16 19 24 11 30 17 16 31 2 17Z']
}

function clanFace(key, element) {
  const [benefit, path] = key==='golem' ? [crystalBoons[element],'M6 9 16 3 26 9 22 24 16 29 10 24Z M6 9 16 12 26 9 M16 12V29'] : clanCrests[element]
  const solid = element === 'Spirit' || element === 'Void'
  const mark = (rotation) => '<path transform="rotate(' + rotation + ' 16 16)" d="' + path + '"/>'
  return '<span class="clanSeal" aria-hidden="true"><svg viewBox="0 0 32 32" ' +
    (solid ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round"') +
    '>' + (element === 'Air' ? [0, 90, 180, 270].map(mark).join('') : mark(0)) + '</svg></span>' +
    '<span class="clanWords"><span>' + clanOwners[key] + (key==='golem'?' · Crystal Heart':' · Affinity')+'</span><strong>' + element +
    '</strong> <span class="clanBoon">' + benefit + '</span></span>' +
    '<svg class="clanNext" viewBox="0 0 22 26" aria-hidden="true" fill="currentColor">' +
    '<path d="M2 2 19 13 2 24 8 13Z"/><path fill="#fff3bd" d="M2 2 19 13H8Z"/></svg>'
}
function clanElement(key) {
  const stored = setup.elements?.[key]
  if(key==='golem')return crystalNames.includes(stored)?stored:crystalNames[0]
  return affinities.includes(stored) ? stored : 'Earth'
}
function clanKey(key) {
  return Object.prototype.hasOwnProperty.call(clanOwners, key)
}
function clanPicker(keys) {
  const choices = [...new Set([].concat(keys))].filter(clanKey)
  if (!choices.length) return ''
  return '<div class="clanPanel" aria-live="polite">' + choices.map((key) => {
    const current = clanElement(key)
    return btn('clan ' + key, clanFace(key, current), 'clanChip crest' + current, false, 'Change ' + clanOwners[key] + (key==='golem'?' crystal':' affinity'))
  }).join('') + '</div>'
}
function cycleClan(key) {
  if (!clanKey(key)) return
  const choices=key==='golem'?crystalNames:affinities
  const next = choices[(choices.indexOf(clanElement(key)) + 1) % choices.length]
  setup.elements ??= {}
  setup.elements[key] = next
  // Keep the card's scroll position and the focused button while painting the new choice.
  for (const button of modal.querySelectorAll('button[data-do="clan ' + key + '"]')) {
    button.className = 'clanChip crest' + next
    button.innerHTML = clanFace(key, next)
  }
}
