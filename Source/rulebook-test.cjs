const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest(
  'rulebook',
  async ({ page, run, ensure, shot, tap: hit }) => {
    await page.waitForTimeout(380)
    const prepare =
      "liveSave=true;homeOpen=false;modal.close();newGame({...defaultSetup(),role:'both',human:true,layout:true,rooms:[{id:3325,r:0},{id:3313,r:0},{id:3357,r:1}]});g.round=2;g.units=[];g.seq=0;g.phase='play';g.side='H';g.points=4;field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();"
    const tap = (id) => hit('#bookReader [data-book="' + id + '"]')
    const openBook = () => hit('#popup .readBook')
    const picture = async (label) => {
      await page.locator('#bookReader img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())))
      await shot(label)
    }
    const mobile = () => run("matchMedia('(max-width:820px)').matches")
    const index = async () => {
      if (await mobile()) await tap('index')
    }
    const navigate = async (n) => {
      await index()
      await hit('#bookIndex [data-book="go ' + n + '"]')
    }
    const back = () => run('window.dungeonBack()')
    await shot('home')
    await openBook()
    await ensure("!!$('bookReader')&&$('bookIndex').querySelectorAll('button').length===161")
    await picture('cover')
    await tap('next')
    await picture('map')
    await tap('detail 0')
    await tap('plus')
    await ensure(
      "$('bookPan').scrollWidth>$('bookPan').clientWidth||$('bookPan').scrollHeight>$('bookPan').clientHeight"
    )
    await picture('zoom')
    await back()
    await ensure("!!$('bookReader')&&$('bookDetail').hidden")
    await index()
    await page.fill('#bookFind', 'spawning points')
    await picture('search')
    await hit('#bookIndex [data-book="go 28"]')
    await ensure("!!document.querySelector('.page28 mark')")
    await page.fill('#bookFind', '', { timeout: 600 }).catch(() => {})
    await run(
      "$('bookFind').value='';$('bookFind').dispatchEvent(new Event('input'));$('bookPage').scrollTop=0"
    )
    await picture('boss')
    await tap('text')
    await ensure("$('bookPage').style.getPropertyValue('--fontStep')==='2'")
    await tap('mode')
    await picture('print')
    await back()
    await ensure("!!document.querySelector('.page28')")
    await tap('next')
    await tap('next')
    await ensure("document.querySelectorAll('.bookStatuses section').length===12")
    await picture('status')
    await navigate(23)
    await picture('sight')
    await tap('detail 5')
    await tap('plus')
    await tap('plus')
    await tap('fit')
    await tap('done')
    await back()
    await ensure("modal.classList.contains('home')")
    await openBook()
    await ensure("!!document.querySelector('.page23')")
    await tap('close')
    await run(prepare + "add('mage',2,5);add('pal',2,6);add('tower',10,5);beginUnit($id(1));render()")
    await page.waitForTimeout(360)
    const state = await run('JSON.stringify(g)')
    await hit('#consulRail [data-do="phoneMenu"]')
    await picture('menu')
    await openBook()
    await ensure("!!document.querySelector('.page23')")
    await tap('next')
    await back()
    await ensure("modal.open&&!!modal.querySelector('.readBook')")
    await back()
    await ensure('!modal.open&&g.active===1')
    assert.equal(await run('JSON.stringify(g)'), state)
    await run('rulebook.open()')
    await index()
    await page.fill('#bookFind', 'page 25')
    await ensure("$('bookIndex').querySelectorAll('button').length===1")
    await page.press('#bookFind', 'Enter')
    await ensure("!!document.querySelector('.page25')")
    await picture('areas')
    await run("$('bookFind').value='';$('bookFind').dispatchEvent(new Event('input'))")
    await navigate(31)
    await picture('reference')
    await hit('#bookPage .page31 [data-book="go 22"]')
    await ensure("document.querySelectorAll('.page22 .bookDice').length===4")
    await run("$('bookPage').querySelector('.bookDice').scrollIntoView({block:'center'})")
    await picture('dice')
    await index()
    await page.fill('#bookFind', 'Temptress Perfume')
    await ensure("!!$('bookIndex').querySelector('[data-book=\"go 40\"]')")
    await page.fill('#bookFind', 'page 38')
    await page.press('#bookFind', 'Enter')
    await ensure("!!document.querySelector('.page38 .bookPlate')")
    await picture('companion')
    await tap('detail 1')
    await ensure("!$('bookDetail').hidden")
    await back()
    await tap('next')
    await ensure(
      "$('bookPage').textContent.includes('Come Hither') && $('bookNumber').textContent==='39 / 161'"
    )
    await tap('next')
    await ensure("$('bookPage').textContent.includes('Wink') && $('bookNumber').textContent==='40 / 161'")
    await page.setViewportSize({ width: 320, height: 680 })
    const audit = await page.evaluate(async () => {
      const root = document.querySelector('#bookReader'),
        pane = document.querySelector('#bookPage'),
        bad = []
      const click = (id) => root.querySelector('[data-book="' + id + '"]').click()
      const input = document.querySelector('#bookFind')
      input.value = ''
      input.dispatchEvent(new Event('input'))
      if (root.scrollWidth > root.clientWidth + 2)
        bad.push(['reader width', root.scrollWidth, root.clientWidth])
      let imgs = 0
      for (let n = 1; n <= 161; n++) {
        root.querySelector('#bookIndex [data-book="go ' + n + '"]').click()
        await Promise.all([...pane.querySelectorAll('img')].map((img) => img.decode()))
        if (pane.scrollWidth > pane.clientWidth + 2 || !pane.children.length)
          bad.push([n, 'width', pane.scrollWidth, pane.clientWidth])
        for (const img of pane.querySelectorAll('img')) {
          if (!img.naturalWidth || !img.width) bad.push([n, 'art'])
          imgs++
        }
        click('mode')
        const original = pane.querySelector('img')
        await original.decode()
        if (
          original.naturalWidth !==
            (n <= 32 ? 1690 : n > 40 ? 1360 : n > 37 ? 1632 : n === 37 ? 1622 : 1506) ||
          original.dataset.art !== 'book-' + n ||
          !original.width
        )
          bad.push([n, 'scan', original.naturalWidth])
        click('mode')
      }
      return { bad, imgs }
    })
    console.log('All pages checked, images in reading view', audit.imgs)
    assert.deepEqual(audit.bad, [])
    console.log(
      'Android',
      'offline reader, 161 entries, map, zoom, search, status, page memory, Back and unchanged turn passed'
    )
  },
  { width: 412, height: 850, timeout: 15000, deviceScaleFactor: 2 }
)
