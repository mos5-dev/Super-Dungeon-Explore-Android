// Tutorial owns its session while the normal game is suspended on the title screen.
// Checkpoints are commands, not extra game saves. Rewinding replays the same choices.
const tutorial = (() => {
  let lessons, chapters, reset, role, progressKey
  let prior, index, history, goal, blast, reachCells
  let readCard, unlocked
  const sideName=()=>role==='C'?'Consul':role==='H'?'Heroes':'Both sides'
  const current = () => lessons[index]
  const hero = (k) => live().find((u) => u.type === k)
  const button = (cmd, text, cls = '', disabled = false) =>
    `<button type="button" class="${cls}" data-lesson="${cmd}" ${disabled ? 'disabled' : ''}>${text}</button>`
  const portrait = (k) => art('figure-' + k, 'learnModel')
  const line = (name, value) => `<div class="learnLine"><span>${name}</span><strong>${value}</strong></div>`
  const pair = () =>
    (role==='C'?['knuckle','iron']:['pal','ranger']).map((k) => button(k, portrait(k) + profiles[k].name, 'learnHero')).join('')
  function sample(l) {
    if (l.versus) {
      const [a, b, stat] = l.versus()
      return (
        line(a.name + ' · ' + stat, poolView(pool(a, stat, attackBonus(a, l.attack || 'strike', b), b))) +
        line(b.name + ' · ARM', poolView(pool(b, 'ARM')))
      )
    }
    switch (l.display) {
      case 'party':
      case 'cards':
        return pairWrap()
      case 'summon':
      case 'budget':
        return (
          line('Kobold Warrens', g.budget[sites()[0].id] + ' / 4 skulls') +
          line('Knucklehead · Ironscale', '1 · 2 skulls')
        )
      case 'initiative':
        return '<div class="learnDice" aria-label="Maximum stars per die">'+
          ['B','R','G'].map((die,i)=>'<span>'+poolView(die)+['Blue','Red','Green'][i]+' · up to '+Math.max(...faces[die].filter(Number))+' ★</span>').join('')+'</div>'+
          ['knuckle', 'pal', 'ranger']
          .map((k) => line(profiles[k].name + ' · WILL', poolView(pool(hero(k), 'WILL'))))
          .join('')
      case 'initResult':
        return line(g.lastRoll.hero, rollView(g.lastRoll.h)) + line(g.lastRoll.foe, rollView(g.lastRoll.c))
      case 'loot': {
        const item = g.pending[0].c
        return line(
          art(item.img, 'learnItem') + item.name,
          item.stat +
            ' + ' +
            poolView(item.die) +
            (item.extra?.ARM ? ' ARM + ' + poolView(item.extra.ARM) : '')
        )
      }
      case 'result': {
        const roll = g.log.find((x) => x.atk && x.def)
        return roll ? line(roll.atk.owner, rollView(roll.atk)) + line(roll.def.owner, rollView(roll.def)) : ''
      }
      case 'incoming':
        return (
          line(actor().name, rollView(g.incoming.attack)) +
          line('Paladin · ARM', poolView(pool(hero('pal'), 'ARM')))
        )
      case 'heal':
        return line(
          'Royal Paladin',
          '♥ ' +
            hero('pal').hp +
            ' / ' +
            hero('pal').max +
            '　·　' +
            hero('pal').pot +
            ' potion' +
            (hero('pal').pot === 1 ? '' : 's')
        )
      case 'halo':
        return line('Aura 3 · Armor bonus', poolView('B'))
      case 'status':
        return line(
          'Rex · ♥ ' + hero('rex').hp + ' / 5',
          hero('rex')
            .bad.map((s) => counterIcon(s) + ' ' + s)
            .join(' ')
        )
      case 'victory':
        return role==='C'?line('Heroes defeated','Consul wins'):line('Rex defeated', 'Heroes win')
    }
    if (blast) return line('Burst 1', blast.units.length + ' targets')
    const a = actor()
    if (a) return line(a.name, a.left + ' AP　' + a.move + ' SPD　♥ ' + a.hp)
    if (goal?.type) return line(goal.name, '♥ ' + goal.hp + ' / ' + goal.max)
    return ''
  }
  function frame() {
    const l = current(),
      [x, y, n] = l.view || chapters[l.chapter].view
    const extra = ($('courseTools')?.offsetHeight || 40) + 12
    const z = Math.min(W / n, Math.max(1, H - extra) / (n > 20 ? 13 : n * 0.85))
    cameraTo(n > 20 ? 13 : worldX(x), worldY(y) + extra / (2 * z), z)
  }
  function paintFloor(c) {
    if (!goal && !blast && !reachCells) return
    c.save()
    if (reachCells) {
      c.fillStyle = '#ffc54355'
      c.strokeStyle = '#ffdb89'
      c.lineWidth = 0.022
      for (const p of reachCells) {
        const [x, y] = center(p)
        c.fillRect(x - 0.465, y - 0.465, 0.93, 0.93)
        c.strokeRect(x - 0.465, y - 0.465, 0.93, 0.93)
      }
    }
    if (blast) paintAim(c, blast)
    if (goal) {
      const [x, y] = center(goal),
        n = goal.n || 1
      c.translate(x, y)
      c.fillStyle = '#ffd54d40'
      c.fillRect(-n / 2, -n / 2, n, n)
      c.lineWidth = 0.12
      c.strokeStyle = '#4c2d16'
      c.strokeRect(-n / 2, -n / 2, n, n)
      c.lineWidth = 0.065
      c.strokeStyle = '#ffdc49'
      c.strokeRect(-n / 2, -n / 2, n, n)
      c.strokeStyle = '#fffbd2'
      c.lineWidth = 0.095
      for (let i = 0; i < 4; i++) {
        c.beginPath()
        c.moveTo(-n / 2 + 0.22, -n / 2)
        c.lineTo(-n / 2, -n / 2)
        c.lineTo(-n / 2, -n / 2 + 0.22)
        c.stroke()
        c.rotate(Math.PI / 2)
      }
    }
    c.restore()
  }
  function present() {
    const l = current(),
      chapter = chapters[l.chapter]
    options = l.tiles?.() || []
    aims = l.targets?.() || []
    goal = l.target?.()
    blast = l.burst ? aimPlan(actor(), 'sparkle', g.lessonAim, targets(actor(), 'sparkle')) : null
    reachCells = l.reach
      ? [
          ...rangeAttacks(hero('ranger'))
            .attacks.find((a) => a.k === 'missile')
            .cells.values()
        ]
      : null
    if (index > unlocked) {
      unlocked = index
      try { localStorage.setItem(progressKey,String(unlocked)) } catch {}
    }
    readCard = false
    const desk = $('lessonDesk'),
      header = $('lessonHead')
    header.innerHTML = `<div><small>Tutorial　·　${index + 1} / ${lessons.length}</small><strong>${chapter.title}</strong></div>
     ${button('lessons', 'Lessons')}${button('exit', 'Exit')}
     <i style="width:${(100 * (index + 1)) / lessons.length}%"></i>`
    const icon = l.icon || chapter.icon
    const label = (l.observe ? (role==='H'?'Consul moved':'Heroes moved') : sideName()) + '　·　' + (g.round
      ? 'Round ' + g.round + '　·　Power ' + g.power + '　·　Loot ' + g.meter
      : '8-Bit　·　Guided match')
    desk.innerHTML = `<div class="learnScroll">
    <div class="learnTitle">${portrait(icon)}<div><small>${label}</small><h2>${l.title}</h2></div></div>
    <p>${l.prompt?.()||l.body}</p><div class="learnSample">${sample(l)}</div>
    <div class="learnHint" id="learnHint" role="status">${goal ? 'Tap the gold square on the map. Use Focus to find it.' : l.display === 'victory' ? 'Use Lessons to replay any chapter.' : 'Tap a model to inspect it or open Tracker.'}</div>
    </div><div class="learnActions">${button('prev', '‹ Back', '', !index)}${l.alternative ? button('alt', l.alternative) : ''}${goal ? button('locate', 'Find · '+l.action, 'learnFind') : button(l.run?'act':'next', l.action, 'primary', l.display==='cards')}</div>`
    if (goal) {
      const el=desk.querySelector('.learnFind')
      el.setAttribute('aria-label', 'Find target for '+l.action)
    }
    hydrate(desk)
    frame()
  }
  function pick(p) {
    if (goal) {
      if (p.valid && range(goal,p)===0) return forward(0,p)
      return hint('Try again. Tap the gold square for “'+current().action+'”.')
    }
    if (p.valid && at(p.x,p.y)) return inspect(at(p.x,p.y))
    hint('Use the action below to continue.')
  }
  function hint(msg) {
    const bar=$('learnHint')
    bar.textContent=msg
    bar.classList.add('retry')
    bar.parentElement.scrollTop=bar.parentElement.scrollHeight
  }
  function perform(l, choice, p) {
    const point = p || l.target?.()
    l.run?.(choice, point && { x: point.x, y: point.y })
    clash = null
  }
  function forward(choice, p) {
    const l=current()
    if (choice && !l.alternative) return
    if (l.display==='cards' && !readCard) return hint('Open a model card first.')
    if (goal && !choice && (!p?.valid || range(goal,p)!==0)) return hint('Tap the gold square on the map.')
    if (index === lessons.length - 1) return exit()
    perform(current(), choice, p)
    history[index] = { choice, p }
    index++
    current().observe?.()
    present()
  }
  function seek(to) {
    if (!Number.isInteger(to) || to < 0 || to > unlocked || to >= lessons.length) return
    steps.clear()
    reset()
    history.length = Math.min(history.length, to)
    for (index = 0; index < to; index++) {
      const { choice = 0, p } = history[index] || {}
      current().observe?.()
      perform(current(), choice, p)
    }
    steps.clear()
    current().observe?.()
    present()
  }
  function sheet(title, html) {
    show(title, html)
    modal.classList.add('lessonSheet')
    modal.querySelector('.title button').removeAttribute('data-do')
    modal.querySelector('.title button').dataset.lesson = 'close'
  }
  function inspect(u) {
    if (u.side === 'H') return sheet(u.name, partyCard(u.type, g.setup))
    const abilities = (u.abilities || []).map((k) => actions[k]?.[0]).filter(Boolean)
    sheet(
      u.name,
      portrait(u.type) +
        line('HP', u.hp + ' / ' + u.max) +
        (u.cost ? line('Skulls', u.cost) : '') +
        ['ATT', 'ARM', 'WILL', 'DEX']
          .filter((s) => u[s])
          .map((s) => line(s, poolView(u[s])))
          .join('') +
        (abilities.length ? line('Actions', abilities.join(' · ')) : '') +
        (u.site ? '<p>Spawns monsters while standing. The tower cannot move.</p>' : '')
    )
  }
  function guide() {
    const topics = [
      [
        'Setup and controls',
        'Choose Heroes or Consul to face the computer. Difficulty changes its decisions. Play both sides for local play. Each tile has two faces. Use one face per tile. Drag the board, pinch or scroll to zoom and use Fit to find the whole map. In this tutorial, tap a figure to inspect it between objectives.'
      ],
      [
        'Cards, movement and timing',
        'During a match, select a portrait and choose Expand to review its stats and equipment. Swipe to compare heroes, pinch to zoom and flip the card to read the back. Use the compact menu to act. Undo a move before taking another action. Watch your remaining AP and Speed. End activation hands play to the other side when it has models available.'
      ],
      [
        'Attacks and counters',
        'Range previews start where you stand. Aim a line, cross, wave, burst or spray and review every target before committing. Dangerous includes friendly models. Each affected model defends once. Read the attack for special defenses. For Backlash, a higher defense roll wounds the attacker. Each different status has its own icon. Hold one to read it.'
      ],
      [
        'Potions, treasure and losses',
        'A hero can spend a bottle for an eligible party potion, even during someone else’s activation. You can’t use one to make room for a refill. Sacrifice new gear to heal or clear a status. A new relic can also restore a potion. Equip held rewards at round end. Roxor allows a trade of two unequipped Loot cards once per round. Some chests hide Boo Booty. Check the Resurrection Charm at the start of a round to recover a fallen ally.'
      ],
      [
        'Larger parties and bosses',
        'With two heroes, 16-Bit brings the mini-boss next round. With three, Super! brings the Dungeon Boss. With five, the first full gauge starts Overcharge. The Consul draws one Loot card per surviving hero and keeps one for all monsters except the dungeon boss. The second full gauge brings the boss. A standing tower grants an extra boss activation.'
      ],
      [
        'Playing different heroes',
        'The Druid can trade a single square for the Bear’s four-square base. Look for a legal footprint. The Barbarian’s Rage lasts for that activation. Watch for free attacks after wounds, auras, immunity and reactions. For exact wording, open the Rulebook and search for a term.'
      ]
    ]
    sheet(
      'Field guide',
      pairWrap() +
        topics.map(([k, v]) => `<details><summary>${k}</summary><p>${v}</p></details>`).join('') +
        button('book', 'Open Rulebook', 'primary') +
        button('lessons', 'Lessons')
    )
  }
  function pairWrap() {
    return '<div class="learnParty">' + pair() + '</div>'
  }
  function menu() {
    sheet(
      'Tutorial',
      chapters
        .map(({ title, icon, index: start }, i) =>
          button(
            'jump ' + start,
            portrait(icon) +
              '<span><small>Lesson ' +
              (i + 1) +
              '</small>' +
              title +
              '</span>' +
              (start > unlocked ? 'Locked' : i === current().chapter ? '◆' : '›'),
            'chapterLink', start > unlocked
          )
        )
        .join('') +
        button('guide', 'Field guide') +
        button('book', 'Rulebook') +
        button('close', 'Resume tutorial', 'primary') +
        button('exit', 'Exit to main menu')
    )
  }
  function back() {
    if (modal.open) modal.close()
    else menu()
    return 'tutorial'
  }
  function route(e) {
    const el = e.target.closest('[data-lesson]')
    if (!el || el.disabled) return
    const [cmd, arg] = el.dataset.lesson.split(' ')
    switch (cmd) {
      case 'next':
        if (!current().run) return forward(0)
        return
      case 'act':
        if (current().run) return forward(0)
        return
      case 'locate':
        frame()
        return hint('Tap the gold square on the board to continue.')
      case 'alt':
        return forward(1)
      case 'prev':
        return seek(index - 1)
      case 'exit':
        return exit()
      case 'focus':
        return frame()
      case 'room':
        return roomView(+arg)
      case 'lessons':
        return menu()
      case 'jump':
        modal.close()
        return seek(+arg)
      case 'book':
        return rulebook.open()
      case 'tracker':
        return sheet(
          'Adventure Tracker',
          '<div inert>' +
            tracker(true) +
            '</div>' +
            line('Power', g.power + ' / '+powerLimit()) +
            line('Loot', g.meter + ' / 15') +
            '<p>Wounds from both sides advance Power. Bonus skulls can pay for spawning or clear a monster status next round. At 15 Power the Consul reaches 16-Bit. Every third monster wound earns Loot. Only Loot resets each round.</p>' +
            button('close', 'Return to lesson', 'primary')
        )
      case 'guide':
        return guide()
      case 'close':
        return modal.close()
      case 'pal':
      case 'ranger':
        if(current().display==='cards') {
          readCard=true
          $('lessonDesk').querySelector('[data-lesson="next"]').disabled=false
        }
        return sheet(profiles[cmd].name, partyCard(cmd, g.setup))
      case 'knuckle':
      case 'iron':
        if(current().display==='cards'){
          readCard=true
          $('lessonDesk').querySelector('[data-lesson="next"]').disabled=false
        }
        return inspect({...blankUnit(cmd),hp:cards[cmd].hp})
    }
  }
  function choose(){
    if(prior||!homeOpen)return
    const banner=(side,img,title,subtitle)=>btn('course '+side,art('shelf-'+img)+'<b>'+title+'</b><span>'+subtitle+'</span>','teamFlag '+side)
    show('Tutorial',courtTitle('Tutorial','rogueart','rangerart')+
      '<div class="courseBlurb">2011 Base Set　·　Choose your side</div><div class="guildTeams">'+
      banner('H','paladin','Play as Heroes','Open chests and defeat Rex')+
      banner('C','dragon','Play as Consul','Spawn Kobolds and command Rex')+'</div>'+
      '<div class="guildFoot">'+btn('homeMenu','‹ Main menu','cutGem')+btn('course both','Practice both sides','cutGem ruby')+'</div>',true)
    modal.classList.add('sidePicker','court','coursePicker')
    modal.querySelector('.title').remove()
    modal.setAttribute('aria-label','Choose your tutorial side')
  }
  function start(side) {
    if (prior || !homeOpen || !['C','H','both'].includes(side)) return
    role=side
    progressKey='dungeon-course-925-'+role
    ;({lessons,chapters,reset}=practiceMatch(role))
    clearTimeout(aiTimer)
    clearTimeout(defenseTimer)
    prior = {
      g,
      field,
      cards,
      viewCache,
      options,
      aims,
      moving,
      selected,
      foe,
      planned,
      preview,
      hover,
      pinnedHero,
      skill,
      spawnType,
      undo,
      ruler,
      mouse4,
      clash,
      liveSave,
      rangeView,
      view: { ...camera }
    }
    viewCache = new Map()
    moving = new Map()
    selected =
      foe =
      planned =
      preview =
      hover =
      pinnedHero =
      skill =
      spawnType =
      undo =
      ruler =
      mouse4 =
      clash =
      rangeView =
        null
    liveSave = false
    unlocked=0
    try { unlocked=Math.max(0,Math.min(lessons.length-1,Number(localStorage.getItem(progressKey))||0)) } catch {}
    history = []
    index = 0
    modal.close()
    document.body.classList.add('inCourse')
    document.body.insertAdjacentHTML(
      'beforeend',
      '<header id="lessonHead"></header><section id="lessonDesk" aria-live="polite"></section>'
    )
    $('stage').insertAdjacentHTML(
      'beforeend',
      '<nav id="courseTools">' +
        button('room 0', 'Room 1') +
        button('room 1', 'Room 2') +
        button('focus', 'Focus') +
        button('tracker', 'Tracker') +
        button('guide', 'Guide') +
        '</nav>'
    )
    document.addEventListener('click', route)
    seek(0)
    sizeBoard()
    setBoardVisibility()
  }
  function exit() {
    document.removeEventListener('click', route)
    for (const el of ['lessonHead', 'lessonDesk', 'courseTools']) $(el).remove()
    document.body.classList.remove('inCourse')
    steps.clear()
    finger.clear()
    drag = null
    ;({
      g,
      field,
      cards,
      viewCache,
      options,
      aims,
      moving,
      selected,
      foe,
      planned,
      preview,
      hover,
      pinnedHero,
      skill,
      spawnType,
      undo,
      ruler,
      mouse4,
      clash,
      liveSave,
      rangeView
    } = prior)
    Object.assign(camera, prior.view)
    prior = goal = reachCells = blast = history = null
    homeScreen()
    sizeBoard()
    setBoardVisibility()
  }
  return {
    get active() {
      return !!prior
    },
    choose,
    start,
    get role(){return role},
    pick,
    back,
    frame,
    paintFloor
  }
})()
