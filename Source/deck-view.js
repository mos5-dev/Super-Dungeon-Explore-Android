// Box inventories show what is available. A table shows the actual initial
// cards after the Consul has chosen forces, including cards already drawn.
function setOwner(set) {
  const key = set.boss || set.mini || set.site
  return key ? profiles[key].name : ''
}
function setTitle(set) {
  const name = releases[set.box].name, owner = setOwner(set)
  return (owner && owner !== name ? name + ' · ' + owner : name)+(set.conversion?' · Classic':'')
}
function deckCount(sets) {
  return cardsInSets(sets, 'Loot').length + ' Loot · ' + cardsInSets(sets, 'Treasure').length + ' Treasure'
}
function deckPreview(s) {
  const sets = gameSets(s)
  const parts = sets.filter(set => set.deck === 'Treasure').map(set =>
    set.items.length + ' ' + (setOwner(set) || (set.key==='Wonders'?'Pets':'base')))
  return '<div class="deckPreview">' + art('treasure', '', '') + '<b>' + deckCount(sets) +
    '</b><span>Treasure · ' + parts.join(' + ') + '</span></div>'
}
function boxCardHeader(ids) {
  if (!homeOpen) {
    const atStart = tableCardIds()
    const lootCount = loot.filter(card => atStart.has(card.img)).length
    return '<div class="boxDeckInfo"><b>Starting decks · ' + lootCount + ' Loot · ' +
      (atStart.size - lootCount) + ' Treasure</b><span>Includes cards already drawn.</span></div>'
  }
  const available = rewardSets.filter(set => ids.includes(set.box)&&editionSet(set,{boxes:ids}))
  return '<div class="boxDeckInfo"><b>Available · ' + deckCount(available) +
    '</b><span>The chosen monsters determine which extra cards join the decks.</span></div>'
}
function boxCardRows(id) {
  const onTable = !homeOpen && tableCardIds()
  const rows = rewardSets.filter(set => set.box === id&&editionSet(set,homeOpen?{boxes:boxDraft}:g.setup))
  return list(rows, set => {
    const owner = setOwner(set)
    const active = onTable && set.items.some(card => onTable.has(card.img))
    const label = set.items.length + ' ' + set.deck
    const note = owner ? 'With ' + owner : set.key === 'Gold' ? '16 relics and 2 Boo Booty cards' : 'Every game'
    const icon = owner ? 'figure-' + (set.boss || set.mini || set.site) : set.deck.toLowerCase()
    const status = !onTable ? '' : '<em class="' + (active ? 'used' : '') + '">' +
      (active ? 'In this game' : 'Set aside') + '</em>'
    const counts = new Map()
    for (const c of set.items) {
      const row = counts.get(c.name)
      if (row) row.n++
      else counts.set(c.name, {c, n:1})
    }
    const names = [...counts.values()].sort((a,b) => a.c.name.localeCompare(b.c.name))
    return '<details class="boxDeck" data-set="' + set.key + '"><summary>' + art(icon) +
      '<span><b>' + label + '</b><small>' + note + '</small></span>' + status + '</summary>' +
      '<div class="boxCardGrid">' + list(names, ({c, n}) =>
        '<div>' + art(c.img) + '<span>' + c.name + '</span>' + (n > 1 ? '<b>×' + n + '</b>' : '') + '</div>') +
      '</div></details>'
  })
}

// Keep the full library intact for model links. Deck tabs and their Previous /
// Next buttons always use the same filtered, collection-order list.
let deckScope = 'table'
const isRewardDeck = group => group === 'Loot' || group === 'Treasure'
function galleryCards(group, scope = deckScope) {
  if (!isRewardDeck(group)) return allCards[group]
  const allowed = scope === 'table' ? tableCardIds() : null
  return rewardSets.filter(set => set.deck === group && (scope === 'table' || scope === 'all' || (scope === set.box&&editionSet(set,g.setup))))
    .flatMap(set => set.items.filter(c => !allowed || allowed.has(c.img))
      .map(c => [c.name, c.img, group.toLowerCase()]))
}
function deckToolbar(group) {
  if (!isRewardDeck(group)) return ''
  const n = group === 'Loot' ? g.deck.length : g.treasure.length
  const options = [['table', 'This game'], ['all', 'All boxes']]
  for (const id of releaseKeys) {
    if (rewardSets.some(set => set.deck === group && set.box === id)) options.push([id, releases[id].name])
  }
  const scope = select('deckScope', options.map(([id, label]) =>
    [id, label + ' · ' + galleryCards(group, id).length]), deckScope)
    .replace('aria-label="deckScope"', 'aria-label="Choose which cards to show"')
  const counts = deckScope === 'table' ? '<b>' + n + ' left</b>' : ''
  return '<div class="deckScope"><label><span>Show</span>' + scope + '</label>' + counts + '</div>'
}
function cardGrid(group, cards, tile) {
  if (!isRewardDeck(group)) return '<div class="gallery">' + list(cards, tile) + '</div>'
  let index = 0
  return list(rewardSets.filter(set => set.deck === group), set => {
    const rows = cards.filter(c => originByCard.get(c[1]) === set)
    if (!rows.length) return ''
    const key = set.boss || set.mini || set.site
    return '<section class="deckGroup"><h3>' +
      art(key ? 'figure-' + key : group.toLowerCase()) + setTitle(set) +
      '<small>' + rows.length + ' ' + group + '</small></h3>' +
      '<div class="gallery">' + list(rows, card => tile(card, index++)) + '</div></section>'
  })
}

// Classic, p. 5. Show the other side’s three choices in solo games.
// The six chosen IDs live on the draft, never on an in-progress save.
function treasurePicker(s){
  if(!kingRules(s))return ''
  const sets=eligibleSets(s)
  const picked=modelCards(s,sets)
  if(!sets.some(t=>(t.boss||t.mini)&&t.items.some(c=>!picked.includes(c))))return ''
  s.modelTreasure=picked.map(c=>c.img)
  return '<details class="modelDraft"><summary>Choose model Treasures <span>3 per side</span></summary><div id="chooseRelics"></div></details>'
}
function paintTreasureChoice(i=setup.role==='H'?3:0){
  const pane=$('chooseRelics')
  const canPick=j=>owned(setup,j<3?'C':'H')
  if(!pane || !canPick(i) || !setup.modelTreasure[i])return
  const options=eligibleSets(setup).filter(t=>t.boss||t.mini).flatMap(t=>t.items)
  const row=(title,base)=>'<h3>'+title+(canPick(base)?'':' · Computer')+'</h3><div class="relicRow">'+
    list(setup.modelTreasure.slice(base,base+3),(id,j)=>{
      const c=options.find(t=>t.img===id)
      return btn('chooseRelic '+(base+j),art(id,'',c.name)+c.name,base+j===i?'chosen':'',!canPick(base))
    })+'</div>'
  pane.dataset.slot=i
  pane.innerHTML=row('Consul',0)+row('Heroes',3)+'<p aria-live="polite">Select a card above, then tap its replacement below.</p><div class="relicRow">'+
    list(options.filter(c=>!setup.modelTreasure.includes(c.img)),c=>btn('swapRelic '+c.img,art(c.img,'',c.name)+c.name))+'</div>'
  hydrate(pane)
}
function replaceTreasure(id){
  const pane=$('chooseRelics'), i=Number(pane?.dataset.slot)
  if(!pane||!setup.modelTreasure[i]||!owned(setup,i<3?'C':'H')||setup.modelTreasure.includes(id))return
  if(!eligibleSets(setup).some(t=>(t.boss||t.mini)&&t.items.some(c=>c.img===id)))return
  setup.modelTreasure[i]=id
  paintTreasureChoice(i)
  modal.querySelector('.deckPreview').outerHTML=deckPreview(setup)
  hydrate(modal.querySelector('.deckPreview'))
  pane.querySelector('.chosen').focus({preventScroll:true})
}
