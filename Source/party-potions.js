// The party inventory belongs to the player, not to the active model.
const flaskMark =
  '<svg aria-hidden="true" viewBox="0 0 32 36"><path fill="#ffd67c" d="M11 1h10v6H11z"/><path fill="#f9eef9" d="M9 5h14v4l-2 1v4a11 11 0 1 1-10 0v-4L9 9z"/><path fill="#8b2779" d="M13 9h6v7a9 9 0 1 1-6 0z"/><path fill="#ee53aa" d="M8 22q5-3 9 0t7 0a8 8 0 1 1-16 0"/><ellipse cx="12" cy="22" rx="2" ry="3" fill="#fff"/></svg>'
function partyButton(extra = '') {
  if (!heroes().some(mayBrew)) return ''
  const left = heroes().reduce((sum, h) => sum + h.pot, 0)
  return btn(
    'partyPotions',
    flaskMark + '<span>Potions</span><b>' + left + '</b>',
    'partyButton ' + extra,
    false,
    'Party potions · ' + left + ' left · P'
  )
}
function partyPotions() {
  const party = heroes().filter(mayBrew)
  if (!party.length || homeOpen || !$('fight').hidden) return
  const q = g.incoming,
    active = actor()
  const intro = q
    ? 'Before defense · ' +
      $id(q.src).name +
      ' rolled ' +
      q.attack.total +
      ' ★ against ' +
      q.tgt.map((id) => $id(id).name).join(', ')
    : active
      ? 'Taking a turn · ' + active.name
      : onInitiative()
        ? 'Initiative'
        : 'Round ' + g.round
  const group = party.map((u) => ({
    u,
    items: recipes(u).map(([name, cost], i) => ({ name, cost, i, why: potionBlock(u, i) }))
  }))
  const ready = (g) => g.items.some((r) => !r.why)
  group.sort((a, b) => Number(ready(b)) - Number(ready(a)))
  const content = list(group, ({ u, items }) => {
    const blocked = kingRules(g.setup)&&choked(u)
    const count = blocked ? 'Choked' : u.pot + ' / ' + u.cap + ' left'
    const options = list(items, ({ name, cost, i, why }) => {
      const [kind, desc] = potionText(name)
      return btn(
        'potions ' + u.id + ' ' + i,
        '<span><b>' +
          name +
          '</b><small>' +
          (why || desc) +
          '</small></span>' +
          (why ? '' : '<span class="bottleFee">' + cost + flaskMark + ' ›</span>'),
        'partyOption',
        !!why,
        kind + ' · ' + desc
      )
    })
    return (
      '<section class="potOwner"><div class="ownerRow">' +
      art('figure-' + u.type, '', '') +
      '<div><h3>' +
      u.name +
      '</h3><small>' +
      turnText(u) +
      ' · ' +
      u.hp +
      ' / ' +
      u.max +
      ' HP</small></div><strong>' +
      count +
      '</strong></div>' +
      (u.pot && !blocked ? options : '') +
      '</section>'
    )
  })
  const msg = group.some(ready)
    ? 'Pick a potion, then choose who gets it. Even heroes who have already acted can give or receive one. No AP required.'
    : 'No potions can be used right now.'
  show(
    'Party potions',
    '<div class="partyNote"><b>' +
      intro +
      '</b><p>' +
      msg +
      '</p></div><div class="partyList" tabindex="0">' +
      content +
      '</div>' +
      btn('close', q ? 'Back to defense' : 'Back', 'partyClose')
  )
  modal.classList.add('potionShelf')
}
