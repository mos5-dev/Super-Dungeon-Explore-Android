// Model previews share the art on the physical cards, preserving every copy's identity.
function sculptFor(img) {
  img = String(img)
  if (MODELS[img]) return img
  if (img.startsWith('card')) return { W: 'weapon', I: 'item', A: 'armor', R:'item' }[loot[+img.slice(4)].slot]
  if (img.startsWith('relic')) {
    const c = relics[+img.slice(5)]
    if(c.scan)return c.fx==='boo'?'boo':c.set==='Wonders'?c.fx:c.slot==='W'?'weapon':c.slot==='A'?'armor':'item'
    if(c.set==='Vandella')return 'perfume'
    if(c.set==='Von Drakk')return 'manorloot'
    return c.fx === 'boo'
      ? 'boo'
      : c.set === 'Gold'
        ? 'goldloot'
        : c.set === 'Starfire'
          ? 'dragonloot'
          : 'fireloot'
  }
  return img.replace(/(fx)?(back|card)$/, '').replace(/2$/, '')
}
const collection = Object.entries(allCards)
  .flatMap(([group, items]) =>
    items.map(([title, img, reverse], i) => ({
      title: copyName(items, i),
      img,
      reverse,
      group,
      idx: i,
      model: figureKey(sculptFor(img))
    }))
  )
  .filter((item) => MODELS[item.model])
collection.push({ title: 'Treasure Chest', img: 'chest', group: 'Terrain', model: 'chest' })
const additionalCastings = {
  slow2: ['Slowpoke · Reaching', 'slowcard', 'Consul'],
  hound2: ['Ember Hound · Leaping', 'houndcard', 'Consul'],
  shell: ['Rocktop · Shell', 'slowcard', 'Consul'],
  chest2: ['Treasure Chest · Beveled', 'chest', 'Terrain'],
  chest3: ['Treasure Chest · Engraved', 'chest', 'Terrain']
}
for(const k of ['kaiken','kunoichi','madoushi','yajiri','chunin','oni'])additionalCastings[k+'jade']=[profiles[k].name+' · Green',k+'card','Consul']
for (const [model, [title, img, group]] of Object.entries(additionalCastings)) {
  collection.push({ model, title, img, group })
}
let shelf = 'New',
  shelfY = 0,
  modelIndex = 0,
  modelQuery = ''
const modelButton = (id, caption = 'View 3D model') =>
  MODELS[figureKey(sculptFor(id))] ? btn('model ' + id, caption, 'modelButton') : ''
function baseLabel(id) {
  if (id === 'perfume') return 'Vandella’s relic'
  if (id === 'shell') return 'Uses the Rocktop’s base'
  if (id==='onijade')return '2×2 base'
  if (additionalCastings[id]) return '1×1 base'
  if (cards[id]) return cards[id].n + '×' + cards[id].n + ' base'
  return id === 'difficult' || id === 'lava' ? 'Tile effect' : 'Shared card art'
}
const newModels=Object.values(galleryGroups).flat()
const galleryModel=id=>collection.find(c=>c.model===id)
function modelShelf(filter = 'New', back = false) {
  if (!back) {
    modelQuery = ''
    shelfY = 0
  }
  shelf = filter
  const groups = [...new Set(['New',...collection.map((c) => c.group)])]
  show(
    'Miniatures',
    `<div class="split wrap"><div class="tabs">${list(groups, (k) => btn('shelf ' + k, k + ' ' + (k==='New'?newModels.length:collection.filter((e) => e.group === k).length), shelf === k ? 'active' : ''))}</div><input type="search" id="modelSearch" placeholder="Search all models" aria-label="Search all models"></div>
 <div id="modelCards" class="modelGrid"></div>`,
    true
  )
  modal.classList.add('court','miniShelf')
  const input = $('modelSearch')
  input.value = modelQuery
  input.oninput = () => {
    modelQuery = input.value.trim().toLowerCase()
    const matches = !modelQuery&&shelf==='New'?newModels.map(galleryModel).filter(Boolean):collection.filter((c) =>
      modelQuery ? c.title.toLowerCase().includes(modelQuery) : c.group === shelf
    )
    const grid = $('modelCards')
    grid.innerHTML =
      list(matches, (c) =>
        btn(
          'sculpt ' + collection.indexOf(c),
          art('figure-' + c.model, '', c.title) +
            '<b>' +
            c.title +
            '</b><span>' +
            baseLabel(c.model) +
            '</span>'
        )
      ) || '<p>No matching cards</p>'
    hydrate(grid)
  }
  input.oninput()
  modal.scrollTop = shelfY
}
let compareWith = ''
function modelReference(card, back = false) {
  if (card.model==='vandella' || card.model==='perfume') return manorPrint(card.model+'-', back)
  return detailCard(back ? card.reverse : card.img)
}
function openModel(i) {
  modelIndex = (i + collection.length) % collection.length
  const c = collection[modelIndex],
    k = c.model
  if ($('modelSearch')) {
    shelfY = modal.scrollTop
    compareWith = ''
  }
  if (!cards[k]) compareWith = ''
  if (compareWith === k) compareWith = k === 'druid' ? 'bear' : 'druid'
  const choices = Object.keys(cards)
    .filter((id) => MODELS[id] && k !== id)
    .sort((a, b) => cards[a].n - cards[b].n || cards[a].name.localeCompare(cards[b].name))
    .map((id) => [id, cards[id].n + '×' + cards[id].n + ' · ' + cards[id].name])
  const compare = compareWith
    ? {
        data: MODELS[compareWith][1],
        sizes: [cards[k].n, cards[compareWith].n],
        defaults: [profiles[k].n, profiles[compareWith].n],
        label:
          cards[k].name +
          ' ' +
          baseLabel(k) +
          '     /     ' +
          cards[compareWith].name +
          ' ' +
          baseLabel(compareWith)
      }
    : null
  const ref = c.reverse ? btn('flipref', 'Flip Card') : ''
  const related = cards[k]
    ? cards[k].tag
    : ['lava', 'difficult'].includes(k)
      ? 'Tile effect'
      : 'Shared card art'
  show(
    c.title,
    `<div class="showcase"><div class="sculpt" id="sculpt">${art('figure-' + k, 'still', c.title)}<output>Loading model…</output></div>
 <div class="sourceCard"><div class="eyebrow">${c.group} · ${baseLabel(k)}</div>
 <div id="refBody">${k === 'shell' ? '<section class="paper">' + art('figure-shell', 'miniArt') + '<h2>Shell</h2><p>Slowpoke, Roller, Bombardier and Crusher tuck into the same shell while Shell is active. Each keeps its own base and health.</p></section>' : modelReference(c)}</div>${compare ? '<label>Compare with ' + select('reference', choices, compareWith) + '</label>' : ''}<div class="buttons">${ref}${btn('shelfBack', 'Miniatures')}</div>
 <div class="dim tiny">${cards[k] ? related + ' · ' + cards[k].speed + ' Speed · ' + cards[k].hp + ' HP' : MODELS[k][0]} ${c.group === 'Adventure' ? ' · Boss effects' : ''}</div></div></div>
 <div class="split wrap"><div class="group">${btn('prevModel', '‹ Previous')}<span class="dim tiny">${shelf==='New'&&!modelQuery&&newModels.includes(k)?(newModels.indexOf(k)+1)+' / '+newModels.length:(modelIndex+1)+' / '+collection.length}</span>${btn('nextModel', 'Next ›')}</div>
 ${cards[k] ? btn('compare', compare ? 'Single model' : 'Compare sizes', 'modelButton') : ''}
 <div class="group"><button id="clip" disabled>Pause motion</button><button id="spin" disabled>Spin</button><button id="home" disabled>Reset view</button></div></div>`,
    true
  )
  modal.classList.add('studio')
  if (compare)
    $('reference').onchange = (e) => {
      compareWith = e.target.value
      openModel(modelIndex)
    }
  Studio.view($('sculpt'), MODELS[k][1], compare)
}
function galleryStep(direction){
  const i=newModels.indexOf(collection[modelIndex].model)
  if(shelf==='New'&&!modelQuery&&i>=0){
    const key=newModels[(i+newModels.length+direction)%newModels.length]
    return openModel(collection.indexOf(galleryModel(key)))
  }
  return openModel(modelIndex+direction)
}
function inspectModel(img) {
  compareWith = ''
  let index = collection.findIndex((c) => c.img === img)
  if (index < 0) index = collection.findIndex((c) => c.model === figureKey(sculptFor(img)))
  if (index >= 0) {
    shelf = collection[index].group
    modelQuery = ''
    shelfY = 0
    openModel(index)
  }
}
function flipReference() {
  const c = collection[modelIndex],
    el = $('refBody')
  if (c.reverse && el) {
    el.dataset.face = el.dataset.face === 'back' ? 'front' : 'back'
    el.innerHTML = modelReference(c, el.dataset.face === 'back')
    hydrate(el)
  }
}
function desktopHelp() {
  show(
    'PC controls',
    `<div class="guide">${list(
      [
        ['V', 'View the dungeon during initiative. Press V again or Escape to return to your picks or result.'],
        [
          'Portraits',
          'Hover to preview. Click to pin, then Activate. At initiative, click a portrait to choose the roller.'
        ],
        [
          'Auto defense',
          'Defense waits when you have a potion. Auto on adds a two-second timer. Open Potions to pause it.'
        ],
        ['Left click', 'Activate a piece, inspect the tracker, use an action or move to a highlighted square.'],
        ['Right click', 'Inspect a model in 3D without using an action.'],
        ['Drag / wheel', 'Pan the board or zoom toward the pointer.'],
        ['1 – 5', 'Center a room.'],
        ['W A S D / arrows', 'Pan the board.'],
        ['F / + / −', 'Fit the board or zoom.'],
        ['R', 'Check attack range for the active or pinned character. Press again to return.'],
        ['Esc', 'Close a window or cancel targeting.'],
        ['M', 'Open Miniatures. Use the arrow keys to browse.'],
        ['C / P / L', 'Open Cards, open party potions or open the battle log.'],
        ['Space', 'Roll initiative, or pause and resume computer turns.'],
        ['Ctrl + Z', 'Undo your last move before using an action.'],
        ['?', 'Show these controls.']
      ],
      ([keys, desc]) => '<b>' + keys + '</b><span>' + desc + '</span>'
    )}</div>`
  )
}
canvas.oncontextmenu = (e) => {
  e.preventDefault()
  if (rangeView) return
  const { valid, x, y } = tilePoint(e),
    b = valid && at(x, y)
  const terrain = valid && forestEffects[tileAt(x, y)]
  if (b) inspectModel(b.type)
  else if (terrain) show('Tile effect', detailCard(terrain[1]))
  else if (valid && ['*', '~'].includes(tileAt(x, y))) inspectModel(tileAt(x, y) === '*' ? 'lava' : 'difficult')
}
document.addEventListener('keydown', (e) => {
  if (tutorial.active) return
  if (e.altKey || e.metaKey || e.target.matches('input,select,textarea')) return
  const k = e.key.toLowerCase()
  if (!$('fight').hidden) return
  if (rangeView) {
    if (k === 'escape' || (k === 'r' && !e.ctrlKey)) {
      e.preventDefault()
      if (!e.repeat) hideRange()
      return
    }
    if (
      ![
        'a',
        'w',
        's',
        'd',
        'arrowup',
        'arrowleft',
        'arrowright',
        'arrowdown',
        '+',
        '=',
        '-',
        'f',
        '1',
        '2',
        '3',
        '4',
        '5'
      ].includes(k) ||
      e.ctrlKey
    )
      return
  }
  if (modal.open) {
    if ($('sculpt') && (k === 'arrowleft' || k === 'arrowright')) {
      e.preventDefault()
      galleryStep(k === 'arrowright' ? 1 : -1)
    }
    return
  }
  if (!e.ctrlKey && k === 'r' && !e.repeat && !homeOpen) return showRange($id(pinnedHero) || actor() || readySource)
  if (!e.ctrlKey && k === 'p' && !e.repeat && !scouting && !homeOpen) {
    e.preventDefault()
    return partyPotions()
  }
  if (!e.ctrlKey && k === 'v' && (scouting || !$('initiative').hidden)) {
    e.preventDefault()
    if (!e.repeat) {
      if (scouting) returnToInitiative()
      else viewInitiativeMap()
    }
    return
  }
  if (!$('initiative').hidden) {
    if (e.ctrlKey || e.repeat) return
    if (k === ' ' && (!e.target.matches('button') || e.target.matches('[data-do^="contender "]'))) {
      e.preventDefault()
      $('initiative').querySelector('[data-do="roll"]')?.click()
    }
    if (/^[1-5]$/.test(k)) $('initiative').querySelectorAll('[data-do^="contender "]')[Number(k) - 1]?.click()
    return
  }
  if (e.ctrlKey) {
    if (k === 'z' && undo) {
      e.preventDefault()
      $('side').querySelector('[data-do="undo"]')?.click()
    }
    return
  }
  if (k === ' ' && e.target.matches('button')) return
  const pan = {
    a: [-1, 0],
    arrowleft: [-1, 0],
    d: [1, 0],
    arrowright: [1, 0],
    w: [0, -1],
    arrowup: [0, -1],
    s: [0, 1],
    arrowdown: [0, 1]
  }[k]
  if (pan) {
    e.preventDefault()
    cameraTo(camera.x + pan[0] * 1.35, camera.y + pan[1] * 1.35, scale)
    return
  }
  if (k === '+' || k === '=' || k === '-') {
    e.preventDefault()
    return zoom(scale * (k === '-' ? 0.81 : 1.235))
  }
  if (e.repeat) return
  if (k >= '1' && k <= '5' && +k <= tileCount()) return roomView(+k - 1)
  if (k === 'f') fitAll()
  if (scouting) return
  if (k === 'escape') {
    skill = spawnType = null
    render()
  }
  if (k === 'm') modelShelf()
  if (k === 'c') gallery('Heroes')
  if (k === 'l') document.querySelector('[data-do="log"]')?.click()

  if (k === '?') desktopHelp()
  if (k === ' ') {
    e.preventDefault()
    $('side').querySelector('[data-do="roll"],[data-do="pause"]')?.click()
  }
})
