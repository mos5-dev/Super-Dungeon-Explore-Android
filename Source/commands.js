// Board and dialog commands. Read-only review handles its own events.
document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-do]')
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return
  const [cmd, v, w, z] = el.dataset.do.split(' '),
    a = turnPiece(),
    b = $id(v)
  if (rangeView) {
    if (cmd === 'hideRange') return hideRange()
    if (cmd === 'rangeFilter') return selectRange(v)
    if (cmd === 'rail') return setRangeSubject(b)
    if (!['room', 'plus', 'minus', 'fit'].includes(cmd)) return
  }
  if (cmd === 'range') return showRange(b)
  if (scouting && ['select', 'contender', 'roll', 'first'].includes(cmd)) return
  rememberView(cmd, el)
  if (tutorial.active) return
  switch (cmd) {
    case 'clan':
      return cycleClan(v)
    case 'skipHost':
      hostPlace()
      break
    case 'lever':
      if(g.levers?.length && Math.abs(+v)===1){turnManor(+v);skill=undo=null}
      break
    case 'ringTarget':
      if(a&&b&&!b.hp)commitSkill(a,'second',a,b)
      skill=undo=null
      return shut()
    case 'tutorial':
      return tutorial.choose()
    case 'course':
      return tutorial.start(v)
    case 'skipControl':
      if (currentControl()) return moveControlled()
      return
    case 'controlTarget':
      if (currentControl() && g.controls[v]) {
        g.controls.unshift(...g.controls.splice(+v, 1))
        render()
      }
      return
    case 'viewMap':
      return viewInitiativeMap()
    case 'returnInitiative':
      return returnToInitiative()
    case 'close':
      return closeLayer()
    case 'setup':
    case 'homeMenu':
      return goTitle()
    case 'retrySetup':
      return settings(false)
    case 'startGame':
      return startGame()
    case 'bases':
      return chooseBase()
    case 'expansions':
      return showExpansions()
    case 'box':
      return toggleBox(v)
    case 'boxContents':
      return showBoxContents()
    case 'boxPage':
      return showBoxContents(v === 'cards')
    case 'chooseTeam':
      return acceptBoxes()
    case 'changeTeam':
      return teamScreen()
    case 'role':
      return startSide(v)
    case 'size6':
      return chooseSize(+v)
    case 'adventureSize':
      return adventureSize()
    case 'full':
      return toggleScreen()
    case 'rail':
      return pinHero(b)
    case 'release':
      hidePeek()
      return render()
    case 'autoDef':
      g.setup.timedDefense = !autoDefenseOn()
      break
    case 'resume':
      return resumeTable()
    case 'follow':
      follow = !follow
      if (modal.open) return phoneMenu()
      break
    case 'pileMove': {
      const hit = {x:+v,y:+w}, p = moving.get(key(hit.x,hit.y))
      if (!modal.open || !modal.classList.contains('bonePile') || !p?.path || a?.id!==+z ||
        !inspectablePile(hit) || at(hit.x,hit.y) || g.phase!=='play') return shut()
      appLayers.length=0
      underlay=null
      modal.close()
      return tap(null,p,hit,true)
    }
    case 'confirmHit':
      return executeStrike()
    case 'locate':
      roomView(roomOf(a))
      return
    case 'findStart':
      if(g.start)focusStart()
      return
    case 'setupUndo':
      return undoPlacement()
    case 'put':
      g.put = +v
      framePlacement()
      break
    case 'position':
      selected = +v
      frameUnit(b)
      break
    case 'review':
      return reviewCard(b)
    case 'skipGroup':
      skipSymbols()
      break
    case 'multiHeal':
      spendSymbol(b, true)
      return
    case 'heroLibrary': {
      const hero = $('pickDetail')?.dataset.hero
      setup.allHeroes = !setup.allHeroes
      chooseParty()
      if(hero && (draftRoster(setup).includes(hero) || setup.team.includes(hero)))previewHero(hero)
      return
    }
    case 'previewHero':
      return previewHero(v)
    case 'cycleHero':
      return cycleHero(+v)
    case 'team':
      return toggleParty(v)
    case 'backParty':
      if (setup.role === 'both' && stage4 === 'consul') {
        stage4 = 'party'
        return settings()
      }
      return adventureSize()
    case 'new':
      return draftStart()
    case 'draftBack':
      draftHistory.length = 0
      return settings()
    case 'tile':
      offer4.id = +v
      offer4.r = 0
      return draftView()
    case 'turnTile':
      offer4.r = (offer4.r + 1) % 4
      return draftView()
    case 'edge':
      offer4.col = +v
      offer4.row = +w
      return draftView()
    case 'commit':
      draftHistory.push({ rooms: copy(setup.rooms), offer: copy(offer4) })
      setup.rooms.push({ ...offer4 })
      return draftTurn()
    case 'chooseRelic':
      return paintTreasureChoice(+v)
    case 'swapRelic':
      return replaceTreasure(v)
    case 'begin':
      return beginAdventure()
    case 'rack':
      return rack(b)
    case 'supply':
      return showSupply()
    case 'tracker':
      return tracker()
    case 'log':
      return show(
        'Battle log',
        list(g.log, (l) => '<div class="panel">' + logLine(l) + shotDiagram(l.shot) + '</div>'),
        true
      )
    case 'deck':
      return gallery(v)
    case 'view':
      if ($('search')) galleryOffset = modal.scrollTop
      return see(+v)
    case 'back':
      return see(viewing, true)
    case 'front':
      return see(viewing)
    case 'return':
      if (appLayers.at(-1)?.children.some((el) => el.querySelector('#search'))) return restoreLayer()
      return gallery(groupName, true)
    case 'photo':
      return show('Card detail', detailCard(v) + modelButton(v))
    case 'model':
      return inspectModel(v)
    case 'shelf':
      return modelShelf(v)
    case 'shelfBack':
      if (appLayers.at(-1)?.children.some((el) => el.querySelector('#modelSearch'))) return restoreLayer()
      return modelShelf(shelf, true)
    case 'sculpt':
      return openModel(+v)
    case 'compare':
      compareWith = compareWith ? '' : collection[modelIndex].model === 'druid' ? 'bear' : 'druid'
      return openModel(modelIndex)
    case 'prevModel':
      return galleryStep(-1)
    case 'nextModel':
      return galleryStep(1)
    case 'flipref':
      return flipReference()
    case 'condition':
      if (afflict[v])
        return show(
          v,
          '<div class="charmIntro">' +
            art('status-' + v) +
            '<p>' +
            afflict[v] +
            '</p></div><p>Use a heart to remove one status instead of healing a wound.</p>' +
            btn('close', 'Back', 'primary')
        )
      return
    case 'keys':
      return isPocket() ? phoneControls() : desktopHelp()
    case 'info':
      return info(b, w === 'back')
    case 'legion':
      return inspectTroop(v)
    case 'held':
      return show(
        'Held until end of round',
        list(g.held, (o) => btn('photo ' + o.c.img, o.c.name)) +
          (tradeOptions().length >= 2 ? btn('trade', 'Precious Metals · Trade two Loot') : '')
      )
    case 'summonRoom':
      if (modal.open) {
        roomView(+v - 1)
        shut()
      }
      return
    case 'rulebook':
      return rulebook.open()
    case 'help':
      return rules()
    case 'swapOutfit': {
      if(!b||!mayBrew(b)||!modal.open||!usesConversions(g.setup)||b.type!=='ruby')return
      const pair=outfitTrades().find(p=>p.l===w&&p.r===z)
      if(!pair||unavailable(b,0,pair.h))return
      tradeOutfits(b,pair)
      undo=null
      return shut()
    }
    case 'partyPotions':
      return partyPotions()
    case 'potions':
      return potions(v, w)
    case 'pickPotion':
      return previewPotion(b)
    case 'drink': {
      const grid = $('brewTargets')
      if (
        !grid ||
        !modal.open ||
        grid.dataset.owner !== v ||
        grid.dataset.index !== w ||
        !mayBrew(b) ||
        !recipes(b)[+w]
      )
        return
      const t = $id(grid.dataset.target)
      if (!t || unavailable(b, +w, t)) return potions(v, w, t?.id)
      if (choked(t) || !t.hp) {
        return potions(v, w)
      }
      if(offensiveBrew(recipes(b)[+w][0])){
        skill=offensiveBrew(recipes(b)[+w][0])
        return shut()
      }
      if (+w === brewsFor(b.type,g.setup).length) {
        if (t.hp === 1 || t.buff.includes('Dragon’s Blood')) {
          return potions(v, w)
        }
        delete g.repick
        b.pot--
        hurt(t, null)
        t.buff.push('Dragon’s Blood')
        note(b.name + ' used Dragon’s Blood on ' + t.name + '.')
      } else drink(b, +w, t)
      undo = null
      return shut()
    }
    case 'focus':
      roomView(roomOf(b))
      return shut()
    case 'room':
      return roomView(+v)
    case 'plus':
      return zoom(scale * 1.25)
    case 'minus':
      return zoom(scale / 1.25)
    case 'fit':
      if (modal.open) shut()
      return fitAll()
    case 'timeoutPick':
      timeoutCommand(v)
      break
    case 'classicArrival':
      if(g.classicPlace?.opts.includes(v))g.classicPlace.type=v
      else if(v==='skip')classicPlaceBoss(null)
      break
    case 'bossAuto':
      return placeBoss(bossSpot(bossPiece()))
    case 'deploy':
      if (g.place !== 'ready' || heroes().some((h) => !adjacentStart(h, h))) return
      selected = foe = null
      delete g.placeUndo
      roundStart()
      break
    case 'skullCure':
      if(!spendSkull(b,b.bad[+w]))return
      break
    case 'spawn':
      spawnType = v
      const spots=spawns(v)
      if (spots.length) roomView(roomOf(spots[0]))
      break
    case 'fill':
      fill()
      startInit()
      break
    case 'init':
      startInit()
      break
    case 'select':
      selected = b.id
      frameUnit(b)
      break
    case 'contender':
      if (!canPickHero(b)) return
      selected = b.id
      break
    case 'enlarge':
      if (!onInitiative() || !b) return
      return inspectRoller(b)
    case 'roll':
      if (!onInitiative() || g.phase !== 'initiative' || modal.open || !$id(selected)?.hp || !$id(foe)?.hp)
        return
      initiative($id(selected), $id(foe))
      break
    case 'first':
      if (g.phase !== 'order' || !onInitiative() || !['H', 'C'].includes(v)) return
      first(v)
      break
    case 'activate':
      if (b?.side === 'H') return selectTurnHero(b)
      return beginUnit(b)
    case 'difficulty':
      return chooseDifficulty(v)
    case 'expandHand':
      return expandPanel()
    case 'phoneMenu':
      return phoneMenu()
    case 'boardResume':
      return shut()
    case 'pause':
      paused = !paused
      break
    case 'unpick':
      return undoActivation()
    case 'undo':
      if (undo) {
        g = undo
        delete g.repick
        undo = skill = null
        viewCache.clear()
      }
      break
    case 'move':
      skill = null
      break
    case 'sweepFace':
      return chooseSweepFace(v)
    case 'reviewAim':
      return reviewAim()
    case 'action': {
      if (modal.open) {
        modal.close()
        $('guideTip').hidden = true
      }
      if (a && skill === v) {
        skill = null
        clearHover()
        break
      }
      if (!a || !lineup(a).includes(v) || (!targets(a, v).length && !canAim(a, v))) return
      const ts = targets(a, v)
      if (!ts.length && canAim(a,v) && !mapSkill(a,v) && canShowRange($id(a.id))) {
        showRange($id(a.id))
        return selectRange(v)
      }
      if(v==='second')return show('Second Chance','<p>Use Withered Ring once. Roll a blue die per printed heart.</p>'+list(fallenForRing(),t=>btn('ringTarget '+t.id,t.name,'primary'))+btn('close','Cancel'))
      if (mapSkill(a, v) || ['shift', 'flicker', 'burrow','ghost','mend'].includes(v)) {
        skill = v
        break
      }
      if ((v === 'open' && ts.length === 1) || mods[v]?.self || ['halo', 'run', 'stand'].includes(v))
        return take(a, v, ts[0], undefined, true)
      skill = v
      break
    }
    case 'finish':
      if (!a || a !== actor()) return
      finish()
      skill = undo = null
      break
    case 'waitHero':
      if (readySource !== b || !needsHeroWait(a)) return
      if (commitPiece(a)) finish()
      skill = undo = null
      break
    case 'confirmStart':
      return confirmStart()
    case 'muster':
      if(musterPick(+v,w))roomView(roomOf(musterGroup(g.muster.pack)[0]))
      break
    case 'stopMuster':
      if(g.muster&&!g.muster.initial&&!g.muster.count)delete g.muster
      break
    case 'spawnGroup':
      if(spawnGroup(v)&&g.muster)roomView(roomOf(musterGroup(g.muster.pack)[0]))
      break
    case 'coin':
      spendCoin(b)
      break
    case 'exploreCard':
      if(g.pending[0]?.kind==='explore')takeExploreChoice(v,g.pending.shift())
      break
    case 'pass':
      advance()
      break
    case 'turtle':
      return confirmTurtle(b)
    case 'defend':
      if (!g.incoming || g.warp || modal.open) return
      resolveAttack()
      break
    case 'cancelwarp':
      g.warp = null
      break
    case 'drop':
      resolveDrop(v, $id(w), z)
      break
    case 'classicChoice':
      classicChoose(v)
      break
    case 'luck': {
      const d = g.pending.shift()
      g.treasure.push(d.pair[+v])
      treasure(d.p)
      break
    }
    case 'redraw':
      return confirmRedraw()
    case 'trade':
      return chooseTrade()
    case 'tradeNow': {
      const opts = tradeOptions()
      if (tradeLoot([...modal.querySelectorAll('input[name=metal]:checked')].map((x) => opts[x.value]))) shut()
      return
    }
    case 'next':
      endRound()
      break
    case 'offer':
      if(!g.offer?.[+v])return
      pickLoot(g.offer[+v])
      if(g.phase==='offer')endRound()
      break
    case 'charm':
      return openCharm(b, w)
    case 'charmSelect':
      return selectRevival(b, w)
    case 'revive':
      return useCharm($id(w), z, b)
    case 'skip':
      return keepCharm(b)
  }
  render()
})
