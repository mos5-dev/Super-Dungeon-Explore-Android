const assert = require('node:assert/strict')
const { shelfTest } = require('./phone.cjs')

shelfTest(
  'guild',
  async ({
    page,
    run,
    ensure: ok,
    command: hit,
    shot,
    back,
    fits,
    select,
    team,
    addHero,
    viewport,
    errors
  }) => {
    await ok("homeOpen && !liveSave && !modal.querySelector('[data-do^=role]')")
    const missing = await run('Object.keys(MODELS).filter(k=>!galleryModel(k))')
    assert.deepEqual(missing, [])
    await ok('newModels.length===69 && new Set(newModels).size===69')
    await hit('startGame')
    await shot('base-set')
    await ok(
      "boxDraft.join()==='S012' && modal.querySelectorAll('button[data-box]').length===0 && modal.querySelectorAll('button[data-preset]').length===2 && !modal.querySelector('[data-preset=both]')"
    )
    await fits()
    await hit('box base')
    await ok(
      "modal.querySelectorAll('button[data-box]').length===2 && !modal.querySelector('[data-box=SNinja]')"
    )
    await hit('box S013')
    await back()
    await hit('box king')
    await ok("boxDraft.join()==='SKing,S013' && modal.querySelectorAll('button[data-box]').length===3")
    await hit('box SNinja')
    await back()
    await hit('box base')
    await ok("boxDraft.join()==='S012,S013'&&!modal.querySelector('[data-box=SNinja]')")
    await hit('box S013')
    await back()
    await hit('box king')
    await hit('box SNinja')
    await back()
    await hit('box king')
    await ok("boxDraft.join()==='SKing,SNinja'")
    await shot('royal-shelf')
    await team('both', 3)
    await ok(
      "modal.querySelector('.browseAll').textContent==='Choose from all' && modal.querySelectorAll('.pickItem').length===24"
    )
    await addHero('infiltrator')
    await addHero('hunt')
    await hit('heroLibrary')
    await ok("modal.querySelectorAll('.pickItem').length===39 && setup.team.length===2")
    await ok(
      "roster.every(k=>{previewHero(k);return $('pickDetail').dataset.hero===k && !!$('pickDetail').querySelector('img') && potionInfo[k].every(([name])=>potionText(name)[1])})"
    )
    await addHero('fighter')
    await shot('royal-guest')
    await hit('heroLibrary')
    await ok(
      "setup.guests.join()==='fighter' && setup.team.length===3 && setup.boxes.join()==='SKing,SNinja'"
    )
    await hit('new')
    await ok(
      "setup.sites.includes('shrine')&&setup.boss==='fk'&&!$('Boss').querySelector('[value=star]') && setup.minis[0]==='oni'"
    )
    await select('Second mini-boss', 'golem')
    await shot('royal-consul')
    await hit('new')
    await shot('royal-tiles')
    for (let i = 0; i < 3; i++) await hit('commit')
    await ok("setup.rooms.every(r=>woodPairs.flat().includes(r.id)) && setup.minis.includes('golem')")
    await page.locator('.modelDraft summary').click()
    const prior = await run('setup.modelTreasure.slice()')
    await hit('chooseRelic 4')
    const swap = await page.locator('[data-do^="swapRelic "]').first().getAttribute('data-do')
    await hit(swap)
    await shot('royal-treasures')
    assert.notEqual(prior[4], await run('setup.modelTreasure[4]'))
    await ok(
      'new Set(setup.modelTreasure).size===6 && gameSets(setup).flatMap(t=>t.items).some(c=>c.img===setup.modelTreasure[4])'
    )
    await hit('begin')
    await run(
      'for(let i=0;i<6;i++){const opts=placementOptions();placeClick(opts[Math.floor(opts.length/2)])}'
    )
    await ok("g.place==='troops'&&g.muster.initial&&!g.start&&!enemies().length")
    await shot('muster')
    await run('placeClick(options[0]);undoPlacement()')
    await ok('g.muster.initial&&!enemies().length')
    await run('for(let i=0;i<80&&g.muster;i++)placeClick(options[0])')
    await ok("g.place==='start' && options.length && !g.start && enemies().length")
    const startSpot = async () => {
      await page.waitForTimeout(140)
      return run(
        '(()=>{const rect=canvas.getBoundingClientRect(), [x,y]=center(options[0]);return [rect.left+offX+x*scale,rect.top+offY+y*scale]})()'
      )
    }
    const startTap = async () => {
      const [x, y] = await startSpot()
      await page.touchscreen.tap(x, y)
    }
    {
      const client = await page.context().newCDPSession(page)
      const touch = (type, touchPoints = []) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
      const [x, y] = await startSpot(),
        p = { x, y, id: 1 },
        dx = x < viewport.width / 2 ? 45 : -45
      await touch('touchStart', [p])
      await page.waitForTimeout(610)
      await touch('touchEnd')
      await ok('!startCandidate&&!g.start&&!modal.open')
      await touch('touchStart', [p])
      await touch('touchMove', [{ ...p, x: x + dx }])
      await touch('touchEnd')
      await ok('!startCandidate&&!g.start&&!modal.open')
      await run('fitAll()')
      await page.waitForTimeout(230)
      const initial = await run('scale')
      // Recompute finger locations after leaving the single-room view.
      const [x2, y2] = await startSpot()
      const center = { x: x2, y: y2, id: 1 }, delta = x2 < viewport.width / 2 ? 42 : -42
      await touch('touchStart', [center, { x: x2 + delta, y: y2, id: 2 }])
      await touch('touchMove', [center, { x: x2 + delta * 1.5, y: y2, id: 2 }])
      await touch('touchEnd')
      await ok('!startCandidate&&!g.start&&!modal.open')
      await page.waitForFunction(z => scale !== z, initial)
      assert.ok(await run('scale') > initial, 'Pinch zoomed in')
      await run('fitAll()')
      await page.waitForTimeout(350)
      console.log('Android', 'hold, drag and pinch leave START unselected')
    }
    await startTap()
    await shot('start-confirm')
    await ok('modal.open&&!g.start&&!!startCandidate')
    const camera1 = await run('JSON.stringify(camera)')
    await back()
    await ok('!modal.open&&!g.start&&!startCandidate')
    assert.equal(await run('JSON.stringify(camera)'), camera1)
    await startTap()
    await hit('confirmStart')
    await run('for(let i=0;i<3;i++)placeClick(placementOptions()[0])')
    await ok("g.place==='ready'&&heroes().some(t=>t.type==='fighter')")
    await hit('deploy', 'body')
    await ok(
      "g.phase==='play' && g.round===1 && g.side==='H' && enemies().length && g.explore && g.deck.length===36 && g.startingCards.every(k=>originByCard.get(k).box!=='S012')"
    )
    await page.waitForTimeout(1200)
    await shot('royal-entry')
    await ok(
      "!boardFallback && layoutRooms().every(t=>boardImage(t.id).naturalWidth && floorArt(t.id,t.r).getContext('2d').getImageData(0,0,1,1).data.length===4)"
    )
    assert.deepEqual(errors, [])
    await ok(
      "JSON.parse(localStorage.getItem(saveKey)).phase==='play' && setup.modelTreasure.every(id=>g.startingCards.includes(id))"
    )
    const before = await run('g.setup.team.join()')
    await page.reload()
    await hit('resume')
    await ok(
      "kingRules(g.setup) && g.place==='ready' && g.setup.guests[0]==='fighter' && g.setup.minis[1]==='golem'"
    )
    assert.equal(await run('g.setup.team.join()'), before)
    await run("activate(heroes().find(a=>a.type==='infiltrator'));render()")
    await shot('royal-first')
    await run('finish();render()')

    await ok("g.side==='C' && !actor() && classicGroups().length")
    await shot('royal-summon')
    await run('spawnGroup(classicGroups()[0][0].id);render()')
    await ok("g.muster&&!g.muster.initial&&g.side==='C'")
    await run('for(let i=0;i<45&&g.muster;i++)tap(null,options[0])')
    await ok("g.side==='H'&&g.lastSpawn")
    for (const k of ['emerald', 'fk', 'oni', 'bomb']) {
      await run("inspectModel('" + k + "')")
      await page.waitForFunction(
        () =>
          document.querySelector('#sculpt.ready canvas') ||
          document.querySelector('#sculpt output')?.textContent.includes('required')
      )
      await ok("!!document.querySelector('#sculpt.ready canvas')")
      await shot('model-' + k)
    }
    console.log(
      'Android',
      'selected sets, guest recruitment, Classic deployment, resume, spawn, and four 3D model loads passed.'
    )
  }
)
