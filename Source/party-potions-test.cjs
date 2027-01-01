const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest(
  'party-potions',
  async ({ page, run, ensure, shot, tap: bySelector }) => {
    await page.waitForTimeout(380)
    const prepare =
      "liveSave=true;homeOpen=false;modal.close();newGame({...defaultSetup(),role:'both',human:true,layout:true,rooms:[{id:3325,r:0},{id:3313,r:0},{id:3357,r:1}]});g.round=2;g.units=[];g.seq=0;g.phase='play';g.side='H';g.points=4;field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();"
    const button = (scope, action) => bySelector(scope + ' [data-do="' + action + '"]')
    const popup = (x) => button('#popup', x)
    const table = async (x) => {
      await button('#consulRail', 'phoneMenu')
      await popup(x)
    }
    const response = (x) => button('#side .defControls', x)
    const ready =
      prepare +
      "paused=false;g.setup.role='H';g.setup.human=false;randomDieIndex=()=>3;add('pal',17,5,{uses:1});add('mage',4,5,{bad:['Poison','Fire'],pot:0}).hp=3;add('knuckle',3,5);add('rogue',6,6,{uses:1});add('tower',9,8);roomView(0);"
    const attack = ready + "g.side='C';activate($id(3));act(actor(),'strike',$id(2));render()"
    await run(attack)
    await ensure("g.setup.timedDefense===true && document.querySelector('.countDown') && document.querySelector('[data-do=autoDef]').textContent==='Auto on'")
    await run('delete g.setup.timedDefense;render()')
    await ensure("!!document.querySelector('.countDown')")
    await response('autoDef')
    await ensure("g.setup.timedDefense===false && JSON.parse(localStorage.getItem(saveKey)).setup.timedDefense===false")
    await page.reload()
    await popup('resume')
    await ensure("g.setup.timedDefense===false && document.querySelector('[data-do=autoDef]').textContent==='Auto off'")
    await page.waitForTimeout(2180)
    await ensure(
      "!!g.incoming&&actor().id===3&&!g.log.some(l=>l.def)&&!document.querySelector('.countDown')&&turnState($id(1))==='spent'&&$id(2).hp===3"
    )
    const before = await run('JSON.stringify(g)'),
      dice = await run('JSON.stringify(g.incoming.attack)')
    await shot('defense')
    await response('partyPotions')
    await ensure(
      "modal.open&&modal.classList.contains('potionShelf')&&modal.textContent.includes('Activated this round')&&modal.textContent.includes('Elixir')"
    )
    await shot('potions')
    const fits = async () => {
      await page.waitForTimeout(150)
      const boxes = await run(
        `[$('hud'),modal,modal.querySelector('.partyList'),modal.querySelector('.partyClose')].map(el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right-innerWidth,r.bottom-innerHeight,el.scrollWidth-el.clientWidth,r.height]})`
      )
      for (const [x, y, r, b, extra, h] of boxes)
        assert.ok(x >= -1 && y >= -1 && r <= 1 && b <= 1 && extra <= 1 && h >= 18, JSON.stringify(boxes))
    }
    await fits()
    for (const [w, h] of [
      [360, 640],
      [320, 568],
      [844, 390],
      [658, 320],
      [412, 850]
    ]) {
      await page.setViewportSize({ width: w, height: h })
      await fits()
      if (w === 360 || w === 844) await shot('potions-' + w)
    }
    await popup('potions 1 0')
    await ensure(
      "!!$('brewTargets')&&$('brewTargets').dataset.target==='2'&&$('brewPreview').innerText.includes('3 → 5 HP')"
    )
    await popup('close')
    await ensure("modal.open&&modal.classList.contains('potionShelf')&&dungeonBack()==='board'&&!modal.open")
    assert.equal(await run('JSON.stringify(g)'), before)
    await table('partyPotions')
    await popup('potions 1 0')
    await popup('drink 1 0')
    await ensure(
      '!modal.open&&!!g.incoming&&actor().id===3&&$id(1).uses===1&&$id(1).pot===0&&$id(2).hp===5&&$id(2).bad.length===0'
    )
    assert.equal(await run('JSON.stringify(g.incoming.attack)'), dice)
    await response('defend')
    await ensure("!g.incoming&&!$('fight').hidden&&g.log.filter(l=>l.def).length===1")
    await run('dismissFight();clearTimeout(aiTimer)')
    console.log(
      'Android',
      'Manual defense, spent healer across rooms, original roll, Back and refund checks passed'
    )
    for (const base of ['S012','SKing']) {
      await run(ready + "g.setup.boxes=['" + base + "'];delete g.setup.autoEnemy;delete g.setup.timedDefense;g.side='C';activate($id(3));act(actor(),'strike',$id(2));render()")
      await ensure("!!g.incoming && !!document.querySelector('.countDown')")
      await page.waitForFunction(() => !g.incoming && !$('fight').hidden, null, { timeout: 5500 })
      await ensure("g.setup.autoEnemy && $('autoFight').getAttribute('aria-checked')==='true' && g.log.filter(l=>l.def).length===1")
      await run('dismissFight();clearTimeout(aiTimer)')
    }
    console.log('Android automatic first defense roll in both base sets passed')
    await run(attack)
    await ensure("g.setup.timedDefense&&!!document.querySelector('.countDown')")
    await response('partyPotions')
    await page.waitForTimeout(2180)
    await ensure('g.incoming&&modal.open&&$id(2).hp===3')
    await popup('potions 4 0')
    await popup('drink 4 0')
    await ensure('g.incoming&&g.warp===2&&$id(4).pot===0')
    await run('tap(null,options.find(p=>p.x===9&&p.y===5));clearTimeout(aiTimer)')
    await ensure('!g.incoming&&!g.warp&&$id(2).hp===3&&$id(2).x===9&&!g.log.some(l=>l.def)')
    console.log('Android', 'Timed defense paused and off-turn Rogue teleported the Mage clear')
    await run(ready + '$id(2).bad=[];beginUnit($id(2));roomView(0)')
    await table('partyPotions')
    await popup('potions 1 0')
    await popup('drink 1 0')
    await ensure(
      'actor().id===2&&actor().hp===5&&actor().left===3&&$id(1).pot===0&&$id(1).uses===1&&!canUndoActivation()'
    )
    await run(ready + "g.phase='initiative';render()")
    await button('#initiative', 'phoneMenu')
    await popup('partyPotions')
    await popup('potions 1 0')
    await popup('pickPotion 2')
    await popup('drink 1 0')
    await ensure("g.phase==='initiative'&&!$('initiative').hidden&&$id(1).pot===0&&$id(2).hp===5")
    await run(
      ready +
        "$id(1).bad=['Choke'];$id(4).pot=0;g.side='C';activate($id(3));act(actor(),'strike',$id(2));render()"
    )
    await ensure("!!g.incoming&&!potionBlock($id(1),0)&&unavailable($id(1),0,$id(1)).includes('Choke')")
    await run(
      'dismissFight();clearTimeout(aiTimer);' + ready + "$id(1).bad=['Choke'];$id(2).bad=['Choke'];render()"
    )
    await table('partyPotions')
    await ensure('!!modal.querySelector(\'[data-do="potions 1 0"]:enabled\')')
    await popup('potions 4 0')
    await ensure('modal.querySelector(\'[data-do="pickPotion 2"]\').disabled')
    await run("shut();g.pending=[{kind:'p'}];render()")
    await ensure("!mayBrew($id(4))&&!document.querySelector('#hud .partyButton')")
    await run("g.pending=[];g.setup.role='C';render();clearTimeout(aiTimer)")
    await ensure("!mayBrew($id(4))&&!document.querySelector('#hud .partyButton')")
    console.log(
      'Android',
      'Ally turn, initiative menu, Choke, empty stock, pickup and AI-party restrictions passed'
    )
    await run(
      ready +
        "add('barbarian',6,5,{uses:1});add('fighter',7,5,{uses:1});g.side='C';activate($id(3));computer();render()"
    )
    await ensure('!!g.incoming&&g.incoming.tgt.includes(2)&&actor().id===3')
    await response('partyPotions')
    await popup('potions 7 0')
    await popup('pickPotion 1')
    await popup('drink 7 0')
    await ensure("g.incoming.redirected&&g.incoming.tgt.join()==='1'&&!$id(7).pot")
    const armor = await run("pool($id(1),'ARM')")
    await response('partyPotions')
    await popup('potions 6 0')
    await ensure("$('brewTargets').dataset.target==='1'")
    await popup('drink 6 0')
    assert.equal(await run("pool($id(1),'ARM')"), armor + 'B')
    await ensure("g.incoming.tgt.join()==='1'&&$id(6).pot===0&&actor().id===3")
    await response('defend')
    await ensure('!g.incoming&&heldFight.rolls.length===1&&heldFight.rolls[0][0].id===1')
    await run('dismissFight();clearTimeout(aiTimer)')
    console.log('Android', 'Computer attack, Hero’s Balm redirection and Fury’s Blood before defense passed')
  },
  { width: 412, height: 850, timeout: 5000 }
)
