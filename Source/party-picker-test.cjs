const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest('party-picker', async ({ page, viewport, run, ensure, tap: press, command }) => {
  const inspect = async (key) => {
    await command('previewHero ' + key, '.partygrid')
    assert.equal(await run("$('pickDetail').dataset.hero"), key)
  }
  const checkCard = async (key) => {
    const result = await page.evaluate((k) => {
      const h = profiles[k],
        card = document.querySelector('.pickCard')
      const fits = (el) => el.scrollWidth <= el.clientWidth + 1
      return [
        card.dataset.form === k,
        card.querySelector('h3').textContent === h.name,
        card.querySelector('.pickIntro').textContent.length > 40,
        card.querySelectorAll('.pickStats > div').length === 4,
        card.querySelector('.pickValues').textContent.includes(h.hp + ' HP'),
        [...new Set(['strike', ...h.abilities])].every((id) => card.textContent.includes(actions[id][0])),
        potionInfo[k].every(([name]) => card.textContent.includes(name)),
        [modal, card, $('pickDetail'), ...card.querySelectorAll('.pickLine')].every(fits),
        !/undefined|NaN/.test(card.textContent)
      ]
    }, key)
    assert.ok(result.every(Boolean), key + ' checks ' + result)
  }
  await command('startGame')
  await command('box base')
  await command('chooseTeam')
  await command('role H')
  await command('size6 3')
  await command('heroLibrary')
  const keys = await run('roster')
  for (const key of keys) {
    await inspect(key)
    await checkCard(key)
    await ensure('setup.team.length===0')
  }
  await inspect('druid')
  await command('previewHero bear')
  await checkCard('bear')
  await press('#pickToggle')
  await ensure("setup.team.join()==='druid' && document.querySelector('.pickCard').dataset.form==='bear'")
  await command('previewHero druid', '#pickDetail')
  for (const k of ['barbarian', 'pal']) {
    await inspect(k)
    await press('#pickToggle')
  }
  await inspect('mage')
  await ensure("$('pickToggle').disabled && setup.team.join()==='druid,barbarian,pal'")
  await command('previewHero pal', '#pickSlots')
  await press('#pickToggle')
  await ensure("modal.querySelector('[data-do=new]').disabled")
  await inspect('mage')
  await press('#pickToggle')
  await command('new')
  await ensure("setup.team.join()==='druid,barbarian,mage' && !$('pickDetail')")
  await run('dungeonBack()')
  await ensure("!!$('pickDetail') && setup.team.length===3")
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [844, 390]
  ]) {
    await page.setViewportSize({ width, height })
    await run("chooseSize(5);previewHero('barbarian')")
    await page.waitForTimeout(150)
    await checkCard('barbarian')
    await ensure(
      "$('pickToggle').getBoundingClientRect().bottom<=innerHeight+1 && $('pickSlots').children.length===5"
    )
    if (width < 590) {
      await command('cycleHero 1')
      await ensure("$('pickDetail').dataset.hero==='hex'")
      await command('cycleHero -1')
      await ensure("$('pickDetail').dataset.hero==='barbarian'")
    }
  }
  await page.setViewportSize(viewport)
  console.log(
    'Android',
    keys.length + ' heroes, Bear, roster, stats, skills, potions, slots and draft passed'
  )
  await run(
    "liveSave=true;homeOpen=false;modal.close();newGame({...defaultSetup(),role:'both',human:true,layout:true,rooms:[{id:3325,r:0},{id:3313,r:0},{id:3357,r:1}]});g.round=2;g.units=[];g.seq=0;g.phase='play';g.side='H';g.points=4;field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();add('pal',3,5);add('barbarian',4,5);add('bear',6,5);add('hound',6,4,{uses:1});add('whirl',4,4);add('knuckle',5,6);$id(3).buff=['Backlash'];render();cameraTo(6.3,6,70)"
  )
  await page.waitForTimeout(600)
  await ensure("!document.querySelector('#hud [data-do=partyPotions]')")
  await command('phoneMenu', '#consulRail')
  await ensure("!!modal.querySelector('[data-do=partyPotions]')")
  await run('dungeonBack()')
  await command('rail 2', '#rail')
  await ensure('!actor() && !modal.open && readySource===$id(2) && turnPiece().left===3')
  await ensure("!$('peek') && $('side').querySelector('.heroActions').innerText.includes('Rage')")
  await run('beginUnit(readySource)')
  await ensure('actor().id===2 && actor().left===3')
  const state = await run('JSON.stringify(g)')
  await command('rail 3', '#rail')
  await ensure("!modal.open && pinnedHero===3 && $('peek').dataset.hero==='3' && actor().id===2")
  if (!(await run('boardFallback'))) {
    // Sample the Bear's selection, the Hound's rear rim and the tower frame.
    // All three must be visible in the floor paint but absent from the front HUD.
    const marks = await page.evaluate(() => {
      cameraTo(6.3, 6, 70)
      draw()
      return [
        [3, -0.995],
        [4, 0.461],
        [5, -0.446]
      ].map(([id, dy]) => {
        const [x, y] = center($id(id))
        const alpha = (c) => {
          const u = Math.round(((offX + x * scale) * c.canvas.width) / W)
          const v = Math.round(((offY + (y + dy) * scale) * c.canvas.height) / H)
          return c.getImageData(u, v, 1, 1).data[3]
        }
        return [alpha(groundCanvas.getContext('2d')), alpha(ctx)]
      })
    })
    assert.ok(
      marks.every(([floor, front]) => floor > 100 && front === 0),
      JSON.stringify(marks)
    )
  }
  await command('review 3', '#peek')
  await ensure("modal.open && $('reviewCard').textContent.includes('Angry Bear')")
  await run('dungeonBack()')
  await ensure('!modal.open && pinnedHero===3')
  await command('rail 2', '#rail')
  await ensure("!pinnedHero && !$('peek') && !modal.open")
  assert.equal(await run('JSON.stringify(g)'), state)
  await command('action rage', '#side')
  await command('confirmHit')
  await ensure("isRaging(actor()) && pool(actor(),'ARM')==='BB'")
  if (!(await run('boardFallback'))) {
    await page.waitForFunction(() =>
      table3d.stats().effects.some(([key, fx]) => key === 'barbarian' && fx === 'rage')
    )
    await ensure("table3d.stats().effects.some(([key,fx])=>key==='bear'&&fx==='spikes')")
  }
  await command('finish', '#side')
  await ensure("!isRaging($id(2)) && !$id(2).buff.includes('Rage') && pool($id(2),'ARM')==='BBB'")
  if (!(await run('boardFallback'))) {
    await page.waitForFunction(() => !table3d.stats().effects.some(([, fx]) => fx === 'rage'))
    await ensure("table3d.stats().effects.some(([,fx])=>fx==='spikes')")
  }
  console.log(
    'Android',
    'Portrait selection, Expand, potion menu, Rage start and end passed',
    await run("boardFallback?'(flat board)':'(3D board)'")
  )
})
