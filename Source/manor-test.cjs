const assert = require('node:assert/strict')
const { shelfTest } = require('./phone.cjs')

shelfTest(
  'manor',
  async ({ page, run, ensure: ok, command: hit, shot, back, fits, select, team, addHero, options }) => {
    await ok("homeOpen && !liveSave && !modal.querySelector('[data-do^=role]')")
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

    await hit('box S018')
    await ok("boxDraft.join()==='S012,S018' && boxPool(boxDraft).heroes.length===12")
    await shot('manor-shelf')
    await ok("[...document.querySelectorAll('.nameplate b')].every(d=>d.scrollHeight<=d.clientHeight+2)")
    await hit('boxContents')
    await ok(
      "modal.innerText.includes('Succubus Vandella') && modal.innerText.includes('Death Spectre') && modal.innerText.includes('Miserable Toad')"
    )
    await hit('boxPage cards')
    await ok("modal.innerText.includes('48 Loot · 31 Treasure')")
    await back()
    await team('both', 3)
    await addHero('wilding')
    await hit('previewHero wilder')
    await ok("document.querySelector('[data-form=wilder]') && $('pickDetail').dataset.hero==='wilding'")
    await addHero('celestial')
    await addHero('sister')
    await shot('manor-party')
    await hit('new')
    await ok(
      "setup.boss==='drakk' && setup.minis[0]==='spectre' && setup.sites.join()==='grave,grave,pumpkin'"
    )
    await ok("setup.minis[0]==='spectre' && setup.boss==='drakk' && validBoxChoices(setup,3)")
    assert.ok((await options('Mini-boss')).includes('vandella'))
    await select('Mini-boss', 'vandella')
    await ok("setup.minis[0]==='vandella' && modal.innerText.includes('48 Loot · 25 Treasure')")
    await shot('manor-forces')
    await hit('new')
    for (let i = 0; i < 3; i++) await hit('commit')
    await hit('begin')
    await run("for(let j=0;j<14&&g.place!=='ready';j++)placeClick(placementOptions()[0])")
    await hit('deploy', 'body')
    await ok(
      "g.phase==='spawn' && reserveSize('rattle')===4 && g.treasure.filter(c=>c.set==='Vandella').length===1 && g.treasure.filter(c=>c.set==='Von Drakk').length===6"
    )
    await run("spawn(spawns('skullbat')[0]);render()")
    await ok('g.hostSource && options.length')
    await shot('manor-host')
    await run('hostPlace(options[0]);fill();startInit();render()')
    await shot('manor-initiative')
    await ok("g.phase==='initiative' && enemies().some(t=>t.type==='skullbat')")
    await page.reload()
    await hit('resume')
    await ok("g.phase==='initiative' && g.setup.boxes.join()==='S012,S018' && g.setup.boss==='drakk'")
    await run("g.phase='play';g.side='H';g.points=4;activate(heroes()[0]);render()")
    await shot('manor-table')
    await run('info(actor())')
    await shot('manor-info')
    await run("shut();gallery('Consul');see(galleryCards('Consul').findIndex(c=>c[1]==='drakkcard'))")
    await ok("!!document.querySelector('.manorPrint img')")
    await shot('manor-print')
    await hit('back')
    await ok("!!document.querySelector('.manorPrint img')")
    for (const [cat, card, model, index] of [
      ['Adventure', 'drakkfxback', 'drakk', 24],
      ['Consul', 'vandellacard', 'vandella', 'vandella-'],
      ['Treasure', 'relic37', 'perfume', 'perfume-']
    ]) {
      await run(`shut();gallery('${cat}');see(galleryCards('${cat}').findIndex(c=>c[1]==='${card}'))`)
      await ok(
        `sculptFor('${card}')==='${model}' && document.querySelector('.manorPrint img')?.dataset.art==='manor-${index}f'`
      )
      await shot(model + '-front')
      await hit('back')
      await ok(`document.querySelector('.manorPrint img')?.dataset.art==='manor-${index}b'`)
      if (model !== 'drakk') {
        await hit('model ' + card)
        await page.waitForSelector('#sculpt.ready canvas')
        await ok(`$('refBody').querySelector('.manorPrint img')?.dataset.art==='manor-${index}f'`)
        await ok("$('sculpt').clientWidth>=240 && modal.scrollWidth<=modal.clientWidth+1")
        await shot(model + '-model')
        await hit('flipref')
        await ok(`$('refBody').querySelector('.manorPrint img')?.dataset.art==='manor-${index}b'`)
      }
    }
    await run('shut();rulebook.open()')
    await run('document.querySelector(\'[data-book="go 37"]\').click()')
    await ok("$('bookPage').textContent.includes('Hidden Lever') && $('bookNumber').textContent==='37 / 161'")
    await shot('manor-rules')
    await run(
      "document.querySelector('[data-book=\"go 25\"]').click();document.querySelector('[data-book=mode]').click()"
    )
    await page.waitForFunction("document.querySelector('#bookPage img')?.naturalWidth>1600")
    await shot('manor-book')
    // Check the in-game buttons separately from deployment on a clear floor.
    await run(
      "shut();g.units=[];g.active=null;g.pending=[];g.side='H';g.points=4;field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();add('grave',9,3);add('sister',6,4);activate(add('wilding',4,4));render()"
    )
    await ok('document.querySelectorAll(\'.heroActions [data-do=\\"action oil\\"]\').length===1')
    await hit('action shift', 'body')
    await ok("skill==='shift' && options.length>0")
    await run('tap(null,options[0],options[0])')
    await ok("actor().type==='wilder' && actor().n===2 && actor().left===2")
    await hit('action shift', 'body')
    await run('tap(null,options[0],options[0])')
    await ok("actor().type==='wilding' && actor().n===1 && actor().left===1")
    await run("g.active=null;g.side='C';g.bones=[{x:6,y:6}];activate(add('necro',5,5));render()")
    await hit('action mend', 'body')
    await ok("skill==='mend' && options.length===1")
    await run('tap(null,options[0],options[0])')
    await ok("at(6,6).type==='rattle' && g.bones.length===0")
    await run(
      "g.units=[];g.active=null;g.controls=[];g.side='C';g.points=4;g.seq=0;skill=planned=null;add('vandella',5,5).hp=2;add('sister',7,5,{pot:0});add('celestial',4,6,{pot:0});add('grave',9,8);beginUnit($id(1));roomView(0);practiceFace=()=>3"
    )
    await hit('action hither', '#side')
    await ok('planned.units.length===2 && planned.target===actor() && actor().left===4')
    await shot('vandella-wave')
    await hit('reviewAim', '#side')
    await hit('confirmHit')
    await ok("g.controls.length===2 && currentControl().kind==='Compel' && actor().left===2")
    await hit('skipControl', '#side')
    await hit('skipControl', '#side')
    await hit('action alluring', '#side')
    await run('tap($id(2),null,$id(2))')
    await hit('confirmHit')
    await ok("has($id(2),'Pacify') && $id(1).hp===3 && $id(1).left===0")
    await run(
      "dismissFight();shut();g.active=null;g.side='H';g.pending=[];skill=planned=null;equip($id(2),relics[37]);beginUnit($id(2));roomView(0);let checkRolls=0;practiceFace=()=>checkRolls++<3?5:1"
    )
    await hit('action wink', '#side')
    await run('selectAim($id(1))')
    await ok("planned.target===$id(1) && immune(actor(),'Pacify')")
    await shot('perfume-wink')
    await hit('reviewAim', '#side')
    await hit('confirmHit')
    await ok("has($id(1),'Weak') && has($id(1),'Pacify')")
    console.log('Android', 'Vandella, Perfume, Come Hither, Alluring, Wink and Adventure Effects passed.')
    console.log(
      'Android',
      'Manor shelf, new heroes, forces, Host, first round, resume, original cards, rulebook, both shapeshifts and Mend Bones passed.'
    )
  }
)
