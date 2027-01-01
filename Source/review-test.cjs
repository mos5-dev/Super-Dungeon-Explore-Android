const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest(
  'review',
  async ({ page, run, ensure, shot, tap: bySelector }) => {
    await page.waitForTimeout(380)
    const prepare =
      "liveSave=true;homeOpen=false;modal.close();newGame({...defaultSetup(),role:'both',human:true,layout:true,rooms:[{id:3325,r:0},{id:3313,r:0},{id:3357,r:1}]});g.round=2;g.units=[];g.seq=0;g.phase='play';g.side='H';g.points=4;field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();"
    const cdp = await page.context().newCDPSession(page)
    async function gesture(selector, type) {
      const el = page.locator(selector).first()
      await el.scrollIntoViewIfNeeded()
      const r = await el.boundingBox()
      const x = Math.round(r.x + r.width * 0.5),
        y = Math.round(r.y + Math.min(118, r.height * 0.5))
      const steps = type === 'hold' ? [0] : [0, 1, 2, 3, 4, 5]
      for (const i of steps.concat(-1)) {
        const coords =
          type === 'hold' ? [x] : type === 'swipe' ? [x + 55 - i * 25] : [x - 23 - i * 13, x + 23 + i * 13]
        const event = i === 0 ? 'touchStart' : i === -1 ? 'touchEnd' : 'touchMove'
        const points = i === -1 ? [] : coords.map((x, id) => ({ x, y, id }))
        await cdp.send('Input.dispatchTouchEvent', { type: event, touchPoints: points })
        if (type === 'hold' && i === 0) await page.waitForTimeout(550)
      }
      await page.waitForTimeout(135)
    }
    const testSetup =
      prepare +
      "add('fighter',5,5);add('pal',3,5);add('bear',6,4);add('barbarian',4,3);add('knuckle',3,4);add('flinger',5,3);add('tower',10,10);equip($id(1),loot[0]);equip($id(1),loot.find(c=>c.slot==='A'));equip($id(1),relics.find(c=>c.skill==='blast'));beginUnit($id(1));$id(2).buff=['Iron Halo'];$id(3).buff=['Backlash'];render();roomView(0)"
    await run(testSetup)
    await page.waitForTimeout(850)
    await shot('effects')
    await ensure('table3d.stats().effects.length===2&&table3d.stats().haloSquares===49')
    await run('cameraTo(6,5,73)')
    await page.waitForTimeout(330)
    await shot('effects-close')
    await run('roomView(0)')
    console.log(
      'Android',
      await run("JSON.stringify(table3d?.stats()?.effects)+' / '+table3d?.stats()?.haloSquares")
    )
    await ensure(
      '!!document.querySelector(\'#side [data-do="action curse"]\')&&!document.querySelector(\'#side [data-do="flipLive"]\')'
    )
    const snapshot = await run('JSON.stringify(g)')
    await bySelector('#sheetToggle')
    await ensure("modal.open&&!!$('reviewCard')&&!$('reviewCard').querySelector('[data-do]')")
    await shot('review')
    await bySelector('#reviewCard .ability')
    await ensure("!$('guideTip').hidden")
    await bySelector('[data-review=flip]')
    await ensure(
      "!!$('reviewCard').querySelector('.backRules')&&$('inspection').querySelector('footer button').textContent==='Flip Card'"
    )
    await bySelector('[data-review=flip]')
    await gesture('#reviewPort', 'swipe')
    await ensure("$('inspection').querySelector('header b').textContent.includes('Paladin')")
    await gesture('#reviewPort', 'pinch')
    await ensure("$('reviewPort').classList.contains('zoomed')")
    await bySelector('[data-review=next]')
    await ensure("$('inspection').querySelector('header b').textContent.includes('Bear')")
    await bySelector('#reviewCard .boon')
    await ensure("!$('guideTip').hidden&&$('guideTip').textContent.includes('Backlash')")
    await bySelector('#inspection [data-do=close]')
    assert.equal(await run('JSON.stringify(g)'), snapshot)
    console.log('Android', 'Review, equipment, tips, swipe, flip, zoom and no state changes passed')
    await run("$id(1).bad=['Cold'];$id(1).hp--;reward(loot[2]);render()")
    await ensure("document.querySelector('[data-do=\"drop heal 1\"]').textContent.includes('5/6')")
    if (cdp) {
      await gesture('[data-do="drop clear 1 Cold"]', 'hold')
      await ensure(
        "!$('guideTip').hidden&&$('guideTip').textContent.includes('Cold')&&g.pending.length===1&&has($id(1),'Cold')"
      )
      await page.waitForTimeout(520)
    }
    await bySelector('[data-do="drop clear 1 Cold"]')
    await ensure("!g.pending.length&&!has($id(1),'Cold')")
    await run("g.pending=[{kind:'h',healer:true},{kind:'h',healer:true}];$id(1).bad=['Cold'];render()")
    await bySelector('[data-do="drop clear 1 Cold"]')
    await ensure("g.pending.length===1&&!has($id(1),'Cold')")
    await bySelector('[data-do="drop heal 1"]')
    await ensure('!g.pending.length&&$id(1).hp===6')
    console.log('Android', 'Health, status removal, double hearts and sacrifice passed')
    await run(
      "g.setup.autoPlayer=false;const prevTest=test;test=(u,s)=>({...prevTest(u,s),total:u.side==='H'?8:0});act(actor(),'curse',actor());test=prevTest;render()"
    )

    await ensure('!!currentControl()&&g.controls.length===2&&heldFight.rolls.length===2')
    await ensure("!document.querySelector('.targetGrid') && $('priorTarget').hidden")
    await shot('page')
    await ensure(
      "!document.querySelector('.battleSheet.overview')&&$('holdNotice').textContent==='Target 1 / 2'&&getComputedStyle(document.querySelector('.combatRolls')).overflow==='visible'"
    )
    await bySelector('[data-do=resolveDone]')
    await ensure("$('holdNotice').textContent==='Target 2 / 2'")
    await bySelector('#priorTarget')
    await bySelector('[data-do=resolveDone]')
    await bySelector('[data-do=resolveDone]')
    await shot('pull')
    await run('if(!options.length)moveControlled()')
    await ensure(
      'options.length>0&&options.every(p=>range(actor(),p)<range(actor(),$id(currentControl().id)))'
    )
    await run('tap(null,options[0],options[0]);if(currentControl())moveControlled()')
    await ensure('!currentControl()&&actor().left===1')
    console.log('Android', 'Combat paging and manual Dwarven Curse passed')
    await run('rulebook.open();document.querySelector(\'[data-book="go 9"]\').click()')
    await gesture('[data-book^="detail "]', 'pinch')
    await ensure("!!$('bookPan')&&$('bookZoomImage').offsetWidth>$('bookPan').clientWidth")
    await shot('map')
    await run('dungeonBack();dungeonBack()')
    await ensure('!modal.open')
    console.log('Android', 'Rulebook detail and back passed')
    await run(
      testSetup +
        ";g.setup.autoEnemy=false;const realTest=test;test=(a,s)=>({...realTest(a,s),total:5});g.incoming={src:5,tgt:[3],k:'strike',attack:{...realTest($id(5),'ATT'),total:0}};resolveAttack();test=realTest;render()"
    )
    await ensure(
      "$('verdict').textContent.includes('Backlash')&&$('verdict').textContent.includes('Defeated')&&$id(5).hp===0&&g.power===0"
    )
    await bySelector('[data-do=resolveDone]')
    await run(
      "g.setup.autoEnemy=false;g.setup.autoPlayer=false;const sharedRoll=test(actor(),'ATT');recordClash(actor(),'curse',sharedRoll,Array.from({length:8},()=>[$id(6),test($id(6),'WILL')]));render()"
    )
    await ensure("!document.querySelector('[data-guard]') && $('holdNotice').textContent==='Target 1 / 8'")
    for (let i = 1; i <= 6; i++) await bySelector('[data-do=resolveDone]')
    await ensure("$('holdNotice').textContent==='Target 7 / 8'")
    await page.waitForTimeout(4050)
    await ensure("$('holdNotice').textContent==='Target 7 / 8'")
    await bySelector('[data-do=resolveDone]')
    await ensure("$('holdNotice').textContent==='Target 8 / 8'")
    await bySelector('[data-do=resolveDone]')
    console.log('Android', 'Backlash verdict and eight-target replay passed')
  },
  { width: 412, height: 850, timeout: 15000 }
)
