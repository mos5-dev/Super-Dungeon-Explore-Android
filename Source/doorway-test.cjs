// Use the packaged Android board and dispatch real taps under pan and zoom.
const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest('doorway', async ({ page, run, ensure, command, shot }) => {
  const arrange = async (across, blocked = false) => {
    await page.evaluate(({ across, blocked }) => {
      liveSave = true
      homeOpen = false
      skill = planned = staged = null
      modal.close()
      newGame({ ...defaultSetup(), role: 'both', human: true, layout: true,
        team: ['pal', 'mage', 'ranger'], rooms: [
          {id:3325, r:0, col:0, row:0},
          {id:3313, r:0, col:Number(across), row:Number(!across)},
          {id:3357, r:1, col:1, row:1}
        ] })
      Object.assign(g, { round: 2, units: [], seq: 0, phase: 'play', side: 'H', points: 4, active: null })
      field = Array.from({length:24}, () => Array(24).fill('.'))
      gates.clear()
      viewCache.clear()
      const coords = (x,y) => across ? [y,x] : [x,y]
      const ranger = add('ranger', ...coords(3,15))
      const beetle = add('beetle', ...coords(5,11), {hp:2})
      add('pal', ...coords(6,14))
      add('tower', 1, 1)
      if (blocked) for (let x=0; x<24; x++) {
        const [col,row] = coords(x,13)
        field[row][col] = '#'
      }
      beginUnit(ranger)
      ranger.left = 2
      ranger.move = 0
      render()
      const [x,y] = center(beetle)
      cameraTo(x + (across ? 1.4 : -0.65), y + (across ? -0.5 : 1.25), across ? 37 : 49)
    }, { across, blocked })
    await command('action missile', '#side')
    await page.waitForFunction(blocked => scale === camera.z &&
      (blocked ? rangeView?.selected === 'missile' : skill === 'missile'), blocked)
  }
  const tapBase = async (dx,dy) => {
    const [x,y,valid] = await page.evaluate(([dx,dy]) => {
      const bounds = canvas.getBoundingClientRect()
      const [cx,cy] = center($id(2))
      const clientX = bounds.x + offX + (cx + dx)*scale
      const clientY = bounds.y + offY + (cy + dy)*scale
      return [clientX, clientY, tilePoint({clientX,clientY}).valid]
    }, [dx,dy])
    await page.touchscreen.tap(x,y)
    return valid
  }
  for (const across of [false, true]) {
    await arrange(across)
    await ensure("aims.includes($id(2)) && range(actor(),$id(2))===3 && reach(actor(),'missile')===8")
    const tapOffset = (side, depth) => across ? tapBase(depth, side) : tapBase(side, depth)
    for (const [side,depth] of [[0,0],[-.83,.15],[.82,-.15],[-.22,-.78],[.26,.78]]) {
      await tapOffset(side,depth)
      await ensure("modal.open && staged.k==='missile' && staged.b===$id(2) && at(staged.hit.x,staged.hit.y)===$id(2) && canFocusSquare(actor(),skill,staged.hit)")
      if (!side && !depth) await shot(across ? 'east-west' : 'north-south')
      await run('dungeonBack()')
      await ensure('!modal.open && actor().left===2 && actor().move===0')
      if (!await run('!!skill')) await command('action missile', '#side')
    }
    // Ignore the gap just outside the circle and after the beetle leaves.
    assert.equal(await tapOffset(.96,.42), false)
    await ensure('!modal.open')
    await run('$id(2).hp=0;render()')
    assert.equal(await tapBase(0,0), false)
    await ensure('!modal.open && actor().left===2')
    await arrange(across, true)
    await ensure("!rangeView.targets.has($id(2)) && !targets(actor(),'missile').includes($id(2)) && !skill")
    assert.equal(await tapBase(0,0), true)
    await ensure("!modal.open && !sight(actor(),$id(2)) && !aims.includes($id(2)) && actor().left===2")
    await command('hideRange', '#rangePanel')
    await ensure("!rangeView && !skill && !staged && actor().left===2")
  }
  await arrange(false)
  await run("skill=null;add('chest',4,15);render();cameraTo(5,16,45)")
  const chest = page.locator('#side [data-do="action open"]')
  assert.equal(await chest.isEnabled(), true)
  await ensure(`(() => {
    const open = document.querySelector('#side [data-do="action open"]')
    const end = document.querySelector('#side .endTurn')
    return open.classList.contains('primary') && getComputedStyle(open).backgroundImage === getComputedStyle(end).backgroundImage
  })()`)
  await shot('yellow-chest')
  await chest.tap()
  await ensure("modal.classList.contains('openChest') && staged.k==='open'")
  await command('close')
  await ensure('actor().left===2')
})
