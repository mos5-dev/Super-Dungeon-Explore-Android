const assert = require('node:assert/strict')
const { shelfTest } = require('./phone.cjs')

shelfTest(
  'expansions',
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
    await hit('box S013')
    await fits()
    await ok(
      "modal.querySelector('[data-box=S013] .guildSeal').textContent==='✓' && $('shelfCount').textContent.includes('✦') && modal.querySelector('[data-do=chooseTeam]').innerText.includes('Choose team')"
    )
    await shot('caverns')
    await hit('boxContents')
    await ok(
      "modal.innerText.includes('Bombardier') && modal.innerText.includes('Princess Ruby') && modal.innerText.includes('Fire Gel')"
    )
    await hit('boxPage cards')
    await ok(
      "modal.innerText.includes('48 Loot · 31 Treasure') && modal.querySelectorAll('.bonusNote').length===0 && modal.querySelector('[data-set=Roxor]')"
    )
    await page.locator('[data-set=Gold] summary').click()
    await ok(
      "modal.querySelector('[data-set=Gold]').open && modal.querySelector('[data-set=Gold]').textContent.includes('Boo Booty!×2')"
    )
    await hit('boxPage models')
    await ok("modal.innerText.includes('Bombardier')")
    await back()
    await ok("!modal.querySelector('[data-box=S016],[data-box=S015],[data-box=S017]')")
    await ok('Object.keys(boxPool(boxDraft).groups).length===4 && boxPool(boxDraft).groups.pile===2')
    await hit('chooseTeam')
    await hit('role C')
    await page.waitForFunction(() => [...document.querySelectorAll('.modes .modeLogo')].every(img => img.naturalWidth > 0))
    assert.deepEqual(await run("[...modal.querySelectorAll('.modes img')].map(i=>i.alt)"), ['8-Bit','16-Bit','Super!'])
    await ok("!modal.querySelector('.modeCast') && [...modal.querySelectorAll('.modeLogo')].every(i=>i.clientWidth && i.clientHeight && i.naturalWidth===384)")
    await shot('adventure')
    await hit('size6 5')
    await ok(
      "setup.boss==='roxor' && setup.minis.join()==='gut,herald' && setup.team.slice(0,3).every(k=>releases.S013.heroes.includes(k))"
    )
    await ok("setup.sites.join()==='pile,pile,pile,pile,whirl'")
    await select('Boss', 'star')
    await select('Mini-boss', 'rex')
    await select('packs', 'tower,tower,tower,tower,egg')
    await ok("setup.boss==='star' && setup.minis[0]==='rex' && setup.sites[4]==='egg'")
    await back()
    await back()
    await back()
    await hit('box S013')
    await ok("boxDraft.join()==='S012'")
    await team('H', 3)
    await ok("modal.querySelectorAll('.pickItem').length===9")
    await run("previewHero('ruby');toggleParty('scout');cycleHero(-1)")
    await ok("$('pickDetail').dataset.hero==='candy' && setup.team.length===0")
    for (const k of ['pal', 'mage', 'ranger']) await addHero(k)
    await hit('new')
    await ok("setup.sites.join()==='tower,tower,egg' && setup.boss==='star' && setup.minis.join()==='rex'")
    await hit('commit')
    await ok(
      "modal.querySelector('.deckPreview').textContent.includes('48 Loot · 24 Treasure') && modal.innerText.includes('6 Starfire')"
    )
    await hit('begin')
    await ok(
      "liveSave && g.place==='start' && reserveSize('knuckle')===3 && reserveSize('hound')===0 && g.setup.boxes.join()==='S012'"
    )
    await run("while(g.place!=='ready')placeClick(placementOptions()[0])")
    await hit('deploy', 'body')
    await ok(
      "g.phase==='initiative' && enemies().some(a=>a.origin==='tower') && enemies().every(a=>['tower','egg'].includes(a.origin))"
    )
    await ok("JSON.parse(localStorage.getItem(saveKey)).setup.boxes.join()==='S012'")
    await page.reload()
    await hit('resume')
    await ok("!homeOpen && g.round===1 && g.setup.boxes.join()==='S012'")
    await run('phoneMenu()')
    await hit('boxContents')
    await ok("modal.innerText.includes('Warrens') && !modal.innerText.includes('Bombardier')")
    const before = await run('JSON.stringify(g)')
    await hit('boxPage cards')
    await ok("modal.querySelectorAll('.boxDeck .used').length===3")
    await back()
    await hit('deck Heroes')
    await hit('deck Treasure')
    const count = (n) =>
      ok(
        "modal.querySelectorAll('.gallery button').length===" +
          n +
          ' && modal.scrollWidth<=modal.clientWidth+1'
      )
    await count(24)
    await ok(
      "$('deckScope').value==='table' && !modal.innerText.includes('Fire Gel Goo') && modal.innerText.includes('Dragon Bow')"
    )
    await select('deckScope', 'all')
    await count(107)
    await ok("galleryCards('Treasure','all').filter(c=>c[0]==='Fire Gel Goo').length===2")
    await select('deckScope', 'S013')
    await count(7)
    await shot('roxor-cards')
    await page.locator('#search').fill('Fire Gel')
    assert.equal(await page.locator('.gallery button:visible').count(), 1)
    await hit('view 0')
    await ok(
      "modal.innerText.includes('Fire Gel Goo') && modal.querySelector('.gearSource').textContent.includes('Caverns of Roxor')"
    )
    await hit('back')
    await hit('front')
    await hit('view 6')
    await ok("modal.innerText.includes('Vulcanis’ Maul')")
    await hit('view 5')
    await ok("modal.innerText.includes('Granite Greaves')")
    await hit('return')
    await ok("$('deckScope').value==='S013' && $('search').value==='Fire Gel'")
    assert.ok(!(await options('deckScope')).includes('S019'))
    await page.locator('#search').fill('Vulcanis')
    assert.equal(await page.locator('.gallery button:visible').count(), 1)
    await ok("modal.innerText.includes('Vulcanis’ Maul')")
    await hit('deck Loot')
    await count(48)
    await ok("$('deckScope').value==='table' && modal.innerText.includes('Resurrection Charm · 2 of 2')")
    await back()
    assert.equal(await run('JSON.stringify(g)'), before)
    await hit('homeMenu')
    const snapshot = await run('localStorage.getItem(saveKey)')
    await hit('startGame')
    await ok("boxDraft.join()==='S012'")
    await hit('box base')
    await team('C', 5)
    assert.deepEqual(await options('packs'), ['tower,tower,tower,tower,egg'])
    assert.deepEqual(await options('Boss'), ['star'])
    assert.deepEqual(await options('Mini-boss'), ['rex'])
    assert.deepEqual(await options('Second mini-boss'), ['rex'])
    await ok('setup.team.length===5 && setup.team.every(k=>releases.S012.heroes.includes(k))')
    await back()
    await back()
    await back()
    await hit('box S013')
    await hit('box S018')
    await shot('all-boxes')
    await hit('boxContents')
    await hit('boxPage cards')
    await ok(
      "modal.innerText.includes('48 Loot · 38 Treasure') && modal.querySelectorAll('.bonusNote').length===0"
    )
    await shot('deck-sets')
    await back()
    await team('both', 5)
    for (const k of ['ruby', 'sapper', 'scout', 'mage', 'fighter']) await addHero(k)
    await hit('new')
    await select('Boss', 'roxor')
    await ok("modal.innerText.includes('6 Roxor') && !modal.innerText.includes('6 Starfire')")
    await select('Mini-boss', 'herald')
    await ok("modal.innerText.includes('48 Loot · 25 Treasure') && modal.innerText.includes('1 Herald')")
    assert.ok(!(await options('Second mini-boss')).includes('herald'))
    await select('Second mini-boss', 'gut')
    await select('Mini-boss', 'gut')
    await ok("setup.minis[1]!=='gut'")
    await select('Second mini-boss', 'herald')
    await select('packs', 'tower,tower,pile,pile,whirl')
    await ok("validBoxChoices(setup,5) && setup.minis.join()==='gut,herald'")
    await hit('new')
    await back()
    await hit('changeTeam')
    await hit('expansions')
    await hit('box S013')
    await hit('box S018')
    await team('both', 5)
    await ok(
      "setup.team.join()==='mage,fighter' && setup.minis.join()==='rex,rex' && setup.boss==='star' && !setup.sites.includes('pile')"
    )
    await back()
    await back()
    await back()
    await back()
    await ok("modal.classList.contains('baseShelf')")
    await back()
    await ok("modal.classList.contains('titleScreen') && g.setup.boxes.join()==='S012'")
    assert.equal(await run('localStorage.getItem(saveKey)'), snapshot)
    // A pre-9.17 save is resumed as-is, including forces outside today's box limits.
    await run(
      'let legacyMatch=JSON.parse(localStorage.getItem(saveKey)); delete legacyMatch.setup.boxes; delete legacyMatch.startingCards; localStorage.setItem(saveKey,JSON.stringify(legacyMatch))'
    )
    await page.reload()
    await hit('resume')
    await ok("g.phase==='initiative' && !g.setup.boxes && reserveSize('knuckle')===3")
    await ok("galleryCards('Treasure','table').length===24 && !g.startingCards")
    console.log(
      'Android',
      'shelf, deck selection and browsing, all roles, overlap, forces, turn one, Back, resume and legacy table passed.'
    )
  }
)
