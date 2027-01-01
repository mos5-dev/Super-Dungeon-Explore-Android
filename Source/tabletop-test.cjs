const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest(
  'tabletop',
  async ({ page: p, viewport, run, ensure: ok, tap: press, shot: capture }) => {
    const prep = `liveSave=true;homeOpen=false;modal.close();newGame({...defaultSetup(),boxes:['S012','S018'],team:['pal','mage','ranger'],role:'both',human:true,layout:true,boss:'drakk',minis:['spectre'],sites:['grave','grave','pumpkin'],rooms:[{id:3325,r:0},{id:3313,r:0},{id:3357,r:1}]});Object.assign(g,{round:2,units:[],seq:0,phase:'play',side:'H',points:4,active:null});field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();add('pal',5,5);add('mage',4,5,{pot:0}).hp=3;add('ranger',3,4);add('bone',5,6);add('rattle',6,6);add('grave',8,4);add('chest',6,5);g.bones=[{x:5,y:4}];skill=planned=null;render();cameraTo(6,6,48);`
    const shot = (label) => capture(label, 540)
    const click = (action, base = '#side') => press(base + ' [data-do="' + action + '"]')
    const tile = async (x, y) => {
      await p.waitForTimeout(120)
      const [u, v] = await p.evaluate(
        ([x, y]) => {
          const rect = canvas.getBoundingClientRect()
          return [rect.left + offX + scale * worldX(x), rect.top + offY + scale * worldY(y)]
        },
        [x, y]
      )
      await p.touchscreen.tap(u, v)
    }
    const state = () => run('JSON.stringify(g)')
    const hold = async (selector) => {
      const locator = p.locator(selector).first()
      await locator.scrollIntoViewIfNeeded()
      await p.waitForTimeout(520)
      const r = await locator.boundingBox(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      const session = await p.context().newCDPSession(p)
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await p.waitForTimeout(590)
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await session.detach()
    }
    await p.waitForTimeout(460)
    const { version } = require('./bundle.cjs')
    assert.equal(
      (await p.locator('.titleScreen .openingChoices small').innerText()).toUpperCase(),
      ('Android · ' + version).toUpperCase()
    )
    await shot('version')
    await run(prep)
    await shot('table')
    const preview = "!actor() && !document.querySelector('#side .endTurn, #side [data-do=finish]')"
    await ok(preview)
    await ok("document.querySelector('#side .turnTools .runButton:only-child') && !document.querySelector('#side [data-do^=waitHero]')")
    await ok(
      '!actor() && readySource===$id(1) && turnPiece().left===3 && document.querySelector(\'#rail .current[data-do="rail 1"]\')'
    )
    await ok(
      "!document.querySelector('#camera,.round,#mission .objective,.consulLoot,.emptyPerk,#side [data-do^=activate]') && !$('side').innerText.includes('Choose a hero')"
    )
    await ok(
      "document.querySelectorAll('#hud .counter').length===2 && document.querySelectorAll('#consulRail .tableMenu').length===1 && getComputedStyle($('rail')).backgroundImage==='none'"
    )
    await ok("canvas.getBoundingClientRect().bottom>=$('rail').getBoundingClientRect().bottom-1")
    await click('phoneMenu', '#consulRail')
    await ok("!!modal.querySelector('[data-do=tracker]') && !!modal.querySelector('[data-do=fit]')")
    await run("dungeonBack();$id(1).bad=['Fire'];render()")
    const draft = await state()
    await click('rail 2', '#rail')
    await ok('turnPiece().id===2&&!actor()&&!modal.open')
    await ok(preview)
    await tile(5, 5)
    await ok('turnPiece().id===1&&!actor()&&!modal.open')
    await tile(6, 5)
    await ok(
      "modal.classList.contains('openChest') && modal.querySelectorAll('button').length===2 && modal.querySelector('button').textContent==='Open chest 1 AP'"
    )
    await shot('chest')
    await click('close', '#popup')
    await ok(preview)
    assert.equal(await state(), draft)
    await tile(6, 5)
    await click('confirmHit', '#popup')
    await ok('actor().id===1 && actor().left===2 && actor().hp===4 && !$id(7).hp')
    await run(prep+"$id(1).bad=['Fire'];render()")
    await click('action strike')
    await ok(preview)
    await run('dungeonBack()')
    await ok(preview+" && !skill && $id(1).hp===5 && !$id(1).uses")
    await run("tap(null,moving.get(key(4,4)))")
    await ok("actor().id===1 && actor().hp===4 && actor().uses===1 && document.querySelector('#side .endTurn')")
    await shot('first-move')
    await run("tap(null,moving.get(key(5,5)))")
    await ok("actor().hp===4 && actor().uses===1")
    await run(prep+"beginUnit($id(1))")
    await click('unpick')
    await ok(preview)
    await run("$id(1).ap=0;$id(1).bad=['Fire','Immobile'];render()")
    await ok(preview)
    await click('waitHero 1')
    await ok("!actor() && $id(1).uses===1 && $id(1).hp===4 && g.side==='C'")
    await run(prep + "g.phase='end';render()")
    const end = await state()
    await tile(5, 4)
    await ok(
      "modal.open && modal.innerText.includes('Rattle Bone') && modal.innerText.includes('2 Speed') && modal.innerText.includes('0 AP') && !modal.querySelector('[data-do^=pileMove]')"
    )
    await shot('pile')
    await run('dungeonBack()')
    assert.equal(await state(), end)
    await run("g.phase='play';render()")
    await tile(5, 4)
    await ok('!actor() && $id(1).uses===0')
    await click('pileMove 5 4 1', '#popup')
    await ok('actor().move===5 && actor().y===4 && actor().left===3')
    await click('action stomp')
    await click('confirmHit', '#popup')
    await ok('actor().move===3 && actor().left===3 && !g.bones.length')
    const after = await state()
    await click('rail 2', '#rail')
    await ok("$('peek').innerText.includes('3/5 HP') && $('peek').innerText.includes('0/2 potions')")
    await shot('teammate')
    await click('release', '#peek')
    assert.equal(await state(), after)
    await run("g.active=null;g.side='H';render()")
    await ok('!actor() && readySource.id===2')
    console.log(
      'Android',
      'Selection, deferred Fire, chest, Bone Pile, Stomp and teammate inspection passed.'
    )
    const prize = "relics.find(c=>c.skill==='drop')"
    await run(prep + "g.phase='end';g.pending=[{kind:'card',c:" + prize + '}];render()')
    await shot('reward')
    await ok(
      "document.querySelector('#side .stack button').dataset.do==='drop discard' && !/Mournful Vial|Empty slot|WILL|sacrifice this card/i.test($('side').innerText)"
    )
    await ok(
      "$('won').innerText.includes('Healer') && $('won').scrollHeight<=$('won').clientHeight+2 && document.querySelector('#won .grantedSkill i').textContent==='1'"
    )
    const pending = await state()
    await hold('#won .grantedSkill')
    await ok(
      "!modal.open && !$('guideTip').hidden && ['1 AP','Just a Drop','Self','next activation'].every(s=>$('guideTip').innerText.includes(s))"
    )
    assert.equal(await state(), pending)
    await shot('ability')
    await click('drop discard')
    await ok('!g.pending.length&&!$id(1).gear.R')
    await run(prep + 'equip($id(1),' + prize + ");$id(1).bad=['Slow'];render()")
    const worn = await state()
    const drop = '#side [data-do="action drop"]'
    await hold(drop)
    await ok("!modal.open && !$('guideTip').hidden && $('guideTip').innerText.includes('Mournful Vial')")
    assert.equal(await state(), worn)
    await click('action drop')
    await click('confirmHit', '#popup')
    await ok("actor().left===2 && !actor().bad.length && actor().buff.includes('Just a Drop')")
    await hold(drop)
    await ok("!modal.open && !$('guideTip').hidden && actor().left===2")
    await ok(
      "[...loot,...relics].filter(c=>c.skill).every(c=>gearBadge(c).includes('grantedSkill')&&gearLine(c).includes(actions[c.skill][0]))"
    )
    await ok(
      "gearLine(relics.find(c=>c.skill==='dropFK')).includes('Heal 1 on a friendly model')&&!gearLine(relics.find(c=>c.skill==='dropFK')).includes('Healer')"
    )
    for (const [width, height] of [
      [360, 740],
      [844, 390]
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(380)
      await run(prep + "g.phase='end';g.pending=[{kind:'card',c:" + prize + '}];render()')
      await shot('held-' + width)
      await ok("document.querySelector('#side .discardCard').getBoundingClientRect().bottom<=innerHeight")
    }
    await p.setViewportSize(viewport)
    await p.waitForTimeout(350)
    console.log('Android', 'Held rewards, discard, granted abilities and Mournful Vial help passed.')

    await run(prep + "equip($id(1),relics.find(c=>c.skill==='tremor'));render()")
    await click('action tremor')
    await tile(5, 6)
    await ok(preview)
    await ok(
      "!actor() && planned.target && planned.units.length===2 && !/dangerous|allies are safe|no allies in the area/i.test($('side').innerText)"
    )
    await click('reviewAim')
    await ok(preview)
    await ok(
      'modal.open && !actor() && !/dangerous|allies are safe|no allies in the area/i.test(modal.innerText)'
    )
    await click('confirmHit', '#popup')
    await ok(
      "!$('fight').hidden && actor().left===1 && $('holdNotice').textContent==='Target 1 / 2' && $('autoFight').getAttribute('aria-checked')==='true' && !document.querySelector('[data-guard],.targetGrid,.overview')"
    )
    await press('#autoFight')
    await ok("!g.setup.autoPlayer && JSON.parse(localStorage.getItem(saveKey)).setup.autoPlayer===false")
    await shot('first-roll')
    await click('resolveDone', '#fight')
    await ok("$('holdNotice').textContent==='Target 2 / 2'")
    await click('resolveDone', '#fight')
    await run(
      prep +
        "g.setup.human=false;g.setup.role='H';g.setup.autoPlayer=false;delete g.setup.autoEnemy;recordClash($id(4),'strike',test($id(4),'ATT'),[[$id(1),test($id(1),'ARM')]]);render()"
    )
    await ok(
      "g.setup.autoEnemy && !g.setup.autoPlayer && $('autoFight').getAttribute('aria-checked')==='true'"
    )
    await p.waitForFunction(() => $('fight').hidden)
    await run("recordClash($id(1),'strike',test($id(1),'ATT'),[[$id(4),test($id(4),'ARM')]]);render()")
    await ok("$('autoFight').getAttribute('aria-checked')==='false'")
    await click('resolveDone', '#fight')
    for (const base of ['S012','SKing']) {
      for (const role of ['H','C']) {
        await run(prep + "paused=true;g.setup.boxes=['" + base + "'];g.setup.role='" + role + "';g.setup.human=g.setup.role==='C';delete g.setup.autoEnemy;delete g.setup.autoPlayer")
        for (const src of [1,4]) {
          const defender = src === 1 ? 4 : 1
          const key = (src === 1) === (role === 'H') ? 'autoPlayer' : 'autoEnemy'
          await run(`recordClash($id(${src}),'strike',test($id(${src}),'ATT'),[[$id(${defender}),test($id(${defender}),'ARM')]]);render()`)
          await ok("g.setup." + key + "===true && $('autoFight').getAttribute('aria-checked')==='true'")
          await press('#fight [data-replay]')
          await ok("g.setup." + key + "===true && $('autoFight').getAttribute('aria-checked')==='false'")
          await click('resolveDone','#fight')
        }
      }
    }
    await run('paused=false')
    await run(prep + "beginUnit($id(1));grantMelee(actor(),'Skullbat');actor().left=0;render()")
    await ok(
      "document.querySelector('[data-do=\"action again\"]').textContent.includes('Skullbat') && !/Fire Gel/i.test($('side').innerText)"
    )
    await run('delete actor().followSources;render()')
    await ok("document.querySelector('[data-do=\"action again\"]').textContent.includes('Free strike')")
    console.log(
      'Android',
      'Immediate area combat, both Auto defaults, manual replay and free strike sources passed.'
    )
  },
  { timeout: 6500 }
)
