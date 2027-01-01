// Android navigation contains only views. Never restore an old combat state on Back.
// Avoid rendering the 3D world behind an inspection window, replay or title.
function setBoardVisibility() {
  if (table3d)
    table3d.pause((homeOpen && !tutorial.active) || !$('initiative').hidden || (modal.open&&!startCandidate) || !$('fight').hidden || document.hidden)
}
const coverWatch = new MutationObserver(setBoardVisibility)
coverWatch.observe(modal, { attributes: true, attributeFilter: ['open'] })
coverWatch.observe($('fight'), { attributes: true, attributeFilter: ['hidden'] })
document.addEventListener('visibilitychange', setBoardVisibility)
const appLayers = []
const draftHistory = []
let returnedFromBoard = false,
  underlay = null
const childViews = new Set([
  'review',
  'condition',
  'charm',
  'charmSelect',
  'keys',
  'deck',
  'shelf',
  'boxContents',
  'sculpt',
  'view',
  'photo',
  'model',
  'info',
  'rack',
  'help',
  'rulebook',
  'supply',
  'tracker',
  'log',
  'legion',
  'held',
  'trade',
  'partyPotions',
  'potions'
])
function rememberView(cmd, el) {
  if (
    !modal.open ||
    homeOpen ||
    !modal.contains(el) ||
    !childViews.has(cmd) ||
    modal.classList.contains('studio')
  )
    return
  // Changing a tab, flipping the same card, and stepping between siblings
  // should return to the parent in one gesture.
  if (
    (cmd === 'view' && !$('search')) ||
    (cmd === 'deck' && $('search')) ||
    (cmd === 'shelf' && $('modelSearch')) ||
    (cmd === 'info' &&
      modal.querySelector('[data-do^="info "][data-do$=" front"],[data-do^="info "][data-do$=" back"]'))
  )
    return
  const children = Array.from(modal.children).filter((n) => n.id !== 'guideTip')
  const scroll = [modal, ...modal.querySelectorAll('*')]
    .filter((n) => n.scrollTop || n.scrollLeft)
    .map((n) => [n, n.scrollLeft, n.scrollTop])
  appLayers.push({
    children,
    scroll,
    cls: modal.className,
    change: modal.onchange,
    refs: [groupName, filter, galleryOffset, viewing, shelf, shelfY, modelQuery, modelIndex, compareWith, deckScope]
  })
  if (appLayers.length > 12) appLayers.shift()
}
function rememberBoard() {
  if (tutorial.active) return
  if (modal.open) return
  appLayers.length = 0
  const side = $('side')
  underlay = {
    expanded: side.classList.contains('spread'),
    peek: pinnedHero,
    scroll: side.querySelector(':scope>.stack')?.scrollTop || 0
  }
}
function restoreLayer() {
  const layer = appLayers.pop()
  Studio.close()
  if ($('guideTip').parentElement === modal) document.body.append($('guideTip'))
  $('guideTip').hidden = $('tip').hidden = true
  modal.className = layer.cls
  modal.onchange = layer.change
  modal.replaceChildren(...layer.children)
  ;[groupName, filter, galleryOffset, viewing, shelf, shelfY, modelQuery, modelIndex, compareWith, deckScope] = layer.refs
  modal.scrollTo(0, 0)
  for (const [node, x, y] of layer.scroll) node.scrollTo(x, y)
}
function setupBack() {
  if(modal.classList.contains('coursePicker')){homeScreen();return 'home'}
  if(modal.classList.contains('extraShelf')){chooseBase();return 'setup'}
  if (modal.classList.contains('sidePicker') || modal.classList.contains('boxContents')) {
    showExpansions()
    return 'setup'
  }
  if (modal.classList.contains('adventures')) {
    teamScreen()
    return 'setup'
  }
  if (modal.classList.contains('home')) {
    if (returnedFromBoard && liveSave) {
      resumeTable()
      return 'board'
    }
    return 'root'
  }
  if (modal.querySelector('.draft')) {
    const last = draftHistory.pop()
    if (last) {
      setup.rooms = last.rooms
      offer4 = last.offer
      draftView()
    } else settings()
  } else if (modal.querySelector('.startButtons')) {
    if (setup.role === 'both' && stage4 === 'consul') {
      stage4 = 'party'
      settings()
    } else adventureSize()
  } else homeScreen()
  return 'setup'
}
function goTitle() {
  if (!homeOpen) returnedFromBoard = !g.winner
  appLayers.length = draftHistory.length = 0
  underlay = null
  staged = null
  homeScreen()
}
function resumeTable() {
  homeOpen = false
  returnedFromBoard = false
  shut()
}
function closeLayer() {
  if(startCandidate)startCandidate=hover=null
  if (tutorial.active) {
    modal.close()
    return 'tutorial'
  }
  if (homeOpen) return setupBack()
  if (modal.classList.contains('skillPrompt')) staged = null
  if (appLayers.length) {
    restoreLayer()
    return 'previous'
  }
  const board = underlay
  staged = null
  // Closing an inspection while a hero is pinned must not unpause defense.
  if (board?.peek && $('peek') && pinnedHero === board.peek) {
    Studio.close()
    modal.close()
    $('guideTip').hidden = true
    underlay = null
  } else {
    shut()
    if (board && !modal.open) {
      if (board.expanded) expandHand(true)
      const panel = $('side').querySelector(':scope>.stack')
      if (panel) panel.scrollTop = board.scroll
    }
  }
  return 'board'
}
function phoneControls() {
  show(
    'Touch controls',
    '<div class="backGuide">' +
      [
        [
          'Initiative',
          'Use View map before or after rolling. Tap a model to inspect it. Use Return to initiative or Back to pick up where you left off.'
        ],
        [
          'Party potions',
          'Choose Potions in the menu or during defense. Choose the hero supplying the potion, then a recipient. Gray heroes can still use potions. During initiative, find Potions in the menu.'
        ],
        ['Move around', 'Drag to pan and pinch to zoom. Use Menu → Fit map to see the entire dungeon.'],
        [
          'Read the portraits',
          'A gold arrow marks the active model. Gray with a check means finished for the round. An × means fallen. A monster group shows how many copies still have to finish. Tap it to check each one.'
        ],
        [
          'Resurrect a hero',
          'Tap an equipped Charm or a fallen portrait to check timing. At round start, choose Activate, then tap the fallen hero to roll.'
        ],
        [
          'Find spawning points',
          'A gold square with a tower marks a fixed spawn. Monsters can move, spawning points stay put.'
        ],
        [
          'Check range',
          'Select Show attack range from a character card or Range during a turn. Tap a figure to compare, then Hide range to go back. Only visible squares from the current position count.'
        ],
        [
          'Aim a skill',
          'Tap a tile to preview the gold area. Red marks friendly fire. Pick a highlighted target and tap Review attack. A Wave stays centered on you. Back lets you change your aim.'
        ],
        [
          'Check a shot',
          'Open Battle log and expand Shot path to see the squares and walls when the attack happened.'
        ],
        [
          'Check a hero',
          'Tap a ready hero or portrait to select them. Expand shows both sides and equipment. Preview targets or switch heroes freely. Your first move or action starts the activation and shows End activation.'
        ],
        ['Inspect an effect', 'Hold an ability, condition or square to see what it does.'],
        [
          'Undo activation',
          'Before moving, using a potion or acting, tap Undo activation to choose a different model. This restores automatic start-of-turn changes.'
        ],
        [
          'Run',
          'Use Run beside End activation to spend all AP for double total Speed. Movement already used counts toward the total.'
        ],
        [
          'Go back',
          'Back closes a panel or cancels aiming first. On an untouched activation it returns to model selection. Otherwise it opens the table menu.'
        ],
        [
          'Save and resume',
          'The game saves after changes to the board. Choose Title screen to leave a game and Resume to continue.'
        ]
      ]
        .map(([title, body]) => '<p><b>' + title + '</b>' + body + '</p>')
        .join('') +
      '</div>' +
      btn('close', 'Back', 'primary')
  )
}
window.dungeonBack = function dungeonBack() {
  if (window.dungeonUpdates?.back()) return 'update'
  if (closeExample()) return 'card'
  if (modal.open && modal.classList.contains('rulebook')) return rulebook.back()
  if (tutorial.active) return tutorial.back()
  if (rangeView) {
    hideRange()
    return 'range'
  }
  if (!$('fight').hidden) {
    dismissFight()
    return 'replay'
  }
  if (scouting) $('guideTip').hidden = true
  else if (!$('guideTip').hidden && isPocket()) {
    $('guideTip').hidden = true
    return 'hint'
  }
  if (modal.open && modal.classList.contains('finale')) {
    goTitle()
    return 'home'
  }
  if (modal.open) return closeLayer()
  if (scouting) {
    returnToInitiative()
    return 'initiative'
  }
  if ($('peek')) {
    hidePeek()
    render()
    return 'portrait'
  }
  if ($('side').classList.contains('spread')) {
    expandHand(false)
    return 'sheet'
  }
  if (skill || spawnType) {
    skill = spawnType = staged = null
    clearHover()
    render()
    return 'target'
  }
  if (undoActivation()) return 'activation'
  phoneMenu()
  return 'menu'
}
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key !== 'Escape' || e.isComposing || e.repeat) return
    e.preventDefault()
    e.stopImmediatePropagation()
    window.dungeonBack()
  },
  true
)
