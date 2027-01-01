const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest(
  'adventure',
  async ({ page: p, run, ensure: ok, tap: press, shot: capture }) => {
    const hit = (cmd) => press('button[data-do="' + cmd + '"]:visible')
    const shot = (label) => capture(label, 0)
    await hit('startGame')
    await hit('box king')
    await hit('chooseTeam')
    await hit('role H')
    await hit('size6 3')
    await hit('heroLibrary')
    const before = await run('[JSON.stringify(g),JSON.stringify(setup),localStorage.getItem(saveKey)]')
    const names = await run(
      "roster.concat(['bear','wilder']).map(k=>{previewHero(k);return [...$('pickDetail').querySelectorAll('button.pickLine')].map(row=>{const q=describeExample(row,setup);presentExample(row);if(!openExample?.dialog.open)throw Error('preview '+q.name);closeExample();if(!q.name||!q.detail||!q.examples.length)throw Error(k+' '+q.id);if(q.draw){const b=exampleBoard(q);if(!b.affected.length||!b.figures.length)throw Error(k+' '+q.id)}return q.name})})"
    )
    assert.ok(names.length >= 39 && names.every((t) => t.length))
    for (const [k, id, cells] of [
      ['shaman', 'pyre', 9],
      ['shaman', 'potion-0', 0],
      ['pal', 'strike', 1],
      ['shaman', 'rubyMagic', 1],
      ['ranger', 'missile', 1],
      ['mage', 'wave', 9],
      ['rogue', 'bam', 25],
      ['twilight', 'pierce', 2],
      ['sapper', 'hammer', 9],
      ['fighter', 'cleave', 3],
      ['shaman', 'trait-0', 0]
    ]) {
      await run("previewHero('" + k + "')")
      const sel = '#pickDetail [data-explain="' + id + '"]'
      await p.locator(sel).scrollIntoViewIfNeeded()
      const scroll = await run("$('pickDetail').scrollTop")
      await press(sel + ' p')
      await ok("$('example').open && $('example').scrollWidth<=$('example').clientWidth+1")
      if (id === 'potion-0') await ok("$('example').innerText.includes('one blue die for each wound')")
      if (cells) {
        await p.waitForSelector('#example canvas[data-squares]')
        assert.equal(await run("Number($('example').querySelector('canvas').dataset.squares)"), cells, id)
        if (id === 'pyre') {
          await press('#example [data-replay]')
          await p.waitForFunction(() =>
            document.querySelector('#example output').textContent.startsWith('Hit')
          )
          await shot('hit')
          await p.waitForFunction(() =>
            document.querySelector('#example output').textContent.startsWith('Miss ·')
          )
        }
      }
      await shot('study-' + id)
      if (id === 'potion-0') await press('#example [data-dismiss]')
      else await run('dungeonBack()')
      await ok("!$('example')&&$('pickDetail').dataset.hero==='" + k + "'")
      assert.ok(Math.abs((await run("$('pickDetail').scrollTop")) - scroll) <= 2, 'scroll retained')
    }
    assert.deepEqual(
      await run('[JSON.stringify(g),JSON.stringify(setup),localStorage.getItem(saveKey)]'),
      before
    )
    await run(
      "(()=>{homeOpen=false;liveSave=true;modal.close();setup={...defaultSetup(),boxes:['SKing'],role:'both',layout:true,human:true,draft:true,rooms:[],team:['emerald','quest','fae'],miniCount:2};defaultForces(setup,3);computerForces(setup,3);for(let i=0;i<3;i++)setup.rooms.push({id:autoTile(),r:i,col:i,row:0});newGame(setup);let z=0;while(g.place!=='ready' && z++<80){const opts=placementOptions();placeClick(opts[Math.floor(opts.length/2)])};roundStart();const c=live().find(x=>x.type==='chest');const h=heroes().find(u=>closeSpaces(c,[u],1).some(s=>sight(u,s)));const spot=closeSpaces(c,[h],1).find(s=>sight(h,s));c.x=spot.x;c.y=spot.y;g.treasure.push(relics.find(t=>t.set==='Forest'&&!t.fx));activate(h);render();return [g.phase,h.type,targets(h,'open').length]})()"
    )
    await ok("galleryCards('Treasure','S013').length===10&&galleryCards('Treasure','S018').length===8")
    await ok(
      "['ruby','scout','sapper','sister','celestial','wilding','wilder'].every(k=>ART['atlas-fk'+k+'card']&&ART['atlas-fk'+k+'back'])"
    )
    await hit('action open')
    await p.locator('#popup[open]').getByRole('button', { name: 'Open chest 1 AP', exact: true }).click()
    await ok(
      "g.backpack.length===1&&modal.open&&modal.innerText.includes(g.backpack[0].c.name)&&modal.querySelector('.chestPicture img').src"
    )
    await shot('chest-find')
    await run('dungeonBack()')
    await ok("!modal.open&&!!document.querySelector('#side .sackItem')")
    await shot('chest-held')
    const prize = await run('g.backpack[0].c.name')
    await p.reload()
    await hit('resume')
    await ok("!modal.open&&g.backpack.length===1&&!!document.querySelector('#side .sackItem')")
    await hit('finish')
    await ok('g.pending.length===1&&!g.backpack.length')
    await press('#side [data-do^="drop equip "]:visible')
    assert.equal(
      await run(
        'heroes().flatMap(h=>Object.values(h.gear).map(c=>c.name)).filter(n=>n===' +
          JSON.stringify(prize) +
          ').length'
      ),
      1
    )
    await ok('!g.pending.length&&!g.backpack.length')
    console.log(
      'Android',
      names.flat().length,
      'hero rows, area geometry, replay, hit and miss, resume and equip passed.'
    )
  },
  { timeout: 8200 }
)
